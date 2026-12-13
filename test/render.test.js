import test from 'node:test'
import assert from 'node:assert/strict'
import { validate, pngSize } from '../src/render.js'

test('preserve plain Mermaid source, reject oversized input', () => {
  assert.equal(validate('flowchart TD\nA[提交代码] --> B{测试通过？}'), null)
  assert.equal(validate('a'.repeat(50001)), 'size')
})

test('block embedded config and external images', () => {
  for (const input of ['\n---\nconfig: {}\n---', '%%{init: {}}%%', '<img src="x">', 'url(https://example.org)']) {
    assert.equal(validate(input), 'unsafe')
  }
})

test('keep PNG exports within canvas budgets', () => {
  assert.deepEqual(pngSize(360, 842), [720, 1684])
  assert.deepEqual(pngSize(10000, 10000), [4000, 4000])
  assert.deepEqual(pngSize(100000, 1), [8192, 1])
})
