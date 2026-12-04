import { mkdir, copyFile, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const root = fileURLToPath(new URL('../', import.meta.url))
const engine = join(root, 'node_modules/@ffmpeg/core/dist/esm')
const target = join(root, 'public/engine')
await mkdir(target, { recursive: true })
const licenses = join(root, 'public/licenses')
await mkdir(licenses, { recursive: true })
await copyFile(join(root, 'node_modules/pretendard/dist/LICENSE.txt'), join(licenses, 'Pretendard.txt'))
await copyFile(join(engine, 'ffmpeg-core.js'), join(target, 'ffmpeg-core.js'))
// Keep every static asset below common hosting limits. Byte order is recorded in the manifest.
const wasm = await readFile(join(engine, 'ffmpeg-core.wasm'))
const step = 8 * 1024 * 1024
const parts = []
for (let start = 0; start < wasm.length; start += step) {
  const name = `core-0.12.10-${parts.length}.bin`
  await writeFile(join(target, name), wasm.subarray(start, start + step))
  parts.push(name)
}
await writeFile(join(target, 'manifest.json'), JSON.stringify({ size: wasm.length, parts }))
console.log(`단일 스레드 동영상 엔진 준비 완료 (${parts.length}개 파일)`)
