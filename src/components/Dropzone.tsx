import { useRef, useState, type DragEvent, type RefObject } from 'react'
import { Upload, FolderOpen, Film, Image as ImageIcon, MousePointer2, Play } from 'lucide-react'
import type { Mode } from '../media/types'

async function readEntry(entry: FileSystemEntry): Promise<File[]> {
  if (entry.isFile) return [await new Promise<File>((resolve, reject) => (entry as FileSystemFileEntry).file(resolve, reject))]
  const reader = (entry as FileSystemDirectoryEntry).createReader()
  const files: File[] = []
  while (true) {
    const entries = await new Promise<FileSystemEntry[]>((resolve, reject) => reader.readEntries(resolve, reject))
    if (!entries.length) break
    for (const child of entries) files.push(...await readEntry(child))
  }
  return files
}
function FileArt({ video }: { video: boolean }) {
  return <div className="file-art" aria-hidden="true">
    <div className="back-sheet"><span className="back-icon">{video ? <Film size={17}/> : <ImageIcon size={17}/>}</span><i/><i/></div>
    <div className="photo-sheet"><div className="landscape"><i className="sun"/><i className="ridge far"/><i className="ridge near"/>{video && <Play className="play-art" size={21}/>}</div><span>{video ? 'MP4' : 'WEBP'}</span><i className="sheet-line"/></div>
    <MousePointer2 className="cursor-art" size={31} strokeWidth={1.7}/>
  </div>
}
type Props = { mode: Mode; add: (files: File[]) => void; fileInput: RefObject<HTMLInputElement | null>; onError: (message: string) => void }
export function Dropzone({ mode, add, fileInput, onError }: Props) {
  const folder = useRef<HTMLInputElement>(null)
  const depth = useRef(0)
  const [over, setOver] = useState(false)
  const video = mode === 'video'
  async function drop(event: DragEvent) {
    event.preventDefault()
    depth.current = 0
    setOver(false)
    const items = Array.from(event.dataTransfer.items).filter(item => item.kind === 'file')
    const entries = items.map(item => item.webkitGetAsEntry?.())
    const files = Array.from(event.dataTransfer.files)
    try {
      if (entries.length && entries.every((entry): entry is FileSystemEntry => !!entry)) add((await Promise.all(entries.map(readEntry))).flat())
      else add(files)
    } catch { onError('폴더를 읽을 수 없습니다. 파일 선택 버튼으로 다시 추가해 주세요.') }
  }
  return <section aria-label="파일 추가" className={'dropzone' + (over ? ' drag-over' : '')}
    onDragEnter={e => { e.preventDefault(); depth.current++; setOver(true) }}
    onDragLeave={() => { if (--depth.current <= 0) setOver(false) }}
    onDragOver={e => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy' }} onDrop={drop}>
    <FileArt video={video}/>
    <h2>{over ? '여기에 놓아 파일을 추가하세요' : (video ? '동영상을 여기로 끌어다 놓으세요' : '이미지를 여기로 끌어다 놓으세요')}</h2>
    <p>{video ? 'MP4, MOV, WebM 파일을 차례로 변환할 수 있어요.' : 'JPG, PNG, WebP, AVIF 등 여러 장을 한 번에 추가할 수 있어요.'}</p>
    <div className="drop-actions flex items-center justify-center gap-2">
      <button className="button primary" onClick={() => fileInput.current?.click()}><Upload/>파일 선택</button>
      <button className="button secondary" onClick={() => folder.current?.click()}><FolderOpen/>폴더 선택</button>
    </div>
    <input ref={fileInput} data-testid={mode + '-files'} type="file" hidden multiple accept={video ? '.mp4,.mov,.webm' : '.jpg,.jpeg,.png,.webp,.avif,.gif,.bmp'} onChange={e => { add(Array.from(e.target.files || [])); e.target.value = '' }}/>
    <input ref={el => { folder.current = el; el?.setAttribute('webkitdirectory', '') }} data-testid={mode + '-folder'} type="file" hidden multiple onChange={e => { add(Array.from(e.target.files || [])); e.target.value = '' }}/>
  </section>
}
