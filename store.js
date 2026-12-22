import { createHash, randomUUID } from 'node:crypto'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export const MAX_ITEMS = 80
export const MAX_NAME_CHARS = 80
export const MAX_PRESET_CHARS = 200000
export const MAX_TOTAL_CHARS = 400000
export const BACKUP_DIR_NAME = '.dsh-agents-quickload'

export function defaultLibraryDir() {
  return process.env.DSH_AGENTS_QUICKLOAD_HOME || path.join(os.homedir(), '.dsh', 'agents-quickload')
}

function charLength(value) {
  return Array.from(value).length
}

function sliceChars(value, max) {
  const chars = Array.from(value)
  return chars.length <= max ? value : chars.slice(0, max).join('')
}

export function normalizePresetName(value, fallback = 'Untitled') {
  if (typeof value !== 'string') return fallback
  const cleaned = value.replace(/[\u0000-\u001f\u007f]/g, ' ').trim()
  if (!cleaned) return fallback
  return sliceChars(cleaned, MAX_NAME_CHARS)
}

function hashContent(content) {
  return createHash('sha256').update(content, 'utf8').digest('hex').slice(0, 16)
}

/**
 * Deterministic, local-only Markdown checks. No model calls and no preset
 * contents are ever sent anywhere by this module.
 */
export function evaluateMarkdown(content) {
  const issues = []
  const add = (code, extra = {}) => {
    if (!issues.some((issue) => issue.code === code && issue.line === extra.line)) {
      issues.push({ code, ...extra })
    }
  }
  if (typeof content !== 'string' || content.trim().length === 0) {
    add('empty')
    return { status: 'issue', issues }
  }
  if (content.length > MAX_PRESET_CHARS) add('oversized', { count: content.length })
  if (content.includes('\ufffd')) add('replacement-char', { count: content.split('\ufffd').length - 1 })

  let controlCount = 0
  let invisibleCount = 0
  let surrogateCount = 0
  for (let i = 0; i < content.length; i += 1) {
    const code = content.charCodeAt(i)
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = content.charCodeAt(i + 1)
      if (next >= 0xdc00 && next <= 0xdfff) i += 1
      else surrogateCount += 1
      continue
    }
    if (code >= 0xdc00 && code <= 0xdfff) {
      surrogateCount += 1
      continue
    }
    if ((code < 0x20 && code !== 0x09 && code !== 0x0a && code !== 0x0d) || code === 0x7f) controlCount += 1
    const invisible =
      code === 0x00ad ||
      code === 0x200b ||
      code === 0x200e ||
      code === 0x200f ||
      code === 0x202a ||
      code === 0x202b ||
      code === 0x202c ||
      code === 0x202d ||
      code === 0x202e ||
      (code >= 0x2060 && code <= 0x2064) ||
      (code >= 0x2066 && code <= 0x206f) ||
      (code === 0xfeff && i !== 0)
    if (invisible) invisibleCount += 1
  }
  if (controlCount > 0) add('control-char', { count: controlCount })
  if (invisibleCount > 0) add('invisible-char', { count: invisibleCount })
  if (surrogateCount > 0) add('unpaired-surrogate', { count: surrogateCount })

  const lines = content.replace(/^\ufeff/, '').split(/\r\n|\n|\r/)
  if (lines[0] === '---' && /^[\w-]+\s*:/.test(lines[1] || '')) {
    let closed = false
    for (let i = 1; i < lines.length; i += 1) {
      if (lines[i] === '---' || lines[i] === '...') {
        closed = true
        break
      }
    }
    if (!closed) add('unclosed-frontmatter', { line: 1 })
  }

  let fence = null
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]
    const match = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line)
    if (!fence) {
      if (!match) continue
      if (match[1][0] === '`' && match[2].includes('`')) continue
      fence = { char: match[1][0], length: match[1].length, line: i + 1 }
      continue
    }
    if (match && match[1][0] === fence.char && match[1].length >= fence.length && match[2].trim() === '') {
      fence = null
    }
  }
  if (fence) add('unclosed-fence', { line: fence.line })

  return { status: issues.length === 0 ? 'ok' : 'issue', issues }
}

/**
 * Keep the original md/markdown basename where possible. Only characters that
 * are unsafe in a Windows filename are replaced.
 */
