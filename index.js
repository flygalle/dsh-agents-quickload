import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import {
  PresetStore,
  MAX_ITEMS,
  MAX_NAME_CHARS,
  MAX_PRESET_CHARS,
  MAX_TOTAL_CHARS,
  backupLocation,
  ensureBackup,
} from './store.js'

export const inject = ['commands', 'sessionProjections']

const REPLY_PREFIX = 'AQV2:'
export const LIBRARY_API_PATH = '/agents-quickload/api'
const MAX_LIBRARY_BODY_BYTES = 16 * 1024 * 1024

function fail(text) {
  return { kind: 'error', text }
}

function failure(code, text) {
  return { kind: 'error', text, code }
}

function codedError(code, message) {
  const error = new Error(message)
  error.libraryCode = code
  return error
}

function escapeXmlAttr(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function unescapeXmlAttr(value) {
  return String(value)
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
}

function normalizeLoadPayload(rawInput) {
  const text = typeof rawInput === 'string' ? rawInput.trim() : ''
  if (text.length === 0) {
    return {
      error:
        'Usage: /agents-quickload {"ids":["..."]} or /agents-quickload {"items":[{"name":"...","content":"..."}]}',
    }
  }
  let parsed
  try {
    parsed = JSON.parse(text)
  } catch {
    return { error: 'Invalid JSON payload.' }
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { error: 'Payload must be an object with ids or items.' }
  }
  if (Array.isArray(parsed.ids)) {
    if (Array.isArray(parsed.items)) return { error: 'Provide either ids or items, not both.' }
    if (parsed.ids.length === 0) return { error: 'No presets to load.' }
    if (parsed.ids.length > MAX_ITEMS) return { error: `Too many presets in one load (max ${MAX_ITEMS}).` }
    const ids = []
    for (const raw of parsed.ids) {
      if (typeof raw !== 'string') return { error: 'Each preset id must be a string.' }
      const id = raw.trim()
      if (!id) return { error: 'Preset id cannot be empty.' }
      if (!ids.includes(id)) ids.push(id)
    }
    return { ids }
  }

  if (!Array.isArray(parsed.items)) {
    return { error: 'Payload must be {"ids":["..."]} or {"items":[{"name":"...","content":"..."}]}.' }
  }
  if (parsed.items.length === 0) return { error: 'No presets to load.' }
  if (parsed.items.length > MAX_ITEMS) return { error: `Too many presets in one load (max ${MAX_ITEMS}).` }

  const items = []
  let total = 0
  for (const item of parsed.items) {
    if (!item || typeof item !== 'object') {
      return { error: 'Each item must be an object with name and content.' }
    }
    if (typeof item.name !== 'string' || typeof item.content !== 'string') {
      return { error: 'Each item must provide string name and content.' }
    }
    const name = item.name.trim().slice(0, MAX_NAME_CHARS) || 'Untitled preset'
    if (item.content.trim().length === 0) return { error: `Preset "${name}" is empty.` }
    if (item.content.length > MAX_PRESET_CHARS) {
      return { error: `Preset "${name}" exceeds ${MAX_PRESET_CHARS} characters.` }
    }
    total += item.content.length
    if (total > MAX_TOTAL_CHARS) {
      return { error: `Combined preset content exceeds ${MAX_TOTAL_CHARS} characters.` }
    }
    items.push({ name, content: item.content })
  }
  return { items }
}

function normalizeUnloadPayload(rawInput) {
  const text = typeof rawInput === 'string' ? rawInput.trim() : ''
  if (text.length === 0) {
    return { error: 'Usage: /agents-quickload-unload {"ids":["..."],"names":["..."]}' }
  }
  let parsed
  try {
    parsed = JSON.parse(text)
  } catch {
    return { error: 'Invalid JSON payload.' }
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { error: 'Payload must be {"ids":["..."],"names":["..."]}.' }
  }
  if (!Array.isArray(parsed.ids) && !Array.isArray(parsed.names)) {
    return { error: 'Payload must provide an ids array and/or a names array.' }
  }
  const ids = []
  const names = []
  for (const [field, list] of [
    ['ids', ids],
    ['names', names],
  ]) {
    if (parsed[field] === undefined) continue
    if (!Array.isArray(parsed[field])) return { error: `Payload field "${field}" must be an array.` }
    if (parsed[field].length > MAX_ITEMS) {
      return { error: `Too many presets in one unload (max ${MAX_ITEMS}).` }
    }
    for (const raw of parsed[field]) {
      if (typeof raw !== 'string') return { error: `Each entry in ${field} must be a string.` }
      const value = field === 'names' ? raw.trim().slice(0, MAX_NAME_CHARS) : raw.trim()
      if (!value) return { error: field === 'names' ? 'Preset name cannot be empty.' : 'Preset id cannot be empty.' }
      if (!list.includes(value)) list.push(value)
    }
  }
  if (ids.length + names.length === 0) return { error: 'No presets to unload.' }
  if (ids.length + names.length > MAX_ITEMS) {
    return { error: `Too many presets in one unload (max ${MAX_ITEMS}).` }
  }
  return { ids, names }
}

function createPresetMessage(item) {
  const attributes = []
  if (typeof item.presetId === 'string' && item.presetId) attributes.push(`id="${escapeXmlAttr(item.presetId)}"`)
  attributes.push(`name="${escapeXmlAttr(item.name)}"`)
  if (typeof item.revision === 'string' && item.revision) attributes.push(`revision="${escapeXmlAttr(item.revision)}"`)
  const text = `<agents-preset ${attributes.join(' ')}>\n${item.content}\n</agents-preset>`
  const source = { kind: 'agents-quickload', form: 'instructions' }
  if (typeof item.presetId === 'string' && item.presetId) {
    source.presetId = item.presetId
    if (typeof item.revision === 'string' && item.revision) source.revision = item.revision
  }
  return {
    id: randomUUID(),
    role: 'user',
    content: [{ type: 'text', text }],
    source,
  }
}

function parseOpeningAttributes(value) {
  const attrs = {}
  for (const match of value.matchAll(/([A-Za-z_][\w-]*)="([^"]*)"/g)) attrs[match[1]] = unescapeXmlAttr(match[2])
  return attrs
}

function presetRefOf(message) {
  if (!message || typeof message !== 'object') return null
  const source = message.source
  if (!source || source.kind !== 'agents-quickload') return null
  let id = typeof source.presetId === 'string' && source.presetId ? source.presetId : null
  let name = null
  const content = Array.isArray(message.content) ? message.content : []
  for (const block of content) {
    if (!block || block.type !== 'text' || typeof block.text !== 'string') continue
    const match = /^<agents-preset\b([^>]*)>/.exec(block.text)
    if (!match) continue
    const attrs = parseOpeningAttributes(match[1])
    if (!id && typeof attrs.id === 'string' && attrs.id) id = attrs.id
    if (typeof attrs.name === 'string') name = attrs.name
    break
  }
  if (name === null && typeof source.name === 'string') name = source.name
  if (name === null) name = ''
  if (!id && !name) return null
  return { id, name }
}

const PROJECTION_KEY = 'agentsQuickload'
const PROJECTION_QUEUES = ['next-turn', 'next-step']

function emptyProjectionState() {
  return {
    queues: { 'next-turn': [], 'next-step': [] },
    visible: [],
    loaded: [],
  }
}

function validRef(ref) {
  return (
    ref !== null &&
    typeof ref === 'object' &&
    !Array.isArray(ref) &&
    (ref.id === null || typeof ref.id === 'string') &&
    typeof ref.name === 'string'
  )
}

function projectionStateParse(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Invalid agentsQuickload projection state.')
  }
  if (!value.queues || typeof value.queues !== 'object' || Array.isArray(value.queues)) {
    throw new Error('Invalid agentsQuickload projection state: queues.')
  }
  for (const target of PROJECTION_QUEUES) {
    const queue = value.queues[target]
    if (!Array.isArray(queue) || queue.some((entry) => entry !== null && !validRef(entry))) {
      throw new Error(`Invalid agentsQuickload projection state: queue ${target}.`)
    }
  }
  if (!Array.isArray(value.visible)) {
    throw new Error('Invalid agentsQuickload projection state: visible.')
  }
  for (const entry of value.visible) {
    if (!entry || typeof entry !== 'object' || !Number.isSafeInteger(entry.seq) || !validRef(entry)) {
      throw new Error('Invalid agentsQuickload projection state: visible entry.')
    }
  }
  if (!Array.isArray(value.loaded) || value.loaded.some((entry) => !validRef(entry))) {
    throw new Error('Invalid agentsQuickload projection state: loaded.')
  }
  return value
}

