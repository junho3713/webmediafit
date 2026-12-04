import { filename, type ImageSettings, type Product } from './types'

export function canvasBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob(blob => {
    if (blob?.type === type) resolve(blob)
    else reject(new Error('이 브라우저에서 선택한 형식으로 저장할 수 없습니다. 다른 형식을 선택해 주세요.'))
  }, type, quality))
}

export async function optimizeImage(file: File, settings: ImageSettings): Promise<Product> {
  let bitmap: ImageBitmap
  try { bitmap = await createImageBitmap(file) }
  catch { throw new Error('이미지를 열 수 없습니다. 파일 형식과 손상 여부를 확인해 주세요.') }
  const canvas = document.createElement('canvas')
  try {
    const limit = settings.width === 'original' ? bitmap.width : Number(settings.width === 'custom' ? settings.customWidth : settings.width)
    if (!Number.isInteger(limit) || limit < 1) throw new Error('최대 가로폭을 1 이상의 정수로 입력해 주세요.')
    canvas.width = Math.min(bitmap.width, limit)
    canvas.height = Math.max(1, Math.round(bitmap.height * canvas.width / bitmap.width))
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('이미지 작업 공간을 만들 수 없습니다. 브라우저 메모리를 확인해 주세요.')
    if (settings.format === 'jpeg') {
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
    }
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const blob = await canvasBlob(canvas, 'image/' + settings.format, settings.quality / 100)
    return { blob, name: filename(file.name, settings.suffix, settings.format === 'jpeg' ? 'jpg' : settings.format) }
  } finally {
    bitmap.close()
    canvas.width = canvas.height = 0
  }
}
