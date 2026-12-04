import { useRef, useState, type KeyboardEvent } from 'react'
import { BookOpen, CircleHelp, Clapperboard, Image as ImageIcon, Infinity as InfinityIcon, Layers3, LockKeyhole, ShieldCheck } from 'lucide-react'
import { Workspace } from './components/Workspace'
import { Dialog } from './components/Dialog'
import type { Mode } from './media/types'
const tabs = [{ id: 'image', label: '이미지 일괄 최적화', icon: ImageIcon }, { id: 'video', label: '웹 동영상 경량화', icon: Clapperboard }] as const

export default function App() {
  const [mode, setMode] = useState<Mode>('image')
  const [guide, setGuide] = useState(false)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  function navigate(e: KeyboardEvent) {
    if (!['ArrowRight','ArrowLeft','Home','End'].includes(e.key)) return
    e.preventDefault()
    const i = e.key === 'Home' ? 0 : e.key === 'End' ? 1 : mode === 'image' ? 1 : 0
    setMode(tabs[i].id)
    tabRefs.current[i]?.focus()
  }
  return <>
    <a className="skip" href="#main">작업 영역으로 이동</a>
    <header className="site-header"><div className="container header-inner"><div className="brand"><span className="brand-mark"><Layers3 aria-hidden="true" strokeWidth={2.3}/></span>웹미디어핏</div>
      <div className="trust"><span className="local-badge"><ShieldCheck size={15}/>100% 브라우저 내 처리</span><span><LockKeyhole size={14}/>서버 전송 없음</span><i/><span><InfinityIcon size={17}/>무료 · 무제한</span></div></div></header>
    <main id="main" className="container" tabIndex={-1}>
      <div className="page-heading"><div><h1>미디어 최적화</h1><p>이미지와 동영상을 내 브라우저에서 가볍게, 웹에 딱 맞게.</p></div>
      <button className="guide-btn" onClick={() => setGuide(true)}><CircleHelp size={16}/>사용 안내</button></div>
      <div className="tabs" role="tablist" aria-label="미디어 유형" onKeyDown={navigate}>{tabs.map(({ id, label, icon: Icon }, i) =>
        <button key={id} ref={el => { tabRefs.current[i] = el }} role="tab" id={'tab-' + id} aria-controls={'panel-' + id} aria-selected={mode === id} tabIndex={mode === id ? 0 : -1} onClick={() => setMode(id)}><Icon size={18}/>{label}</button>)}</div>
      <Workspace mode="image" active={mode === 'image'}/><Workspace mode="video" active={mode === 'video'}/>
    </main>
    <footer className="container footer"><span><Layers3 size={15}/>웹미디어핏</span><span><LockKeyhole size={13}/>파일은 이 기기에만 머물러요.</span></footer>
    {guide && <Dialog title="사용 안내" close={() => setGuide(false)}>
      <div className="guide-body"><BookOpen size={26}/><ol><li><strong>파일 추가</strong><p>이미지나 동영상 탭을 선택하고 파일 또는 폴더를 끌어다 놓으세요. 파일을 더 추가해도 기존 목록은 유지됩니다.</p></li>
      <li><strong>설정하고 최적화</strong><p>이미지는 JPEG 품질 80%로 시작합니다. 투명 배경이 필요하면 PNG나 WebP를 선택하세요. 동영상은 일반 웹 데모/소개용이 기본입니다.</p></li>
      <li><strong>비교하고 저장</strong><p>완료된 파일을 눌러 전후 결과를 확인하세요. 이미지는 ZIP으로, 동영상은 MP4와 첫 프레임 포스터로 저장할 수 있습니다.</p></li></ol>
      <p className="guide-privacy"><ShieldCheck size={18}/>원본 파일은 기기에서만 읽습니다. 새로고침하면 작업 목록과 결과가 사라지므로 먼저 다운로드해 주세요.</p></div>
    </Dialog>}
  </>
}