function projectionViewParse(value) {
  if (!Array.isArray(value) || value.some((entry) => !validRef(entry))) {
    throw new Error('Invalid agentsQuickload projection view.')
  }
  return value
}

function deriveLoadedRefs(queues, visible) {
  const byKey = new Map()
  const add = (ref) => {
    if (!ref) return
    const key = ref.id ? `id:${ref.id}` : `name:${ref.name}`
    if (!byKey.has(key)) byKey.set(key, { id: ref.id, name: ref.name })
  }
  for (const target of PROJECTION_QUEUES) {
    for (const ref of queues[target]) add(ref)
  }
  for (const entry of visible) add(entry)
  return Array.from(byKey.values()).sort((a, b) => {
    if (a.name !== b.name) return a.name < b.name ? -1 : 1
    const aid = a.id || ''
    const bid = b.id || ''
    return aid < bid ? -1 : aid > bid ? 1 : 0
  })
}

function withProjectionLoaded(state) {
  const loaded = deriveLoadedRefs(state.queues, state.visible)
  const prev = state.loaded
  const same =
    Array.isArray(prev) &&
    prev.length === loaded.length &&
    prev.every((entry, i) => entry.id === loaded[i].id && entry.name === loaded[i].name)
  return { ...state, loaded: same ? prev : loaded }
}

