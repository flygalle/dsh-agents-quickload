import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))
const source = fs.readFileSync(path.join(here, 'client.js'), 'utf8')

let loaded = null
globalThis.window = { __ModuleLoader__: { load(spec) { loaded = spec } } }
new Function(source)()

assert.ok(loaded, 'client module should call __ModuleLoader__.load')
assert.equal(loaded.id, 'dsh-agents-quickload')

let loadedProjection = [{ id: 'id-a', name: 'Alpha' }, { id: 'id-b', name: 'Beta' }]
let stateOverrides = []
let stateIndex = 0
const fakeReact = {
  createElement(type, props, ...children) {
    return { type, props: props || {}, children }
  },
  Fragment: 'Fragment',
  useMemo(factory) { return factory() },
  useState(initial) {
    const override = stateOverrides[stateIndex++]
    return [override !== undefined ? override : (typeof initial === 'function' ? initial() : initial), () => {}]
  },
  useEffect() {},
  useRef(initial) { return { current: initial } },
}
const plugin = loaded.factory((name) => {
  if (name === 'react') return fakeReact
  throw new Error('unexpected require: ' + name)
})

assert.deepEqual(plugin.inject, ['slots', 'locale', 'remote', 'remote.commands'])

let dictionary
let registeredSlot
const ctx = {
  effect(fn) { return fn() },
  locale: {
    register(ns, strings) { dictionary = { ns, strings }; return () => {} },
    bind() { return (key) => key },
  },
  remote: { commands: { execute() { throw new Error('not called') } } },
  slots: {
    inject(name, fn) { return fn() },
    register(options, component) { registeredSlot = { options, component }; return () => {} },
  },
}
plugin.apply(ctx)

assert.equal(dictionary.ns, 'dsh-agents-quickload')
assert.ok(dictionary.strings.zh['section.label'])
assert.ok(dictionary.strings.en['section.label'])
assert.equal(dictionary.strings.zh['btn.unload'], '卸载所选')
assert.equal(dictionary.strings.en['btn.unload'], 'Unload')
assert.match(dictionary.strings.zh['loaded.count'], /\{n\}/)
assert.match(dictionary.strings.en['loaded.count'], /\{n\}/)
assert.equal(dictionary.strings.zh['status.loaded'], undefined)
assert.equal(dictionary.strings.zh['loaded.withNames'], undefined)
assert.equal(dictionary.strings.zh['hint.scope'], undefined, 'the removed UI hint should not linger in the zh dictionary')
assert.equal(dictionary.strings.en['hint.scope'], undefined, 'the removed UI hint should not linger in the en dictionary')
assert.equal(dictionary.strings.zh['health.enabled'], '已启用 · 静默体检通过')
assert.equal(dictionary.strings.zh['health.disabled'], '未启用 · 静默体检通过')
assert.ok(
  source.includes('[data-session-panel-section="agents-quickload"] > div:first-child{display:none}'),
  'the host-generated duplicate section heading should be hidden',
)
assert.ok(source.includes('.aq-health[data-state="enabled"]{background:var(--dsw-alias-state-success-primary)}'), 'enabled healthy dots should be green')
assert.ok(source.includes('.aq-health[data-state="disabled"]{background:var(--dsw-alias-label-tertiary)}'), 'disabled healthy dots should be gray')
assert.ok(source.includes('.aq-health[data-state="issue"]{background:var(--dsw-alias-state-error-primary)}'), 'problem dots should stay red')
assert.ok(!source.includes('.aq-health[data-health="ok"]'), 'health alone must not light the row dot green')
assert.equal(registeredSlot.options.name, 'conversation.session.panel.section')
assert.equal(registeredSlot.options.id, 'agents-quickload')
assert.equal(registeredSlot.options.order, 50)

