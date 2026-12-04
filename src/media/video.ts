import { FFmpeg } from '@ffmpeg/ffmpeg'
import { fetchFile } from '@ffmpeg/util'
import { extractPoster } from './poster'
import { filename, type Product, type VideoSettings } from './types'

export async function loadVideoEngine(signal: AbortSignal, report: (percent: number) => void) {
  const engine = new FFmpeg()
  const stop = () => engine.terminate()
  signal.throwIfAborted()
  signal.addEventListener('abort', stop, { once: true })
  const base = new URL(import.meta.env.BASE_URL + 'engine/', document.baseURI)
  let wasmURL = ''
  try {
    const manifest = await fetch(new URL('manifest.json', base), { signal })
    if (!manifest.ok) throw new Error()
    const { size, parts } = await manifest.json() as { size: number; parts: string[] }
    const buffers: ArrayBuffer[] = []
    let loaded = 0
    for (const part of parts) {
      const response = await fetch(new URL(part, base), { signal })
      if (!response.ok) throw new Error()
      const buffer = await response.arrayBuffer()
      buffers.push(buffer)
      loaded += buffer.byteLength
      report(Math.min(99, Math.round(loaded / size * 100)))
    }
    if (loaded !== size) throw new Error()
    wasmURL = URL.createObjectURL(new Blob(buffers, { type: 'application/wasm' }))
    await engine.load({ coreURL: new URL('ffmpeg-core.js', base).href, wasmURL })
    signal.throwIfAborted()
    report(100)
    return { engine, dispose() { signal.removeEventListener('abort', stop); stop() } }
  } catch {
    signal.removeEventListener('abort', stop)
    stop()
    signal.throwIfAborted()
    throw new Error('동영상 엔진을 열 수 없습니다. 네트워크 연결과 브라우저 메모리를 확인한 뒤 다시 시도해 주세요.')
  } finally {
    if (wasmURL) URL.revokeObjectURL(wasmURL)
  }
}

export function effectiveVideo(settings: VideoSettings) {
  switch (settings.preset) {
    case 'hero': return { height: 1080, crf: 28 }
    case 'demo': return { height: 720, crf: 26 }
    case 'mobile': return { height: 480, crf: 30 }
    case 'custom': return { height: Number(settings.resolution) || 0, crf: settings.crf }
  }
}

export async function optimizeVideo(engine: FFmpeg, file: File, settings: VideoSettings, signal: AbortSignal, report: (n: number) => void): Promise<Product> {
  const { height, crf } = effectiveVideo(settings)
  const width = height === 1080 ? 1920 : height === 720 ? 1280 : 854
  // The first scale preserves aspect ratio. The second bounds portrait height and rounds both axes down to even dimensions.
  const scale = height
    ? `scale='min(${width},iw)':-2,scale='min(iw,${width})':'min(ih,${height})':force_original_aspect_ratio=decrease:force_divisible_by=2,setsar=1`
    : "scale='max(2,trunc(iw/2)*2)':'max(2,trunc(ih/2)*2)',setsar=1"
  const input = 'input.' + (file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'video')
  const output = 'output.mp4'
  const progress = ({ progress }: { progress: number }) => {
    if (Number.isFinite(progress)) report(Math.max(0, Math.min(99, Math.round(progress * 100))))
  }
  let blob: Blob
  engine.on('progress', progress)
  try {
    const data = await fetchFile(file)
    signal.throwIfAborted()
    await engine.writeFile(input, data)
    const code = await engine.exec(['-i', input, '-map', '0:v:0', '-map', '0:a?', '-c:a', 'aac', '-b:a', '128k',
      '-vf', scale, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', String(crf), '-pix_fmt', 'yuv420p',
      '-threads', '1', '-movflags', '+faststart', output])
    if (code !== 0) throw new Error()
    const bytes = await engine.readFile(output)
    if (typeof bytes === 'string' || !bytes.length) throw new Error()
    blob = new Blob([new Uint8Array(bytes).buffer], { type: 'video/mp4' })
  } catch {
    signal.throwIfAborted()
    throw new Error('영상을 변환할 수 없습니다. 파일을 확인하거나 낮은 해상도로 다시 시도해 주세요.')
  } finally {
    engine.off('progress', progress)
    if (engine.loaded) await Promise.allSettled([engine.deleteFile(input), engine.deleteFile(output)])
  }
  signal.throwIfAborted()
  const name = filename(file.name, '-web', 'mp4')
  try { return { blob, name, poster: await extractPoster(blob, signal) } }
  catch { signal.throwIfAborted(); return { blob, name, posterFailed: true } }
}
