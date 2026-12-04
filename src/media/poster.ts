import { canvasBlob } from './image'

export async function extractPoster(blob: Blob, signal: AbortSignal) {
  signal.throwIfAborted()
  const url = URL.createObjectURL(blob)
  const video = document.createElement('video')
  video.muted = true
  video.playsInline = true
  video.preload = 'auto'
  const canvas = document.createElement('canvas')
  try {
    await new Promise<void>((resolve, reject) => {
      const done = (error?: Error) => {
        clearTimeout(timer)
        video.onloadeddata = video.onerror = null
        signal.removeEventListener('abort', abort)
        if (error) reject(error)
        else resolve()
      }
      const abort = () => done(new DOMException('취소됨', 'AbortError'))
      const timer = window.setTimeout(() => done(new Error('포스터를 읽는 시간이 초과되었습니다.')), 15000)
      signal.addEventListener('abort', abort, { once: true })
      video.onloadeddata = () => done()
      video.onerror = () => done(new Error('이 브라우저에서 동영상 미리보기를 열 수 없습니다.'))
      video.src = url
    })
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('포스터 이미지를 생성할 수 없습니다.')
    ctx.drawImage(video, 0, 0)
    return await canvasBlob(canvas, 'image/webp', 0.85)
  } finally {
    video.removeAttribute('src')
    video.load()
    URL.revokeObjectURL(url)
    canvas.width = canvas.height = 0
  }
}
