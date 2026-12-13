export function validate(code) {
  if (code.length > 50000) return 'size'
  // Do not allow a message to change the renderer's security or theme settings.
  if (/^\s*---\s*$/m.test(code) || /%%\s*\{|@import|url\s*\(\s*[^#\s]|<\s*(?:img|script|iframe|style|image)\b|\bimg\s*:/i.test(code)) return 'unsafe'
  return null
}

export function frameDocument() {
  const nonce = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('')
  const policy = `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'`
  return `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policy}"><main></main><script nonce="${nonce}">${FRAME_SCRIPT}</script>`
}

export function render(container, code, dark, signal) {
  return new Promise(resolve => {
    const error = validate(code)
    if (error || signal.aborted) return resolve({ error: error || 'cancel' })
    const frame = document.createElement('iframe')
    frame.setAttribute('sandbox', 'allow-scripts')
    frame.setAttribute('aria-hidden', 'true')
    frame.tabIndex = -1
    frame.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;width:1200px;height:800px;border:none;left:0;top:0'
    const { port1, port2 } = new MessageChannel()
    const abort = () => finish({ error: 'cancel' })
    const timer = setTimeout(() => finish({ error: 'timeout' }), 20000)
    function finish(result) {
      clearTimeout(timer)
      signal.removeEventListener('abort', abort)
      port1.close()
      frame.remove()
      resolve(result)
    }
    signal.addEventListener('abort', abort)
    port1.onmessage = ({ data }) => finish(data)
    frame.onerror = () => finish({ error: 'engine' })
    frame.onload = () => {
      if (frame.contentWindow) frame.contentWindow.postMessage({ payload: ENGINE_GZIP, code, dark }, '*', [port2])
    }
    frame.srcdoc = frameDocument()
    container.append(frame)
  })
}

// Serializing work bounds memory use when a long transcript opens at once.
let pending = Promise.resolve()
export function enqueue(...args) {
  const job = pending.then(() => render(...args))
  pending = job.catch(() => {})
  return job
}

export function pngSize(width, height) {
  const scale = Math.min(2, 8192 / Math.max(width, height), Math.sqrt(16_000_000 / (width * height)))
  return [width, height].map(value => Math.max(1, Math.floor(value * scale)))
}

export async function png({ url, width, height }) {
  const image = new Image()
  image.src = url
  await image.decode()
  const canvas = document.createElement('canvas')
  ;[canvas.width, canvas.height] = pngSize(width, height)
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG')), 'image/png'))
}

export function download(blob, format) {
  const a = document.createElement('a')
  a.download = `mermaid-${Date.now()}.${format}`
  a.href = URL.createObjectURL(blob)
  try { a.click() } finally { setTimeout(() => URL.revokeObjectURL(a.href), 30000) }
}
