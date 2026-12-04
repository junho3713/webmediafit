export type Mode = 'image' | 'video'
export type ImageSettings = {
  format: 'webp' | 'jpeg' | 'png'
  quality: number
  width: string
  customWidth: string
  suffix: '' | '-min' | '-web'
}
export type VideoSettings = {
  preset: 'hero' | 'demo' | 'mobile' | 'custom'
  resolution: 'original' | '1080' | '720' | '480'
  crf: number
}
export const initialImage: ImageSettings = { format: 'jpeg', quality: 80, width: 'original', customWidth: '1200', suffix: '-min' }
export const initialVideo: VideoSettings = { preset: 'demo', resolution: '1080', crf: 28 }
export type Product = { blob: Blob; name: string; poster?: Blob; posterFailed?: boolean }
export type Result = Product & { url: string; posterURL?: string; settingsKey: string }
export interface MediaItem {
  id: string
  file: File
  sourceURL: string
  status: 'pending' | 'working' | 'done' | 'failed' | 'cancelled'
  progress: number
  message?: string
  result?: Result
}
export function bytes(size: number) {
  const units = ['B', 'KB', 'MB', 'GB']
  const value = Math.abs(size)
  const index = Math.max(0, Math.min(3, Math.floor(Math.log(value || 1) / Math.log(1024))))
  return `${Number((value / 1024 ** index).toFixed(index > 0 ? 1 : 0)).toLocaleString('ko-KR')} ${units[index]}`
}
export function filename(name: string, suffix: string, extension: string) {
  return (name.replace(/\.[^.]+$/, '') || '파일') + suffix + '.' + extension
}
export function percentChange(before: number, after: number) {
  return before ? Math.round((after - before) / before * 100) : 0
}
export function accepted(file: File, mode: Mode) {
  return mode === 'image' ? /\.(jpe?g|png|webp|avif|bmp|gif)$/i.test(file.name) || /^image\/(jpeg|png|webp|avif|bmp|gif)$/.test(file.type)
    : /\.(mp4|mov|webm)$/i.test(file.name) || /^(video\/(mp4|quicktime|webm))$/.test(file.type)
}
