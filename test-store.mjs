import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  PresetStore,
  BACKUP_DIR_NAME,
  evaluateMarkdown,
  sanitizeBackupFilename,
  ensureBackup,
  backupLocation,
} from './store.js'

const root = await fs.mkdtemp(path.join(os.tmpdir(), 'agents-quickload-store-'))
const dataDir = path.join(root, 'profile')
const workspace = path.join(root, 'workspace')
await fs.mkdir(workspace, { recursive: true })
try {
  // Valid Markdown passes.
  assert.deepEqual(evaluateMarkdown('# Rules\n\nAlways run tests.\n'), { status: 'ok', issues: [] })
  assert.deepEqual(evaluateMarkdown('---\nname: demo\n---\nBody\n\n```js\nconst ok = true\n```\n'), { status: 'ok', issues: [] })

  const codes = (text) => evaluateMarkdown(text).issues.map((issue) => issue.code)
  assert.deepEqual(codes(''), ['empty'])
  assert.ok(codes('bad \ufffd text').includes('replacement-char'))
  assert.ok(codes('bad\u0000text').includes('control-char'))
  assert.ok(codes('bad\u200btext').includes('invisible-char'))
  assert.ok(codes('bad' + String.fromCharCode(0xd800) + 'text').includes('unpaired-surrogate'))
  assert.ok(codes('---\nname: broken\nno close').includes('unclosed-frontmatter'))
  assert.deepEqual(evaluateMarkdown('```js\nnever closed').issues, [{ code: 'unclosed-fence', line: 1 }])
  assert.equal(evaluateMarkdown('intro\n\n~~~\ncode\n~~~\n').status, 'ok')

  assert.equal(sanitizeBackupFilename('..\\evil/a:b?.md'), 'a_b_.md')
  assert.equal(sanitizeBackupFilename('CON.md'), '_CON.md')
  assert.equal(sanitizeBackupFilename('  rules  '), 'rules.md')
  assert.equal(sanitizeBackupFilename('notes.markdown'), 'notes.markdown')
  assert.equal(sanitizeBackupFilename('...'), 'preset.md')

  const store = new PresetStore({ dataDir })
  assert.deepEqual(await store.list(), [], 'missing library is an empty library')
  const first = await store.add({ name: 'First', fileName: 'First.md', content: '# First\nRule one.' })
  assert.match(first.id, /^aq-/)
  assert.equal(first.name, 'First')
  assert.equal(first.sourceName, 'First.md')
  assert.equal(first.health.status, 'ok')
  assert.match(first.revision, /^[0-9a-f]{16}$/)
  assert.equal(JSON.parse(await fs.readFile(path.join(dataDir, 'library.json'), 'utf8')).version, 2)

  // Persistence is host-side, independent of any browser storage.
  const secondStore = new PresetStore({ dataDir })
  assert.deepEqual((await secondStore.list()).map((item) => item.id), [first.id])

  const b1 = await ensureBackup(workspace, first)
  assert.equal(b1.relativeDir, path.join(BACKUP_DIR_NAME, first.id))
  assert.equal(await fs.readFile(b1.file, 'utf8'), first.content)
  assert.equal(await fs.readFile(path.join(workspace, BACKUP_DIR_NAME, first.id, 'First.md'), 'utf8'), first.content)

  const batch = await store.addMany([
    { name: 'Bad empty', fileName: 'Empty.md', content: '  \n' },
    { name: 'Second', fileName: 'Second.md', content: 'Rule two.' },
    { name: 'Too big', fileName: 'Big.md', content: 'x'.repeat(200001) },
  ])
  assert.equal(batch.added.length, 1)
  assert.deepEqual(batch.problems.map((problem) => problem.code), ['empty', 'too-large'])
  const second = batch.added[0]
  assert.equal(second.name, 'Second')
  assert.equal(second.health.status, 'ok')

  const renamed = await store.rename(first.id, '  Renamed\r\npreset  ')
  assert.equal(renamed.name, 'Renamed  preset')
  assert.equal(renamed.sourceName, 'First.md', 'renaming does not rename the backup file')
  assert.equal(renamed.content, first.content)
  assert.ok(renamed.updatedAt >= first.updatedAt)
  const b2 = backupLocation(workspace, renamed)
  assert.equal(b2.file, b1.file)

  // Update saves even when the silent check turns red, and updates the backup.
  const changed = await store.update(first.id, '```js\nnot closed')
  assert.equal(changed.item.health.status, 'issue')
  assert.deepEqual(changed.item.health.issues.map((issue) => issue.code), ['unclosed-fence'])
  assert.notEqual(changed.item.revision, first.revision)
  await ensureBackup(workspace, changed.item)
  assert.equal(await fs.readFile(b1.file, 'utf8'), '```js\nnot closed')

  // A backup failure can roll the canonical library back with restore().
  await store.restore(changed.previous)
  assert.equal((await store.get(first.id)).content, first.content)
  await ensureBackup(workspace, await store.get(first.id))
  assert.equal(await fs.readFile(b1.file, 'utf8'), first.content)

  // A name with traversal characters stays inside the preset's backup directory.
  const tricky = await store.add({ name: 'Tricky', fileName: '../../a:b?.md', content: 'Tricky body' })
  const trickyLoc = await ensureBackup(workspace, tricky)
  assert.equal(path.dirname(trickyLoc.file), trickyLoc.dir)
  assert.ok(trickyLoc.file.startsWith(path.join(workspace, BACKUP_DIR_NAME, tricky.id) + path.sep))
  assert.equal(path.basename(trickyLoc.file), 'a_b_.md')

  // A legacy id is preserved when available; duplicates receive a fresh id.
  const legacy = await store.addMany([
    { id: 'p-legacy-1', name: 'Legacy one', content: 'One' },
    { id: 'p-legacy-1', name: 'Legacy duplicate', content: 'Two' },
  ])
  assert.equal(legacy.added.length, 2)
  assert.equal(legacy.added[0].id, 'p-legacy-1')
  assert.notEqual(legacy.added[1].id, 'p-legacy-1')
  assert.equal(legacy.added[0].sourceName, 'Legacy one.md')

  assert.equal((await store.rename(tricky.id, 'Tricky 2')).sourceName, 'a_b_.md')
  assert.equal((await store.remove(tricky.id)).id, tricky.id)
  assert.equal(await fs.readFile(trickyLoc.file, 'utf8'), 'Tricky body', 'removal keeps the backup')
  await assert.rejects(() => store.remove(tricky.id), /not found/)
  await assert.rejects(() => store.update(first.id, '   '), /cannot be empty/)
  await assert.rejects(() => store.update('missing-id', 'x'), /not found/)

  // Damaged libraries fail closed and are not overwritten.
  const damagedDir = path.join(root, 'damaged')
  await fs.mkdir(damagedDir, { recursive: true })
  const damagedFile = path.join(damagedDir, 'library.json')
  await fs.writeFile(damagedFile, '{broken', 'utf8')
  const damaged = new PresetStore({ dataDir: damagedDir })
  await assert.rejects(() => damaged.list(), /damaged/)
  await assert.rejects(() => damaged.add({ name: 'Nope', content: 'Nope' }), /damaged/)
  assert.equal(await fs.readFile(damagedFile, 'utf8'), '{broken')

  console.log('store tests passed: persistent CRUD, backups, migration ids, silent-check rules, failure handling')
} finally {
  await fs.rm(root, { recursive: true, force: true })
}
