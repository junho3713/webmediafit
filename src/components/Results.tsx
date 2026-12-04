import { useEffect, useState } from 'react'
import { Archive, ArrowDownRight, ArrowRight, CheckCheck, Download, FileStack, FileVideo, HardDrive, ImageDown, Inbox, List, Play, RotateCcw, Trash2, X } from 'lucide-react'
import { bytes, filename, percentChange, type MediaItem, type Mode, type Result } from '../media/types'
import { downloadURL, downloadZip } from '../media/download'
import { Dialog } from './Dialog'

function deltaText(change: number) { return (change > 0 ? '+' : '') + change + '%' }
export function Summary({ items }: { items: MediaItem[] }) {
  const done = items.filter(row => row.result)
  const total = items.reduce((sum, row) => sum + row.file.size, 0)
  const before = done.reduce((sum, row) => sum + row.file.size, 0)
  const after = done.reduce((sum, row) => sum + row.result!.blob.size, 0)
  const saved = before - after
  return <section className="panel summary" aria-label="용량 요약">
    <div><span><HardDrive/>원본 용량</span><strong>{bytes(total)}</strong></div>
    <div><span><Archive/>최적화 후</span><strong>{done.length ? bytes(after) : '0 B'}</strong></div>
    <div className={saved >= 0 ? 'positive' : ''}><span><ArrowDownRight/>{saved < 0 ? '늘어난 용량' : '절감 용량'}</span><strong>{bytes(saved)} <small>{deltaText(percentChange(before, after))}</small></strong></div>
  </section>
}
export function Progress({ batch }: { batch: { start: number; count: number; percent: number; engine?: number } }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(timer) }, [])
  const loading = batch.engine !== undefined && batch.engine < 100
  const percent = loading ? batch.engine! : batch.percent
  return <div className="progress-box"><div><strong>{loading ? '동영상 엔진 준비 중' : `파일 ${batch.count}개 최적화 중`}</strong><span>{Math.max(0, Math.floor((now - batch.start) / 1000))}초 경과 · {percent}%</span></div><progress value={percent} max="100" aria-label={loading ? '엔진 준비 진행률' : '전체 변환 진행률'}/></div>
}
function Preview({ row, mode, close }: { row: MediaItem; mode: Mode; close: () => void }) {
  const [original, setOriginal] = useState(false)
  const result = row.result!
  return <Dialog title={mode === 'image' ? '이미지 비교' : '동영상 비교'} close={close} className="preview-dialog">
    <p className="preview-name">{row.file.name}</p>
    <div className="preview-controls"><div className="segments"><button aria-pressed={original} onClick={() => setOriginal(true)}>원본</button><button aria-pressed={!original} onClick={() => setOriginal(false)}>최적화 후</button></div><strong>{bytes(original ? row.file.size : result.blob.size)}</strong></div>
    <div className="preview-stage">{mode === 'image' ? <img src={original ? row.sourceURL : result.url} alt={original ? '원본 이미지' : '최적화된 이미지'}/> : <video key={String(original)} src={original ? row.sourceURL : result.url} poster={original ? undefined : result.posterURL} controls playsInline/>}</div>
    <div className="preview-foot"><button className="button primary" onClick={() => downloadURL(result.url, result.name)}><Download/>결과 다운로드</button>{result.posterURL && <button className="button secondary" onClick={() => downloadURL(result.posterURL!, filename(result.name, '-poster', 'webp'))}><ImageDown/>포스터 저장</button>}</div>
  </Dialog>
}
type Props = { items: MediaItem[]; mode: Mode; busy: boolean; clear: () => void; remove: (row: MediaItem) => void; retry: (id: string) => void; onError: (msg: string) => void }
const statuses = { pending: '대기 중', working: '변환 중', done: '완료', failed: '변환 실패', cancelled: '취소됨' }
export function FileList({ items, mode, busy, clear, remove, retry, onError }: Props) {
  const [preview, setPreview] = useState<string | null>(null)
  const [zipping, setZipping] = useState(false)
  const selected = items.find(row => row.id === preview && row.result)
  const done = items.map(row => row.result).filter((result): result is Result => !!result)
  async function zip() {
    setZipping(true)
    try { await downloadZip(done) }
    catch { onError('ZIP 파일을 만들 수 없습니다. 개별 다운로드를 이용해 주세요.') }
    finally { setZipping(false) }
  }
  return <section className="panel file-list">
    <div className="list-heading"><h2><List/>파일 목록 <span className="count">{items.length}</span></h2>
      <div className="list-actions"><button className="clear-btn" onClick={clear} disabled={!items.length || busy || zipping}><Trash2 size={14}/>전체 비우기</button>
      {mode === 'image' && <button className="button secondary zip" onClick={zip} disabled={!done.length || busy || zipping}><Download/>{zipping ? 'ZIP 준비 중…' : '전체 ZIP 다운로드'}</button>}</div>
    </div>
    {!items.length ? <div className="empty-list"><span><Inbox size={27} strokeWidth={1.5}/></span><div><strong>아직 추가된 파일이 없어요</strong><p>파일을 추가하면 이곳에서 작업 상태와 결과를 확인할 수 있어요.</p></div></div> :
    <ul className="rows">{items.map(row => {
      const result = row.result
      const change = result ? percentChange(row.file.size, result.blob.size) : 0
      return <li key={row.id}>
        <button className="thumbnail" disabled={!result || busy} aria-label={row.file.name + ' 전후 비교'} onClick={() => setPreview(row.id)}>{mode === 'image' ? <img loading="lazy" src={row.sourceURL} alt=""/> : result?.posterURL ? <img src={result.posterURL} alt=""/> : <FileVideo size={22}/>}</button>
        <div className="row-info"><button className="row-name" disabled={!result || busy} onClick={() => setPreview(row.id)}>{row.file.name}</button>
          <div className="row-meta"><span>{bytes(row.file.size)}</span>{result && <><ArrowRight size={12}/><b>{bytes(result.blob.size)}</b><span className={'delta' + (change > 0 ? ' increase' : '')}>{deltaText(change)}</span></>}
          <span className={'status ' + row.status}>{row.status === 'done' && <CheckCheck size={13}/>} {statuses[row.status]}{row.status === 'working' ? ' ' + row.progress + '%' : ''}</span></div>
          {row.message && <small className="error-text">{row.message}</small>}{result?.posterFailed && <small className="error-text">이 브라우저에서 포스터를 추출하지 못했습니다. MP4는 저장할 수 있습니다.</small>}
        </div>
        <div className="row-actions">{(row.status === 'failed' || row.status === 'cancelled') && <button className="icon-button" aria-label={row.file.name + ' 다시 시도'} title="다시 시도" disabled={busy} onClick={() => retry(row.id)}><RotateCcw size={17}/></button>}
        {result && <><button className="icon-button" title="전후 비교" aria-label={row.file.name + ' 미리보기'} onClick={() => setPreview(row.id)} disabled={busy}>{mode === 'image' ? <FileStack size={17}/> : <Play size={17}/>}</button>
        <button className="icon-button" title="결과 다운로드" aria-label={result.name + ' 다운로드'} onClick={() => downloadURL(result.url, result.name)}><Download size={17}/></button>
        {result.posterURL && <button className="icon-button" title="WebP 포스터 다운로드" aria-label="WebP 포스터 다운로드" onClick={() => downloadURL(result.posterURL!, filename(result.name, '-poster', 'webp'))}><ImageDown size={17}/></button>}</>}
        <button className="icon-button" disabled={busy || zipping} title="목록에서 삭제" aria-label={row.file.name + ' 삭제'} onClick={() => remove(row)}><X size={16}/></button></div>
      </li>})}</ul>}
    {selected && <Preview key={selected.id} row={selected} mode={mode} close={() => setPreview(null)}/>}
  </section>
}
