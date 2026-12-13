// Executed only inside an opaque-origin, network-disabled rendering frame.
// The diagram itself is never interpolated into a script or HTML document.
const nonce = document.currentScript.nonce
window.addEventListener('message', async event => {
  const port = event.ports[0]
  if (event.source !== parent || !port) return
  const { payload, dark, code } = event.data
  try {
    const bytes = Uint8Array.from(atob(payload), c => c.charCodeAt(0))
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
    const script = document.createElement('script')
    script.nonce = nonce
    script.textContent = await new Response(stream).text()
    document.head.append(script)
    const engine = globalThis.mermaid
    engine.initialize({
      startOnLoad: false, securityLevel: 'strict', suppressErrorRendering: true,
      theme: dark ? 'dark' : 'default', htmlLabels: false,
      fontFamily: 'system-ui, sans-serif', flowchart: { htmlLabels: false },
      maxTextSize: 50000, maxEdges: 500,
    })
    const { svg } = await engine.render('diagram', code, document.querySelector('main'))
    if (svg.length > 4_000_000) return port.postMessage({ error: 'size' })
    const doc = new DOMParser().parseFromString(svg, 'image/svg+xml')
    const root = doc.documentElement
    if (root.localName !== 'svg') throw new Error('Invalid SVG')
    // Keep downloads inert even if the SVG is opened outside the chat viewer.
    for (const node of doc.querySelectorAll('script, iframe, object, embed, image, audio, video, animate, animateMotion, animateTransform, set, link, meta, base')) node.remove()
    for (const el of doc.querySelectorAll('*')) {
      for (const attr of Array.from(el.attributes)) {
        if (/^on|^(src|srcset|action|formaction|target)$/i.test(attr.localName) ||
            (attr.localName === 'href' && !attr.value.startsWith('#'))) el.removeAttributeNode(attr)
      }
    }
    const { width, height } = root.viewBox.baseVal
    if (!(width > 0 && height > 0 && width <= 100000 && height <= 100000)) return port.postMessage({ error: 'size' })
    root.style.removeProperty('max-width')
    root.style.backgroundColor = dark ? '#202124' : '#ffffff'
    root.setAttribute('width', Math.ceil(width))
    root.setAttribute('height', Math.ceil(height))
    port.postMessage({ svg: new XMLSerializer().serializeToString(root), width, height })
  } catch (err) {
    port.postMessage(globalThis.mermaid
      ? { error: 'error', detail: String(err.message || err).slice(0, 260) }
      : { error: 'engine' })
  } finally { port.close() }
}, { once: true })