function applyProjection(state, event) {
  if (!event || typeof event !== 'object') return state
  if (event.type === 'agent/inbox/spliced') {
    const data = event.data
    if (!data || (data.target !== 'next-turn' && data.target !== 'next-step')) return state
    const queue = state.queues[data.target]
    const start = data.start
    const removedCount = data.removedCount ?? 0
    if (
      !Number.isSafeInteger(start) ||
      start < 0 ||
      start > queue.length ||
      !Number.isSafeInteger(removedCount) ||
      removedCount < 0 ||
      start + removedCount > queue.length
    ) {
      return state
    }
    const inserted = Array.isArray(data.inserted) ? data.inserted.map((message) => presetRefOf(message)) : []
    if (inserted.length === 0 && removedCount === 0) return state
    const nextQueue = queue.slice()
    nextQueue.splice(start, removedCount, ...inserted)
    return withProjectionLoaded({
      ...state,
      queues: { ...state.queues, [data.target]: nextQueue },
    })
  }
  const surfaceOp = event.surfaceOp
  if (surfaceOp === 'append') {
    if (event.type !== 'user/message') return state
    const ref = presetRefOf(event.data)
    if (!ref) return state
    return withProjectionLoaded({ ...state, visible: [...state.visible, { seq: event.seq, ...ref }] })
  }
  if (surfaceOp && typeof surfaceOp === 'object' && surfaceOp.op === 'replace') {
    const startSeq = surfaceOp.startSeq
    const endSeq = surfaceOp.endSeq
    if (!Number.isSafeInteger(startSeq) || !Number.isSafeInteger(endSeq) || startSeq > endSeq) return state
    const visible = state.visible.filter((entry) => entry.seq < startSeq || entry.seq > endSeq)
    const ref = event.type === 'user/message' ? presetRefOf(event.data) : null
    if (visible.length === state.visible.length && !ref) return state
    return withProjectionLoaded({
      ...state,
      visible: ref ? [...visible, { seq: event.seq, ...ref }] : visible,
    })
  }
  return state
}

export const agentsQuickloadProjection = {
  key: PROJECTION_KEY,
  stateSchema: { parse: projectionStateParse },
  stateVersion: 2,
  init: () => emptyProjectionState(),
  apply: applyProjection,
  wire: {
    viewSchema: { parse: projectionViewParse },
    view: (state) => state.loaded,
    summary: false,
  },
}

function supportsBatchAppend(session) {
  try {
    if (typeof session.append !== 'function') return false
    return /appendEvents/.test(Function.prototype.toString.call(session.append))
  } catch {
    return false
  }
}

function shadowPriceOf(ctx, session, event) {
  try {
    const meter = typeof ctx.get === 'function' ? ctx.get('tokenMeter') : null
    if (!meter || typeof meter.estimateMessage !== 'function') return 0
    const message = typeof session.deriveEventMessage === 'function' ? session.deriveEventMessage(event) : null
    if (message === null || message === undefined) return 0
    const tokens = meter.estimateMessage(message)
    return Number.isSafeInteger(tokens) && tokens > 0 ? tokens : 0
  } catch {
    return 0
  }
}

async function flushSession(ctx, session) {
  try {
    if (typeof ctx.get !== 'function') return
  } catch {
    return
  }
  try {
    const sessions = ctx.get('sessions')
    if (sessions && typeof sessions.flush === 'function') {
      await Promise.race([sessions.flush(session), new Promise((resolve) => setTimeout(resolve, 5000))])
      return
    }
  } catch {
    /* fall through to persistence */
  }
  try {
    const persistence = ctx.get('sessionPersistence')
    if (persistence && typeof persistence.flush === 'function') {
      await Promise.race([persistence.flush(), new Promise((resolve) => setTimeout(resolve, 5000))])
    }
  } catch {
    /* a failed flush is not fatal: events are already committed */
  }
}

function matchingRef(ref, ids, names) {
  if (!ref) return false
  // Library-loaded messages are tracked by stable id so renames cannot break unloading.
  // Name matching remains only for presets injected by older plugin versions.
  if (ref.id) return ids.has(ref.id)
  return names.has(ref.name)
}

