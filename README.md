# AGENTS 快捷加载（dsh-agents-quickload）

在 DeepSeek Harness 右侧会话面板里新增一个 **AGENTS 预设** 分区：把常用的 Markdown“AGENTS”规则文件存为预设，勾选后一键载入**当前对话**，不修改工作区的 `AGENTS.md`，也不影响其他对话。

当前版本：0.1.4（2026-12-21）。

## 功能

- 右侧会话面板里的「AGENTS 预设」分区（与会话环境信息框同属 Session panel，风格跟随主题）。
- 「添加 md 文件」：一次可选多个 `.md` / `.markdown` 文件，文件名自动成为预设名称（去掉扩展名）。
- 每个预设可**重命名**（✎ 按钮或双击名称，回车/失焦提交，Esc 取消）和**删除**（二次确认）；名称超长时自动换行完整显示，不截断为省略号。
- 多选勾选后点「加载所选」：只向**当前会话**注入模型可见的上下文消息，不触发模型自动回复，不改动其他会话或工作区文件。
- 「卸载所选」：把当前会话中已加载的所选预设从其上下文中撤销（移除待处理的 inbox 消息；对已提交到 surface 的消息用官方 user/message surface replace 载体遮蔽），同样不影响工作区与其他会话。
- 「添加 md 文件 / 加载所选 / 卸载所选」三个按钮同一描边次按钮风格、均匀排列；按钮与列表样式全部使用 Harness 主题 token（亮色/暗色主题下均清晰可读）。
- 预设库保存在当前浏览器 `localStorage`（键 `dsh-agents-quickload.v1`）；「已加载」状态不再写 localStorage，而由 Host 端会话投影 `agentsQuickload` 从会话日志（inbox 插入/移除与 surface 追加/替换）实时推导，Client 通过 `useProjection` 订阅。打开或切换对话时自动按**该对话 Agent 的真实已加载情况**打钩（不轮询、不扫描对话、不消耗模型上下文）；加载/卸载后勾选与底部「本对话已加载 N 个 AGENT」立即同步。面板底部另常驻绿色「已添加预设」数量。
- 界面跟随 Harness 中英文语言（`zh` / `en`）。

## 安装

- 本地目录安装：在 DSH 的插件管理器里安装本目录（profile 通过 `link:` 依赖本目录，更新文件后重新加载页面即可）。
- 发布到 npm 后也可用包名安装。

## 使用

1. 在插件管理器中安装并启用本插件，刷新页面。
2. 打开任意对话，展开右侧常驻「会话面板」，找到「AGENTS 预设」（位于环境分区下方）。
3. 点「添加 md 文件」，选中你的 `.md` 规则文件；可点击 ✎ 改名。
4. 勾选要用的一个或多个预设，点「加载所选」。内容会作为上下文消息进入**当前对话**，不唤醒模型；下一次发送消息时模型即可看到。

## 实现

- Host 端：注册会话命令 `/agents-quickload <JSON>`，解析 `{items:[{name, content}]}`，校验数量/长度后通过 `agent.inject(...)` 把每条预设作为带自定义来源（`kind: 'agents-quickload'`，`form: 'instructions'`）的 user 消息放入当前会话收件箱（不唤醒模型）；另注册 `/agents-quickload-unload <JSON>`（`{names:[...]}`），先移除 inbox 中待处理的对应消息，再对已提交到 surface 的 `user/message` 预设消息追加官方 surface replace 载体（成对 `compaction/prune`+`user/message` 原子批次），并通过 `sessions.flush` 落盘。Host 还注册会话投影 `agentsQuickload`（`ctx.sessionProjections.register`，key `agentsQuickload`，stateVersion 1）：`apply` 只折叠 `agent/inbox/spliced` 与带预设名的 surface `user/message` 追加/替换事件，输出当前已加载预设名列表（内容不变时复用旧数组引用）；对无关事件原引用返回，不扫描历史。
- Client 端：通过 `conversation.session.panel.section` 槽位注册分区（order 50），使用 `ctx.remote.commands.execute(sessionId, line, [])` 调用上述命令，并用 `useProjection('agentsQuickload')` 订阅已加载预设列表；打开/切换对话（或加载状态变化）时把勾选集合同步为「库中名字命中已加载列表」的项。样式全部使用 Harness 主题 token。
- 单次限制：最多 80 个预设、单个预设 200000 字符、单次加载合计 400000 字符、名称最多 80 字符。

## 合规说明

- 仅浏览器本地存储；不上传任何内容，不发起网络请求。
- 载入内容只作用于当前会话；不会写入、覆盖或删除工作区 `AGENTS.md`。
- 需要 DeepSeek Harness `>=0.3.0-rc.4`。

