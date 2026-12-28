window.__ModuleLoader__.load({
  id: 'dsh-agents-quickload',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'dsh-agents-quickload'

    // Read-only migration source. The new library lives in the host profile.
    const LEGACY_LIBRARY_KEY = 'dsh-agents-quickload.v1'
    const MAX_PRESETS = 80
    const MAX_NAME = 80
    const MAX_PRESET_CHARS = 200000
    const MAX_LOAD_CHARS = 400000
    const LIBRARY_API_PATH = '/agents-quickload/api'
    const PROJECTION_KEY = 'agentsQuickload'

    const STRINGS = {
      en: {
        'section.label': 'AGENTS presets',
        'btn.add': 'Add md',
        'btn.load': 'Load',
        'btn.unload': 'Unload',
        'btn.close': 'Close',
        'btn.cancel': 'Cancel',
        'btn.confirmDelete': 'Remove preset',
        'loading': 'Loading your preset library…',
        'empty': 'No presets yet. Add .md files to create reusable presets.',
        'starters.title': 'Start with a sample template',
        'starters.note': 'Add an editable preset in one click, then load it when you need it.',
        'starter.code.name': 'Code review',
        'starter.code.file': 'strict-code-review.md',
        'starter.code.content': '- Read the relevant implementation, callers and tests before giving a verdict. Base findings on evidence, not guesses about unseen code.\n- Prioritize correctness, security, data loss, concurrency and compatibility risks. Order findings by severity.\n- For each finding, state the location, trigger, impact and a verifiable fix.\n- Say explicitly when there are no blocking issues. Separate confirmed defects from open questions.\n- Review only. Do not edit files, commit, or run destructive commands unless the user asks.',
        'starter.research.name': 'Research writing',
        'starter.research.file': 'research-writing.md',
        'starter.research.content': '- Confirm the target journal or audience and the type of draft. If context is missing, list what you need before guessing.\n- Separate facts, assumptions, inferences and limitations. Never invent data, references, DOIs or statistical results.\n- Preserve numbers, units, statistical definitions and citations when editing. Mark unsupported claims as [待补充].\n- Improve the argument, reproducibility and reviewer risk before polishing prose.\n- Change only the requested section. Report what changed and what still needs confirmation.',
        'starter.meeting.name': 'Meeting notes',
        'starter.meeting.file': 'meeting-notes.md',
        'starter.meeting.content': '- Record only what was actually discussed; do not invent views or commitments.\n- Organize the notes as: goal, decisions made, open questions, and action items (owner / deadline / dependency).\n- Write “待确认” for an unknown owner or deadline; never guess.\n- Separate decisions, suggestions and side discussions. Remove duplicates and keep key dates and numbers exact.',
        'search.placeholder': 'Search name or content',
        'search.label': 'Search presets',
        'search.clear': 'Clear search',
        'search.empty': 'No presets match this search.',
        'search.count': 'Showing {shown} of {total} presets',
        'untitled': 'Untitled',
        'loaded.count': '{n} preset(s) loaded in this conversation',
        'row.select': 'Select preset',
        'row.menu': 'Actions for {name}',
        'health.label': 'Silent check',
        'health.ok': 'Silent check passed · ready to load',
        'health.enabled': 'Enabled in this conversation · silent check passed',
        'health.disabled': 'Not enabled · silent check passed',
        'health.issue': 'Silent check found {n} issue(s) · view / update content for details',
        'health.heading': 'Silent check found {n} issue(s)',
        'health.note': 'The content is saved for review. Loading is blocked until these issues are fixed.',
        'issue.empty': 'Content is empty.',
        'issue.oversized': 'Content exceeds the 200000-character limit.',
        'issue.replacement-char': 'Contains {count} U+FFFD replacement character(s), possibly from a non-UTF-8 file.',
        'issue.control-char': 'Contains {count} invisible control character(s).',
        'issue.invisible-char': 'Contains {count} zero-width or bidirectional control character(s).',
        'issue.unpaired-surrogate': 'Contains {count} unpaired UTF-16 surrogate(s).',
        'issue.unclosed-frontmatter': 'Line 1 starts YAML front matter that is never closed.',
        'issue.unclosed-fence': 'The code fence opened on line {line} is never closed.',
        'issue.unknown': 'Unusual content was detected. Review the text carefully.',
        'menu.label': 'Preset actions',
        'menu.view': 'View / update content',
        'menu.rename': 'Rename',
        'menu.estimate': 'Context estimate',
        'menu.estimateValue': '≈ {tokens} tokens · {pct}% of the context window',
        'menu.estimateNoWindow': '≈ {tokens} tokens',
        'menu.estimateUnavailable': 'Not available',
        'menu.folder': 'View backup folder',
        'menu.delete': 'Delete preset',
        'confirm.delete': 'Remove from the preset list only? The .md backup in this workspace is kept.',
        'confirm.keep': 'The .md backup in this workspace is kept.',
        'status.selectFirst': 'Select at least one preset first.',
        'status.tooLarge': 'Selection is too large to load (max 400000 characters).',
        'status.loading': 'Adding presets to this conversation…',
        'status.unloading': 'Unloading presets from this conversation…',
        'status.adding': 'Saving presets and checking the Markdown…',
        'status.removing': 'Removing the preset…',
        'status.openingFolder': 'Preparing the backup folder…',
        'status.openingReader': 'Opening the backup file in the local reader…',
        'status.readerOpened': 'Opened in the local reader. Save your changes there; return here to sync them automatically.',
        'status.readerSynced': 'Content synced from the local reader. Silent check passed.',
        'status.readerSyncedIssues': 'Content synced from the local reader, but the silent check found issues. Fix them before loading.',
        'status.syncEmpty': 'The saved file is empty, so the preset library was not changed. Complete the content in the local reader and save again.',
        'status.syncTooLarge': 'The saved file exceeds the 200000-character limit, so the preset library was not changed.',
        'status.syncPresetMissing': 'This preset was removed, so its content can no longer be synced.',
        'status.renaming': 'Renaming the preset…',
        'status.unloadFailed': 'Failed to unload presets',
        'status.unloadCommandMissing': 'Command not found on the host (/agents-quickload-unload). Restart DeepSeek Harness after installing.',
        'status.failed': 'Failed to load presets',
        'status.commandMissing': 'Command not found on the host (/agents-quickload). Restart DeepSeek Harness after installing.',
        'status.noSession': 'No conversation is available.',
        'status.added': 'Presets',
        'status.fileTooBig': 'File exceeds the 200000-character limit',
        'status.emptyFile': 'File is empty',
        'status.tooMany': 'Preset limit reached (80)',
        'status.readFailed': 'Could not read file',
        'status.emptyName': 'Name cannot be empty; keeping the old name.',
        'status.addedChecked': 'Added {n} preset(s). Check each silent-check dot before loading.',
        'status.addedNoBackup': 'Saved {n} preset(s) to the library, but this conversation has no workspace directory. Workspace backups were skipped.',
        'status.renamed': 'Preset renamed.',
        'status.removed': 'Removed from presets. The workspace .md backup is kept.',
        'status.folderOpened': 'Backup folder opened: {path}',
        'status.actionFailed': 'Preset library action failed',
        'status.libraryFailed': 'Could not load the preset library',
        'status.libraryCommandMissing': 'The preset library service is unavailable on the host. Restart DeepSeek Harness and make sure v0.2.0 is installed.',
        'status.libraryNetwork': 'Could not reach the host preset library service.',
        'status.libraryUnsupportedResponse': 'The host returned an unsupported library response. Restart DeepSeek Harness so the client and host versions match.',
        'status.legacyLoadedRename': 'This preset was loaded by an older plugin version. Unload it first, then rename it.',
        'reader.noReaderTitle': 'No local reader found',
        'reader.noReaderMessage': 'Windows has no default app for Markdown files. Install a local reader or editor and associate .md files with it, or use “View backup folder” to open the file manually.',
        'problem.empty': 'Empty file',
        'problem.too-large': 'File exceeds the 200000-character limit',
        'problem.too-many': 'Preset limit reached (80)',
        'problem.backup-failed': 'Could not write the workspace backup',
        'problem.invalid': 'Invalid preset',
        'problem.unknown': 'Could not add this preset',
        'problem.read-failed': 'Could not read file',
      },
      zh: {
        'section.label': 'AGENTS 预设',
        'btn.add': '添加 md',
        'btn.load': '载入',
        'btn.unload': '卸载所选',
        'btn.close': '关闭',
        'btn.cancel': '取消',
        'btn.confirmDelete': '移除预设',
        'loading': '正在载入预设库…',
        'empty': '还没有预设。添加 .md 文件，生成可复用的指令预设。',
        'starters.title': '从示例模板开始',
        'starters.note': '一键加入可编辑的预设，需要时再载入当前对话。',
        'starter.code.name': '代码审查',
        'starter.code.file': 'strict-code-review.md',
        'starter.code.content': '- 先读相关实现、调用方和测试，再给结论；只基于证据，不猜测未看到的代码。\n- 优先报告正确性、安全、数据丢失、并发和兼容性风险，按严重程度排序。\n- 每条发现写清：位置、触发条件、影响、可验证的修复建议。\n- 没发现阻塞问题时明确说明；区分确定性问题与待确认风险。\n- 除非我要求修改，否则只审查：不改文件、不提交、不执行破坏性操作。',
        'starter.research.name': '科研写作',
        'starter.research.file': 'research-writing.md',
        'starter.research.content': '- 先确认目标期刊或读者、稿件类型；信息不足时先列出缺失项，不擅自猜测。\n- 区分事实、假设、推断和局限；不编造数据、文献、DOI 或统计结果。\n- 改写时保留数值、单位、统计口径和引用；没有依据的内容标注 [待补充]。\n- 优先改善论证逻辑、可复现性和审稿风险，再润色语言。\n- 只改我指定的部分，并说明改动要点与仍需确认的问题。',
        'starter.meeting.name': '会议纪要',
        'starter.meeting.file': 'meeting-notes.md',
        'starter.meeting.content': '- 只记录讨论中实际出现的信息，不补写缺席者的观点，也不猜测承诺。\n- 按以下结构整理：目标、已达成决定、待定问题、行动项（负责人 / 截止时间 / 依赖）。\n- 未明确的负责人或截止时间写“待确认”，不要猜测。\n- 区分决定、建议与闲聊；按主题去重，保留关键日期和数字。',
        'search.placeholder': '搜索名称或内容',
        'search.label': '搜索预设',
        'search.clear': '清空搜索',
        'search.empty': '没有匹配的预设。',
        'search.count': '显示 {shown} / {total} 个预设',
        'untitled': '未命名',
        'loaded.count': '当前对话已载入 {n} 个预设',
        'row.select': '选择预设',
        'row.menu': '{name} 的操作',
        'health.label': '静默体检',
        'health.ok': '静默体检通过 · 可载入',
        'health.enabled': '已启用 · 静默体检通过',
        'health.disabled': '未启用 · 静默体检通过',
        'health.issue': '静默体检发现 {n} 项问题 · 点击“查看 / 更新正文”核对',
        'health.heading': '静默体检发现 {n} 项问题',
        'health.note': '内容已保存供核对；修复前不会载入。',
        'issue.empty': '内容为空。',
        'issue.oversized': '内容超过 200000 字符上限。',
        'issue.replacement-char': '含 {count} 个 U+FFFD 替换字符，可能来自非 UTF-8 文件。',
        'issue.control-char': '含 {count} 个不可见控制字符。',
        'issue.invisible-char': '含 {count} 个零宽或双向文本控制字符。',
        'issue.unpaired-surrogate': '含 {count} 个不成对的 UTF-16 代理码位。',
        'issue.unclosed-frontmatter': '第 1 行的 YAML front matter 未闭合。',
        'issue.unclosed-fence': '第 {line} 行开始的代码围栏未闭合。',
        'issue.unknown': '发现异常内容，请仔细核对正文。',
        'menu.label': '预设操作',
        'menu.view': '查看 / 更新正文',
        'menu.rename': '重命名',
        'menu.estimate': '上下文预估',
        'menu.estimateValue': '约 {tokens} tokens · 占上下文窗口 {pct}%',
        'menu.estimateNoWindow': '约 {tokens} tokens',
        'menu.estimateUnavailable': '暂不可用',
        'menu.folder': '查看备份文件夹',
        'menu.delete': '删除预设',
        'confirm.delete': '仅从预设列表移除？当前工作区中的同名 .md 备份会保留。',
        'confirm.keep': '当前工作区中的 .md 备份会保留。',
        'status.selectFirst': '请先选择至少一个预设。',
        'status.tooLarge': '所选内容过大，无法一次载入（上限 400000 字符）。',
        'status.loading': '正在将预设加入当前对话…',
        'status.unloading': '正在从当前对话卸载预设…',
        'status.adding': '正在保存预设并体检 Markdown…',
        'status.removing': '正在移除预设…',
        'status.openingFolder': '正在准备备份文件夹…',
        'status.openingReader': '正在用本机阅读器打开备份文件…',
        'status.readerOpened': '已在本机阅读器打开。请在那里保存修改，回到这里后会自动同步。',
        'status.readerSynced': '正文已从本机阅读器同步，静默体检通过。',
        'status.readerSyncedIssues': '正文已从本机阅读器同步，但静默体检发现异常；修复前不会载入。',
        'status.syncEmpty': '保存后的正文为空，预设库没有更新。请在本机阅读器中补全并保存。',
        'status.syncTooLarge': '保存后的正文超过 200000 字符上限，预设库没有更新。',
        'status.syncPresetMissing': '该预设已被移除，无法继续同步正文。',
        'status.renaming': '正在重命名预设…',
        'status.unloadFailed': '卸载预设失败',
        'status.unloadCommandMissing': '宿主缺少卸载命令（/agents-quickload-unload）。请重启 DeepSeek Harness 或重装插件。',
        'status.failed': '载入预设失败',
        'status.commandMissing': '宿主缺少载入命令（/agents-quickload）。请重启 DeepSeek Harness 或重装插件。',
        'status.noSession': '当前没有可用对话。',
        'status.added': '预设总数',
        'status.fileTooBig': '文件超过 200000 字符上限',
        'status.emptyFile': '文件内容为空',
        'status.tooMany': '预设数量已达上限（80）',
        'status.readFailed': '文件读取失败',
        'status.emptyName': '名称不能为空，保留原名称。',
        'status.addedChecked': '已添加 {n} 个预设，请查看右侧体检圆点后再载入。',
        'status.addedNoBackup': '已将 {n} 个预设保存到预设库；当前对话没有工作区目录，未写入工作区备份。',
        'status.renamed': '预设已重命名。',
        'status.removed': '已从预设列表移除，工作区中的 .md 备份仍保留。',
        'status.folderOpened': '已打开备份文件夹：{path}',
        'status.actionFailed': '预设库操作失败',
        'status.libraryFailed': '预设库载入失败',
        'status.libraryCommandMissing': '宿主缺少预设库服务。请重启 DeepSeek Harness 并确认 v0.2.0 已安装。',
        'status.libraryNetwork': '无法连接宿主预设库服务。',
        'status.libraryUnsupportedResponse': '宿主返回了不兼容的预设库结果，请重启 DeepSeek Harness，确保客户端与宿主版本一致。',
        'status.legacyLoadedRename': '该预设由旧版插件载入，请先卸载再重命名。',
        'reader.noReaderTitle': '未找到本机阅读器',
        'reader.noReaderMessage': '系统没有关联 Markdown 文件的默认应用。请安装本机阅读器或编辑器，并把 .md 文件关联给它；也可以先点“查看备份文件夹”手动打开。',
        'problem.empty': '文件内容为空',
        'problem.too-large': '文件超过 200000 字符上限',
        'problem.too-many': '预设数量已达上限（80）',
        'problem.backup-failed': '写入工作区备份失败',
        'problem.invalid': '预设格式无效',
        'problem.unknown': '无法添加该预设',
        'problem.read-failed': '文件读取失败',
      },
    }

    const CSS = `
/* The host requires a section label to mount the slot and draws it as a small heading.
   Keep that required label for the slot registry, but show only the card's own heading. */
[data-session-panel-section="agents-quickload"] > div:first-child{display:none}
.aq-root,.aq-root *{box-sizing:border-box}
.aq-root{display:flex;flex-direction:column;gap:10px;width:100%;min-width:0;padding:12px;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:var(--dsw-font-xs-13);text-align:left}
.aq-head{display:flex;align-items:center;min-width:0}
.aq-title{display:flex;align-items:center;gap:6px;color:var(--dsw-alias-label-primary);font:var(--dsw-font-xs-strong-13)}
.aq-toolbar{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.aq-btn,.aq-mini{display:inline-flex;align-items:center;justify-content:center;gap:4px;margin:0;border-radius:999px;font-family:inherit;white-space:nowrap;appearance:none;-webkit-appearance:none;cursor:pointer;transition:background-color .12s ease,border-color .12s ease,color .12s ease}
.aq-btn{height:30px;padding:0 11px;border:1px solid var(--dsw-alias-border-l3);background:var(--dsw-alias-button-elevated-fill);color:var(--dsw-alias-label-primary);font:var(--dsw-font-xxs-strong-12)}
.aq-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);border-color:var(--dsw-alias-border-l4)}
.aq-btn.aq-primary{background:var(--dsw-alias-button-primary-fill);border-color:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground)}
.aq-btn.aq-primary:hover:not(:disabled){background:var(--dsw-alias-button-primary-hover);border-color:var(--dsw-alias-button-primary-hover)}
.aq-mini{height:26px;padding:0 10px;border:1px solid var(--dsw-alias-border-l3);background:transparent;color:var(--dsw-alias-label-primary);font:var(--dsw-font-xxs-12)}
.aq-mini:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}
.aq-mini.aq-danger{color:var(--dsw-alias-state-error-primary);border-color:var(--dsw-alias-state-error-primary)}
.aq-mini.aq-danger:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover-danger)}
.aq-btn:disabled,.aq-mini:disabled,.aq-more:disabled,.aq-menu-item:disabled,.aq-add[aria-disabled="true"]{opacity:.45;cursor:not-allowed}
.aq-add{position:relative;display:inline-flex}
.aq-add input{display:none}
.aq-add svg,.aq-more svg{flex:none;display:block}
.aq-loaded{color:var(--dsw-alias-label-secondary);font:var(--dsw-font-xxs-12);overflow-wrap:anywhere}
.aq-empty{padding:14px 10px;border:1px dashed var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm);color:var(--dsw-alias-label-secondary);font:var(--dsw-font-xxs-12);text-align:center;overflow-wrap:anywhere}
.aq-starters{display:flex;flex-direction:column;gap:7px;padding:10px;border:1px dashed var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-base)}
.aq-starters-note{color:var(--dsw-alias-label-secondary);font:var(--dsw-font-xxs-12);line-height:18px;overflow-wrap:anywhere}
.aq-starter-chips{display:flex;flex-wrap:wrap;gap:6px}
.aq-starter-chips .aq-mini{flex:1 1 auto}
.aq-search{display:flex;align-items:center;gap:6px;min-width:0}
.aq-search-input{flex:1;min-width:0;height:30px;padding:0 9px;border:1px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:var(--dsw-font-xxs-12);outline:none}
.aq-search-input::placeholder{color:var(--dsw-alias-label-tertiary)}
.aq-search-input:focus{border-color:var(--dsw-alias-border-l4)}
.aq-search-count{padding:0 2px;color:var(--dsw-alias-label-tertiary);font:var(--dsw-font-xxs-12);line-height:16px;white-space:nowrap}
.aq-no-results{padding:12px 8px;color:var(--dsw-alias-label-secondary);font:var(--dsw-font-xxs-12);text-align:center;overflow-wrap:anywhere}
.aq-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:2px;max-height:320px;overflow-y:auto;overscroll-behavior:contain}
.aq-entry{display:flex;flex-direction:column;min-width:0}
.aq-row{display:flex;align-items:center;gap:6px;min-height:36px;min-width:0;padding:4px 4px 4px 6px;border-radius:var(--dsw-radius-sm)}
.aq-row:hover{background:var(--dsw-alias-interactive-bg-hover)}
.aq-check{flex:none;width:15px;height:15px;margin:0;accent-color:var(--dsw-alias-button-info-fill);cursor:pointer}
.aq-name{flex:1;min-width:0;padding:0;color:var(--dsw-alias-label-primary);font:var(--dsw-font-xs-13);overflow-wrap:anywhere;cursor:text}
.aq-rename{flex:1;min-width:0;height:28px;padding:0 7px;border:1px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-xs);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:var(--dsw-font-xs-13);outline:none}
.aq-health{flex:none;width:8px;height:8px;border-radius:50%}
.aq-health[data-state="enabled"]{background:var(--dsw-alias-state-success-primary)}
.aq-health[data-state="disabled"]{background:var(--dsw-alias-label-tertiary)}
.aq-health[data-state="issue"]{background:var(--dsw-alias-state-error-primary)}
.aq-more{flex:none;width:28px;height:28px;display:inline-flex;align-items:center;justify-content:center;padding:0;border:none;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer}
.aq-more:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.aq-menu{display:flex;flex-direction:column;gap:2px;margin:2px 4px 6px 22px;padding:4px;border:1px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-layer-2);box-shadow:0 6px 16px rgba(0,0,0,.24)}
.aq-menu-item{display:flex;align-items:center;width:100%;min-height:30px;padding:5px 8px;border:none;border-radius:var(--dsw-radius-xs);background:transparent;color:var(--dsw-alias-label-primary);font-family:inherit;font-size:13px;line-height:20px;text-align:left;cursor:pointer;appearance:none;-webkit-appearance:none}
.aq-menu-item:hover:not(:disabled),.aq-menu-item:focus-visible{background:var(--dsw-alias-interactive-bg-hover);outline:none}
.aq-menu-item.aq-danger{color:var(--dsw-alias-state-error-primary)}
.aq-menu-sep{height:1px;margin:2px 4px;background:var(--dsw-alias-border-l2)}
.aq-menu-info{display:flex;flex-direction:column;gap:2px;padding:5px 8px;color:var(--dsw-alias-label-secondary);font:var(--dsw-font-xxs-12);overflow-wrap:anywhere}
.aq-meta-label{color:var(--dsw-alias-label-tertiary);font-weight:500}
.aq-menu-warning{color:var(--dsw-alias-state-error-primary)}
.aq-confirm{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:2px 4px 6px 22px;padding:9px;border:1px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font:var(--dsw-font-xxs-12)}
.aq-confirm-text{flex-basis:100%;overflow-wrap:anywhere}
.aq-status{color:var(--dsw-alias-label-secondary);font:var(--dsw-font-xxs-12);overflow-wrap:anywhere}
.aq-status[data-kind="error"]{color:var(--dsw-alias-state-error-primary)}
.aq-status[data-kind="success"]{color:var(--dsw-alias-state-success-primary)}
.aq-status[data-kind="info"]{color:var(--dsw-alias-label-secondary)}
.aq-dialog-backdrop{position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(0,0,0,.52)}
.aq-dialog{display:flex;flex-direction:column;gap:12px;width:min(420px,100%);max-width:100%;padding:18px;border:1px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);box-shadow:0 18px 48px rgba(0,0,0,.42);font:var(--dsw-font-xs-13);text-align:left}
.aq-dialog-title{color:var(--dsw-alias-label-primary);font:var(--dsw-font-xs-strong-13);overflow-wrap:anywhere}
.aq-dialog-body{color:var(--dsw-alias-label-secondary);font:var(--dsw-font-xxs-12);line-height:20px;overflow-wrap:anywhere}
.aq-dialog-file{color:var(--dsw-alias-label-tertiary);font:var(--dsw-font-xxs-12);overflow-wrap:anywhere;word-break:break-word}
.aq-dialog-actions{display:flex;justify-content:flex-end;gap:6px}
.aq-btn:focus-visible,.aq-mini:focus-visible,.aq-more:focus-visible,.aq-menu-item:focus-visible,.aq-rename:focus-visible,.aq-check:focus-visible,.aq-search-input:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-button-info-fill));outline-offset:2px}
`

    function readLegacyLibrary() {
      try {
        if (typeof localStorage === 'undefined') return []
        const raw = localStorage.getItem(LEGACY_LIBRARY_KEY)
        if (!raw) return []
        const data = JSON.parse(raw)
        const items = []
        if (data && Array.isArray(data.items)) {
          for (const item of data.items) {
            if (!item || typeof item.id !== 'string' || typeof item.name !== 'string' || typeof item.content !== 'string') continue
            if (items.length >= MAX_PRESETS) break
            items.push({
              id: item.id,
              name: item.name.slice(0, MAX_NAME).trim() || 'Untitled',
              content: item.content.slice(0, MAX_PRESET_CHARS),
            })
          }
        }
        return items
      } catch {
        return []
      }
    }

    function clearLegacyLibrary() {
      try {
        if (typeof localStorage !== 'undefined') localStorage.removeItem(LEGACY_LIBRARY_KEY)
      } catch {
        /* a failed cleanup just leaves an idempotent migration source behind */
      }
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

    function IconMore() {
      return h(
        'svg',
        { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'currentColor', 'aria-hidden': true },
        h('circle', { cx: 8, cy: 3.5, r: 1.25 }),
        h('circle', { cx: 8, cy: 8, r: 1.25 }),
        h('circle', { cx: 8, cy: 12.5, r: 1.25 }),
      )
    }

    function libraryError(code, message) {
      const error = new Error(message || code)
      error.libraryCode = code
      return error
    }

    function commandResult(response) {
      if (!response || typeof response !== 'object') return null
      if (response.ok === false) {
        const failure = response.error
        throw new Error(typeof failure === 'string' ? failure : failure && (failure.message || failure.code) ? (failure.message || failure.code) : 'Library command failed.')
      }
      if (response.value && typeof response.value === 'object' && response.value.result) return response.value.result
      return response.result || null
    }

    async function callLibrary(sessionId, action, extra) {
      if (!sessionId) throw libraryError('no-session')
      let response
      try {
        response = await fetch(LIBRARY_API_PATH, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ sessionId, action, ...(extra || {}) }),
          credentials: 'same-origin',
          cache: 'no-store',
        })
      } catch {
        throw libraryError('network')
      }
      let data
      try {
        data = await response.json()
      } catch {
        if ((response.status === 404 || response.status === 405) && !response.ok) throw libraryError('missing')
        throw libraryError('bad-response')
      }
      if (!data || typeof data !== 'object') throw libraryError('bad-response')
      if (!response.ok || data.ok !== true) {
        if ((response.status === 404 || response.status === 405) && typeof data.error !== 'string') throw libraryError('missing')
        const error = new Error(typeof data.error === 'string' && data.error ? data.error : 'Preset library request failed (HTTP ' + response.status + ').')
        if (typeof data.code === 'string' && data.code) error.libraryCode = data.code
        throw error
      }
      return data
    }

    function formatNumber(value) {
      return String(Math.max(0, Math.round(Number(value) || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
    }

    function QuickLoadPanel(props) {
      const { t, sessionId, executeCommand } = props
      const useProjection = typeof props.useProjection === 'function' ? props.useProjection : null
      const loadedView = useProjection ? useProjection(PROJECTION_KEY) : null
      const loadedRefs = React.useMemo
        ? React.useMemo(() => {
            const source = Array.isArray(loadedView) ? loadedView : []
            return source.map((entry) =>
              typeof entry === 'string'
                ? { id: null, name: entry }
                : { id: entry && typeof entry.id === 'string' ? entry.id : null, name: entry && typeof entry.name === 'string' ? entry.name : '' },
            )
          }, [loadedView])
        : (Array.isArray(loadedView) ? loadedView : []).map((entry) =>
            typeof entry === 'string'
              ? { id: null, name: entry }
              : { id: entry && typeof entry.id === 'string' ? entry.id : null, name: entry && typeof entry.name === 'string' ? entry.name : '' },
          )
      const loadedKey = JSON.stringify(loadedRefs.map((entry) => [entry.id, entry.name]))
      const loadedIds = new Set(loadedRefs.filter((entry) => entry.id).map((entry) => entry.id))
      const loadedLegacyNames = new Set(loadedRefs.filter((entry) => !entry.id).map((entry) => entry.name))

      const initialSelected = {}
      for (const entry of loadedRefs) {
        const id = entry.id || null
        if (id) initialSelected[id] = true
      }
      const [items, setItems] = React.useState([])
      const [estimates, setEstimates] = React.useState({})
      const [contextInfo, setContextInfo] = React.useState(null)
      const [hydrated, setHydrated] = React.useState(false)
      const [selected, setSelected] = React.useState(initialSelected)
      const [busy, setBusy] = React.useState(false)
      const [status, setStatus] = React.useState(null)
      const [menuId, setMenuId] = React.useState(null)
      const [editing, setEditing] = React.useState(null)
      const [draftName, setDraftName] = React.useState('')
      const [confirmDeleteId, setConfirmDeleteId] = React.useState(null)
      const [readerDialog, setReaderDialog] = React.useState(null)
      const [query, setQuery] = React.useState('')
      const renameInputRef = React.useRef(null)
      const renameCancelRef = React.useRef(false)
      const renamePendingRef = React.useRef(false)
      const openedIdRef = React.useRef(null)
      const syncingRef = React.useRef(false)
      const busyRef = React.useRef(false)
      busyRef.current = busy

      function libraryErrorText(error) {
        if (error && error.libraryCode === 'no-session') return t('status.noSession')
        if (error && error.libraryCode === 'missing') return t('status.libraryCommandMissing')
        if (error && error.libraryCode === 'network') return t('status.libraryNetwork')
        if (error && error.libraryCode === 'bad-response') return t('status.libraryUnsupportedResponse')
        if (error && error.libraryCode === 'backup-empty') return t('status.syncEmpty')
        if (error && error.libraryCode === 'backup-too-large') return t('status.syncTooLarge')
        if (error && error.libraryCode === 'preset-missing') return t('status.syncPresetMissing')
        return t('status.actionFailed') + ': ' + (error instanceof Error ? error.message : String(error))
      }

      function applyLibraryReply(data) {
        if (!data || typeof data !== 'object') return
        if (Array.isArray(data.presets)) setItems(data.presets)
        if (data.estimates && typeof data.estimates === 'object') setEstimates(data.estimates)
        if (Object.prototype.hasOwnProperty.call(data, 'context')) setContextInfo(data.context || null)
      }

      function issueText(issue) {
        const key = 'issue.' + (issue && issue.code ? issue.code : 'unknown')
        let text = t(key)
        if (text === key) text = t('issue.unknown')
        return text.replace('{count}', String(issue && issue.count !== undefined ? issue.count : '?')).replace('{line}', String(issue && issue.line !== undefined ? issue.line : '?'))
      }

      function healthSummary(item) {
        const health = item && item.health
        if (!health || health.status !== 'ok') {
          const count = health && Array.isArray(health.issues) ? health.issues.length : 1
          return t('health.issue').replace('{n}', String(count))
        }
        return t('health.ok')
      }

      function healthTitle(item) {
        const health = item && item.health
        if (health && health.status === 'ok') return t('health.ok')
        const details = health && Array.isArray(health.issues) ? health.issues.map(issueText).join(' ') : ''
        return t('health.label') + ': ' + (details || t('issue.unknown'))
      }

      function estimateText(item) {
        const tokens = estimates[item.id]
        if (typeof tokens !== 'number' || !Number.isFinite(tokens)) return t('menu.estimateUnavailable')
        const formatted = formatNumber(tokens)
        if (!contextInfo || !Number.isFinite(contextInfo.contextWindow) || contextInfo.contextWindow <= 0) {
          return t('menu.estimateNoWindow').replace('{tokens}', formatted)
        }
        const pct = (tokens / contextInfo.contextWindow) * 100
        const shown = pct > 0 && pct < 0.1 ? '<0.1' : pct.toFixed(1)
        return t('menu.estimateValue').replace('{tokens}', formatted).replace('{pct}', shown)
      }

      function problemText(problem) {
        const key = 'problem.' + (problem && problem.code ? problem.code : 'unknown')
        let text = t(key)
        if (text === key) text = t('problem.unknown')
        const file = problem && problem.file ? ' — ' + problem.file : ''
        const detail = problem && problem.detail ? ' (' + problem.detail + ')' : ''
        return text + file + detail
      }

      React.useEffect(() => {
        const next = {}
        for (const entry of loadedRefs) if (entry.id) next[entry.id] = true
        setSelected(next)
      }, [loadedKey])

      React.useEffect(() => {
        let cancelled = false
        setHydrated(false)
        setMenuId(null)
        setEditing(null)
        setConfirmDeleteId(null)
        setReaderDialog(null)
        openedIdRef.current = null
        syncingRef.current = false
        setStatus(null)
        setItems([])
        setEstimates({})
        setContextInfo(null)
        if (!sessionId) {
          setStatus({ kind: 'error', text: t('status.noSession') })
          setHydrated(true)
          return undefined
        }
        async function initialize() {
          try {
            const legacy = readLegacyLibrary()
            const data =
              legacy.length > 0
                ? await callLibrary(sessionId, 'import-legacy', { items: legacy })
                : await callLibrary(sessionId, 'list', {})
            if (cancelled) return
            applyLibraryReply(data)
            if (legacy.length > 0) {
              const legacyProblems = Array.isArray(data.problems) ? data.problems : []
              if (legacyProblems.length > 0) {
                // Keep the old browser copy until every entry has a host-side home or backup.
                setStatus({ kind: 'error', text: data.problems.map(problemText).join(' · ') })
              } else {
                clearLegacyLibrary()
                if (Array.isArray(data.warnings) && data.warnings.includes('backup-skipped')) {
                  setStatus({ kind: 'info', text: t('status.addedNoBackup').replace('{n}', String((data.added || []).length)) })
                }
              }
            }
          } catch (error) {
            if (cancelled) return
            setStatus({ kind: 'error', text: t('status.libraryFailed') + ': ' + libraryErrorText(error) })
          } finally {
            if (!cancelled) setHydrated(true)
          }
        }
        initialize()
        return () => {
          cancelled = true
        }
      }, [sessionId])

      React.useEffect(() => {
        if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return undefined
        let cancelled = false
        async function syncOpenedFile() {
          const id = openedIdRef.current
          if (!id || syncingRef.current || busyRef.current) return
          if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
          syncingRef.current = true
          try {
            const data = await callLibrary(sessionId, 'sync', { id })
            if (cancelled || openedIdRef.current !== id) return
            if (!data.changed) return
            applyLibraryReply(data)
            const updated = Array.isArray(data.presets) ? data.presets.find((item) => item.id === id) : null
            if (updated && updated.health && updated.health.status === 'issue') {
              setStatus({ kind: 'error', text: t('status.readerSyncedIssues') })
            } else {
              setStatus({ kind: 'success', text: t('status.readerSynced') })
            }
          } catch (error) {
            if (cancelled) return
            if (error && error.libraryCode === 'preset-missing') openedIdRef.current = null
            setStatus({ kind: 'error', text: libraryErrorText(error) })
          } finally {
            syncingRef.current = false
          }
        }
        function onVisibilityChange() {
          if (document.visibilityState !== 'hidden') syncOpenedFile()
        }
        window.addEventListener('focus', syncOpenedFile)
        if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
          document.addEventListener('visibilitychange', onVisibilityChange)
        }
        return () => {
          cancelled = true
          window.removeEventListener('focus', syncOpenedFile)
          if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
            document.removeEventListener('visibilitychange', onVisibilityChange)
          }
        }
      }, [sessionId])

      async function runConversationCommand(line, missingKey) {
        if (!sessionId) throw new Error(t('status.noSession'))
        const response = await executeCommand(sessionId, line, [])
        const result = commandResult(response)
        if (!result) throw new Error(t(missingKey))
        if (result.kind !== 'success') throw new Error(result.text || t('status.failed'))
        return result
      }

      async function persistPresets(outbound, localProblems) {
        if (outbound.length === 0) {
          setStatus({ kind: 'error', text: localProblems.map(problemText).join(' · ') })
          return
        }
        setBusy(true)
        setStatus({ kind: 'info', text: t('status.adding') })
        try {
          const data = await callLibrary(sessionId, 'add', { files: outbound })
          applyLibraryReply(data)
          const added = Array.isArray(data.added) ? data.added : []
          if (added.length > 0) {
            setSelected((previous) => {
              const next = { ...previous }
              for (const entry of added) next[entry.id] = true
              return next
            })
          }
          const problems = [...localProblems, ...(Array.isArray(data.problems) ? data.problems : [])]
          if (problems.length > 0) {
            setStatus({ kind: 'error', text: problems.map(problemText).join(' · ') })
          } else if (Array.isArray(data.warnings) && data.warnings.includes('backup-skipped')) {
            setStatus({ kind: 'info', text: t('status.addedNoBackup').replace('{n}', String(added.length)) })
          } else {
            setStatus({ kind: 'success', text: t('status.addedChecked').replace('{n}', String(added.length)) })
          }
        } catch (error) {
          setStatus({ kind: 'error', text: libraryErrorText(error) })
        } finally {
          setBusy(false)
        }
      }

      async function handleFiles(fileList) {
        if (busy) return
        const files = Array.from(fileList || [])
        if (files.length === 0) return
        if (!sessionId) {
          setStatus({ kind: 'error', text: t('status.noSession') })
          return
        }
        const localProblems = []
        const outbound = []
        for (const file of files) {
          const fileName = typeof file.name === 'string' && file.name ? file.name : 'Untitled.md'
          let content
          try {
            content = await readFileText(file)
          } catch {
            localProblems.push({ file: fileName, code: 'read-failed' })
            continue
          }
          if (!content.trim()) {
            localProblems.push({ file: fileName, code: 'empty' })
            continue
          }
          if (content.length > MAX_PRESET_CHARS) {
            localProblems.push({ file: fileName, code: 'too-large' })
            continue
          }
          const stem = fileName.replace(/\.[^./\\]+$/, '').trim() || t('untitled')
          outbound.push({ fileName, name: stem.slice(0, MAX_NAME), content })
        }
        await persistPresets(outbound, localProblems)
      }

      async function handleStarter(kind) {
        if (busy || !hydrated) return
        if (!sessionId) {
          setStatus({ kind: 'error', text: t('status.noSession') })
          return
        }
        if (items.length >= MAX_PRESETS) {
          setStatus({ kind: 'error', text: t('status.tooMany') })
          return
        }
        const name = t('starter.' + kind + '.name')
        const fileName = t('starter.' + kind + '.file')
        const content = t('starter.' + kind + '.content')
        await persistPresets([{ fileName, name, content }], [])
      }

      async function handleLoad() {
        if (busy) return
        const targets = items.filter(
          (item) => selected[item.id] && !loadedIds.has(item.id) && !loadedLegacyNames.has(item.name),
        )
        if (targets.length === 0) {
          setStatus({ kind: 'error', text: t('status.selectFirst') })
          return
        }
        const total = targets.reduce((sum, item) => sum + item.content.length, 0)
        if (total > MAX_LOAD_CHARS) {
          setStatus({ kind: 'error', text: t('status.tooLarge') })
          return
        }
        setBusy(true)
        setMenuId(null)
        setConfirmDeleteId(null)
        setStatus({ kind: 'info', text: t('status.loading') })
        try {
          await runConversationCommand(
            '/agents-quickload ' + JSON.stringify({ ids: targets.map((item) => item.id) }),
            'status.commandMissing',
          )
          setStatus(null)
        } catch (error) {
          setStatus({ kind: 'error', text: error instanceof Error ? error.message : String(error) })
        } finally {
          setBusy(false)
        }
      }

      async function handleUnload() {
        if (busy) return
        const ids = []
        const names = []
        for (const item of items) {
          if (!selected[item.id]) continue
          if (loadedIds.has(item.id)) ids.push(item.id)
          if (loadedLegacyNames.has(item.name)) names.push(item.name)
        }
        if (ids.length === 0 && names.length === 0) {
          setStatus({ kind: 'error', text: t('status.selectFirst') })
          return
        }
        setBusy(true)
        setMenuId(null)
        setConfirmDeleteId(null)
        setStatus({ kind: 'info', text: t('status.unloading') })
        try {
          const payload = {}
          if (ids.length > 0) payload.ids = ids
          if (names.length > 0) payload.names = names
          await runConversationCommand(
            '/agents-quickload-unload ' + JSON.stringify(payload),
            'status.unloadCommandMissing',
          )
          setStatus(null)
        } catch (error) {
          setStatus({ kind: 'error', text: error instanceof Error ? error.message : String(error) })
        } finally {
          setBusy(false)
        }
      }

      function startRename(item) {
        if (busy) return
        renameCancelRef.current = false
        renamePendingRef.current = false
        setEditing(item.id)
        setDraftName(item.name)
        setMenuId(null)
        setConfirmDeleteId(null)
      }

      async function commitRename() {
        if (renamePendingRef.current) return
        const id = editing
        if (!id) return
        const item = items.find((entry) => entry.id === id)
        setEditing(null)
        if (!item) return
        const name = draftName.trim().slice(0, MAX_NAME)
        if (!name) {
          setStatus({ kind: 'error', text: t('status.emptyName') })
          return
        }
        if (name === item.name) return
        if (loadedLegacyNames.has(item.name) && !loadedIds.has(item.id)) {
          setStatus({ kind: 'error', text: t('status.legacyLoadedRename') })
          return
        }
        renamePendingRef.current = true
        setBusy(true)
        setStatus({ kind: 'info', text: t('status.renaming') })
        try {
          const data = await callLibrary(sessionId, 'rename', { id, name })
          applyLibraryReply(data)
          setStatus({ kind: 'success', text: t('status.renamed') })
        } catch (error) {
          setStatus({ kind: 'error', text: libraryErrorText(error) })
        } finally {
          renamePendingRef.current = false
          setBusy(false)
        }
      }

      async function handleOpenContent(item) {
        if (busy) return
        setMenuId(null)
        setConfirmDeleteId(null)
        setEditing(null)
        setReaderDialog(null)
        setBusy(true)
        setStatus({ kind: 'info', text: t('status.openingReader') })
        try {
          const data = await callLibrary(sessionId, 'open-content', { id: item.id })
          applyLibraryReply(data)
          openedIdRef.current = item.id
          setStatus({ kind: 'success', text: t('status.readerOpened') })
        } catch (error) {
          if (error && error.libraryCode === 'no-reader') {
            setReaderDialog({ fileName: item.sourceName || item.name })
            setStatus(null)
          } else {
            setStatus({ kind: 'error', text: libraryErrorText(error) })
          }
        } finally {
          setBusy(false)
        }
      }

      async function handleRemove(item) {
        if (busy) return
        setConfirmDeleteId(null)
        setBusy(true)
        setStatus({ kind: 'info', text: t('status.removing') })
        try {
          const ids = []
          const names = []
          if (loadedIds.has(item.id)) ids.push(item.id)
          if (loadedLegacyNames.has(item.name)) names.push(item.name)
          if (ids.length > 0 || names.length > 0) {
            const payload = {}
            if (ids.length > 0) payload.ids = ids
            if (names.length > 0) payload.names = names
            await runConversationCommand(
              '/agents-quickload-unload ' + JSON.stringify(payload),
              'status.unloadCommandMissing',
            )
          }
          const data = await callLibrary(sessionId, 'remove', { id: item.id })
          applyLibraryReply(data)
          setSelected((previous) => {
            const next = { ...previous }
            delete next[item.id]
            return next
          })
          if (openedIdRef.current === item.id) openedIdRef.current = null
          if (editing === item.id) setEditing(null)
          setStatus({ kind: 'success', text: t('status.removed') })
        } catch (error) {
          if (error && error.libraryCode) setStatus({ kind: 'error', text: libraryErrorText(error) })
          else setStatus({ kind: 'error', text: t('status.actionFailed') + ': ' + (error instanceof Error ? error.message : String(error)) })
        } finally {
          setBusy(false)
        }
      }

      async function handleOpenFolder(item) {
        if (busy) return
        setMenuId(null)
        setBusy(true)
        setStatus({ kind: 'info', text: t('status.openingFolder') })
        try {
          const data = await callLibrary(sessionId, 'open-folder', { id: item.id })
          applyLibraryReply(data)
          setStatus({
            kind: 'success',
            text: t('status.folderOpened').replace('{path}', data.relativePath || data.openedPath || item.id),
          })
        } catch (error) {
          setStatus({ kind: 'error', text: libraryErrorText(error) })
        } finally {
          setBusy(false)
        }
      }

      const normalizedQuery = String(query || '').trim().toLocaleLowerCase()
      const visibleItems = normalizedQuery
        ? items.filter((item) =>
            [item.name, item.sourceName, item.content].some(
              (value) => typeof value === 'string' && value.toLocaleLowerCase().includes(normalizedQuery),
            ),
          )
        : items
      const children = []

      children.push(
        h(
          'div',
          { key: 'head', className: 'aq-head' },
          h('span', { className: 'aq-title' }, t('section.label')),
        ),
      )
      children.push(
        h(
          'div',
          { key: 'toolbar', className: 'aq-toolbar' },
          h(
            'label',
            { className: 'aq-btn aq-add', 'aria-disabled': busy || !hydrated ? 'true' : undefined },
            h(IconPlus),
            h('span', null, t('btn.add')),
            h('input', {
              type: 'file',
              accept: '.md,.markdown,text/markdown,text/plain',
              multiple: true,
              disabled: busy || !hydrated,
              'data-aq-add': 'true',
              'aria-label': t('btn.add'),
              onChange: (event) => {
                const input = event.target
                Promise.resolve(handleFiles(input.files)).finally(() => {
                  try {
                    input.value = ''
                  } catch {
                    /* some file pickers use a read-only value */
                  }
                })
              },
            }),
          ),
          h('button', { type: 'button', className: 'aq-btn aq-primary', disabled: busy || !hydrated, onClick: handleLoad }, t('btn.load')),
          h('button', { type: 'button', className: 'aq-btn', disabled: busy || !hydrated, onClick: handleUnload }, t('btn.unload')),
        ),
      )
      children.push(
        h(
          'div',
          { key: 'loaded', className: 'aq-loaded', 'data-loaded-count': String(loadedRefs.length) },
          t('loaded.count').replace('{n}', String(loadedRefs.length)),
        ),
      )

      if (!hydrated) {
        children.push(h('div', { key: 'empty', className: 'aq-empty' }, t('loading')))
      } else if (items.length === 0) {
        children.push(
          h(
            'div',
            { key: 'starters', className: 'aq-starters', 'data-aq-starters': 'true' },
            h('div', { key: 'title', className: 'aq-title' }, t('starters.title')),
            h('div', { key: 'note', className: 'aq-starters-note' }, t('starters.note')),
            h(
              'div',
              { key: 'chips', className: 'aq-starter-chips' },
              ['code', 'research', 'meeting'].map((kind) =>
                h(
                  'button',
                  {
                    key: kind,
                    type: 'button',
                    className: 'aq-mini aq-starter',
                    'data-aq-starter': kind,
                    disabled: busy || !sessionId,
                    onClick: () => handleStarter(kind),
                  },
                  t('starter.' + kind + '.name'),
                ),
              ),
            ),
          ),
        )
      } else {
        if (items.length > 3) {
          children.push(
            h(
              'div',
              { key: 'search', className: 'aq-search' },
              h('input', {
                type: 'text',
                inputMode: 'search',
                autoComplete: 'off',
                className: 'aq-search-input',
                value: query,
                placeholder: t('search.placeholder'),
                'aria-label': t('search.label'),
                'data-aq-search': 'true',
                spellCheck: false,
                onChange: (event) => setQuery(event.target.value),
              }),
              normalizedQuery
                ? h(
                    'button',
                    {
                      type: 'button',
                      className: 'aq-mini aq-search-clear',
                      'aria-label': t('search.clear'),
                      title: t('search.clear'),
                      onClick: () => setQuery(''),
                    },
                    '×',
                  )
                : null,
            ),
          )
          if (normalizedQuery && visibleItems.length !== items.length) {
            children.push(
              h('div', { key: 'search-count', className: 'aq-search-count', 'aria-live': 'polite' }, t('search.count').replace('{shown}', String(visibleItems.length)).replace('{total}', String(items.length))),
            )
          }
        }
        const rows = []
        for (const item of visibleItems) {
          const health = item.health && item.health.status === 'ok' ? 'ok' : 'issue'
          const isEnabled = loadedIds.has(item.id) || loadedLegacyNames.has(item.name)
          const dotState = health === 'issue' ? 'issue' : isEnabled ? 'enabled' : 'disabled'
          const dotTitle = dotState === 'issue' ? healthTitle(item) : t(isEnabled ? 'health.enabled' : 'health.disabled')
          const isEditing = editing === item.id
          const isMenuOpen = menuId === item.id
          const isConfirming = confirmDeleteId === item.id
          const rowChildren = []
          rowChildren.push(
            h('input', {
              key: 'check',
              type: 'checkbox',
              className: 'aq-check',
              checked: selected[item.id] === true,
              disabled: busy,
              'aria-label': t('row.select') + ': ' + item.name,
              onChange: (event) => {
                const checked = !!event.target.checked
                setSelected((previous) => ({ ...previous, [item.id]: checked }))
              },
            }),
          )
          if (isEditing) {
            rowChildren.push(
              h('input', {
                key: 'rename',
                ref: renameInputRef,
                className: 'aq-rename',
                type: 'text',
                value: draftName,
                maxLength: MAX_NAME,
                autoFocus: true,
                spellCheck: false,
                'aria-label': t('menu.rename'),
                onChange: (event) => setDraftName(event.target.value),
                onKeyDown: (event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    if (event.currentTarget && typeof event.currentTarget.blur === 'function') event.currentTarget.blur()
                  } else if (event.key === 'Escape') {
                    event.preventDefault()
                    renameCancelRef.current = true
                    if (event.currentTarget && typeof event.currentTarget.blur === 'function') event.currentTarget.blur()
                  }
                },
                onBlur: () => {
                  if (renameCancelRef.current) {
                    renameCancelRef.current = false
                    setEditing(null)
                    return
                  }
                  commitRename()
                },
                onFocus: (event) => {
                  if (event.currentTarget && typeof event.currentTarget.select === 'function') event.currentTarget.select()
                },
              }),
            )
          } else {
            rowChildren.push(
              h(
                'span',
                {
                  key: 'name',
                  className: 'aq-name',
                  title: item.name,
                  onDoubleClick: () => startRename(item),
                },
                item.name,
              ),
            )
          }
          rowChildren.push(
            h('span', {
              key: 'health',
              className: 'aq-health',
              'data-health': health,
              'data-state': dotState,
              role: 'img',
              'aria-label': dotTitle,
              title: dotTitle,
            }),
          )
          rowChildren.push(
            h(
              'button',
              {
                key: 'more',
                type: 'button',
                className: 'aq-more',
                disabled: busy,
                'aria-label': t('row.menu').replace('{name}', item.name),
                title: t('row.menu').replace('{name}', item.name),
                'aria-haspopup': 'menu',
                'aria-expanded': isMenuOpen,
                onClick: () => {
                  setMenuId((current) => (current === item.id ? null : item.id))
                  setConfirmDeleteId(null)
                },
              },
              h(IconMore),
            ),
          )
          const entryChildren = [h('div', { key: 'row', className: 'aq-row' }, rowChildren)]

          if (isMenuOpen) {
            const menuChildren = [
              h(
                'button',
                { key: 'view', type: 'button', role: 'menuitem', className: 'aq-menu-item', disabled: busy, onClick: () => handleOpenContent(item) },
                t('menu.view'),
              ),
              h(
                'button',
                { key: 'rename', type: 'button', role: 'menuitem', className: 'aq-menu-item', disabled: busy, onClick: () => startRename(item) },
                t('menu.rename'),
              ),
              h('div', { key: 'sep-a', className: 'aq-menu-sep', role: 'separator' }),
              h(
                'div',
                { key: 'estimate', className: 'aq-menu-info' },
                h('span', { className: 'aq-meta-label' }, t('menu.estimate')),
                h('span', null, estimateText(item)),
              ),
            ]
            if (health === 'issue') {
              menuChildren.push(h('div', { key: 'warning', className: 'aq-menu-info aq-menu-warning' }, healthTitle(item)))
            }
            menuChildren.push(h('div', { key: 'sep-b', className: 'aq-menu-sep', role: 'separator' }))
            menuChildren.push(
              h(
                'button',
                { key: 'folder', type: 'button', role: 'menuitem', className: 'aq-menu-item', disabled: busy, onClick: () => handleOpenFolder(item) },
                t('menu.folder'),
              ),
            )
            menuChildren.push(
              h(
                'button',
                {
                  key: 'delete',
                  type: 'button',
                  role: 'menuitem',
                  className: 'aq-menu-item aq-danger',
                  disabled: busy,
                  onClick: () => {
                    setConfirmDeleteId(item.id)
                    setMenuId(null)
                  },
                },
                t('menu.delete'),
              ),
            )
            entryChildren.push(
              h('div', { key: 'menu', className: 'aq-menu', role: 'menu', 'aria-label': t('menu.label') }, menuChildren),
            )
          }

          if (isConfirming) {
            entryChildren.push(
              h(
                'div',
                { key: 'confirm', className: 'aq-confirm' },
                h('span', { className: 'aq-confirm-text' }, t('confirm.delete')),
                h(
                  'button',
                  { type: 'button', className: 'aq-mini aq-danger', disabled: busy, onClick: () => handleRemove(item) },
                  t('btn.confirmDelete'),
                ),
                h(
                  'button',
                  { type: 'button', className: 'aq-mini', disabled: busy, onClick: () => setConfirmDeleteId(null) },
                  t('btn.cancel'),
                ),
              ),
            )
          }

          rows.push(
            h(
              'li',
              {
                key: item.id,
                className: 'aq-entry',
                'data-preset-id': item.id,
                'data-health': health,
                'data-state': dotState,
              },
              entryChildren,
            ),
          )
        }
        if (visibleItems.length === 0) {
          children.push(h('div', { key: 'no-results', className: 'aq-no-results', role: 'status' }, t('search.empty')))
        } else {
          children.push(h('ul', { key: 'list', className: 'aq-list', 'aria-label': t('section.label') }, rows))
        }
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
              'aria-live': status.kind === 'error' ? 'assertive' : 'polite',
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
            'data-kind': 'info',
            'data-added-count': String(items.length),
          },
          t('status.added') + ': ' + items.length,
        ),
      )

      if (readerDialog) {
        children.push(
          h(
            'div',
            {
              key: 'reader-dialog-backdrop',
              className: 'aq-dialog-backdrop',
              onClick: (event) => {
                if (event.target === event.currentTarget) setReaderDialog(null)
              },
              onKeyDown: (event) => {
                if (event.key === 'Escape') {
                  event.preventDefault()
                  setReaderDialog(null)
                }
              },
            },
            h(
              'div',
              {
                className: 'aq-dialog',
                role: 'alertdialog',
                'aria-modal': 'true',
                'aria-labelledby': 'aq-reader-title',
                'aria-describedby': 'aq-reader-desc',
              },
              h('div', { id: 'aq-reader-title', className: 'aq-dialog-title' }, t('reader.noReaderTitle')),
              h(
                'div',
                { id: 'aq-reader-desc', className: 'aq-dialog-body' },
                t('reader.noReaderMessage'),
                readerDialog.fileName
                  ? h('div', { className: 'aq-dialog-file' }, readerDialog.fileName)
                  : null,
              ),
              h(
                'div',
                { className: 'aq-dialog-actions' },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'aq-btn aq-primary',
                    autoFocus: true,
                    onClick: () => setReaderDialog(null),
                  },
                  t('btn.close'),
                ),
              ),
            ),
          ),
        )
      }

      return h(
        'div',
        {
          className: 'aq-root',
          'data-hydrated': hydrated ? 'true' : 'false',
          'data-busy': busy ? 'true' : 'false',
          'aria-busy': busy,
        },
        children,
      )
    }

    return {
      inject: ['slots', 'locale', 'remote', 'remote.commands'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, STRINGS), 'agents-quickload: dictionaries')
        ctx.effect(() => {
          if (typeof document === 'undefined' || !document.head) return undefined
          const style = document.createElement('style')
          style.dataset.aqStyle = 'agents-quickload'
          style.textContent = CSS
          document.head.appendChild(style)
          return () => style.remove()
        }, 'agents-quickload: styles')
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