async function unloadCommand(ctx, { agent, rawInput }) {
  const payload = normalizeUnloadPayload(rawInput)
  if (payload.error) return fail(payload.error)
  const ids = new Set(payload.ids)
  const names = new Set(payload.names)
  let removed = 0

  const inbox = agent && agent.inbox
  if (inbox) {
    const pending = []
    if (Array.isArray(inbox.nextStep)) pending.push(...inbox.nextStep)
    if (Array.isArray(inbox.nextTurn)) pending.push(...inbox.nextTurn)
    for (const message of pending) {
      if (matchingRef(presetRefOf(message), ids, names) && typeof inbox.remove === 'function' && inbox.remove(message.id)) {
        removed += 1
      }
    }
  }

  const session = agent && agent.session
  if (session && typeof session.readEvents === 'function') {
    const events = await session.readEvents()
    const bySeq = new Map(events.map((event) => [event.seq, event]))
    const nodes = session.surface && Array.isArray(session.surface.nodes) ? session.surface.nodes : []
    const targets = []
    for (const seq of nodes) {
      const event = bySeq.get(seq)
      if (!event || event.type !== 'user/message') continue
      if (matchingRef(presetRefOf(event.data), ids, names)) targets.push(event)
    }
    if (targets.length > 0) {
      for (const event of targets) {
        const carrier = {
          id: randomUUID(),
          role: 'user',
          content: [{ type: 'text', text: '\u200b' }],
          source: { kind: 'agents-quickload', op: 'unload' },
        }
        const intent = {
          surfaceOp: { op: 'replace', startSeq: event.seq, endSeq: event.seq },
          sourceEventSeqs: [event.seq],
        }
        if (supportsBatchAppend(session)) {
          session.append([
            [
              'compaction/prune',
              {
                shadowedRange: { start: event.seq, end: event.seq },
                shadowedSeqs: [event.seq],
                shadowedTokenCount: shadowPriceOf(ctx, session, event),
              },
            ],
            ['user/message', carrier, intent],
          ])
        } else {
          session.append('user/message', carrier, intent)
        }
        removed += 1
      }
      await flushSession(ctx, session)
    }
  }

  if (removed === 0) return fail('No loaded AGENTS preset matched.')
  return { kind: 'success', text: `Unloaded ${removed} AGENTS preset(s) from this conversation.` }
}

async function loadCommand(ctx, store, { agent, rawInput }) {
  const payload = normalizeLoadPayload(rawInput)
  if (payload.error) return fail(payload.error)
  let items
  if (payload.ids) {
    try {
      const library = await store.list()
      const byId = new Map(library.map((item) => [item.id, item]))
      items = []
      let total = 0
      for (const id of payload.ids) {
        const item = byId.get(id)
        if (!item) return fail(`Preset "${id}" is not in the library. Refresh the preset list.`)
        if (item.health.status !== 'ok') {
          return fail(`Preset "${item.name}" has silent-check issues. Review and fix its content before loading.`)
        }
        total += item.content.length
        if (total > MAX_TOTAL_CHARS) {
          return fail(`Combined preset content exceeds ${MAX_TOTAL_CHARS} characters.`)
        }
        items.push({ name: item.name, content: item.content, presetId: item.id, revision: item.revision })
      }
    } catch (error) {
      return fail(error instanceof Error ? error.message : String(error))
    }
  } else {
    items = payload.items
  }
  for (const item of items) agent.inject(createPresetMessage(item))
  const names = items.map((item) => item.name).join(', ')
  return {
    kind: 'success',
    text: `Loaded ${items.length} AGENTS preset(s) into this conversation: ${names}`,
  }
}

function workspaceOf(ctx, agent) {
  try {
    const workingDirectory = typeof ctx.get === 'function' ? ctx.get('workingDirectory') : null
    if (!workingDirectory || typeof workingDirectory.get !== 'function' || !agent || !agent.session) return null
    const value = workingDirectory.get(agent.session)
    return typeof value === 'string' && value ? path.resolve(value) : null
  } catch {
    return null
  }
}