export function sanitizeBackupFilename(input) {
  let raw = typeof input === 'string' ? input : ''
  raw = raw.replace(/\\/g, '/')
  raw = raw.split('/').filter(Boolean).pop() || ''
  raw = raw.replace(/[\u0000-\u001f\u007f<>:"/\\|?*]/g, '_').trim()
  const extMatch = /(\.(?:md|markdown))$/i.exec(raw)
  const ext = extMatch ? extMatch[1] : '.md'
  let base = extMatch ? raw.slice(0, -ext.length) : raw
  base = base.replace(/^[.\s]+/, '').replace(/[.\s]+$/g, '')
  if (!base) base = 'preset'
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(base)) base = '_' + base
  base = sliceChars(base, 120)
  return base + ext
}

function fail(message) {
  throw new Error(message)
}

function normalizeStoredItem(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) fail('Preset library entry is not an object.')
  if (typeof raw.id !== 'string' || !/^[A-Za-z0-9_-]{4,100}$/.test(raw.id)) fail('Preset library entry has an invalid id.')
  if (typeof raw.name !== 'string' || typeof raw.content !== 'string' || typeof raw.sourceName !== 'string') {
    fail('Preset library entry is missing name, content, or sourceName.')
  }
  const now = new Date().toISOString()
  return {
    id: raw.id,
    name: normalizePresetName(raw.name),
    sourceName: sanitizeBackupFilename(raw.sourceName),
    content: raw.content,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : now,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : now,
    revision: hashContent(raw.content),
  }
}

function withHealth(item) {
  return { ...item, health: evaluateMarkdown(item.content) }
}

export class PresetStore {
  constructor(options = {}) {
    this.dataDir = options.dataDir || defaultLibraryDir()
    this.libraryFile = path.join(this.dataDir, 'library.json')
    this._queue = Promise.resolve()
  }

  async _read() {
    let raw
    try {
      raw = await fs.readFile(this.libraryFile, 'utf8')
    } catch (error) {
      if (error && error.code === 'ENOENT') return { version: 2, presets: [] }
      throw error
    }
    let data
    try {
      data = JSON.parse(raw)
    } catch {
      fail('Preset library is damaged (invalid JSON). It was not overwritten.')
    }
    if (!data || data.version !== 2 || !Array.isArray(data.presets)) {
      fail('Preset library has an unsupported format. It was not overwritten.')
    }
    const seen = new Set()
    const presets = []
    for (const entry of data.presets) {
      const item = normalizeStoredItem(entry)
      if (seen.has(item.id)) fail('Preset library contains duplicate ids. It was not overwritten.')
      seen.add(item.id)
      presets.push(item)
    }
    if (presets.length > MAX_ITEMS) fail('Preset library exceeds the supported item count.')
    return { version: 2, presets }
  }

  async _write(data) {
    await fs.mkdir(this.dataDir, { recursive: true })
    const tmp = path.join(this.dataDir, `.library-${process.pid}-${randomUUID()}.tmp`)
    await fs.writeFile(tmp, JSON.stringify(data, null, 2), 'utf8')
    try {
      await fs.rename(tmp, this.libraryFile)
    } catch (error) {
      await fs.rm(tmp, { force: true }).catch(() => {})
      throw error
    }
  }

  _serial(task) {
    const next = this._queue.then(task, task)
    this._queue = next.catch(() => {})
    return next
  }

  async list() {
    await this._queue
    const data = await this._read()
    return data.presets.map(withHealth)
  }

  async get(id) {
    const presets = await this.list()
    return presets.find((preset) => preset.id === id) || null
  }

  _addUnlocked(data, input) {
    if (!input || typeof input !== 'object') fail('Invalid preset input.')
    if (typeof input.content !== 'string' || input.content.trim().length === 0) fail('Preset content cannot be empty.')
    if (input.content.length > MAX_PRESET_CHARS) fail(`Preset exceeds ${MAX_PRESET_CHARS} characters.`)
    if (data.presets.length >= MAX_ITEMS) fail(`Preset limit reached (${MAX_ITEMS}).`)
    let id = typeof input.id === 'string' && /^[A-Za-z0-9_-]{4,100}$/.test(input.id) ? input.id : `aq-${randomUUID()}`
    while (data.presets.some((preset) => preset.id === id)) id = `aq-${randomUUID()}`
    const now = new Date().toISOString()
    const item = normalizeStoredItem({
      id,
      name: normalizePresetName(input.name),
      sourceName: sanitizeBackupFilename(input.sourceName || input.fileName || `${normalizePresetName(input.name)}.md`),
      content: input.content,
      createdAt: now,
      updatedAt: now,
    })
    data.presets.push(item)
    return item
  }

