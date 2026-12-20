window.__ModuleLoader__.load({
  id: 'dsh-agents-quickload',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'dsh-agents-quickload'

    const LIBRARY_KEY = 'dsh-agents-quickload.v1'
    const LOADS_KEY = 'dsh-agents-quickload.sessions.v1'
    const MAX_PRESETS = 80
    const MAX_NAME = 80
    const MAX_PRESET_CHARS = 200000
    const MAX_LOAD_CHARS = 400000
    const MAX_TRACKED_SESSIONS = 30

    const STRINGS = {
      en: {
        'section.label': 'AGENTS presets',
        'hint.scope': 'Loads into the current conversation only',
        'btn.add': 'Add md',
        'btn.load': 'Load',
        'btn.unload': 'Unload',
        'btn.loading': 'Loading…',
        'empty': 'No presets yet. Add .md files to create reusable presets.',
        'status.selectFirst': 'Select at least one preset first.',
        'status.tooLarge': 'Selection is too large to load (max 400000 characters).',
        'status.loading': 'Adding presets to this conversation…',
        'status.unloading': 'Unloading presets from this conversation…',
        'status.unloadFailed': 'Failed to unload presets',
        'status.unloadCommandMissing': 'Command not found on the host (/agents-quickload-unload). Restart DeepSeek Harness after installing.',
        'status.failed': 'Failed to load presets',
        'status.commandMissing': 'Command not found on the host (/agents-quickload). Restart DeepSeek Harness after installing.',
        'status.saveFailed': 'Could not save presets in this browser (storage unavailable).',
        'status.added': 'Presets added',
        'status.fileTooBig': 'File exceeds the 200000-character limit',
        'status.emptyFile': 'File is empty',
        'status.tooMany': 'Preset limit reached (80)',
        'status.readFailed': 'Could not read file',
        'status.noSession': 'No conversation is available.',
        'status.emptyName': 'Name cannot be empty; keeping the old name.',
        'btn.rename': 'Rename',
        'btn.delete': 'Delete',
        'btn.confirmDelete': 'Delete',
        'btn.cancel': 'Cancel',
        'loaded.count': '{n} AGENT(s) loaded in this conversation',
        'untitled': 'Untitled',
        'row.select': 'Select preset',
      },
      zh: {
        'section.label': 'AGENTS 预设',
        'hint.scope': '仅载入当前对话，不修改工作区',
        'btn.add': '添加 md 文件',
        'btn.load': '加载所选',
        'btn.unload': '卸载所选',
        'btn.loading': '加载中…',
        'empty': '暂无预设。点击“添加 md 文件”，把要复用的 AGENTS 内容存成可重命名的条目。',
        'status.selectFirst': '请先勾选至少一个预设。',
        'status.tooLarge': '所选内容合计超过 400000 字符，请少选几个再加载。',
        'status.loading': '正在载入当前对话…',
        'status.unloading': '正在从当前对话卸载…',
        'status.unloadFailed': '卸载失败',
        'status.unloadCommandMissing': '未找到主机端卸载命令 /agents-quickload-unload。安装或升级插件后请重启 DeepSeek Harness。',
        'status.failed': '载入失败',
        'status.commandMissing': '未找到主机端命令 /agents-quickload。安装或升级插件后请重启 DeepSeek Harness。',
        'status.saveFailed': '无法在浏览器中保存预设（localStorage 不可用或已满）。',
        'status.added': '已添加预设',
        'status.fileTooBig': '文件超过 200000 字符上限',
        'status.emptyFile': '文件为空',
        'status.tooMany': '预设数量已达上限（80 个）',
        'status.readFailed': '无法读取文件',
        'status.noSession': '当前没有可用的会话。',
        'status.emptyName': '名称不能为空，保留原名。',
        'btn.rename': '重命名',
        'btn.delete': '删除',
        'btn.confirmDelete': '确认删除',
        'btn.cancel': '取消',
        'loaded.count': '本对话已加载 {n} 个 AGENT',
        'untitled': '未命名',
        'row.select': '勾选预设',
      },
    }

    const CSS = `
.aq-root{display:flex;flex-direction:column;gap:6px;min-width:0}
.aq-bar{display:flex;align-items:center;justify-content:space-between;gap:6px;min-width:0}
.aq-btn{display:inline-flex;align-items:center;justify-content:center;gap:4px;height:28px;padding:0 8px;border:0.5px solid transparent;border-radius:var(--dsw-radius-sm);background:transparent;box-shadow:inset 0 0 0 var(--dsh-hairline-width,0.5px) var(--dsh-button-outline-color,var(--dsw-alias-border-l3));color:var(--dsw-alias-label-primary);font-family:inherit;font-size:12px;line-height:18px;font-weight:400;cursor:pointer;white-space:nowrap;flex:0 0 auto}
.aq-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}
.aq-btn:active:not(:disabled){background:var(--dsw-alias-interactive-bg-active)}
.aq-btn:disabled{opacity:.4;cursor:not-allowed}
.aq-btn:focus-visible,.aq-icon:focus-visible,.aq-mini:focus-visible,.aq-input:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.aq-hint{font:var(--dsw-font-xxs-12);color:var(--dsw-alias-label-tertiary);line-height:16px}
.aq-list{display:flex;flex-direction:column;gap:2px;max-height:220px;overflow-y:auto;margin:0;padding:0;list-style:none}
.aq-row{display:flex;align-items:flex-start;gap:6px;min-height:28px;height:auto;padding:2px 6px;border-radius:var(--dsw-radius-xs)}
.aq-row:hover{background:var(--dsw-alias-interactive-bg-hover)}
.aq-check{flex:none;margin:7px 0 0;width:14px;height:14px;accent-color:var(--dsw-alias-brand-primary);cursor:pointer}
.aq-name{flex:1;min-width:0;padding:4px 0;line-height:20px;white-space:normal;overflow-wrap:anywhere;word-break:break-word;font:var(--dsw-font-xs-13);color:var(--dsw-alias-label-primary)}
.aq-input{flex:1;min-width:0;height:24px;margin-top:2px;padding:0 6px;border:0.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-xs);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:var(--dsw-font-xs-13);outline:none}
.aq-input:focus{border-color:var(--dsw-alias-brand-primary)}
.aq-icon{flex:none;display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;margin-top:2px;padding:0;border:none;border-radius:var(--dsw-radius-xs);background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer}
.aq-icon:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.aq-mini{flex:none;height:24px;margin-top:2px;padding:0 8px;border:0.5px solid transparent;border-radius:var(--dsw-radius-xs);background:transparent;box-shadow:inset 0 0 0 var(--dsh-hairline-width,0.5px) var(--dsh-button-outline-color,var(--dsw-alias-border-l3));color:var(--dsw-alias-label-primary);font-family:inherit;font-size:12px;line-height:18px;cursor:pointer;white-space:nowrap}
.aq-mini:hover{background:var(--dsw-alias-interactive-bg-hover)}
.aq-mini.aq-danger{color:var(--dsw-alias-state-error-primary);border-color:var(--dsw-alias-state-error-primary)}
.aq-empty{padding:4px 2px;font:var(--dsw-font-xxs-12);color:var(--dsw-alias-label-tertiary);line-height:16px}
.aq-status{font:var(--dsw-font-xxs-12);color:var(--dsw-alias-label-secondary);line-height:16px;word-break:break-word}
.aq-status[data-kind="error"]{color:var(--dsw-alias-state-error-primary)}
.aq-status[data-kind="success"]{color:var(--dsw-alias-state-success-primary)}
.aq-loaded{font:var(--dsw-font-xxs-12);color:var(--dsw-alias-label-secondary);line-height:16px;word-break:break-word}
`

    function newId() {
      return 'p-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10)
    }

    function readLibrary() {
      try {
        const raw = localStorage.getItem(LIBRARY_KEY)
        if (!raw) return { items: [], selected: {} }
        const data = JSON.parse(raw)
        const items = []
        if (data && Array.isArray(data.items)) {
          for (const it of data.items) {
            if (!it || typeof it.id !== 'string' || typeof it.name !== 'string' || typeof it.content !== 'string') continue
            if (items.length >= MAX_PRESETS) break
            items.push({
              id: it.id,
              name: it.name.slice(0, MAX_NAME) || 'Untitled',
              content: it.content.slice(0, MAX_PRESET_CHARS),
            })
          }
        }
        const selected = {}
        if (data && Array.isArray(data.selected)) {
          const ids = new Set(items.map((i) => i.id))
          for (const id of data.selected) if (typeof id === 'string' && ids.has(id)) selected[id] = true
        }
        return { items, selected }
      } catch {
        return { items: [], selected: {} }
      }
    }

    function writeLibrary(items, selected) {
      try {
        localStorage.setItem(
          LIBRARY_KEY,
          JSON.stringify({ version: 1, items, selected: Object.keys(selected) }),
        )
        return true
      } catch {
        return false
      }
    }

    function readLoads() {
      try {
        const data = JSON.parse(localStorage.getItem(LOADS_KEY) || '{}')
        return data && typeof data === 'object' && !Array.isArray(data) ? data : {}
      } catch {
        return {}
      }
    }

    function writeLoads(map) {
      try {
        localStorage.setItem(LOADS_KEY, JSON.stringify(map))
      } catch {
        /* ignore quota errors */
      }
    }

    function normalizeLoadedEntry(entry) {
      if (!entry || typeof entry !== 'object') return { items: [], at: 0 }
      const names = Array.isArray(entry.names) ? entry.names.filter((n) => typeof n === 'string' && n) : []
      const ids = Array.isArray(entry.ids) ? entry.ids : []
      const items = []
      for (let i = 0; i < names.length; i += 1) {
        const id = typeof ids[i] === 'string' && ids[i] ? ids[i] : null
        items.push({ id, name: names[i] })
      }
      return { items, at: typeof entry.at === 'number' ? entry.at : 0 }
    }

    function serializeLoadedEntry(entry) {
      const items = entry && Array.isArray(entry.items) ? entry.items : []
      return {
        names: items.map((i) => i.name),
        ids: items.map((i) => i.id || ''),
        at: entry && typeof entry.at === 'number' ? entry.at : Date.now(),
      }
    }

    function upgradeLoadedIds(loadedItems, items) {
      return loadedItems.map((l) => {
        if (l.id) return l
        const item = items.find((i) => i.name === l.name)
        return item ? { id: item.id, name: l.name } : l
      })
    }

    function loadedEntryForItem(loadedItems, item) {
      for (const l of loadedItems) {
        if (l.id && item.id && l.id === item.id) return l
        if (!l.id && l.name === item.name) return l
      }
      return null
    }

    function mergeLoaded(prevItems, chosen) {
      const merged = [...prevItems]
      for (const c of chosen) {
        if (!merged.some((l) => (l.id && l.id === c.id) || (!l.id && l.name === c.name))) {
          merged.push({ id: c.id, name: c.name })
        }
      }
      return merged
    }

    async function readFileText(file) {
      if (typeof file.text === 'function') return await file.text()
      return await new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result ?? ''))
        reader.onerror = () => reject(reader.error ?? new Error('read failed'))
        reader.readAsText(file)
      })
    }

    function IconPlus() {
      return h(
        'svg',
        { width: 14, height: 14, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', 'aria-hidden': true },
        h('path', { d: 'M8 3v10M3 8h10' }),
      )
    }

    function IconPen() {
      return h(
        'svg',
        { width: 14, height: 14, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('path', { d: 'M11.6 2.6l1.8 1.8L5 12.8 2.8 13.2l.4-2.2z' }),
      )
    }

    function IconClose() {
      return h(
        'svg',
        { width: 14, height: 14, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', 'aria-hidden': true },
        h('path', { d: 'M4 4l8 8M12 4l-8 8' }),
      )
    }

    function QuickLoadPanel(props) {
      const sessionId = props.sessionId
      const t = props.t
      const [items, setItems] = React.useState([])
      const [selected, setSelected] = React.useState({})
      const [hydrated, setHydrated] = React.useState(false)
      const [editing, setEditing] = React.useState(null)
      const [draft, setDraft] = React.useState('')
      const [confirmId, setConfirmId] = React.useState(null)
      const [busy, setBusy] = React.useState(false)
      const [status, setStatus] = React.useState(null)
      const [lastLoaded, setLastLoaded] = React.useState(null)
      const fileRef = React.useRef(null)
      const cancelRef = React.useRef(false)

      React.useEffect(() => {
        const stored = readLibrary()
        setItems(stored.items)
        setSelected(stored.selected)
        setHydrated(true)
      }, [])

      React.useEffect(() => {
        setEditing(null)
        setConfirmId(null)
        setStatus(null)
        if (!sessionId) {
          setLastLoaded(null)
          return
        }
        const map = readLoads()
        const entry = map[sessionId]
        setLastLoaded(entry ? normalizeLoadedEntry(entry) : null)
      }, [sessionId])

      const persist = (nextItems, nextSelected) => {
        if (!writeLibrary(nextItems, nextSelected)) {
          setStatus({ kind: 'error', text: t('status.saveFailed') })
        }
      }

      const onFiles = async (event) => {
        const files = Array.from(event.target.files || [])
        event.target.value = ''
        if (files.length === 0) return
        const added = []
        const problems = []
        for (const file of files) {
          if (items.length + added.length >= MAX_PRESETS) {
            problems.push(t('status.tooMany'))
            break
          }
          let text
          try {
            text = await readFileText(file)
          } catch {
            problems.push(t('status.readFailed') + ': ' + file.name)
            continue
          }
          if (text.trim().length === 0) {
            problems.push(t('status.emptyFile') + ': ' + file.name)
            continue
          }
          if (text.length > MAX_PRESET_CHARS) {
            problems.push(t('status.fileTooBig') + ': ' + file.name)
            continue
          }
          const name = (file.name.replace(/\.(md|markdown)$/i, '').trim() || t('untitled')).slice(0, MAX_NAME)
          added.push({ id: newId(), name, content: text })
        }
        if (added.length > 0) {
          const nextItems = [...items, ...added]
          const nextSelected = { ...selected }
          for (const a of added) nextSelected[a.id] = true
          setItems(nextItems)
          setSelected(nextSelected)
          persist(nextItems, nextSelected)
          setStatus(problems.length > 0 ? { kind: 'error', text: problems.join('; ') } : null)
        } else if (problems.length > 0) {
          setStatus({ kind: 'error', text: problems.join('; ') })
        }
      }

      const toggle = (id) => {
        const nextSelected = { ...selected }
        if (nextSelected[id]) delete nextSelected[id]
        else nextSelected[id] = true
        setSelected(nextSelected)
        persist(items, nextSelected)
      }

      const startRename = (item) => {
        setConfirmId(null)
        cancelRef.current = false
        setEditing(item.id)
        setDraft(item.name)
      }

      const commitRename = () => {
        if (!editing) return
        const id = editing
        const raw = draft.trim()
        if (raw.length === 0) {
          setEditing(null)
          setDraft((items.find((i) => i.id === id) || { name: '' }).name)
          setStatus({ kind: 'error', text: t('status.emptyName') })
          return
        }
        const name = raw.slice(0, MAX_NAME)
        const nextItems = items.map((i) => (i.id === id ? { ...i, name } : i))
        setEditing(null)
        setItems(nextItems)
        persist(nextItems, selected)
      }

      const removePreset = (id) => {
        setConfirmId(null)
        if (editing === id) setEditing(null)
        const nextItems = items.filter((i) => i.id !== id)
        const nextSelected = { ...selected }
        delete nextSelected[id]
        setItems(nextItems)
        setSelected(nextSelected)
        persist(nextItems, nextSelected)
      }

      const currentLoaded = () =>
        upgradeLoadedIds(lastLoaded && Array.isArray(lastLoaded.items) ? lastLoaded.items : [], items)

      const loadSelected = async () => {
        if (busy) return
        if (!sessionId) {
          setStatus({ kind: 'error', text: t('status.noSession') })
          return
        }
        const chosen = items.filter((i) => selected[i.id])
        if (chosen.length === 0) {
          setStatus({ kind: 'error', text: t('status.selectFirst') })
          return
        }
        const loadedNow = currentLoaded()
        const targets = chosen.filter((i) => !loadedEntryForItem(loadedNow, i))
        if (targets.length === 0) return
        let total = 0
        for (const c of targets) total += c.content.length
        if (total > MAX_LOAD_CHARS) {
          setStatus({ kind: 'error', text: t('status.tooLarge') })
          return
        }
        setBusy(true)
        setStatus({ kind: 'info', text: t('status.loading') })
        try {
          const line = '/agents-quickload ' + JSON.stringify({
            items: targets.map((i) => ({ name: i.name, content: i.content })),
          })
          const res = await props.executeCommand(sessionId, line)
          if (!res || res.ok !== true) {
            const detail = res && res.error ? res.error.message || res.error.code : 'remote error'
            throw new Error(detail || 'remote error')
          }
          if (res.value === undefined || res.value === null) throw new Error(t('status.commandMissing'))
          const result = res.value.result
          if (!result || result.kind !== 'success') throw new Error((result && result.text) || t('status.failed'))
          const map = readLoads()
          const prev = upgradeLoadedIds(normalizeLoadedEntry(map[sessionId]).items, items)
          const merged = mergeLoaded(prev, targets)
          map[sessionId] = serializeLoadedEntry({ items: merged, at: Date.now() })
          const keys = Object.keys(map)
          if (keys.length > MAX_TRACKED_SESSIONS) {
            keys.sort((a, b) => ((map[a] && map[a].at) || 0) - ((map[b] && map[b].at) || 0))
            for (const k of keys.slice(0, keys.length - MAX_TRACKED_SESSIONS)) delete map[k]
          }
          writeLoads(map)
          setLastLoaded(normalizeLoadedEntry(map[sessionId]))
          setStatus(null)
        } catch (err) {
          setStatus({
            kind: 'error',
            text: t('status.failed') + ': ' + (err && err.message ? err.message : String(err)),
          })
        } finally {
          setBusy(false)
        }
      }

      const unloadSelected = async () => {
        if (busy) return
        if (!sessionId) {
          setStatus({ kind: 'error', text: t('status.noSession') })
          return
        }
        const chosen = items.filter((i) => selected[i.id])
        if (chosen.length === 0) {
          setStatus({ kind: 'error', text: t('status.selectFirst') })
          return
        }
        const loadedNow = currentLoaded()
        const names = []
        for (const item of chosen) {
          const entry = loadedEntryForItem(loadedNow, item)
          if (entry && !names.includes(entry.name)) names.push(entry.name)
        }
        if (names.length === 0) return
        setBusy(true)
        setStatus({ kind: 'info', text: t('status.unloading') })
        try {
          const line = '/agents-quickload-unload ' + JSON.stringify({ names })
          const res = await props.executeCommand(sessionId, line)
          if (!res || res.ok !== true) {
            const detail = res && res.error ? res.error.message || res.error.code : 'remote error'
            throw new Error(detail || 'remote error')
          }
          if (res.value === undefined || res.value === null) throw new Error(t('status.unloadCommandMissing'))
          const result = res.value.result
          if (!result || result.kind !== 'success') throw new Error((result && result.text) || t('status.unloadFailed'))
          const map = readLoads()
          const prev = normalizeLoadedEntry(map[sessionId]).items
          const remaining = prev.filter((l) => !names.includes(l.name))
          if (remaining.length === 0) {
            delete map[sessionId]
            writeLoads(map)
            setLastLoaded(null)
          } else {
            map[sessionId] = serializeLoadedEntry({ items: remaining, at: Date.now() })
            writeLoads(map)
            setLastLoaded(normalizeLoadedEntry(map[sessionId]))
          }
          setStatus(null)
        } catch (err) {
          setStatus({
            kind: 'error',
            text: t('status.unloadFailed') + ': ' + (err && err.message ? err.message : String(err)),
          })
        } finally {
          setBusy(false)
        }
      }

      if (!hydrated) return h('div', { className: 'aq-root' })
      const loadedItems = currentLoaded()
      const selectedItems = items.filter((i) => selected[i.id])
      const loadTargets = selectedItems.filter((i) => !loadedEntryForItem(loadedItems, i))
      const unloadTargets = selectedItems.filter((i) => loadedEntryForItem(loadedItems, i))
      const children = [
        h('style', { key: 'css' }, CSS),
        h(
          'div',
          { key: 'bar', className: 'aq-bar' },
          h(
            'button',
            {
              type: 'button',
              className: 'aq-btn',
              onClick: () => fileRef.current && fileRef.current.click(),
            },
            h(IconPlus),
            h('span', null, t('btn.add')),
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'aq-btn',
              disabled: busy || loadTargets.length === 0,
              title: t('hint.scope'),
              onClick: loadSelected,
            },
            t('btn.load'),
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'aq-btn',
              disabled: busy || unloadTargets.length === 0,
              onClick: unloadSelected,
            },
            t('btn.unload'),
          ),
        ),
        h('input', {
          key: 'file',
          ref: fileRef,
          type: 'file',
          accept: '.md,.markdown,text/markdown,text/plain',
          multiple: true,
          style: { display: 'none' },
          onChange: onFiles,
        }),
        h('div', { key: 'hint', className: 'aq-hint' }, t('hint.scope')),
      ]

      if (items.length === 0) {
        children.push(h('div', { key: 'empty', className: 'aq-empty' }, t('empty')))
      } else {
        children.push(
          h(
            'ul',
            { key: 'list', className: 'aq-list', 'aria-label': t('section.label') },
            items.map((item) => {
              const isEditing = editing === item.id
              const isConfirm = confirmId === item.id
              return h(
                'li',
                { key: item.id, className: 'aq-row', 'data-session-panel-row': '' },
                h('input', {
                  type: 'checkbox',
                  className: 'aq-check',
                  checked: !!selected[item.id],
                  'aria-label': t('row.select') + ' ' + item.name,
                  onChange: () => toggle(item.id),
                }),
                isEditing
                  ? h('input', {
                      className: 'aq-input',
                      value: draft,
                      maxLength: MAX_NAME,
                      autoFocus: true,
                      'aria-label': t('btn.rename'),
                      onChange: (e) => setDraft(e.target.value),
                      onKeyDown: (e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          e.currentTarget.blur()
                        } else if (e.key === 'Escape') {
                          e.preventDefault()
                          cancelRef.current = true
                          e.currentTarget.blur()
                        }
                      },
                      onBlur: () => {
                        if (cancelRef.current) {
                          cancelRef.current = false
                          setEditing(null)
                          return
                        }
                        commitRename()
                      },
                      onFocus: (e) => e.currentTarget.select(),
                    })
                  : h(
                      'span',
                      {
                        className: 'aq-name',
                        title: item.name,
                        onDoubleClick: () => startRename(item),
                      },
                      item.name,
                    ),
                isConfirm
                  ? h(
                      React.Fragment,
                      null,
                      h(
                        'button',
                        { type: 'button', className: 'aq-mini aq-danger', onClick: () => removePreset(item.id) },
                        t('btn.confirmDelete'),
                      ),
                      h(
                        'button',
                        { type: 'button', className: 'aq-mini', onClick: () => setConfirmId(null) },
                        t('btn.cancel'),
                      ),
                    )
                  : h(
                      React.Fragment,
                      null,
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'aq-icon',
                          title: t('btn.rename'),
                          'aria-label': t('btn.rename'),
                          onClick: () => startRename(item),
                        },
                        h(IconPen),
                      ),
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'aq-icon',
                          title: t('btn.delete'),
                          'aria-label': t('btn.delete'),
                          onClick: () => setConfirmId(item.id),
                        },
                        h(IconClose),
                      ),
                    ),
              )
            }),
          ),
        )
      }

      if (status) {
        children.push(
          h(
            'div',
            {
              key: 'status',
              className: 'aq-status',
              'data-kind': status.kind,
              role: status.kind === 'error' ? 'alert' : 'status',
            },
            status.text,
          ),
        )
      }
      children.push(
        h(
          'div',
          {
            key: 'added',
            className: 'aq-status',
            'data-kind': 'success',
            'data-added-count': String(items.length),
          },
          t('status.added') + ': ' + items.length,
        ),
      )
      children.push(
        h(
          'div',
          {
            key: 'loaded',
            className: 'aq-loaded',
            'data-loaded-count': String(loadedItems.length),
          },
          t('loaded.count').replace('{n}', String(loadedItems.length)),
        ),
      )
      return h('div', { className: 'aq-root' }, children)
    }

    return {
      inject: ['slots', 'locale', 'remote', 'remote.commands'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, STRINGS), 'agents-quickload: dictionaries')
        const t = ctx.locale.bind(NS)
        const executeCommand = (sessionId, line) => ctx.remote.commands.execute(sessionId, line, [])
        const Section = (props) => h(QuickLoadPanel, { ...props, t, executeCommand })
        ctx.slots.inject('conversation.session.panel.section', () =>
          ctx.slots.register(
            {
              name: 'conversation.session.panel.section',
              id: 'agents-quickload',
              order: 50,
              locale: NS,
              label: () => t('section.label'),
            },
            Section,
          ),
        )
      },
    }
  },
})