function estimateLibrary(ctx, agent, presets) {
  const estimates = {}
  let context = null
  try {
    const meter = typeof ctx.get === 'function' ? ctx.get('tokenMeter') : null
    if (!meter || typeof meter.estimateMessage !== 'function') return { estimates, context }
    for (const item of presets) {
      try {
        const message = createPresetMessage({ name: item.name, content: item.content, presetId: item.id, revision: item.revision })
        const tokens = meter.estimateMessage(message)
        if (Number.isFinite(tokens) && tokens >= 0) estimates[item.id] = Math.round(tokens)
      } catch {
        /* leave this item unavailable */
      }
    }
    if (typeof meter.contextPressure === 'function' && agent && agent.session) {
      const pressure = meter.contextPressure(agent.session)
      if (pressure && Number.isFinite(pressure.contextWindow) && pressure.contextWindow > 0) {
        context = { contextWindow: Math.round(pressure.contextWindow) }
        if (Number.isFinite(pressure.pressureTokens) && pressure.pressureTokens >= 0) {
          context.pressureTokens = Math.round(pressure.pressureTokens)
        }
      }
    }
  } catch {
    /* estimates are optional */
  }
  return { estimates, context }
}

async function libraryReply(ctx, agent, store, extra = {}) {
  const presets = await store.list()
  return { kind: 'success', text: REPLY_PREFIX + JSON.stringify({ ...extra, presets, ...estimateLibrary(ctx, agent, presets) }) }
}

async function addFiles(ctx, agent, store, workspace, files) {
  const result = await store.addMany(files)
  const added = []
  const problems = [...result.problems]
  if (!workspace) {
    for (const item of result.added) added.push({ id: item.id, name: item.name })
    return { added, problems, warnings: result.added.length > 0 ? ['backup-skipped'] : [] }
  }
  for (const item of result.added) {
    try {
      await ensureBackup(workspace, item)
      added.push({ id: item.id, name: item.name })
    } catch (error) {
      try {
        await store.remove(item.id)
      } catch {
        /* report the original backup failure */
      }
      problems.push({
        file: item.sourceName,
        code: 'backup-failed',
        detail: error instanceof Error ? error.message : String(error),
      })
    }
  }
  return { added, problems, warnings: [] }
}

function launchFolder(directory) {
  if (process.env.DSH_AGENTS_QUICKLOAD_NO_OPEN === '1') return Promise.resolve()
  let command = 'xdg-open'
  if (process.platform === 'win32') command = 'explorer.exe'
  else if (process.platform === 'darwin') command = 'open'
  return new Promise((resolve, reject) => {
    let child
    try {
      child = spawn(command, [directory], { detached: true, stdio: 'ignore', windowsHide: false })
    } catch (error) {
      reject(error)
      return
    }
    child.once('error', reject)
    child.once('spawn', () => {
      child.unref()
      resolve()
    })
  })
}

/**
 * Open a Markdown backup with the operating system's default associated app.
 * On Windows Start-Process uses ShellExecute and reports an error when no
 * application is associated with .md; macOS `open` and Linux `xdg-open`
 * report the same condition through a non-zero exit status.
 * Test-only env values: NO_OPEN=1 simulates success, NO_READER=1 simulates
 * a host without an associated reader.
 */
