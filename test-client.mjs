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

const fakeReact = {
  createElement(type, props, ...children) {
    return { type, props: props || {}, children }
  },
  Fragment: 'Fragment',
  useMemo(factory) { return factory() },
  useState(initial) { return [typeof initial === 'function' ? initial() : initial, () => {}] },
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
assert.ok(
  source.includes('[data-session-panel-section="agents-quickload"] > div:first-child{display:none}'),
  'the host-generated duplicate section heading should be hidden',
)
assert.equal(registeredSlot.options.name, 'conversation.session.panel.section')
assert.equal(registeredSlot.options.id, 'agents-quickload')
assert.equal(registeredSlot.options.order, 50)

const renderTree = registeredSlot.component({
  sessionId: 'session-test',
  useProjection(key) {
    assert.equal(key, 'agentsQuickload', 'the panel must read its loaded entries from the registered projection')
    return [{ id: 'id-a', name: 'Alpha' }, { id: 'id-b', name: 'Beta' }]
  },
})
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
console.log('client tests passed:', dictionary.ns, 'slot', registeredSlot.options.id)
