import { randomUUID } from 'node:crypto'

export const inject = ['commands', 'sessionProjections']

const MAX_ITEMS = 80
const MAX_NAME_CHARS = 80
const MAX_PRESET_CHARS = 200000
const MAX_TOTAL_CHARS = 400000

function fail(text) {
  return { kind: 'error', text }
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

function normalizePayload(rawInput) {
  const text = typeof rawInput === 'string' ? rawInput.trim() : ''
  if (text.length === 0) {
    return { error: 'Usage: /agents-quickload {"items":[{"name":"...","content":"..."}]}' }
  }
  let parsed
  try {
    parsed = JSON.parse(text)
  } catch {
    return { error: 'Invalid JSON payload.' }
  }
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.items)) {
    return { error: 'Payload must be {"items":[{"name":"...","content":"..."}]}.' }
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
    return { error: 'Usage: /agents-quickload-unload {"names":["..."]}' }
  }
  let parsed
  try {
    parsed = JSON.parse(text)
  } catch {
    return { error: 'Invalid JSON payload.' }
  }
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.names)) {
    return { error: 'Payload must be {"names":["..."]}.' }
  }
  if (parsed.names.length === 0) return { error: 'No presets to unload.' }
  if (parsed.names.length > MAX_ITEMS) {
    return { error: `Too many presets in one unload (max ${MAX_ITEMS}).` }
  }
  const names = []
  for (const raw of parsed.names) {
    if (typeof raw !== 'string') return { error: 'Each preset name must be a string.' }
    const name = raw.trim().slice(0, MAX_NAME_CHARS)
    if (name.length === 0) return { error: 'Preset name cannot be empty.' }
    if (!names.includes(name)) names.push(name)
  }
  return { names }
}

function createPresetMessage(item) {
  const text = `<agents-preset name="${escapeXmlAttr(item.name)}">\n${item.content}\n</agents-preset>`
  return {
    id: randomUUID(),
    role: 'user',
    content: [{ type: 'text', text }],
    source: { kind: 'agents-quickload', form: 'instructions' },
  }
}

function presetNameOf(message) {
  if (!message || typeof message !== 'object') return null
  const source = message.source
  if (!source || source.kind !== 'agents-quickload') return null
  const content = Array.isArray(message.content) ? message.content : []
  for (const block of content) {
    if (!block || block.type !== 'text' || typeof block.text !== 'string') continue
    const match = /^<agents-preset name="([^"]*)">/.exec(block.text)
    if (match) return unescapeXmlAttr(match[1])
  }
  return null
}

const PROJECTION_KEY = 'agentsQuickload'
const PROJECTION_QUEUES = ['next-turn', 'next-step']

function emptyProjectionState() {
  return {
    queues: { 'next-turn': [], 'next-step': [] },
    visible: [],
    names: [],
  }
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
    if (!Array.isArray(queue) || queue.some((name) => name !== null && typeof name !== 'string')) {
      throw new Error(`Invalid agentsQuickload projection state: queue ${target}.`)
    }
  }
  if (!Array.isArray(value.visible)) {
    throw new Error('Invalid agentsQuickload projection state: visible.')
  }
  for (const entry of value.visible) {
    if (!entry || typeof entry !== 'object' || !Number.isSafeInteger(entry.seq) || typeof entry.name !== 'string') {
      throw new Error('Invalid agentsQuickload projection state: visible entry.')
    }
  }
  if (!Array.isArray(value.names) || value.names.some((name) => typeof name !== 'string')) {
    throw new Error('Invalid agentsQuickload projection state: names.')
  }
  return value
}

function projectionViewParse(value) {
  if (!Array.isArray(value) || value.some((name) => typeof name !== 'string')) {
    throw new Error('Invalid agentsQuickload projection view.')
  }
  return value
}

function deriveLoadedNames(queues, visible) {
  const set = new Set()
  for (const target of PROJECTION_QUEUES) {
    for (const name of queues[target]) if (name) set.add(name)
  }
  for (const entry of visible) if (entry.name) set.add(entry.name)
  return Array.from(set).sort()
}

function withProjectionNames(state) {
  const names = deriveLoadedNames(state.queues, state.visible)
  const prev = state.names
  const same = Array.isArray(prev) && prev.length === names.length && prev.every((name, i) => name === names[i])
  return { ...state, names: same ? prev : names }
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
    const inserted = Array.isArray(data.inserted) ? data.inserted.map((message) => presetNameOf(message)) : []
    if (inserted.length === 0 && removedCount === 0) return state
    const nextQueue = queue.slice()
    nextQueue.splice(start, removedCount, ...inserted)
    return withProjectionNames({
      ...state,
      queues: { ...state.queues, [data.target]: nextQueue },
    })
  }
  const surfaceOp = event.surfaceOp
  if (surfaceOp === 'append') {
    if (event.type !== 'user/message') return state
    const name = presetNameOf(event.data)
    if (!name) return state
    return withProjectionNames({ ...state, visible: [...state.visible, { seq: event.seq, name }] })
  }
  if (surfaceOp && typeof surfaceOp === 'object' && surfaceOp.op === 'replace') {
    const startSeq = surfaceOp.startSeq
    const endSeq = surfaceOp.endSeq
    if (!Number.isSafeInteger(startSeq) || !Number.isSafeInteger(endSeq) || startSeq > endSeq) return state
    const visible = state.visible.filter((entry) => entry.seq < startSeq || entry.seq > endSeq)
    const name = event.type === 'user/message' ? presetNameOf(event.data) : null
    if (visible.length === state.visible.length && !name) return state
    return withProjectionNames({
      ...state,
      visible: name ? [...visible, { seq: event.seq, name }] : visible,
    })
  }
  return state
}

const agentsQuickloadProjection = {
  key: PROJECTION_KEY,
  stateSchema: { parse: projectionStateParse },
  stateVersion: 1,
  init: () => emptyProjectionState(),
  apply: applyProjection,
  wire: {
    viewSchema: { parse: projectionViewParse },
    view: (state) => state.names,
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

async function unloadCommand(ctx, { agent, rawInput }) {
  const payload = normalizeUnloadPayload(rawInput)
  if (payload.error) return fail(payload.error)
  const names = new Set(payload.names)
  let removed = 0

  const inbox = agent && agent.inbox
  if (inbox) {
    const pending = []
    if (Array.isArray(inbox.nextStep)) pending.push(...inbox.nextStep)
    if (Array.isArray(inbox.nextTurn)) pending.push(...inbox.nextTurn)
    for (const message of pending) {
      const name = presetNameOf(message)
      if (name && names.has(name) && typeof inbox.remove === 'function' && inbox.remove(message.id)) removed += 1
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
      const name = presetNameOf(event.data)
      if (name && names.has(name)) targets.push(event)
    }
    if (targets.length > 0) {
      const originalCtx = ctx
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
                shadowedTokenCount: shadowPriceOf(originalCtx, session, event),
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

export async function apply(ctx) {
  await ctx.sessionProjections.register(agentsQuickloadProjection)
  ctx.effect(
    () =>
      ctx.commands.register({
        name: 'agents-quickload',
        description: 'Load custom AGENTS Markdown presets into the current conversation.',
        recordInput: false,
        handler: ({ agent, rawInput }) => {
          const payload = normalizePayload(rawInput)
          if (payload.error) return fail(payload.error)
          for (const item of payload.items) agent.inject(createPresetMessage(item))
          const names = payload.items.map((item) => item.name).join(', ')
          return {
            kind: 'success',
            text: `Loaded ${payload.items.length} AGENTS preset(s) into this conversation: ${names}`,
          }
        },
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
}
