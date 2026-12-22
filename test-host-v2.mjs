import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))
const root = path.join(here, '.tmp-host-v2')
const dataDir = path.join(root, 'profile')
let currentWorkspace = path.join(root, 'workspace')
await fs.rm(root, { recursive: true, force: true })
await fs.mkdir(currentWorkspace, { recursive: true })
process.env.DSH_AGENTS_QUICKLOAD_HOME = dataDir
process.env.DSH_AGENTS_QUICKLOAD_NO_OPEN = '1'

try {
  const mod = await import(pathToFileURL(path.join(here, 'index.js')).href)
  const definitions = {}
  let registeredProjection = null
  let flushCount = 0
  const ctx = {
    effect(fn) { return fn() },
    get(name) {
      if (name === 'tokenMeter') {
        return {
          estimateMessage: () => 42,
          contextPressure: (session) => ({ contextWindow: session && session.id === 'current' ? 100000 : 200000, pressureTokens: 12000 }),
        }
      }
      if (name === 'workingDirectory') return { get: () => currentWorkspace }
      if (name === 'sessions') return { flush: async () => { flushCount += 1 } }
      return undefined
    },
    commands: { register(definition) { definitions[definition.name] = definition; return () => {} } },
    sessionProjections: {
      async register(definition) { registeredProjection = definition; return { definition } },
    },
  }
  await mod.apply(ctx)
  assert.ok(registeredProjection)
  assert.equal(registeredProjection.stateVersion, 2)

  const load = definitions['agents-quickload']
  const unload = definitions['agents-quickload-unload']
  const library = definitions['agents-quickload-library']
  assert.ok(load && unload && library)
  for (const definition of [load, unload, library]) assert.equal(definition.recordInput, false)

  const injected = []
  const agent = {
    session: { id: 'current' },
    inject(message) { injected.push(message) },
  }
  const lib = async (request) => {
    const response = await library.handler({ agent, rawInput: JSON.stringify(request) })
    if (response.kind !== 'success') return { kind: response.kind, text: response.text, ...(response.code ? { code: response.code } : {}) }
    assert.match(response.text, /^AQV2:/)
    return JSON.parse(response.text.slice(5))
  }
  const loadResult = async (argument, target = agent) =>
    load.handler({ agent: target, rawInput: typeof argument === 'string' ? argument : JSON.stringify(argument) })

  // ---- v0.1 inline protocol stays compatible ----
  assert.equal((await loadResult('')).kind, 'error')
  assert.equal((await loadResult('{not json')).kind, 'error')
  assert.equal((await loadResult({ items: [] })).kind, 'error')
  assert.equal((await loadResult({ items: [{ name: 'Empty', content: '   ' }] })).kind, 'error')
  assert.equal((await loadResult({ items: [{ name: 'Too big', content: 'x'.repeat(200001) }] })).kind, 'error')
  assert.equal((await loadResult({ items: [
    { name: 'One', content: 'x'.repeat(150001) }, { name: 'Two', content: 'y'.repeat(150001) }, { name: 'Three', content: 'z'.repeat(150001) },
  ] })).kind, 'error')

  const legacy = await loadResult({ items: [
    { name: 'A & <x> "q"', content: 'Rule one' },
    { name: '   ', content: 'Rule two' },
  ] })
  assert.equal(legacy.kind, 'success')
  assert.equal(injected.length, 2)
  assert.equal(injected[0].role, 'user')
  assert.deepEqual(injected[0].source, { kind: 'agents-quickload', form: 'instructions' })
  assert.match(injected[0].content[0].text, /^<agents-preset name="A &amp; &lt;x&gt; &quot;q&quot;">\nRule one\n<\/agents-preset>$/)
  assert.ok(injected[1].content[0].text.startsWith('<agents-preset name="Untitled preset">'))
  assert.notEqual(injected[0].id, injected[1].id)
  const legacySpecial = injected[0]
  const legacyOther = injected[1]

  // ---- persistent host-side library with backups, checks, and estimates ----
  const empty = await lib({ action: 'list' })
  assert.deepEqual(empty.presets, [])
  assert.deepEqual(empty.estimates, {})
  assert.deepEqual(empty.context, { contextWindow: 100000, pressureTokens: 12000 })
  assert.equal(empty.added, undefined)

  const addedReply = await lib({ action: 'add', files: [
    { fileName: 'My Rules.md', name: 'My Rules', content: '# Rules\nAlways run tests.' },
    { fileName: 'Broken fence.md', name: 'Broken fence', content: '```js\nnever closed' },
    { fileName: 'Empty.md', name: 'Empty', content: '  \n' },
    { fileName: 'Huge.md', name: 'Huge', content: 'x'.repeat(200001) },
  ] })
  assert.equal(addedReply.added.length, 2)
  assert.deepEqual(addedReply.problems.map((problem) => problem.code), ['empty', 'too-large'])
  assert.deepEqual(addedReply.warnings, [])
  assert.equal(addedReply.presets.length, 2)
  assert.equal(addedReply.estimates[addedReply.added[0].id], 42)
  const rules = addedReply.presets.find((item) => item.name === 'My Rules')
  const broken = addedReply.presets.find((item) => item.name === 'Broken fence')
  assert.equal(rules.health.status, 'ok')
  assert.equal(broken.health.status, 'issue')
  assert.equal(broken.health.issues[0].code, 'unclosed-fence')

  const backupRoot = path.join(currentWorkspace, '.dsh-agents-quickload')
  const rulesBackup = path.join(backupRoot, rules.id, 'My Rules.md')
  const brokenBackup = path.join(backupRoot, broken.id, 'Broken fence.md')
  assert.equal(await fs.readFile(rulesBackup, 'utf8'), '# Rules\nAlways run tests.')
  assert.equal(await fs.readFile(brokenBackup, 'utf8'), '```js\nnever closed')
  assert.ok((await fs.stat(path.join(dataDir, 'library.json'))).isFile())

  // A checked library refuses unhealthy ids; the legacy inline protocol still works.
  const beforeUnhealthyLoad = injected.length
  const unhealthy = await loadResult({ ids: [broken.id] })
  assert.equal(unhealthy.kind, 'error')
  assert.match(unhealthy.text, /silent-check issues/)
  assert.equal(injected.length, beforeUnhealthyLoad)
  assert.equal((await loadResult({ ids: ['missing-id'] })).kind, 'error')
  assert.equal((await loadResult({ ids: [rules.id], items: [{ name: 'x', content: 'y' }] })).kind, 'error')
  assert.equal((await loadResult({ ids: [] })).kind, 'error')

  let saved = await lib({ action: 'update', id: rules.id, content: '# Rules v2\nAlways test twice.' })
  assert.equal(saved.preset.health.status, 'ok')
  assert.deepEqual(saved.warnings, [])
  assert.equal(await fs.readFile(rulesBackup, 'utf8'), '# Rules v2\nAlways test twice.')
  saved = await lib({ action: 'update', id: broken.id, content: '# Fixed\n```js\nconst fixed = true\n```' })
  assert.equal(saved.preset.health.status, 'ok')
  assert.equal(await fs.readFile(brokenBackup, 'utf8'), saved.preset.content)

  // Checked library loads carry stable ids and revisions, unlike legacy messages.
  const beforeCheckedLoad = injected.length
  assert.equal((await loadResult({ ids: [rules.id, broken.id] })).kind, 'success')
  assert.equal(injected.length, beforeCheckedLoad + 2)
  const libraries = await lib({ action: 'list' })
  const rulesLoaded = libraries.presets.find((item) => item.id === rules.id)
  const brokenLoaded = libraries.presets.find((item) => item.id === broken.id)
  const checkedRules = injected[beforeCheckedLoad]
  const checkedBroken = injected[beforeCheckedLoad + 1]
  assert.deepEqual(checkedRules.source, { kind: 'agents-quickload', form: 'instructions', presetId: rules.id, revision: rulesLoaded.revision })
  assert.ok(checkedRules.content[0].text.startsWith(`<agents-preset id="${rules.id}" name="My Rules" revision="${rulesLoaded.revision}">\n# Rules v2`))
  assert.deepEqual(checkedBroken.source, { kind: 'agents-quickload', form: 'instructions', presetId: broken.id, revision: brokenLoaded.revision })

  // ---- unload new pending ids and legacy pending names ----
  const removedIds = []
  const pending = {
    inbox: {
      nextStep: [checkedRules, legacySpecial],
      nextTurn: [checkedBroken, legacyOther],
      remove(id) { removedIds.push(id); return true },
    },
  }
  let result = await unload.handler({ agent: pending, rawInput: JSON.stringify({ ids: [rules.id] }) })
  assert.equal(result.kind, 'success')
  assert.deepEqual(removedIds, [checkedRules.id])
  result = await unload.handler({ agent: pending, rawInput: JSON.stringify({ names: ['A & <x> "q"'] }) })
  assert.equal(result.kind, 'success')
  assert.deepEqual(removedIds, [checkedRules.id, legacySpecial.id])
  assert.equal((await unload.handler({ agent: pending, rawInput: JSON.stringify({ names: ['My Rules'] }) })).kind, 'error', 'id-bearing presets do not unload by name')

  // ---- committed surface event: single append (by id) + prune by legacy name ----
  const eventRules = { seq: 5, type: 'user/message', data: checkedRules }
  const eventOther = { seq: 6, type: 'assistant/message', data: {} }
  const eventBroken = { seq: 9, type: 'user/message', data: checkedBroken }
  const singleCalls = []
  const singleSession = {
    surface: { nodes: [5, 6, 9] },
    readEvents: async () => [eventRules, eventOther, eventBroken],
    deriveEventMessage: (event) => event.data,
    append(type, data, intent) { singleCalls.push({ type, data, intent }); return { seq: 20 + singleCalls.length } },
  }
  result = await unload.handler({
    agent: { inbox: { nextStep: [], nextTurn: [], remove() { return false } }, session: singleSession },
    rawInput: JSON.stringify({ ids: [rules.id] }),
  })
  assert.equal(result.kind, 'success')
  assert.equal(singleCalls.length, 1)
  assert.equal(singleCalls[0].type, 'user/message')
  assert.equal(singleCalls[0].data.role, 'user')
  assert.deepEqual(singleCalls[0].data.source, { kind: 'agents-quickload', op: 'unload' })
  assert.equal(singleCalls[0].data.content[0].text, '\u200b')
  assert.deepEqual(singleCalls[0].intent, { surfaceOp: { op: 'replace', startSeq: 5, endSeq: 5 }, sourceEventSeqs: [5] })
  assert.equal(flushCount, 1)

  const batchCalls = []
  const batchSession = {
    surface: { nodes: [5] },
    readEvents: async () => [eventRules],
    deriveEventMessage: (event) => event.data,
    append: function appendEvents(inputs) { batchCalls.push(inputs); return [] },
  }
  // Rules now have an id, so this name-only unload is a no-match on committed history.
  result = await unload.handler({
    agent: { inbox: { nextStep: [], nextTurn: [], remove() { return false } }, session: batchSession },
    rawInput: JSON.stringify({ names: ['My Rules'] }),
  })
  assert.equal(result.kind, 'error')
  assert.equal(batchCalls.length, 0)

  const legacyEvent = { seq: 12, type: 'user/message', data: legacySpecial }
  const legacyBatchSession = { ...batchSession, surface: { nodes: [12] }, readEvents: async () => [legacyEvent] }
  result = await unload.handler({
    agent: { inbox: { nextStep: [], nextTurn: [], remove() { return false } }, session: legacyBatchSession },
    rawInput: JSON.stringify({ names: ['A & <x> "q"'] }),
  })
  assert.equal(result.kind, 'success')
  assert.equal(batchCalls.length, 1)
  assert.equal(batchCalls[0].length, 2)
  assert.deepEqual(batchCalls[0][0], ['compaction/prune', { shadowedRange: { start: 12, end: 12 }, shadowedSeqs: [12], shadowedTokenCount: 42 }])
  assert.equal(batchCalls[0][1][0], 'user/message')
  assert.deepEqual(batchCalls[0][1][2], { surfaceOp: { op: 'replace', startSeq: 12, endSeq: 12 }, sourceEventSeqs: [12] })

  // ---- live loaded-state projection v2 ----
  let state = registeredProjection.init()
  assert.deepEqual(registeredProjection.wire.view(state), [])
  assert.doesNotThrow(() => registeredProjection.stateSchema.parse(state))
  assert.doesNotThrow(() => registeredProjection.wire.viewSchema.parse(registeredProjection.wire.view(state)))
  const unrelated = { type: 'assistant/message', seq: 1, data: {} }
  assert.equal(registeredProjection.apply(state, unrelated), state)
  const loadSplice = {
    type: 'agent/inbox/spliced', seq: 2,
    data: { target: 'next-step', start: 0, inserted: [checkedRules, checkedBroken, legacySpecial] },
  }
  state = registeredProjection.apply(state, loadSplice)
  assert.deepEqual(registeredProjection.wire.view(state), [
    { id: null, name: 'A & <x> "q"' },
    { id: broken.id, name: 'Broken fence' },
    { id: rules.id, name: 'My Rules' },
  ])
  const viewAfterLoad = registeredProjection.wire.view(state)
  assert.equal(registeredProjection.apply(state, unrelated), state)
  assert.equal(registeredProjection.wire.view(state), viewAfterLoad)
  assert.doesNotThrow(() => registeredProjection.stateSchema.parse(JSON.parse(JSON.stringify(state))))

  const claimSplice = {
    type: 'agent/inbox/spliced', seq: 3,
    data: { target: 'next-step', start: 0, removedCount: 3, inserted: [] },
  }
  state = registeredProjection.apply(state, claimSplice)
  assert.deepEqual(registeredProjection.wire.view(state), [])

  const visibleA = { type: 'user/message', seq: 4, surfaceOp: 'append', data: checkedRules }
  state = registeredProjection.apply(state, visibleA)
  assert.deepEqual(registeredProjection.wire.view(state), [{ id: rules.id, name: 'My Rules' }])
  const weirdEvent = {
    type: 'user/message', seq: 5, surfaceOp: 'append',
    data: { id: 'other', role: 'user', content: [{ type: 'text', text: 'hello' }], source: { kind: 'user' } },
  }
  state = registeredProjection.apply(state, weirdEvent)
  assert.deepEqual(registeredProjection.wire.view(state), [{ id: rules.id, name: 'My Rules' }])
  const unloadCarrier = {
    type: 'user/message', seq: 6, surfaceOp: { op: 'replace', startSeq: 4, endSeq: 4 }, sourceEventSeqs: [4],
    data: { id: 'carrier', role: 'user', content: [{ type: 'text', text: '\u200b' }], source: { kind: 'agents-quickload', op: 'unload' } },
  }
  state = registeredProjection.apply(state, unloadCarrier)
  assert.deepEqual(registeredProjection.wire.view(state), [])

  state = registeredProjection.apply(state, {
    type: 'agent/inbox/spliced', seq: 7, data: { target: 'next-turn', start: 0, inserted: [legacyOther] },
  })
  assert.deepEqual(registeredProjection.wire.view(state), [{ id: null, name: 'Untitled preset' }])
  const invalidSplice = { type: 'agent/inbox/spliced', seq: 8, data: { target: 'next-turn', start: 99, removedCount: 0, inserted: [] } }
  assert.equal(registeredProjection.apply(state, invalidSplice), state)
  assert.throws(() => registeredProjection.stateSchema.parse({ queues: {}, visible: [], loaded: [] }))
  assert.throws(() => registeredProjection.wire.viewSchema.parse([{ id: 3, name: 'bad' }]))

  // ---- rename / open-folder / remove keep backup semantics ----
  const renamed = await lib({ action: 'rename', id: rules.id, name: 'Rules, renamed' })
  assert.equal(renamed.preset.name, 'Rules, renamed')
  assert.equal(renamed.preset.sourceName, 'My Rules.md')
  assert.equal(await fs.readFile(rulesBackup, 'utf8'), '# Rules v2\nAlways test twice.')
  assert.equal((await lib({ action: 'rename', id: rules.id, name: '   ' })).kind, 'error')

  const opened = await lib({ action: 'open-folder', id: rules.id })
  assert.equal(opened.openedPath, path.join(backupRoot, rules.id))
  assert.equal(opened.relativePath, path.join('.dsh-agents-quickload', rules.id))
  assert.equal(opened.backupFile, 'My Rules.md')
  assert.equal(opened.changed, false)

  // ---- local-reader handoff and automatic sync of externally saved content ----
  await assert.rejects(
    mod.openWithDefaultApp(rulesBackup, { env: { DSH_AGENTS_QUICKLOAD_NO_READER: '1' } }),
    (error) => error.libraryCode === 'no-reader',
  )
  await mod.openWithDefaultApp(rulesBackup, { env: { DSH_AGENTS_QUICKLOAD_NO_OPEN: '1' } })
  const openedContent = await lib({ action: 'open-content', id: rules.id })
  assert.equal(openedContent.openedPath, rulesBackup)
  assert.equal(openedContent.relativePath, path.join('.dsh-agents-quickload', rules.id, 'My Rules.md'))
  assert.equal(openedContent.backupFile, 'My Rules.md')
  assert.equal(openedContent.changed, false)

  const unchangedSync = await lib({ action: 'sync', id: rules.id })
  assert.equal(unchangedSync.changed, false)
  assert.equal(unchangedSync.presets.find((item) => item.id === rules.id).content, '# Rules v2\nAlways test twice.')
  const externalText = '# Rules from the local reader\nAlways verify the saved changes.\n'
  await fs.writeFile(rulesBackup, externalText, 'utf8')
  const syncedFromReader = await lib({ action: 'sync', id: rules.id })
  assert.equal(syncedFromReader.changed, true)
  assert.deepEqual(syncedFromReader.warnings, [])
  const syncedRule = syncedFromReader.presets.find((item) => item.id === rules.id)
  assert.equal(syncedRule.content, externalText)
  assert.equal(syncedRule.health.status, 'ok')
  const syncedAgain = await lib({ action: 'sync', id: rules.id })
  assert.equal(syncedAgain.changed, false)
  assert.equal(syncedAgain.presets.find((item) => item.id === rules.id).revision, syncedRule.revision)

  // Empty and oversized saves never replace the canonical library content.
  for (const [label, text, expectedCode] of [
    ['empty', '  \n', 'backup-empty'],
    ['oversized', 'x'.repeat(200001), 'backup-too-large'],
  ]) {
    await fs.writeFile(rulesBackup, text, 'utf8')
    const rejected = await lib({ action: 'sync', id: rules.id })
    assert.equal(rejected.kind, 'error', `${label} backup must be rejected`)
    assert.equal(rejected.code, expectedCode)
    assert.equal((await lib({ action: 'list' })).presets.find((item) => item.id === rules.id).content, externalText)
  }

  // A broken external edit is synced and turns the indicator red, blocking load.
  await fs.writeFile(rulesBackup, '# Locally edited\n```js\nconst unfinished = true\n', 'utf8')
  const issueSync = await lib({ action: 'sync', id: rules.id })
  assert.equal(issueSync.changed, true)
  assert.equal(issueSync.presets.find((item) => item.id === rules.id).health.status, 'issue')
  assert.equal((await loadResult({ ids: [rules.id] })).kind, 'error')

  // open-folder adopts a newer external save before handing over the directory.
  const folderText = '# Saved before opening the folder\nContent adopted first.\n'
  await fs.writeFile(rulesBackup, folderText, 'utf8')
  const reopened = await lib({ action: 'open-folder', id: rules.id })
  assert.equal(reopened.changed, true)
  assert.equal(await fs.readFile(rulesBackup, 'utf8'), folderText)
  assert.equal((await lib({ action: 'list' })).presets.find((item) => item.id === rules.id).health.status, 'ok')

  // With a reader override removed, a host without a .md association reports no-reader.
  process.env.DSH_AGENTS_QUICKLOAD_NO_READER = '1'
  const noReader = await lib({ action: 'open-content', id: rules.id })
  assert.equal(noReader.kind, 'error')
  assert.equal(noReader.code, 'no-reader')
  assert.equal((await lib({ action: 'list' })).presets.find((item) => item.id === rules.id).content, folderText)
  delete process.env.DSH_AGENTS_QUICKLOAD_NO_READER

  // ---- no workspace: library still saves, with a non-blocking warning ----
  currentWorkspace = null
  const offline = await lib({ action: 'add', files: [{ fileName: 'Offline.md', name: 'Offline', content: 'Offline rule' }] })
  assert.equal(offline.added.length, 1)
  assert.deepEqual(offline.warnings, ['backup-skipped'])
  const offlineItem = offline.presets.find((item) => item.name === 'Offline')
  assert.equal(offlineItem.content, 'Offline rule')
  const offlineUpdate = await lib({ action: 'update', id: offlineItem.id, content: 'Offline rule v2' })
  assert.equal(offlineUpdate.preset.content, 'Offline rule v2')
  assert.deepEqual(offlineUpdate.warnings, ['backup-skipped'])
  assert.equal((await lib({ action: 'open-folder', id: offlineItem.id })).kind, 'error')
  assert.equal((await lib({ action: 'open-content', id: offlineItem.id })).kind, 'error')
  assert.equal((await lib({ action: 'sync', id: offlineItem.id })).kind, 'error')

  currentWorkspace = path.join(root, 'workspace')
  const laterOpened = await lib({ action: 'open-folder', id: offlineItem.id })
  assert.equal(await fs.readFile(path.join(laterOpened.openedPath, 'Offline.md'), 'utf8'), 'Offline rule v2')

  // ---- legacy browser migration prefers original ids and is idempotent ----
  const migration = await lib({ action: 'import-legacy', items: [{ id: 'old-local-1', name: 'Legacy local', content: 'Legacy rule' }] })
  assert.equal(migration.added.length, 1)
  assert.equal(migration.added[0].id, 'old-local-1')
  assert.equal(migration.added[0].name, 'Legacy local')
  assert.equal(await fs.readFile(path.join(backupRoot, 'old-local-1', 'Legacy local.md'), 'utf8'), 'Legacy rule')
  const again = await lib({ action: 'import-legacy', items: [{ id: 'old-local-1', name: 'Legacy local', content: 'Changed old copy' }] })
  assert.equal(again.added.length, 0)
  assert.equal(again.presets.find((item) => item.id === 'old-local-1').content, 'Legacy rule')

  // ---- failed backup update rolls the canonical library back ----
  const notADirectory = path.join(root, 'not-a-directory')
  await fs.writeFile(notADirectory, 'file blocks backup directory creation', 'utf8')
  currentWorkspace = notADirectory
  const currentRules = (await lib({ action: 'list' })).presets.find((item) => item.id === rules.id)
  const failedUpdate = await lib({ action: 'update', id: rules.id, content: 'This update must not survive a backup failure.' })
  assert.equal(failedUpdate.kind, 'error')
  assert.match(failedUpdate.text, /update was rolled back/)
  const rolledBack = (await lib({ action: 'list' })).presets.find((item) => item.id === rules.id)
  assert.equal(rolledBack.content, currentRules.content)
  assert.equal(rolledBack.revision, currentRules.revision)
  assert.equal(await fs.readFile(rulesBackup, 'utf8'), currentRules.content)
  currentWorkspace = path.join(root, 'workspace')

  // ---- remove keeps the last healthy backup and rejects stale ids ----
  const removed = await lib({ action: 'remove', id: broken.id })
  assert.equal(removed.removedId, broken.id)
  assert.equal((await lib({ action: 'list' })).presets.some((item) => item.id === broken.id), false)
  assert.equal(await fs.readFile(brokenBackup, 'utf8'), saved.preset.content)
  assert.equal((await lib({ action: 'remove', id: broken.id })).kind, 'error')
  assert.equal((await lib({ action: 'update', id: broken.id, content: 'Nope' })).kind, 'error')
  const missingSync = await lib({ action: 'sync', id: broken.id })
  assert.equal(missingSync.kind, 'error')
  assert.equal(missingSync.code, 'preset-missing')
  assert.equal((await lib({ action: 'unknown-action' })).kind, 'error')
  assert.equal((await lib({ action: 'update', id: rules.id, content: '   ' })).kind, 'error')

  console.log('host v2 tests passed: legacy load, checks, backups, rollback, migration, ID unload, projection v2, local-reader sync')
} finally {
  await fs.rm(root, { recursive: true, force: true })
}
