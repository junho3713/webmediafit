import { useEffect, useRef, useState } from 'react'
import { optimizeImage } from '../media/image'
import { accepted, type ImageSettings, type MediaItem, type Mode, type Product, type Result, type VideoSettings } from '../media/types'

type Batch = { start: number; count: number; percent: number; engine?: number }
export function useMediaQueue(mode: Mode) {
  const [items, setItems] = useState<MediaItem[]>([])
  const [batch, setBatch] = useState<Batch | null>(null)
  const [notice, setNotice] = useState('')
  const task = useRef<AbortController | null>(null)
  const urls = useRef(new Set<string>())
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    const owned = urls.current
    return () => {
      mounted.current = false
      task.current?.abort()
      owned.forEach(url => URL.revokeObjectURL(url))
      owned.clear()
    }
  }, [])
  function own(blob: Blob) {
    const url = URL.createObjectURL(blob)
    urls.current.add(url)
    return url
  }
  function release(url?: string) {
    if (url && urls.current.delete(url)) URL.revokeObjectURL(url)
  }
  function releaseResult(result?: Result) { release(result?.url); release(result?.posterURL) }
  function add(files: File[]) {
    if (!mounted.current) return
    const usable = files.filter(file => accepted(file, mode))
    const skipped = files.length - usable.length
    setNotice(skipped ? `지원하지 않는 파일 ${skipped}개를 제외했습니다.` : files.length ? '' : '선택한 폴더에 파일이 없습니다.')
    const next = usable.map(file => ({ id: crypto.randomUUID(), file, sourceURL: own(file), status: 'pending' as const, progress: 0 }))
    setItems(prev => [...prev, ...next])
  }
  function clear() {
    if (task.current) return
    urls.current.forEach(url => URL.revokeObjectURL(url))
    urls.current.clear()
    setItems([])
    setNotice('')
  }
  function remove(item: MediaItem) {
    if (task.current) return
    release(item.sourceURL)
    releaseResult(item.result)
    setItems(prev => prev.filter(row => row.id !== item.id))
  }
  function patch(id: string, value: Partial<MediaItem>) {
    if (mounted.current) setItems(prev => prev.map(row => row.id === id ? { ...row, ...value } : row))
  }
  async function start(imageSettings: ImageSettings, videoSettings: VideoSettings, onlyId?: string) {
    if (task.current || !items.length) return
    const key = JSON.stringify(mode === 'image' ? imageSettings : videoSettings)
    const todo = items.filter(row => row.status !== 'done' || row.result?.settingsKey !== key)
    const queue = onlyId ? items.filter(row => row.id === onlyId) : todo.length ? todo : [...items]
    if (!queue.length) return
    const controller = new AbortController()
    const { signal } = controller
    task.current = controller
    const measure = new Map<string, number>()
    setNotice('')
    setBatch({ start: Date.now(), count: queue.length, percent: 0, engine: mode === 'video' ? 0 : undefined })
    function report(id: string, percent: number) {
      if (signal.aborted) return
      measure.set(id, percent)
      patch(id, { progress: percent })
      const total = [...measure.values()].reduce((a, b) => a + b, 0)
      setBatch(prev => prev && { ...prev, percent: Math.round(total / queue.length) })
    }
    let dispose: (() => void) | undefined
    try {
      let convert: (row: MediaItem) => Promise<Product> = row => optimizeImage(row.file, imageSettings)
      if (mode === 'video') {
        const { loadVideoEngine, optimizeVideo } = await import('../media/video')
        const session = await loadVideoEngine(signal, value => {
          if (!signal.aborted) setBatch(prev => prev && { ...prev, engine: value })
        })
        dispose = session.dispose
        convert = row => optimizeVideo(session.engine, row.file, videoSettings, signal, n => report(row.id, n))
      }
      let cursor = 0
      async function worker() {
        while (cursor < queue.length && !signal.aborted) {
          const row = queue[cursor++]
          releaseResult(row.result)
          patch(row.id, { status: 'working', message: undefined, progress: 0, result: undefined })
          try {
            const converted = await convert(row)
            signal.throwIfAborted()
            const result = { ...converted, url: own(converted.blob), posterURL: converted.poster && own(converted.poster), settingsKey: key }
            patch(row.id, { status: 'done', result })
          } catch (error) {
            patch(row.id, { status: signal.aborted ? 'cancelled' : 'failed', message: signal.aborted ? undefined : error instanceof Error ? error.message : '변환에 실패했습니다. 다시 시도해 주세요.' })
          } finally {
            report(row.id, 100)
          }
          await new Promise(resolve => setTimeout(resolve, 0))
        }
      }
      await Promise.all(Array.from({ length: Math.min(mode === 'image' ? 3 : 1, queue.length) }, worker))
    } catch (error) {
      if (!signal.aborted) {
        const message = error instanceof Error ? error.message : '변환 엔진을 준비하지 못했습니다.'
        queue.forEach(row => patch(row.id, { status: 'failed', message }))
      }
    } finally {
      dispose?.()
      task.current = null
      if (mounted.current) {
        setBatch(null)
        if (signal.aborted) setNotice('작업을 취소했습니다. 남은 파일은 다시 시작할 수 있습니다.')
      }
    }
  }
  return { items, batch, notice, add, clear, remove, start, cancel: () => task.current?.abort(), setNotice }
}
