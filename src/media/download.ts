import type { Result } from './types'

export function downloadURL(url: string, name: string) {
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
}

export async function downloadZip(results: Result[]) {
  const { default: JSZip } = await import('jszip')
  const archive = new JSZip()
  const used = new Set<string>()
  for (const result of results) {
    const safe = result.name.replace(/[\\/]/g, '_')
    const dot = safe.lastIndexOf('.')
    let name = safe
    let serial = 2
    while (used.has(name.normalize('NFC').toLowerCase())) {
      name = safe.slice(0, dot) + ' (' + serial++ + ')' + safe.slice(dot)
    }
    used.add(name.normalize('NFC').toLowerCase())
    archive.file(name, result.blob)
  }
  const blob = await archive.generateAsync({ type: 'blob', compression: 'STORE' })
  const url = URL.createObjectURL(blob)
  try { downloadURL(url, '웹미디어핏-최적화.zip') }
  finally { window.setTimeout(() => URL.revokeObjectURL(url), 1500) }
}
