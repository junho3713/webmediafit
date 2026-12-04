import { useRef, useState } from 'react'
import { AlertCircle, X } from 'lucide-react'
import { useMediaQueue } from '../hooks/useMediaQueue'
import { initialImage, initialVideo, type Mode } from '../media/types'
import { Dropzone } from './Dropzone'
import { Settings } from './Settings'
import { FileList, Progress, Summary } from './Results'

export function Workspace({ mode, active }: { mode: Mode; active: boolean }) {
  const [image, setImage] = useState(initialImage)
  const [video, setVideo] = useState(initialVideo)
  const fileInput = useRef<HTMLInputElement>(null)
  const queue = useMediaQueue(mode)
  const { items, batch, notice } = queue
  const key = JSON.stringify(mode === 'image' ? image : video)
  const invalid = mode === 'image' && image.width === 'custom' && (!Number.isSafeInteger(Number(image.customWidth)) || Number(image.customWidth) < 1)
  function start(id?: string) {
    if (invalid) { queue.setNotice('최대 가로폭을 1 이상의 정수로 입력해 주세요.'); return }
    if (!items.length) { fileInput.current?.click(); return }
    void queue.start(image, video, id)
  }
  return <div hidden={!active} role="tabpanel" aria-labelledby={'tab-' + mode} id={'panel-' + mode} tabIndex={0}>
    <div className="work-grid">
      <div className="input-column"><Dropzone mode={mode} add={queue.add} onError={queue.setNotice} fileInput={fileInput}/><Summary items={items}/></div>
      <Settings mode={mode} image={image} video={video} setImage={setImage} setVideo={setVideo} busy={!!batch} invalid={invalid} start={() => start()} cancel={queue.cancel} repeat={items.length > 0 && items.every(row => row.status === 'done' && row.result?.settingsKey === key)}/>
    </div>
    {mode === 'video' && items.some(row => row.file.size > 200 * 1024 ** 2) && <div className="notice warning" role="status"><AlertCircle size={17}/>브라우저 메모리 특성상 대용량 영상은 시간이 오래 걸리거나 실패할 수 있습니다.</div>}
    {notice && <div className="notice" role="status"><AlertCircle size={17}/><span>{notice}</span><button className="icon-button" onClick={() => queue.setNotice('')} aria-label="안내 닫기"><X size={15}/></button></div>}
    {batch && <Progress batch={batch}/>}
    <FileList items={items} mode={mode} busy={!!batch} clear={queue.clear} remove={queue.remove} retry={start} onError={queue.setNotice}/>
    <p className="sr-only" role="status">{items.length}개 중 {items.filter(row => row.status === 'done').length}개 완료, {items.filter(row => row.status === 'failed').length}개 실패</p>
  </div>
}