export function openWithDefaultApp(file, options = {}) {
  const env = options.env || process.env
  const platform = options.platform || process.platform
  const spawnImpl = options.spawnImpl || spawn
  if (env.DSH_AGENTS_QUICKLOAD_NO_READER === '1') {
    return Promise.reject(codedError('no-reader', 'No application is associated with Markdown files.'))
  }
  if (env.DSH_AGENTS_QUICKLOAD_NO_OPEN === '1') return Promise.resolve()
  let command
  let args
  let childEnv = env
  let childOptions = {}
  if (platform === 'win32') {
    const systemRoot = env.SystemRoot || env.SYSTEMROOT || 'C:\\Windows'
    command = path.join(systemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
    args = [
      '-NoProfile',
      '-NonInteractive',
      '-Command',
      'try { Start-Process -FilePath $env:DSH_AGENTS_QUICKLOAD_OPEN_TARGET -ErrorAction Stop } catch { [Console]::Error.WriteLine($_.Exception.Message); exit 1 }',
    ]
    childEnv = { ...env, DSH_AGENTS_QUICKLOAD_OPEN_TARGET: file }
    childOptions = { windowsHide: true }
  } else if (platform === 'darwin') {
    command = 'open'
    args = [file]
  } else {
    command = 'xdg-open'
    args = [file]
  }
  return new Promise((resolve, reject) => {
    let settled = false
    let stderr = ''
    const rejectNoReader = (detail) => {
      if (settled) return
      settled = true
      reject(codedError('no-reader', detail || 'No application is associated with Markdown files.'))
    }
    let child
    try {
      child = spawnImpl(command, args, { ...childOptions, env: childEnv, stdio: ['ignore', 'ignore', 'pipe'] })
    } catch (error) {
      rejectNoReader(error instanceof Error ? error.message : String(error))
      return
    }
    if (child.stderr && typeof child.stderr.on === 'function') {
      child.stderr.on('data', (chunk) => {
        if (stderr.length < 4096) stderr += String(chunk)
      })
    }
    child.once('error', (error) => rejectNoReader(error instanceof Error ? error.message : String(error)))
    child.once('close', (code) => {
      if (settled) return
      if (code === 0) {
        settled = true
        resolve()
      } else {
        rejectNoReader(stderr.trim() || `The default reader exited with code ${code}.`)
      }
    })
  })
}

/**
 * Adopt text saved by an external editor in the workspace backup. Empty or
 * oversized files never replace the last valid library content.
 */
async function syncBackup(store, workspace, id) {
  const item = await store.get(id)
  if (!item) throw codedError('preset-missing', 'Preset not found. It may have been removed elsewhere.')
  const location = backupLocation(workspace, item)
  let text
  let missing = false
  try {
    text = await fs.readFile(location.file, 'utf8')
  } catch (error) {
    if (error && error.code === 'ENOENT') missing = true
    else throw error
  }
  if (missing || text === item.content) return { item, location, changed: false, missing }
  if (!text.trim()) throw codedError('backup-empty', 'The saved backup is empty. The preset library was not changed.')
  if (text.length > MAX_PRESET_CHARS) {
    throw codedError('backup-too-large', 'The saved backup exceeds the preset size limit. The preset library was not changed.')
  }
  const updated = await store.update(id, text)
  return { item: updated.item, previous: updated.previous, location, changed: true, missing: false }
}

async function libraryCommand(ctx, store, { agent, rawInput }) {
  const text = typeof rawInput === 'string' ? rawInput.trim() : ''
  let request
  try {
    request = JSON.parse(text)
  } catch {
    return fail('Library payload must be JSON.')
  }
  if (!request || typeof request !== 'object' || Array.isArray(request) || typeof request.action !== 'string') {
    return fail('Library payload must be an object with an action.')
  }

  try {
    const action = request.action
    if (action === 'list') return await libraryReply(ctx, agent, store)

    if (action === 'add') {
      if (!Array.isArray(request.files) || request.files.length === 0) return fail('No files were provided.')
      const workspace = workspaceOf(ctx, agent)
      const added = await addFiles(ctx, agent, store, workspace, request.files)
      return await libraryReply(ctx, agent, store, added)
    }

    if (action === 'import-legacy') {
      if (!Array.isArray(request.items) || request.items.length === 0) return fail('No legacy presets were provided.')
      const workspace = workspaceOf(ctx, agent)
      const existing = await store.list()
      const existingIds = new Set(existing.map((item) => item.id))
      const incoming = []
      for (const item of request.items) {
        if (!item || typeof item.id !== 'string' || !item.id.trim()) {
          incoming.push(item)
          continue
        }
        if (existingIds.has(item.id)) continue
        existingIds.add(item.id)
        incoming.push(item)
      }
      const added =
        incoming.length > 0
          ? await addFiles(ctx, agent, store, workspace, incoming)
          : { added: [], problems: [], warnings: [] }
      return await libraryReply(ctx, agent, store, added)
    }

    if (action === 'update') {
      if (typeof request.id !== 'string' || !request.id) return fail('Preset id is required.')
      const workspace = workspaceOf(ctx, agent)
      const updated = await store.update(request.id, request.content)
      if (!workspace) {
        return await libraryReply(ctx, agent, store, { preset: updated.item, warnings: ['backup-skipped'] })
      }
      try {
        await ensureBackup(workspace, updated.item)
      } catch (error) {
        let rollbackOk = true
        try {
          await store.restore(updated.previous)
        } catch {
          rollbackOk = false
        }
        if (rollbackOk) {
          // Best effort: the previous backup may already be intact even if this retry fails.
          try {
            await ensureBackup(workspace, updated.previous)
          } catch {
            /* the canonical library was restored; report the original backup failure */
          }
        }
        const detail = error instanceof Error ? error.message : String(error)
        return fail(
          rollbackOk
            ? `Could not write the workspace backup, so the update was rolled back: ${detail}`
            : `Could not write the workspace backup and rollback also failed: ${detail}`,
        )
      }
      return await libraryReply(ctx, agent, store, { preset: updated.item, warnings: [] })
    }

    if (action === 'rename') {
      if (typeof request.id !== 'string' || !request.id) return fail('Preset id is required.')
      if (typeof request.name !== 'string' || !request.name.trim()) return fail('Preset name cannot be empty.')
      const renamed = await store.rename(request.id, request.name)
      return await libraryReply(ctx, agent, store, { preset: renamed })
    }

    if (action === 'remove') {
      if (typeof request.id !== 'string' || !request.id) return fail('Preset id is required.')
      const removed = await store.remove(request.id)
      return await libraryReply(ctx, agent, store, { removedId: removed.id })
    }

    if (action === 'open-folder') {
      if (typeof request.id !== 'string' || !request.id) return fail('Preset id is required.')
      const workspace = workspaceOf(ctx, agent)
      if (!workspace) return fail('Workspace directory is unavailable.')
      const synced = await syncBackup(store, workspace, request.id)
      const location = synced.missing ? await ensureBackup(workspace, synced.item) : synced.location
      await launchFolder(location.dir)
      return await libraryReply(ctx, agent, store, {
        openedPath: location.dir,
        relativePath: location.relativeDir,
        backupFile: path.basename(location.file),
        changed: synced.changed,
      })
    }

    if (action === 'open-content') {
      if (typeof request.id !== 'string' || !request.id) return fail('Preset id is required.')
      const workspace = workspaceOf(ctx, agent)
      if (!workspace) return fail('Workspace directory is unavailable.')
      const synced = await syncBackup(store, workspace, request.id)
      const location = synced.missing ? await ensureBackup(workspace, synced.item) : synced.location
      await openWithDefaultApp(location.file)
      return await libraryReply(ctx, agent, store, {
        openedPath: location.file,
        relativePath: location.relativeFile,
        backupFile: path.basename(location.file),
        changed: synced.changed,
      })
    }

    if (action === 'sync') {
      if (typeof request.id !== 'string' || !request.id) return fail('Preset id is required.')
      const workspace = workspaceOf(ctx, agent)
      if (!workspace) return fail('Workspace directory is unavailable.')
      const synced = await syncBackup(store, workspace, request.id)
      return await libraryReply(ctx, agent, store, {
        changed: synced.changed,
        preset: synced.item,
        warnings: synced.missing ? ['backup-missing'] : [],
      })
    }

    return fail(`Unknown library action: ${action}`)
  } catch (error) {
    if (error && typeof error.libraryCode === 'string') return failure(error.libraryCode, error.message)
    return fail(error instanceof Error ? error.message : String(error))
  }
}

function sendJson(res, status, payload, headers = {}) {
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...headers,
  })
  res.end(body)
}

function readLibraryBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const declared = Number(req.headers && req.headers['content-length'])
    if (Number.isFinite(declared) && declared > maxBytes) {
      req.resume()
      resolve({ status: 413, error: 'The preset library request is too large.' })
      return
    }
    let size = 0
    let settled = false
    const chunks = []
    const cleanup = () => {
      req.off('data', onData)
      req.off('end', onEnd)
      req.off('error', onError)
      req.off('aborted', onAborted)
    }
    const fail = (status, error) => {
      if (settled) return
      settled = true
      cleanup()
      req.resume()
      resolve({ status, error })
    }
    const onData = (chunk) => {
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
      size += buffer.length
      if (size > maxBytes) {
        fail(413, 'The preset library request is too large.')
        return
      }
      chunks.push(buffer)
    }
    const onEnd = () => {
      if (settled) return
      settled = true
      cleanup()
      if (size === 0) {
        resolve({ status: 400, error: 'The request body is empty.' })
        return
      }
      try {
        const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8').replace(/^\uFEFF/, ''))
        resolve({ value: parsed })
      } catch {
        resolve({ status: 400, error: 'The request body must be valid JSON.' })
      }
    }
    const onError = (error) => {
      if (settled) return
      settled = true
      cleanup()
      reject(error)
    }
    const onAborted = () => {
      if (settled) return
      settled = true
      cleanup()
      reject(new Error('The request was aborted.'))
    }
    req.on('data', onData)
    req.once('end', onEnd)
    req.once('error', onError)
    req.once('aborted', onAborted)
  })
}

async function resolveLibraryAgent(ctx, sessionId) {
  const controller = typeof ctx.get === 'function' ? ctx.get('sessionController') : null
  if (!controller || typeof controller.resolveAgent !== 'function') {
    return { status: 503, error: 'The host session service is unavailable.' }
  }
  const found = await controller.resolveAgent(sessionId)
  if (found && found.agent) return { agent: found.agent }
  const failure = found && found.error
  const code = failure && typeof failure.code === 'string' ? failure.code : undefined
  let status = 404
  if (code === 'session/writer-held' || code === 'session/agent-busy') status = 409
  else if (code === 'gateway/internal') status = 500
  return {
    status,
    code,
    error: failure && typeof failure.message === 'string' ? failure.message : 'The conversation is unavailable.',
  }
}

/**
 * JSON endpoint used by the Web panel. Library reads and edits do not enter the
 * conversation event log; only loading/unloading presets uses a conversation command.
 */