## 验收记录（0.1.1 → 0.1.4，2026-12-20/21，DSH 0.3.0-rc.4，沙箱 web profile）

在独立沙箱 profile（web 模板，链接本目录源码）中启动 DSH web，用 Chrome(headless, CDP) 实测真实页面：

| 项目 | 结果 |
| --- | --- |
| 右侧会话面板渲染「AGENTS 预设」分区 | 通过（环境分区下方） |
| 添加 2 个 `.md` 文件（多选） | 通过，默认勾选，localStorage 持久化 |
| 重命名为「论文润色规范-已更名」 | 通过，名称写入加载消息 |
| 取消勾选全部 → 加载按钮禁用 | 通过 |
| 删除二次确认 → 取消保留 / 确认删除 | 通过 |
| 空名称重命名 | 通过，提示「名称不能为空，保留原名。」并退出编辑 |
| 页面刷新后预设与「上次加载」保留 | 通过 |
| 「加载所选」调用主机命令 | 通过，返回成功；0.1.3 起不再显示重复的「已载入当前对话」白色状态文字 |
| 内容真正进入会话上下文 | 通过：会话日志出现 `agent/inbox/spliced`，两条 source.kind=agents-quickload 的 user 消息 |
| 不影响其他会话 | 通过：当前活动会话日志 0 条注入；工作区 AGENTS.md 未被修改 |
| 0.1.2 暗色主题下按钮可读（主题 token） | 通过：主按钮浅底深字、次按钮透明描边浅字，无白底白字 |
| 0.1.2 超长 AGENTS 名称完整显示 | 通过：约 50 字中文名称自动换行，无省略号截断（scrollWidth = clientWidth） |
| 0.1.2 底部状态（已添加预设 + 本对话已加载 N 个 AGENT） | 通过：加载 2 个后显示「本对话已加载 2 个 AGENT：sample-preset-a、sample-preset-b」，刷新后保留；其他会话显示 0 |
| 0.1.3 底部状态精简 | 通过：保留绿色「已添加预设: 4」；加载/卸载后仅显示「本对话已加载 N 个 AGENT」（无预设名字，无白色重复状态文字） |
| 0.1.3 三按钮同风格均匀排列 | 通过：「添加 md 文件 / 加载所选 / 卸载所选」同一描边次按钮样式，flex space-between 均匀分布，暗色主题下全部清晰可读 |
| 0.1.3 「卸载所选」真实页面验证 | 通过（fork 会话）：勾选 2 个加载后计数 2；取消勾选 a、仅勾选 b 并卸载 → localStorage 与页面计数变为 1（剩 a），按钮状态随已加载/选中状态正确启用或禁用 |
| 0.1.3 已提交消息的 surface replace 卸载路径 | 通过（host 单测：pending inbox.remove 路径 + 单条 surface replace 路径 + 原子批次 `compaction/prune`+`user/message` 路径；真实页面测试只覆盖 pending 路径） |
| Host/Client 单元冒烟测试 | 通过（`host tests passed: 2 messages injected; unload cases passed`、`client tests passed: dsh-agents-quickload slot agents-quickload`） |
| 0.1.4 会话投影单测 | 通过（`projection tests passed: load/claim/surface/unload/turn-queue folding`；含无关事件同引用、view 引用复用、坏 splice 忽略、schema 拒绝坏结构） |
| 0.1.4 打开/刷新会话自动按真实加载状态打钩 | 通过（fork 会话加载 sample-preset-a 后刷新页面再打开：计数 1、sample-preset-a 自动勾选；localStorage 无 sessions 键） |
| 0.1.4 切换对话自动显示对应加载情况 | 通过（切到「软件问题工作台」计数 0、无勾选、加载/卸载按钮禁用；切回 fork 恢复计数 1 与自动勾选） |
| 0.1.4 加载/卸载后自动同步勾选 | 通过（加载 b+c 计数 2 且两项勾选；取消勾选 c 后卸载 → 计数 1、b 取消勾选、c 保持勾选；全量卸载后计数 0、全部未勾选） |
| 0.1.4 无后台轮询 | 通过（实现无定时器/轮询；状态来自会话投影事件折叠 + `useProjection` 推送） |

已知边界：

- 在已被另一个 DSH 进程写入占用的会话上执行会返回 `session "..." is already owned by an active write handle`；关闭占用该会话的进程/页面后重试即可（真实单实例使用无此问题）。
- 预设库按浏览器 origin 存储：桌面应用内嵌入的 WebView 与独立浏览器窗口各自维护自己的预设库。