  async add(input) {
    return this._serial(async () => {
      const data = await this._read()
      const item = this._addUnlocked(data, input)
      await this._write(data)
      return withHealth(item)
    })
  }

  async addMany(inputs) {
    return this._serial(async () => {
      const data = await this._read()
      const snapshot = data.presets.map((item) => ({ ...item }))
      const added = []
      const problems = []
      for (const input of Array.isArray(inputs) ? inputs : []) {
        const fileName = input && typeof input.fileName === 'string' ? input.fileName : ''
        try {
          if (!input || typeof input.content !== 'string' || input.content.trim().length === 0) {
            problems.push({ file: fileName, code: 'empty' })
            continue
          }
          if (input.content.length > MAX_PRESET_CHARS) {
            problems.push({ file: fileName, code: 'too-large' })
            continue
          }
          if (data.presets.length >= MAX_ITEMS) {
            problems.push({ file: fileName, code: 'too-many' })
            continue
          }
          added.push(this._addUnlocked(data, input))
        } catch (error) {
          problems.push({ file: fileName, code: 'invalid', detail: error.message })
        }
      }
      if (added.length === 0) return { added: [], problems }
      try {
        await this._write(data)
      } catch (error) {
        data.presets = snapshot
        throw error
      }
      return { added: added.map(withHealth), problems }
    })
  }

  async update(id, content) {
    return this._serial(async () => {
      const data = await this._read()
      const item = data.presets.find((preset) => preset.id === id)
      if (!item) fail('Preset not found. It may have been removed elsewhere.')
      if (typeof content !== 'string' || content.trim().length === 0) fail('Preset content cannot be empty.')
      if (content.length > MAX_PRESET_CHARS) fail(`Preset exceeds ${MAX_PRESET_CHARS} characters.`)
      const previous = { ...item }
      item.content = content
      item.revision = hashContent(content)
      item.updatedAt = new Date().toISOString()
      try {
        await this._write(data)
      } catch (error) {
        Object.assign(item, previous)
        throw error
      }
      return { item: withHealth(item), previous }
    })
  }

  async restore(previous) {
    return this._serial(async () => {
      const data = await this._read()
      const index = data.presets.findIndex((preset) => preset.id === previous.id)
      if (index < 0) return
      data.presets[index] = normalizeStoredItem(previous)
      await this._write(data)
    })
  }

  async rename(id, name) {
    const nextName = normalizePresetName(name, '')
    if (!nextName) fail('Preset name cannot be empty.')
    return this._serial(async () => {
      const data = await this._read()
      const item = data.presets.find((preset) => preset.id === id)
      if (!item) fail('Preset not found. It may have been removed elsewhere.')
      item.name = nextName
      item.updatedAt = new Date().toISOString()
      await this._write(data)
      return withHealth(item)
    })
  }

  async remove(id) {
    return this._serial(async () => {
      const data = await this._read()
      const index = data.presets.findIndex((preset) => preset.id === id)
      if (index < 0) fail('Preset not found. It may have been removed elsewhere.')
      const [removed] = data.presets.splice(index, 1)
      await this._write(data)
      return withHealth(removed)
    })
  }
}

export function backupLocation(workspace, item) {
  if (typeof workspace !== 'string' || !path.isAbsolute(workspace)) fail('Workspace directory is unavailable.')
  const dir = path.join(workspace, BACKUP_DIR_NAME, item.id)
  const file = path.join(dir, sanitizeBackupFilename(item.sourceName))
  return {
    dir,
    file,
    relativeDir: path.join(BACKUP_DIR_NAME, item.id),
    relativeFile: path.join(BACKUP_DIR_NAME, item.id, path.basename(file)),
  }
}

export async function ensureBackup(workspace, item) {
  const location = backupLocation(workspace, item)
  await fs.mkdir(location.dir, { recursive: true })
  await fs.writeFile(location.file, item.content, 'utf8')
  return location
}