export function createLibraryApiHandler(ctx, store, { maxBodyBytes = MAX_LIBRARY_BODY_BYTES } = {}) {
  return async function libraryApiHandler(req, res) {
    try {
      if (req.method !== 'POST') {
        sendJson(res, 405, { ok: false, error: 'Method not allowed.' }, { Allow: 'POST' })
        return
      }
      const contentType = String((req.headers && req.headers['content-type']) || '').split(';', 1)[0].trim().toLowerCase()
      if (contentType !== 'application/json') {
        sendJson(res, 415, { ok: false, error: 'Content-Type must be application/json.' })
        return
      }
      const body = await readLibraryBody(req, maxBodyBytes)
      if (body.error) {
        sendJson(res, body.status, { ok: false, error: body.error })
        return
      }
      const request = body.value
      if (!request || typeof request !== 'object' || Array.isArray(request)) {
        sendJson(res, 400, { ok: false, error: 'The request body must be a JSON object.' })
        return
      }
      if (typeof request.sessionId !== 'string' || !request.sessionId.trim()) {
        sendJson(res, 400, { ok: false, error: 'A conversation id is required.' })
        return
      }
      if (typeof request.action !== 'string') {
        sendJson(res, 400, { ok: false, error: 'A library action is required.' })
        return
      }
      const resolved = await resolveLibraryAgent(ctx, request.sessionId.trim())
      if (!resolved.agent) {
        sendJson(res, resolved.status, { ok: false, error: resolved.error, ...(resolved.code ? { code: resolved.code } : {}) })
        return
      }
      const { sessionId: _sessionId, ...payload } = request
      const result = await libraryCommand(ctx, store, { agent: resolved.agent, rawInput: JSON.stringify(payload) })
      if (!result || result.kind !== 'success') {
        sendJson(res, 400, {
          ok: false,
          error: result && typeof result.text === 'string' ? result.text : 'Preset library action failed.',
          ...(result && typeof result.code === 'string' ? { code: result.code } : {}),
        })
        return
      }
      if (typeof result.text !== 'string' || !result.text.startsWith(REPLY_PREFIX)) {
        sendJson(res, 500, { ok: false, error: 'The preset library returned an invalid response.' })
        return
      }
      let reply
      try {
        reply = JSON.parse(result.text.slice(REPLY_PREFIX.length))
      } catch {
        sendJson(res, 500, { ok: false, error: 'The preset library returned an invalid response.' })
        return
      }
      sendJson(res, 200, { ok: true, ...reply })
    } catch (error) {
      try {
        if (typeof ctx.logger?.warn === 'function') ctx.logger.warn(error)
      } catch {
        /* logging must not break the response */
      }
      if (!res.headersSent && !res.writableEnded) {
        sendJson(res, 500, { ok: false, error: 'The preset library request failed.' })
      } else if (!res.writableEnded) {
        res.end()
      }
    }
  }
}

export async function apply(ctx) {
  const store = new PresetStore()
  await ctx.sessionProjections.register(agentsQuickloadProjection)
  ctx.effect(
    () =>
      ctx.commands.register({
        name: 'agents-quickload',
        description: 'Load custom AGENTS Markdown presets into the current conversation.',
        recordInput: false,
        handler: (invocation) => loadCommand(ctx, store, invocation),
      }),
    'agents-quickload: command',
  )
  ctx.effect(
    () =>
      ctx.commands.register({
        name: 'agents-quickload-unload',
        description: 'Unload custom AGENTS Markdown presets from the current conversation.',
        recordInput: false,
        handler: (invocation) => unloadCommand(ctx, invocation),
      }),
    'agents-quickload: unload command',
  )
  ctx.effect(
    () =>
      ctx.commands.register({
        name: 'agents-quickload-library',
        description: 'Manage the local AGENTS preset library and its workspace backups.',
        recordInput: false,
        handler: (invocation) => libraryCommand(ctx, store, invocation),
      }),
    'agents-quickload: library command',
  )
  // Web routes are optional: CLI hosts do not provide webServer. Register the
  // route in a child fiber once that service exists instead of making it a
  // required dependency of this plugin.
  const registerLibraryApi = (webCtx) => {
    webCtx.effect(
      () =>
        webCtx.webServer.register({
          kind: 'exact',
          path: LIBRARY_API_PATH,
          handler: createLibraryApiHandler(ctx, store),
        }),
      'agents-quickload: library API',
    )
  }
  if (typeof ctx.inject === 'function') {
    ctx.inject(['webServer'], registerLibraryApi)
  } else {
    const webServer = typeof ctx.get === 'function' ? ctx.get('webServer') : undefined
    if (webServer && typeof webServer.register === 'function') {
      ctx.effect(
        () =>
          webServer.register({
            kind: 'exact',
            path: LIBRARY_API_PATH,
            handler: createLibraryApiHandler(ctx, store),
          }),
        'agents-quickload: library API',
      )
    }
  }
}
