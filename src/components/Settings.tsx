import { useId, type CSSProperties, type ReactNode } from 'react'
import { Check, ChevronDown, RotateCcw, SlidersHorizontal, Zap, LoaderCircle, Square } from 'lucide-react'
import { initialImage, initialVideo, type ImageSettings, type Mode, type VideoSettings } from '../media/types'
type Props = {
  mode: Mode; image: ImageSettings; video: VideoSettings
  setImage: (value: ImageSettings) => void; setVideo: (value: VideoSettings) => void
  busy: boolean; start: () => void; cancel: () => void; repeat: boolean; invalid: boolean
}
function Select({ label, value, change, children }: { label: string; value: string; change: (value: string) => void; children: ReactNode }) {
  return <label className="setting"><span>{label}</span><span className="select-shell"><select value={value} onChange={e => change(e.target.value)}>{children}</select><ChevronDown size={15}/></span></label>
}
export function Settings({ mode, image, video, setImage, setVideo, busy, start, cancel, repeat, invalid }: Props) {
  const qualityId = useId()
  const img = <K extends keyof ImageSettings>(key: K, value: ImageSettings[K]) => setImage({ ...image, [key]: value })
  const vid = <K extends keyof VideoSettings>(key: K, value: VideoSettings[K]) => setVideo({ ...video, [key]: value })
  return <aside className="panel settings">
    <div className="panel-title"><h2><SlidersHorizontal/>최적화 설정</h2><button className="icon-button reset" disabled={busy} title="설정 초기화" aria-label="설정 초기화" onClick={() => mode === 'image' ? setImage({ ...initialImage }) : setVideo({ ...initialVideo })}><RotateCcw size={16}/></button></div>
    <fieldset disabled={busy} className="settings-body">
      {mode === 'image' ? <>
        <div className="setting"><span id={qualityId + 'formats'}>출력 형식</span><div className="segments" role="group" aria-labelledby={qualityId + 'formats'}>
          {(['jpeg','png','webp'] as const).map(format => <button type="button" key={format} aria-pressed={image.format === format} onClick={() => img('format', format)}>{format === image.format && format !== 'webp' && <Check size={14}/>} {format === 'webp' ? <>WebP <small className="recommended">추천</small></> : format.toUpperCase()}</button>)}
        </div></div>
        <div className="setting quality">
          <div className="field-line"><label htmlFor={qualityId}>이미지 품질</label><output htmlFor={qualityId}>{image.format === 'png' ? '무손실' : image.quality + '%'}</output></div>
          <input id={qualityId} type="range" min="10" max="100" value={image.quality} disabled={image.format === 'png'} aria-valuetext={image.quality + '%'} style={{ '--fill': (image.quality - 10) / 90 * 100 + '%' } as CSSProperties} onChange={e => img('quality', Number(e.target.value))}/>
          <div className="range-ends"><span>{image.format === 'png' ? 'PNG는 무손실로 저장됩니다.' : '작은 용량'}</span>{image.format !== 'png' && <span>높은 품질</span>}</div>
        </div>
        <Select label="최대 가로폭" value={image.width} change={v => img('width', v)}><option value="original">원본 유지</option><option value="1920">히어로 배너 (1920px)</option><option value="1200">본문용 (1200px)</option><option value="600">썸네일 (600px)</option><option value="custom">직접 입력</option></Select>
        {image.width === 'custom' && <label className="setting"><span>가로폭 (px)</span><input className="number-input" type="number" min="1" step="1" value={image.customWidth} aria-invalid={invalid} onChange={e => img('customWidth', e.target.value)}/>{invalid && <small className="error-text">1 이상의 정수를 입력해 주세요.</small>}</label>}
        <Select label="파일명 접미사" value={image.suffix} change={v => img('suffix', v as ImageSettings['suffix'])}><option value="">없음</option><option value="-min">-min</option><option value="-web">-web</option></Select>
      </> : <>
        <Select label="동영상 프리셋" value={video.preset} change={v => vid('preset', v as VideoSettings['preset'])}><option value="demo">일반 웹 데모/소개용 (기본)</option><option value="hero">히어로 배경용 (추천)</option><option value="mobile">초경량 모바일용</option><option value="custom">직접 설정</option></Select>
        {video.preset === 'custom' && <>
          <Select label="최대 해상도" value={video.resolution} change={v => vid('resolution', v as VideoSettings['resolution'])}><option value="original">원본 유지</option>{[1080,720,480].map(h => <option key={h} value={h}>{h}p</option>)}</Select>
          <Select label="동영상 품질" value={String(video.crf)} change={v => vid('crf', Number(v))}><option value="23">높음 (CRF 23)</option><option value="28">보통 (CRF 28)</option><option value="32">초경량 (CRF 32)</option></Select>
        </>}
        <dl className="preset-values">
          {video.preset !== 'custom' && <>
            <div><dt>최대 해상도</dt><dd>{video.preset === 'hero' ? '1080p' : video.preset === 'demo' ? '720p' : '480p'}</dd></div>
            <div><dt>영상 품질</dt><dd>CRF {video.preset === 'hero' ? 28 : video.preset === 'demo' ? 26 : 30}</dd></div>
          </>}
          <div><dt>오디오</dt><dd>유지 · AAC 128 kbps</dd></div>
          <div><dt>출력 형식</dt><dd>MP4 · H.264</dd></div>
        </dl>
        <p className="engine-note">첫 변환 시 동영상 엔진을 불러옵니다. 파일은 이 브라우저에서 처리됩니다.</p>
      </>}
    </fieldset>
    <div className="start-wrap">{busy ? <button onClick={cancel} className="button cancel"><Square/>작업 취소<LoaderCircle className="spin"/></button> : <button className="button primary start" disabled={invalid} onClick={start}><Zap size={17}/>{repeat ? '다시 최적화' : '최적화 시작'}</button>}</div>
  </aside>
}
