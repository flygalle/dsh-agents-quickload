import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdtemp, mkdir, rm, readdir, writeFile, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { createLibraryApiHandler } from './index.js'
import { PresetStore } from './store.js'

process.env.DSH_AGENTS_QUICKLOAD_NO_OPEN = '1'
const root = await mkdtemp(path.join(tmpdir(), 'aq-http-'))
const workspace = path.join(root, 'workspace')
await mkdir(workspace, { recursive: true })
const store = new PresetStore({ dataDir: path.join(root, 'library') })
const agent = { id: 'sess-1', session: { id: 'sess-1' }, inject() {} }
const ctx = {
  get(name) {
    if (name === 'sessionController') {
      return { async resolveAgent(id) { return id === 'sess-1' ? { agent } : { error: { code: 'session/not-found', message: 'Session not found.' } } } }
    }
    if (name === 'workingDirectory') return { get: (session) => (session === agent.session ? workspace : undefined) }
    return undefined
  },
  logger: { warn() {} },
}
const handler = createLibraryApiHandler(ctx, store, { maxBodyBytes: 4096 })
const server = createServer((req, res) => { void handler(req, res) })
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const url = `http://127.0.0.1:${server.address().port}/agents-quickload/api`
async function post(body, headers = { 'Content-Type': 'application/json' }) {
  const response = await fetch(url, { method: 'POST', headers, body: typeof body === 'string' ? body : JSON.stringify(body) })
  let data = null
  try { data = await response.json() } catch {}
  return { status: response.status, data, response }
}
async function filesIn(dir) {
  const out = []
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...await filesIn(full))
    else out.push(path.relative(workspace, full).replaceAll('\\', '/'))
  }
  return out
}
try {
  let response = await fetch(url)
  assert.equal(response.status, 405)
  assert.equal(response.headers.get('allow'), 'POST')
  assert.equal(response.headers.get('cache-control'), 'no-store')

  let r = await post('hello', { 'Content-Type': 'text/plain' })
  assert.equal(r.status, 415)
  assert.equal(r.data.ok, false)
  r = await post('{broken')
  assert.equal(r.status, 400)
  r = await post('')
  assert.equal(r.status, 400)
  r = await post([])
  assert.equal(r.status, 400)
  r = await post({ action: 'list' })
  assert.equal(r.status, 400)
  r = await post({ sessionId: 'sess-1' })
  assert.equal(r.status, 400)
  r = await post({ sessionId: 'missing', action: 'list' })
  assert.equal(r.status, 404)
  assert.equal(r.data.code, 'session/not-found')
  r = await post({ sessionId: 'sess-1', action: 'bogus' })
  assert.equal(r.status, 400)
  assert.match(r.data.error, /Unknown library action/)

  r = await post({ sessionId: 'sess-1', action: 'list' })
  assert.equal(r.status, 200)
  assert.equal(r.data.ok, true)
  assert.deepEqual(r.data.presets, [])
  assert.deepEqual(r.data.estimates, {})
  assert.equal(r.data.context, null)

  r = await post({ sessionId: 'sess-1', action: 'add', files: [
    { fileName: 'alpha.md', name: 'Alpha', content: '# Alpha\n\nFollow these instructions.\n' },
    { fileName: 'bad.md', name: 'Bad', content: '```\nunclosed' },
  ] })
  assert.equal(r.status, 200)
  assert.equal(r.data.added.length, 2)
  assert.deepEqual(r.data.problems, [])
  assert.equal(r.data.presets.length, 2)
  const alpha = r.data.presets.find((item) => item.name === 'Alpha')
  const bad = r.data.presets.find((item) => item.name === 'Bad')
  assert.ok(alpha && bad)
  assert.equal(alpha.health.status, 'ok')
  assert.equal(bad.health.status, 'issue')
  const backups = await filesIn(workspace)
  assert.equal(backups.length, 2)
  assert.ok(backups.every((item) => item.startsWith('.dsh-agents-quickload/') && item.endsWith('.md')))

  r = await post({ sessionId: 'sess-1', action: 'rename', id: bad.id, name: 'Renamed' })
  assert.equal(r.status, 200)
  assert.equal(r.data.presets.find((item) => item.id === bad.id).name, 'Renamed')
  r = await post({ sessionId: 'sess-1', action: 'update', id: alpha.id, content: '# Alpha\n\nUpdated and healthy.\n' })
  assert.equal(r.status, 200)
  assert.equal(r.data.preset.health.status, 'ok')
  assert.match(r.data.presets.find((item) => item.id === alpha.id).content, /Updated and healthy/)
  r = await post({ sessionId: 'sess-1', action: 'open-folder', id: alpha.id })
  assert.equal(r.status, 200)
  assert.match(r.data.relativePath, /^\.dsh-agents-quickload[\\/]/)
  const alphaDirectory = path.join(workspace, r.data.relativePath)
  const alphaBackup = path.join(alphaDirectory, 'alpha.md')
  r = await post({ sessionId: 'sess-1', action: 'open-content', id: alpha.id })
  assert.equal(r.status, 200)
  assert.equal(r.data.openedPath, alphaBackup)
  assert.equal(r.data.relativePath, path.join(r.data.relativePath.split(path.sep)[0], alpha.id, 'alpha.md'))
  assert.equal(r.data.backupFile, 'alpha.md')
  assert.equal(r.data.changed, false)

  const readerText = '# Alpha\n\nEdited in the local reader.\n'
  await writeFile(alphaBackup, readerText, 'utf8')
  r = await post({ sessionId: 'sess-1', action: 'sync', id: alpha.id })
  assert.equal(r.status, 200)
  assert.equal(r.data.changed, true)
  assert.equal(r.data.presets.find((item) => item.id === alpha.id).content, readerText)
  assert.equal(r.data.presets.find((item) => item.id === alpha.id).health.status, 'ok')
  r = await post({ sessionId: 'sess-1', action: 'sync', id: alpha.id })
  assert.equal(r.status, 200)
  assert.equal(r.data.changed, false)

  await writeFile(alphaBackup, '   \n', 'utf8')
  r = await post({ sessionId: 'sess-1', action: 'sync', id: alpha.id })
  assert.equal(r.status, 400)
  assert.equal(r.data.code, 'backup-empty')
  assert.match(r.data.error, /empty/i)
  assert.equal((await store.get(alpha.id)).content, readerText)
  await writeFile(alphaBackup, 'x'.repeat(200001), 'utf8')
  r = await post({ sessionId: 'sess-1', action: 'sync', id: alpha.id })
  assert.equal(r.status, 400)
  assert.equal(r.data.code, 'backup-too-large')
  assert.equal((await store.get(alpha.id)).content, readerText)

  await writeFile(alphaBackup, '# Alpha from disk\n```js\nunfinished\n', 'utf8')
  r = await post({ sessionId: 'sess-1', action: 'sync', id: alpha.id })
  assert.equal(r.status, 200)
  assert.equal(r.data.changed, true)
  assert.equal(r.data.presets.find((item) => item.id === alpha.id).health.status, 'issue')
  assert.equal(await readFile(alphaBackup, 'utf8'), '# Alpha from disk\n```js\nunfinished\n')

  process.env.DSH_AGENTS_QUICKLOAD_NO_READER = '1'
  r = await post({ sessionId: 'sess-1', action: 'open-content', id: alpha.id })
  assert.equal(r.status, 400)
  assert.equal(r.data.code, 'no-reader')
  delete process.env.DSH_AGENTS_QUICKLOAD_NO_READER

  r = await post({ sessionId: 'sess-1', action: 'remove', id: bad.id })
  assert.equal(r.status, 200)
  assert.equal(r.data.removedId, bad.id)
  assert.equal(r.data.presets.length, 1)
  assert.ok((await filesIn(workspace)).some((item) => item.endsWith('/bad.md')))
  r = await post({ sessionId: 'sess-1', action: 'list' })
  assert.equal(r.status, 200)
  assert.equal(r.data.presets.length, 1)
  assert.equal(r.data.presets[0].id, alpha.id)

  r = await post({ sessionId: 'sess-1', action: 'add', files: [{ fileName: 'too-big.md', name: 'Too big', content: 'x'.repeat(5000) }] })
  assert.equal(r.status, 413)
  assert.equal(r.data.ok, false)
  assert.equal((await store.list()).length, 1)
  console.log('http v2 tests passed: method/type/body limits, session errors, list/add/rename/update/open-folder/open-content/sync/remove, backups, persistence')
} finally {
  await new Promise((resolve) => server.close(resolve))
  await rm(root, { recursive: true, force: true })
}
