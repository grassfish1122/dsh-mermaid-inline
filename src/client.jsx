import { enqueue, download, png } from './render.js'
import css from './style.css'
import zh from '../locale/zh.json'
import en from '../locale/en.json'

const { useEffect, useRef, useState } = React
const ns = 'dsh-mermaid-inline'
const slot = 'conversation.chat.markdown.fence'
const icons = {
  copy: 'M9 8h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2ZM16 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v10a1 1 0 0 0 1 1',
  preview: 'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6',
  close: 'M5 5l14 14M5 19 19 5', in: 'M4 12h16M12 4v16', out: 'M4 12h16',
  save: 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
}

function Button({ label, icon, children, ...rest }) {
  return <button type="button" title={label} aria-label={label} {...rest}>
    {icon && <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={icons[icon]}/></svg>}
    {children}
  </button>
}

const initial = { scale: 1, x: 0, y: 0 }
function Preview({ t, image, close }) {
  const dialog = useRef(null), drag = useRef(null), stage = useRef(null)
  const [view, setView] = useState(initial)
  function zoom(factor) {
    setView(v => {
      const scale = Math.max(0.25, Math.min(12, v.scale * factor))
      return { scale, x: v.x * scale / v.scale, y: v.y * scale / v.scale }
    })
  }
  useEffect(() => {
    const modal = dialog.current, area = stage.current
    modal.showModal()
    const wheel = e => {
      if (!e.deltaY || e.ctrlKey || e.metaKey || e.altKey) return
      e.preventDefault()
      zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15)
    }
    area.addEventListener('wheel', wheel, { passive: false })
    return () => { area.removeEventListener('wheel', wheel); modal.close() }
  }, [])
  function onKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const move = { ArrowUp: [0, -40], ArrowDown: [0, 40], ArrowLeft: [-40, 0], ArrowRight: [40, 0] }[e.key]
    if (move) setView(v => ({ ...v, x: v.x + move[0], y: v.y + move[1] }))
    else if (e.key === '+' || e.key === '=') zoom(1.25)
    else if (e.key === '-') zoom(0.8)
    else if (e.key === '0') setView(initial)
    else return
    e.preventDefault()
    e.stopPropagation()
  }
  return <dialog ref={dialog} className="dmm-modal" aria-label={t('preview')} onCancel={close} onKeyDown={onKey}
    onClick={e => { if (e.target === dialog.current) close() }}>
    <div className="dmm-bar">
      <Button label={t('out')} icon="out" disabled={view.scale <= 0.25} onClick={() => zoom(0.8)}/>
      <span className="dmm-percent">{Math.round(view.scale * 100)}%</span>
      <Button label={t('in')} icon="in" disabled={view.scale >= 12} onClick={() => zoom(1.25)}/>
      <Button label={t('fit')} onClick={() => setView(initial)}>{t('fit')}</Button>
      <span className="dmm-space"/>
      <Button label={t('close')} icon="close" onClick={close}/>
    </div>
    <div className="dmm-stage" ref={stage} title={t('pan')}
      onPointerDown={e => {
        if (!e.isPrimary || e.button !== 0) return
        e.currentTarget.setPointerCapture(e.pointerId)
        drag.current = [e.clientX - view.x, e.clientY - view.y]
      }}
      onPointerMove={e => {
        if (!drag.current || !e.isPrimary) return
        const [x,y] = drag.current
        setView(v => ({ ...v, x: e.clientX - x, y: e.clientY - y }))
      }} onLostPointerCapture={() => { drag.current = null }}>
      <img draggable="false" alt={t('alt')} src={image.url} style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}/>
    </div>
  </dialog>
}

function Diagram({ code, dark, children, t }) {
  const host = useRef(null)
  const [result, setResult] = useState(null)
  const [source, setSource] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [notice, setNotice] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    enqueue(host.current, code, dark, controller.signal).then(data => {
      if (controller.signal.aborted) return
      if (data.error) return setResult(data)
      const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(data.svg)
      setResult({ ...data, url })
    }).catch(() => setResult({ error: 'engine' }))
    return () => controller.abort()
  }, [code, dark])
  useEffect(() => {
    if (!notice || notice === 'busy') return
    const timer = setTimeout(() => setNotice(''), 3500)
    return () => clearTimeout(timer)
  }, [notice])
  async function save(kind) {
    setNotice('busy')
    try {
      if (kind === 'copy') {
        if (!navigator.clipboard?.write || !window.ClipboardItem) throw new Error('Clipboard')
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': png(result) })])
        setNotice('copied')
      } else {
        download(kind === 'png' ? await png(result) : new Blob([result.svg], { type: 'image/svg+xml;charset=utf-8' }), kind)
        setNotice('')
      }
    } catch { setNotice(kind === 'copy' ? 'copyFailed' : 'exportFailed') }
  }
  return <div className="dmm">
    <style>{css}</style>
    <div className="dmm-engine" ref={host}/>
    {result?.error ? <>
      <div className="dmm-info" role="alert">{t(result.error)} {result.detail}</div>{children}
    </> : <>
      <div className="dmm-bar">
        <Button label={t('diagram')} aria-pressed={!source} onClick={() => setSource(false)}>{t('diagram')}</Button>
        <Button label={t('code')} aria-pressed={source} onClick={() => setSource(true)}>{t('code')}</Button>
        <span className="dmm-space"/>
        {!source && result && <>
          <Button label={t('copy')} icon="copy" disabled={notice === 'busy'} onClick={() => save('copy')}/>
          {['svg','png'].map(kind => <Button key={kind} label={t(kind)} icon="save" disabled={notice === 'busy'} onClick={() => save(kind)}>{kind.toUpperCase()}</Button>)}
          <Button label={t('preview')} icon="preview" onClick={() => setExpanded(true)}/>
        </>}
      </div>
      {notice && <div className="dmm-info" role="status">{t(notice)}</div>}
      {!source && !result && <div className="dmm-info" role="status">{t('loading')}</div>}
      {source || !result ? children : <button type="button" className="dmm-image" aria-label={t('preview')} title={t('preview')} onClick={() => setExpanded(true)}>
        <img alt={t('alt')} src={result.url} onError={() => setResult({ error: 'engine' })}/>
      </button>}
      {expanded && <Preview image={result} t={t} close={() => setExpanded(false)}/>}
    </>}
  </div>
}

function Fence({ useTheme, streaming, code, children, t }) {
  const dark = useTheme(snapshot => snapshot.active.colorScheme === 'dark')
  if (streaming || !code.trim()) return children
  return <Diagram key={`${dark}:${code}`} dark={dark} code={code} t={t}>{children}</Diagram>
}

export const inject = ['slots', 'locale']
export function apply(ctx) {
  ctx.effect(() => ctx.locale.register(ns, { zh: zh.ui, en: en.ui }))
  ctx.slots.inject(slot, () => {
    for (const key of ['mermaid', 'mmd']) {
      ctx.slots.register({ name: slot, key, id: `${ns}/${key}`, locale: ns }, Fence)
    }
  })
}
