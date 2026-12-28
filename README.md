# AGENTS 快捷加载（dsh-agents-quickload）

[![npm version](https://img.shields.io/npm/v/dsh-agents-quickload?color=111827)](https://www.npmjs.com/package/dsh-agents-quickload)
[![npm downloads](https://img.shields.io/npm/dm/dsh-agents-quickload?color=2563eb)](https://www.npmjs.com/package/dsh-agents-quickload)
[![GitHub stars](https://img.shields.io/github/stars/flygalle/dsh-agents-quickload?color=f59e0b)](https://github.com/flygalle/dsh-agents-quickload/stargazers)
[![License MIT](https://img.shields.io/badge/license-MIT-22c55e)](LICENSE)
[![DSH](https://img.shields.io/badge/DSH-0.4.0--rc.1-6b7280)](https://github.com/flygalle/dsh-agents-quickload)

**把最常用的 AGENTS 指令留在手边：添加一次，在需要它的对话里一键载入。**

在 DeepSeek Harness 右侧会话面板管理可复用的 Markdown 预设。预设库跨对话共享，载入只作用于当前对话；不修改工作区的 `AGENTS.md`，不自动发言，也不唤醒模型。

当前版本：**0.3.0**，已在 Windows 的 DSH **0.4.0-rc.1** web 界面完成真实页面验收。插件市场搜索 **AGENTS 快捷加载** 即可安装，或在 npm 安装 `dsh-agents-quickload`。

> **仅载入当前对话；同名备份保存在当前工作区。**

| 第一次使用：从示例模板开始 | 预设多了：搜索并一键载入 |
| --- | --- |
| ![代码审查、科研写作、会议纪要三个内置模板](https://raw.githubusercontent.com/flygalle/dsh-agents-quickload/main/docs/assets/starter-templates.png) | ![按名称或内容搜索预设，并载入已启用的科研写作模板](https://raw.githubusercontent.com/flygalle/dsh-agents-quickload/main/docs/assets/search-and-load.png) |

## 为什么值得装

- **开箱就能用**：空库里点一下「代码审查」「科研写作」或「会议纪要」，立即生成可编辑、可载入的 Markdown 预设，不用先准备文件。
- **多了也找得到**：预设超过 3 条时自动出现搜索框，按名称、原文件名或正文内容筛选；本机过滤，不调用模型。
- **只影响当前对话**：载入、卸载都是当前对话自己的状态，由 DSH 会话投影推导；刷新或重启后仍能看到真实的已启用项。
- **三态灯，一眼分辨**：已启用于当前对话且体检通过为**绿灯**；未启用且通过为**灰点**；有问题为**红点**及具体原因；有问题就不能载入。
- **本地持久库 + 工作区备份**：用户库写入当前 profile 的 `.dsh/agents-quickload/library.json`，并在当前工作区备份同名 `.md`。重命名保持稳定 ID，删除只移出列表，不删工作区备份。
- **载入前知道代价**：使用 DSH 的 `tokenMeter` 估算 token 数及占当前上下文窗口比例，避免盲目塞满上下文。
- **用习惯的本机阅读器改稿**：「查看 / 更新正文」直接调用系统默认 Markdown 阅读器打开备份；保存后切回 DSH 自动同步并重新体检。没有可用阅读器时给出可关闭的提示，而不是留下难用的小窗。
- **不污染对话记录**：列表读取、体检、同步、重命名、删除和估算走静默 JSON 路由，只有用户主动载入/卸载才写入会话事件。
- **主题与双语界面**：使用 DSH 主题 token，适配深浅色；界面随 DSH 语言切换中英文。

## 快速开始

1. 在插件市场安装「AGENTS 快捷加载」，或执行：

   ```powershell
   dsh plugin --profile web add dsh-agents-quickload
   ```

   桌面端可将 `web` 换成你的桌面 profile 名；也可在插件管理中安装后重新打开页面。
2. 打开任意对话，展开右侧「会话面板」，在「环境」下找到「AGENTS 预设」。
3. 空库可直接点一个内置模板；或点「添加 md」选择一个或多个 `.md` / `.markdown` 文件。
4. 看每行右侧的圆点：绿色已启用、灰色健康未启用、红色有问题。点「⋯」可查看/更新正文、重命名、估算上下文、查看体检原因、打开备份文件夹或删除。
5. 勾选健康预设并点「载入」。只勾选还没点载入时仍是灰点；载入成功后变绿。点「卸载所选」撤销当前对话中的已加载项，不删除用户库和工作区备份。

查看/更新正文时，插件打开的是当前工作区备份 `.md`。保存并切回 DSH（窗口重新聚焦或标签页恢复可见）时会自动同步到用户库；若保存后正文为空或超限，用户库保持不变并显示原因。没有关联 Markdown 的默认应用时，可用「查看备份文件夹」手动打开，插件不会安装或更改系统阅读器。

## 数据放在哪里

| 内容 | 位置 | 说明 |
| --- | --- | --- |
| 用户预设库 | `%USERPROFILE%\.dsh\agents-quickload\library.json`（macOS/Linux 为 `~/.dsh/...`） | 可用环境变量 `DSH_AGENTS_QUICKLOAD_HOME` 覆盖目录。原子替换写入，保存稳定 ID、原名、正文、时间戳和 revision。 |
| 工作区备份 | `<当前工作区>/.dsh-agents-quickload/<预设ID>/<清理后的原文件名>.md` | 只保存副本，不覆盖原稿或 `AGENTS.md`。当前对话无工作区时会提示跳过备份。 |
| 当前对话已加载状态 | DSH 会话投影 `agentsQuickload` | 从会话日志里的注入/撤销事件推导，不存 localStorage，不轮询，不扫描历史。 |

同一用户库在所有对话间共享；**载入状态按对话隔离，备份按各对话的工作区分别保存**。旧版浏览器 `localStorage` 键 `dsh-agents-quickload.v1` 会在首次打开时自动迁入用户库。

## 静默体检与三态灯

体检完全在本地、确定性地执行，不调用模型、不上传正文。检查空内容、超长、Unicode 替换字符、未配对代理项、控制字符、不可见/双向控制字符、未闭合 YAML front matter 和未闭合的 Markdown 代码围栏。它是格式体检，不判断内容是否安全、正确或有效，也不能替代人工审阅。

| 圆点 | 含义 |
| --- | --- |
| 绿色 | 体检通过，且该预设已启用于当前对话。 |
| 灰色 | 体检通过，但当前对话未启用；仅勾选等待载入仍是灰色。 |
| 红色 | 体检发现问题，悬停/菜单可看原因；即使此前已启用也保持红色，修复前不能载入。 |

## 与会话上下文的边界

- `/agents-quickload` 通过 `agent.inject(...)` 插入一条自定义来源消息（`source.kind = 'agents-quickload'`、`form = 'instructions'`），带预设名、稳定 ID、revision，正文包在 `<agents-preset>` 标签内；不会触发自动回复。
- `/agents-quickload-unload` 先处理 inbox 中的待处理消息；已在会话表面显示的消息通过官方 user/message surface replace 载体撤销并刷盘。只处理带本插件来源/标签的消息，不删除无关聊天。
- 载入数和勾选状态来自 Host 投影，切换、刷新、重启后仍反映该会话真实状态；没有修改工作区优先级或覆盖 `AGENTS.md` 的路径。
- 列表、体检、外部编辑同步、重命名、删除和估算使用 `POST /agents-quickload/api`。这是由 Host 注册的本机同源路由，请求为 JSON，带当前 `sessionId` 与 `action`；需要 DSH 的 `webServer` 服务。

## 限制与兼容性

- 支持的 DSH 版本：`^0.4.0-rc.1`。在 Windows 的 DSH 0.4.0-rc.1 web 界面完成真实页面验收。
- 用户库最多 **80** 条；单个预设最多 **200000** 字符；一轮载入或卸载合计最多 **400000** 字符；显示名最多 **80** 字符；HTTP 请求体上限 **16 MiB**。
- 外部阅读器在 Windows 使用系统文件关联（PowerShell `Start-Process`），macOS/Linux 分别使用 `open` / `xdg-open`；本版只在 Windows 做了真实页面验收。查看备份文件夹在 Windows 使用 `explorer.exe`。
- 旧会话里按名字记录的已加载项仍可按原名卸载；旧预设名字被重命名后，会提示先卸载旧记录再改名。
- token 估算值取决于 Host 计量器与当轮上下文，不可用时菜单显示“暂不可用”，不阻塞载入。
- 从列表删除不回收 `.dsh-agents-quickload` 备份；彻底清理时请人工确认路径后删除对应目录。
- 卸载插件不会自动删除用户库或工作区备份。隐私边界：正文只保存在本机 profile 与工作区；后续发给模型的内容由用户在对话中主动载入的上下文决定。插件不调用外部服务、不收遥测、不上传预设库。

## 命令与实现（维护者）

- 载入：`/agents-quickload {"ids":["aq-…"]}`，兼容 `{"items":[{"name":"…","content":"…"}]}`；按 ID 载入会复查健康状态与合计长度。
- 卸载：`/agents-quickload-unload {"ids":["aq-…"]}`，兼容旧记录用 `names`。
- 内部库命令：`/agents-quickload-library {"action":"list"}`；支持 `add`、`update`、`rename`、`remove`、`open-folder`、`open-content`、`sync`、`import-legacy`。`open-content` 调用系统默认阅读器；`sync` 在窗口恢复可见时回读备份并重新体检。
- 文件分工：`index.js`（命令、投影、HTTP 路由、token 估算、阅读器调用）、`store.js`（持久库、备份、确定性体检、回滚）、`client.js`（会话面板、模板、搜索、静默请求、同步与提示）。

## 开发与测试

```powershell
npm test
```

四组 Node 测试全部运行、无需真实模型额度：

- `test-store.mjs`：持久 CRUD、备份、旧 ID 迁移、静默体检规则、失败处理。
- `test-host-v2.mjs`：旧式载入、体检拦截、备份/回滚、迁移、按 ID 卸载、v2 投影、阅读器打开、外部修改同步、`no-reader` 分支。
- `test-http-v2.mjs`：HTTP 方法/类型/请求体限制、会话错误、CRUD、打开目录/正文、同步、备份与持久化。
- `test-client.mjs`：模块注册、slot、投影绑定、三态灯、模板健康且可添加、搜索过滤与清空、无结果态、无阅读器模态提示及关闭处理。

### 0.3.0 真实页面验收

2026-12-28 在隔离的临时 `DSH_HOME`、独立 profile、独立浏览器和插件数据目录中，用当前 **DSH 0.4.0-rc.1** 的 web 界面验收（不接触正式对话及正式预设数据）：

| 验收点 | 结果 |
| --- | --- |
| 空库显示「代码审查 / 科研写作 / 会议纪要」模板 | 通过；模板可在当前界面一键添加 |
| 模板生成用户库条目和工作区同名备份 | 通过；三个模板均通过静默体检，生成 `.dsh-agents-quickload/<ID>/<file>.md` |
| 添加后仍保持健康未启用灰点，不自动加载 | 通过 |
| 多于 3 条显示搜索框，按名称/正文过滤 | 通过；真实输入「科研」只显示对应条目，计数为 1 / 6 |
| 清空、无结果状态 | 通过；恢复 6 条；无匹配显示「没有匹配的预设。」与 0 / 6 计数 |
| 过滤后勾选并载入 | 通过；仅「科研写作」被载入，已加载数为 1，圆点变绿 |
| 图标、主题、可读性和高分辨率截图 | 通过；成功捕获 README 中的两张真实界面图 |
| `npm test`、`node --check` | 全部通过 |

### 0.2.x 已验收能力

在 DSH 0.3.0-rc.4 隔离环境中已真实页面验收：右侧面板暗色主题与列表持久化；添加健康/损坏 Markdown；载入 2 项、卸载所选、坏项被拒；不向对话写库读取状态；本机默认阅读器打开真实备份（Zettlr）；外部修改自动同步、坏围栏变红并阻止载入、恢复后转绿；无阅读器时可关闭 `alertdialog`；重命名保持稳定 ID；删除确认与备份保留；三态灯在未启用/仅勾选/已载入/问题/卸载下的切换。验收环境未登录模型账号，因此未以真实模型回复验证提示词效果。

## Changelog

完整版本记录见 [CHANGELOG.md](CHANGELOG.md)。

## License

[MIT](LICENSE)
