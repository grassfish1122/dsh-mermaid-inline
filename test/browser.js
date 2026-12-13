import { enqueue, png } from '../src/render.js'

const cases = {
  flow: `flowchart LR
    A[提交代码] --> B{测试通过？}
    B -->|是| C[发布版本]
    B -->|否| D[修复问题]
    D --> A`,
  sequence: 'sequenceDiagram\nAlice->>Bob: Hello',
  class: 'classDiagram\nAnimal <|-- Duck',
  er: 'erDiagram\nCUSTOMER ||--o{ ORDER : places',
  gantt: 'gantt\ndateFormat YYYY-MM-DD\nDesign :a1, 2026-01-01, 3d',
  invalid: 'flowchart TD\nA --> [',
  config: '%%{init: {"securityLevel":"loose"}}%%\nflowchart LR\nA-->B',
}

// Run this entry in an empty Chromium test tab; no DSH session or host DOM needed.
export async function check() {
  const results = {}
  for (const [name, code] of Object.entries(cases)) {
    const data = await enqueue(document.body, code, name !== 'flow', new AbortController().signal)
    if (!data.svg) {
      results[name] = data
      if (['timeout', 'engine'].includes(data.error)) break
      continue
    }
    const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(data.svg)
    try {
      const blob = await png({ ...data, url })
      results[name] = { width: data.width, height: data.height, png: blob.size, foreignObject: data.svg.includes('<foreignObject') }
    } catch (error) { results[name] = String(error) }
  }
  return { results, frames: document.querySelectorAll('iframe').length }
}