const renderPanel = () => {
  stateIndex = 0
  const element = registeredSlot.component({
    sessionId: 'session-test',
    useProjection(key) {
      assert.equal(key, 'agentsQuickload', 'the panel must read its loaded entries from the registered projection')
      return loadedProjection
    },
  })
  return element.type(element.props)
}
const renderTree = renderPanel()
const walk = (node) => {
  if (node == null || typeof node !== 'object') return
  if (Array.isArray(node)) { node.forEach(walk); return }
  assert.ok(node.type !== undefined, 'element should have a type')
  walk(node.children)
}
const panelTree = typeof renderTree.type === 'function' ? renderTree.type(renderTree.props) : renderTree
walk(panelTree)
const find = (node, predicate) => {
  if (node == null || typeof node !== 'object') return null
  if (Array.isArray(node)) {
    for (const child of node) {
      const hit = find(child, predicate)
      if (hit) return hit
    }
    return null
  }
  if (predicate(node)) return node
  for (const child of node.children || []) {
    const hit = find(child, predicate)
    if (hit) return hit
  }
  return null
}
const loadedLine = find(panelTree, (node) => node.props.className === 'aq-loaded')
assert.ok(loadedLine, 'panel should render its loaded-count line')
assert.equal(loadedLine.props['data-loaded-count'], '2', 'panel must reflect the projection entries, not a missing prop')
const heading = find(panelTree, (node) => node.props.className === 'aq-title')
assert.ok(heading, 'the card should keep its own section heading')
assert.deepEqual(heading.children, ['section.label'], 'the card heading should contain only the section label')
assert.equal(find(panelTree, (node) => node.props.className === 'aq-hint'), null, 'the panel should not render the removed hint')

const healthy = { status: 'ok', issues: [] }
const broken = { status: 'issue', issues: [{ code: 'unclosed-fence', line: 4 }] }
stateOverrides = []
stateOverrides[0] = [
  { id: 'enabled-id', name: 'Enabled', sourceName: 'enabled.md', health: healthy },
  { id: 'disabled-id', name: 'Not enabled', sourceName: 'not-enabled.md', health: healthy },
  { id: 'legacy-id', name: 'Legacy enabled', sourceName: 'legacy.md', health: healthy },
  { id: 'broken-id', name: 'Broken', sourceName: 'broken.md', health: broken },
  { id: 'broken-enabled-id', name: 'Broken but still enabled', sourceName: 'broken-enabled.md', health: broken },
]
stateOverrides[3] = true
stateOverrides[4] = { 'disabled-id': true, 'legacy-id': true }
loadedProjection = [
  { id: 'enabled-id', name: 'Enabled' },
  { id: null, name: 'Legacy enabled' },
  { id: 'broken-enabled-id', name: 'Broken but still enabled' },
]
const statusTree = renderPanel()
const rows = []
const collect = (node) => {
  if (node == null || typeof node !== 'object') return
  if (Array.isArray(node)) { node.forEach(collect); return }
  if (node.props.className === 'aq-entry') rows.push(node)
  for (const child of node.children || []) collect(child)
}
collect(statusTree)
assert.equal(rows.length, 5, 'all fixture presets should render a row')
const rowDot = (id) => {
  const row = rows.find((node) => node.props['data-preset-id'] === id)
  assert.ok(row, 'row should exist: ' + id)
  return { row, dot: find(row, (node) => node.props.className === 'aq-health') }
}
const enabledDot = rowDot('enabled-id').dot
assert.equal(enabledDot.props['data-state'], 'enabled', 'an enabled healthy preset should be green')
assert.equal(enabledDot.props['data-health'], 'ok')
assert.equal(enabledDot.props.title, 'health.enabled')
const disabledDot = rowDot('disabled-id').dot
assert.equal(disabledDot.props['data-state'], 'disabled', 'a healthy preset that is only ticked for loading should stay gray')
assert.equal(disabledDot.props['data-health'], 'ok')
assert.equal(disabledDot.props.title, 'health.disabled')
assert.equal(rowDot('legacy-id').dot.props['data-state'], 'enabled', 'legacy loaded-by-name presets should show green')
const brokenDot = rowDot('broken-id').dot
assert.equal(brokenDot.props['data-state'], 'issue', 'a broken preset should be red even when not enabled')
assert.match(brokenDot.props.title, /^health\.label: /, 'a red dot should explain the check problem')
assert.equal(rowDot('broken-enabled-id').dot.props['data-state'], 'issue', 'a broken preset should stay red even when still enabled')
console.log('client tests passed:', dictionary.ns, 'slot', registeredSlot.options.id)
