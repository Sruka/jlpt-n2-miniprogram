# JLPT N2 每日练习 — 微信小程序版 SPEC

小程序目录：`~/workspace/jlpt-n2-miniprogram`。只写代码，不打包、不发版、不提交审核、不推 GitHub。
AppID：`wxbb0b58cd36a449df`（project.config.json，已填真实值）。

## v1.2 更新（2026-12-12，审核白屏修复）
- **题库内置进包，核心功能离线可用**：`data/bundled-bank.json`（每日题库全量 35 套 · 350 题，结构 `{manifest, weeks}`，与缓存结构一致）+ `data/bundled-papers.json`（真题最近 5 场 2025-07-06/2024-12-01/2024-07-07/2023-12-03/2023-07-02，共 352 题，结构 `{questions}`；真题全量约 4.5MB 超主包 2MB 上限，只内置最近 5 场，联网同步成功后换成全量 30 场）。题目内容/答案/解析与 iOS 仓库 `Questions/` 源文件原样一致，真题解析保持留空。
- **兜底顺序**：远程 → 本地缓存 → 内置，`loadBank/loadPapers` **永远不返回 empty**；不强制刷新时直接返回内置+缓存合并结果不等网络，强制刷新（后台/手动同步）才拉远程，成功更新缓存，失败回退内置/缓存。合并按 setDate（真题按场次日期）取并集，优先级 远程 > 缓存 > 内置。`app.js` onLaunch 同步兜底到内置+缓存，`bankReady` 立即为 true，首页秒开有内容。
- **远程镜像**：依次 `raw.githubusercontent.com` → `cdn.jsdelivr.net` → `fastly.jsdelivr.net` → `cdn.jsdmirror.com`（后三者为 jsDelivr GitHub 路径镜像 `/gh/Sruka/jlpt-n2-ios@main/Questions/...`），单次超时 8 秒。**服务器域名白名单须含这四个域名**（见「云开发设置步骤」第 4 步）。
- **真题页**：只有内置 5 场时列表正常显示，并提示联网同步可获取全部 30 场（`papers.bundledOnlyHint`）；同步失败显示 `sync.networkFailed` 且保留列表，不白屏。
- **登录失败透出真实错误**：`console.error` 打印完整 err，界面 modal 显示 errCode/errMsg（`cloud.loginFailedDetail`，五种语言）；同步失败同样 `console.error`。最常见原因是云函数没部署或部署时没选「云端安装依赖」——见下面云开发步骤第 3 步，**提审前必须先完成云开发三步**，否则登录对审核员仍会报错。

## v1.1 更新（2026-12-11）
- **登录 + 云同步（微信云开发）**：见「云开发设置步骤」和 `utils/cloud.js`。登录拿 openid，答题记录/错题/归档/语言/头像昵称同步到云数据库 `user_progress` 集合。未开通云开发或未登录时纯本地使用。
- **去掉查词和问 AI**：`pages/moji`、`pages/askai`、`utils/moji.js`、`utils/ai.js` 已删除；tabBar 剩 4 个（今日/错题/真题/我的）。服务器域名白名单现在只需要 `raw.githubusercontent.com` 和 `cdn.jsdelivr.net`（Moji/OpenAI 的域名已不需要）。
- **UI 全面优化**：主色改深蓝紫 `#4f46e5`（与 iOS 版呼应），卡片圆角 16rpx，首页加日历（有题日期可点、有答题记录打点）和同步状态行，练习页选项加 ✓/✗、进度条、骨架屏，空状态加插画感图标和 CTA。
- **注意**：小程序没有划线/高亮标记功能，所以同步数据里没有标记这一项。

## 数据结构（与 iOS 版一致，题库来自同一份 GitHub JSON）

### 题库来源
- manifest：`https://raw.githubusercontent.com/Sruka/jlpt-n2-ios/main/Questions/manifest.json`
  结构：`{version: 1, files: ["2026/11/week-2026-11-02.json", ..., "2026/12/week-2026-12-07.json"]}`（相对 Questions/ 的路径）。
- 周文件：manifest.files 里每个路径拼到 `Questions/` 后，即 `https://raw.githubusercontent.com/Sruka/jlpt-n2-ios/main/Questions/<file>`。
  结构：`{meta: {title, week, weekStart, weekEnd, sets, totalQuestions, byGroup, perSet: {setDate: {file, groups, ok, bad}}}, questions: [...]}`。
  注意：questions 是**扁平数组**，没有 sets 数组；按 `setDate` 分组即为每天一套（每天 10 题，5+5）。
- 兜底 jsDelivr：`https://cdn.jsdelivr.net/gh/Sruka/jlpt-n2-ios@main/Questions/manifest.json`，周文件同理拼。
- 真题：`https://raw.githubusercontent.com/Sruka/jlpt-n2-ios/main/Questions/pastpapers.json`（约 4.9MB），结构 `{meta: <长字符串>, questions: [...]}`，questions 扁平数组 2202 题，按 `setDate` 分组即为一场（每场 68–75 题）。**全部真题 explanation 为空字符串，不要编造解析**，真题页不显示解析（或显示“暂无解析”）。

### Question 字段
`id`（如 `2026-12-07-A1` / `PP-2010-07-01`）、`group`（A–F）、`groupName`（如 `★排序`、`词汇·用法与近义`）、`setDate`（`YYYY-MM-DD`）、`sourceFile`、`stem`、`options`（4 个字符串）、`correctIndex`（0–3）、`answerText`、`explanation`（可能为空）、`difficulty`（1.0–2.0，都有）。
E 组长阅读额外字段：`format`、`instruction`、`question`、`passage`（长文章）、`passageChars`。
**没有 `category` 字段**，类别名由 group 推导（见下）。

### 类别名（按 group）
- A：文法·句子排序 / 文法・並べ替え
- B：词汇·用法与近义 / 語彙
- C：文法·敬语授受接续 / 文法・敬語
- D：短篇阅读 / 読解・短文
- E：长篇阅读·作者观点 / 読解・長文
- F：信息检索 / 情報検索
中文名直接用上面这些；日文名只在需要时用。

### 计分（复用 iOS ScoreEstimator）
- 单题难度：优先用 question.difficulty；缺失时按 group 兜底：A/E=1.5，C/D=1.2，其余 1.0。
- 百分制估分 = 答对题目的难度系数之和 / 全部题目难度系数之和 × 100，四舍五入。0–100 整数。
- 注意：这只是估算，不是官方分数，显示时注明“仅供参考”。

### 关键句高亮（长文章）
- 显示解析时，取 explanation 里第一个直引号 `"..."` 包住的句子（至少 4 字），在 passage/stem 里找到相同文本，标淡蓝底（背景色 #DBEAFE 左右，与用户标记区分；小程序没有用户标记，所以直接用淡蓝底）。
- 只在已作答、显示解析时标；没作答不标；引用取不到或太短不标；找不到匹配文本不标。

## utils API 契约（所有页面都按这个契约调用，不要改签名）

### 云开发设置步骤（用户在开发者工具里做，代码已写好）
1. 打开项目，在开发者工具顶部点「云开发」，创建一个环境（免费额度够用）。第一个创建的环境就是默认环境，代码里 `wx.cloud.init()` 不写 env ID，直接用它。
2. 创建数据库集合：在云开发控制台 → 数据库 → 添加集合，集合名 `user_progress`，权限选「仅创建者可读写」（每条文档按 openid 存，只允许本人读写）。
3. 部署 login 云函数（**必须选云端安装依赖**）：在开发者工具左侧文件树，右键 `cloudfunctions/login` →「**上传并部署：云端安装依赖**」。只点「上传并部署」不装依赖，云端缺 `wx-server-sdk`，点登录必报「登录失败」。部署后在云开发控制台 → 云函数里确认 `login` 存在，并云端测试一次、能返回 openid 才算部署成功。
4. 在小程序后台（mp.weixin.qq.com）确认服务器域名白名单（request 合法域名）里有四个题库域名：`https://raw.githubusercontent.com`、`https://cdn.jsdelivr.net`、`https://fastly.jsdelivr.net`、`https://cdn.jsdmirror.com`（后两个是 v1.2 新增的国内可达镜像，提审前务必加上；Moji/OpenAI 的域名已不需要）。
5. 验证：在「我的」页点「登录账号」，应直接显示「已登录」和「同步成功」（不会弹头像昵称授权，这是微信现行规则）。登录后点头像可选头像、点昵称输入框可填昵称，保存后同步到云端。换一台设备登录同一微信号，做几道题后应能看到同一批答题记录和错题，头像昵称也应同步过来。
6. 如果登录时提示「云开发未开通」，按上面 1–3 步检查：环境是否创建、login 是否部署、project.config.json 里 `cloudfunctionRoot` 是否为 `cloudfunctions/`。如果弹的是「登录失败」+ 错误详情（errCode/errMsg），说明云环境已开通、失败在调用 login 云函数一步，最可能是云函数没部署或没选「云端安装依赖」，按第 3 步重新部署并在控制台云端测试返回 openid。
7. **提审前置条件**：上面 1–3 步（建环境、建 `user_progress` 集合且权限「仅创建者可读写」、部署 login 云函数并云端测试通过）+ 第 4 步四个域名白名单，全部完成后再提审；否则审核员点登录仍会报错。建议提审时上传完整录屏（首页练习、真题、登录同步全流程）。

### utils/cloud.js（登录 + 同步存档，CommonJS）
- `COLLECTION = 'user_progress'`（文档 ID = openid）。
- `initCloud()` → bool：`wx.cloud.init()`（默认环境）；未开通时返回 false，静默降级纯本地。
- `isCloudAvailable()` / `isLoggedIn()` / `getOpenid()`。
- `login()` → Promise `{openid, synced}`：调 login 云函数拿 openid，成功后先拉云端合并、再推本地；`synced=false` 表示登录成功但首次同步失败（常见原因是还没建 `user_progress` 集合）。
- `logout()`：只清本地登录态，不删本地/云端数据。
- `saveNickname(nickName)`：保存昵称（字段时间戳 `nickUpdatedAt`）并防抖同步。
- `saveAvatar(tempPath)` → Promise `{avatarUrl, uploaded}`：chooseAvatar 临时路径先本地显示，再上传云存储 `avatars/<openid>-<时间戳>.<ext>`，成功后 `avatarUrl` 换成 `cloud://` fileID 并同步；上传失败/未登录只保留本地临时图、不报错，临时路径不进云端快照（回退到上一个已同步云头像，不冲掉云端头像）。
- `pushNow()` → Promise：立即把本地快照 `{answers, archivedIDs, language, userInfo, updatedAt}` 写到云端（`doc(openid).set()`，不存在时自动创建）。
- `schedulePush()`：防抖 3 秒推送，作答/归档/改语言后调用。
- `pull()` → Promise bool：拉云端文档并合并；文档不存在（第一次登录）按无云端数据处理。
- `pullIfStale()`：5 分钟内拉过就跳过（首页 onShow 用）。
- `syncNow()`：手动同步，先拉后推。
- `getSyncStatus()` → `{cloudReady, loggedIn, lastSyncAt}`。
- 合并策略：答题记录按 `answeredDate` 取较新的；归档取并集；语言只在本地是“跟随系统”时采用云端的；头像昵称按各自字段时间戳取较新的，本地临时头像不被较旧云端资料覆盖。存量假资料（昵称「微信用户」且无 custom 标记/字段时间戳，旧版已废弃接口的默认返回值）在 store 层识别为未设置，不显示、不再同步。
- 同步不碰题库：题库仍从 GitHub 拉（utils/bank.js）。

### cloudfunctions/login（云函数，部署见上面步骤）
- `index.js`：`wx-server-sdk` 的 `getWXContext()` 返回 `{openid, appid}`。
- `package.json`：依赖 `wx-server-sdk ~2.6.3`。
- `config.json`：`{"permissions": {"openapi": []}}`。

### utils/store.js（本地存储，wx.setStorageSync/getStorageSync）
Storage keys（全部加 `jlpt.` 前缀）：
- `jlpt.answers`：对象，questionID → `{selectedIndex, isCorrect, answeredDate(毫秒时间戳), setDate}`
- `jlpt.archivedMistakeIDs`：数组（题号字符串）
- `jlpt.language`：`'system' | 'zhHans' | 'zhHant' | 'en' | 'ja' | 'ko'`（默认 `'system'`）
- `jlpt.bankCache`：`{manifest, weeks: {filename: weekData}, updatedAt}` 或 null
- `jlpt.papersCache`：`{questions, updatedAt}` 或 null
- `jlpt.openid`：登录标识（字符串，未登录为空）
- `jlpt.userInfo`：`{nickName, avatarUrl}` 或 null
- `jlpt.lastSyncAt`：上次云同步成功的时间戳（毫秒），0 = 从未同步

导出函数（CommonJS，`module.exports = {...}`）：
- `getAnswers()` → 对象（没有返回 `{}`）
- `setAnswers(obj)` → 整体替换答题记录（云同步合并后用）
- `saveAnswer(question, selectedIndex)` → 存/覆盖一条答案，返回记录 `{selectedIndex, isCorrect, answeredDate, setDate}`
- `getAnswer(questionID)` → 记录或 null
- `getArchivedIDs()` → 数组
- `setArchivedIDs(arr)`
- `archiveMistake(questionID)` / `unarchiveMistake(questionID)` / `isArchived(questionID)` → bool
- `getLanguage()` → 存储的语言码（默认 `'system'`）
- `setLanguage(code)`
- `getBankCache()` / `setBankCache(data)`
- `getPapersCache()` / `setPapersCache(data)`
- `getOpenid()` / `setOpenid(openid)` / `clearOpenid()`
- `getUserInfo()` → `{nickName, avatarUrl}` 或 null
- `setUserInfo(info)`（传 null 清除）
- `getLastSyncAt()` → 毫秒时间戳（0 = 从未同步）
- `setLastSyncAt(ts)`

### utils/date.js（日期，纯函数，不依赖 i18n）
- `todayStr()` → 今天 `YYYY-MM-DD`（本地时区）
- `toDate(s)` → Date（解析 `YYYY-MM-DD`，本地时区）
- `addDays(s, n)` → `YYYY-MM-DD`
- `formatMonthDay(s)` → `M月d日`（如 `12月10日`）
- `formatFull(s)` → `YYYY年M月D日`
- `weekdayIndex(s)` → 0（周日）–6（周六）
- `isSameDay(a, b)` → bool（两个 `YYYY-MM-DD` 是否同一天）

### utils/bank.js（题库拉取与缓存）
常量：
- `RAW_BASE = 'https://raw.githubusercontent.com/Sruka/jlpt-n2-ios/main/Questions'`
- `CDN_BASE = 'https://cdn.jsdelivr.net/gh/Sruka/jlpt-n2-ios@main/Questions'`
- `FASTLY_BASE = 'https://fastly.jsdelivr.net/gh/Sruka/jlpt-n2-ios@main/Questions'`
- `JSDMIRROR_BASE = 'https://cdn.jsdmirror.com/gh/Sruka/jlpt-n2-ios@main/Questions'`
- `BASES = [RAW_BASE, CDN_BASE, FASTLY_BASE, JSDMIRROR_BASE]`（依次尝试）
- `RAW_PAPERS = RAW_BASE + '/pastpapers.json'`，`CDN_PAPERS = CDN_BASE + '/pastpapers.json'`
- 内置数据：`data/bundled-bank.json`（`{manifest, weeks}`，35 套 · 350 题）、`data/bundled-papers.json`（`{questions}`，最近 5 场 · 352 题），require 进包。

导出函数：
- `fetchJSON(url, timeoutMs=8000)` → Promise，wx.request，返回解析后的 JSON；非 200 或解析失败则 reject。
- `fetchWithFallback(path)` → Promise：依次尝试 `BASES` 四个镜像拼 `path`；都失败才 reject。
- `loadBank(force=false)` → Promise，返回 `{sets, byID, meta, source}`：
  - `sets`：对象，setDate → 该天的问题数组（按 id 排序，即 A1..A5,B1..B5 的顺序；按 id 字符串排序即可）。
  - `byID`：对象，id → question。
  - `meta`：manifest 的 meta（或周文件的 meta 合并；直接用 manifest 对象即可）。
  - `source`：`'remote'`（刚从网拉的）/`'cached'`（内置+本地缓存）/`'bundled'`（只有内置）。**永远不返回 empty**。
  - 逻辑：不 force 时直接返回内置+缓存按 setDate 并集合并（优先级 远程 > 缓存 > 内置），不等网络；force 时拉 manifest 再拉全部周文件，成功写缓存并合并，失败回退内置+缓存。远程为空（manifest 无文件/组装出 0 套）视为失败，不覆盖缓存。
  - 注意：真题不在 bank 里，另见 loadPapers。
- `todaySet(bank, dateStr)` → 该天的问题数组（`bank.sets[dateStr] || []`）。
- `getQuestionByID(bank, id)` → question 或 null。
- `loadPapers(force=false)` → Promise，返回 `{sessions, byID, source}`：
  - `sessions`：数组，每项 `{setDate, count, questions}`，按 setDate 降序（最新在前）。setDate 是考试日期（如 `2010-07-04`）；显示场次名时用 `setDate` 的年月，如 `2010年7月`（用 date.js 的 formatFull 或自行格式化）。
  - `byID`：对象，id → question。
  - 逻辑：不 force 时直接返回内置 5 场+缓存按场次日期并集合并，不等网络；force 时拉 pastpapers.json 全量（四镜像依次尝试），成功写缓存并合并（`bundledOnly=false`），失败回退内置+缓存。**永远不返回 empty**；只有内置子集时 `bundledOnly=true`，真题页据此显示同步提示。
- `getPaperSession(papers, setDate)` → 该场的问题数组。

模块内用变量缓存已加载的 bank/papers，避免重复拉取；但 `loadBank/loadPapers` 被调用时按上面逻辑刷新。

### utils/i18n.js（多语言）
- 语言码：`'system' | 'zhHans' | 'zhHant' | 'en' | 'ja' | 'ko'`。
- 字典数据在 `~/workspace/jlpt-n2-miniprogram/i18n-core.json`（126 个 key，每个 key 有 zhHant/en/ja/ko 四种翻译；zhHans 就是 key 本身，不用写）。把这个 JSON 的内容嵌进 `utils/i18n.js`（作为模块内的 `STRINGS` 对象，不要运行时读文件，小程序里读本地 JSON 文件不方便）。
- 导出函数：
  - `t(key)` → 当前语言的翻译；查不到返回 key 本身（简体中文兜底）。
  - `tf(key, ...args)` → 带占位符的翻译，用 `String.format` 思路：把翻译里的 `%d`/`%s` 按顺序替换为 args（实现一个简单的替换，不要依赖 Node 的 util.format）。
  - `getLanguage()` → 存储的语言码（读 store.js 的 getLanguage）。
  - `setLanguage(code)` → 写 store.js。
  - `currentLanguage()` → 实际生效的语言：存的不是 'system' 就返回它；是 'system' 时按 `wx.getSystemInfoSync().language` 判定：以 `zh-Hant`/`zh-TW`/`zh-HK`/`zh-MO` 开头 → `'zhHant'`；以 `en` 开头 → `'en'`；以 `ja` 开头 → `'ja'`；以 `ko` 开头 → `'ko'`；其余（包括 `zh-Hans`/`zh-CN`）→ `'zhHans'`。
  - `LANGUAGES` → 数组 `[{code:'system', name:'跟随系统'}, {code:'zhHans', name:'简体中文'}, {code:'zhHant', name:'繁體中文'}, {code:'en', name:'English'}, {code:'ja', name:'日本語'}, {code:'ko', name:'한국어'}]`（供 Picker 用；name 是固定中文+原生名，不用翻译）。
  - `weekdayNames()` → 返回当前语言的星期名数组（周日到周六），如中文 `['周日','周一',...]`、英文 `['Sun','Mon',...]`、日文 `['日','月',...]`、韩文 `['일','월',...]`、繁体 `['週日','週一',...]`。在 i18n.js 里硬编码这 5 套。
- 注意：`t()` 要在每次调用时重新判定当前语言（不要模块加载时缓存死），这样改语言后页面 onShow 时重新取文案即生效。

## App 结构

### project.config.json
- `appid`: `"wxbb0b58cd36a449df"`
- `cloudfunctionRoot`: `"cloudfunctions/"`（云函数目录，部署 login 用）
- `projectname`: `"JLPT N2 每日练习"`
- 其他字段按微信开发者工具默认模板写（compileType: miniprogram，libVersion: 3.x，setting 里 es6、enhance、minified 等按默认）。

### app.json
- `pages`（按顺序）：
  - `pages/index/index`（今日）
  - `pages/mistakes/mistakes`（错题）
  - `pages/papers/papers`（真题）
  - `pages/profile/profile`（我的）
  - `pages/practice/practice`（练习，非 tab 页）
  - `pages/archived/archived`（以往错题，非 tab 页）
- `window`：navigationBarTitleText `JLPT N2 每日练习`，navigationBarBackgroundColor `#ffffff`，navigationBarTextStyle `black`，backgroundColor `#f6f7fb`。
- `tabBar`：4 个 tab，顺序 今日/错题/真题/我的，pagePath 对应上面 4 个 tab 页；文字用简体中文（tabBar 文字不支持运行时多语言，固定中文；页面内的标题用 i18n 翻译）；`selectedColor` `#4f46e5`。
  - icon：用微信默认的占位即可，不用画图标——**但 tabBar 的 iconPath 必须指向真实存在的文件，否则打不开**。做法：tabBar 不写 iconPath/iconPath（只写文字），小程序支持无图标的 tabBar（只显示文字）。**不要引用不存在的图片文件**。
- `sitemapLocation`: `sitemap.json`（建一个最简单的 sitemap.json，`{"desc": "...", "rules": [{"action": "allow", "page": "*"}]}`）。
- 不要开 `lazyCodeLoading` 以外的复杂配置；`usingComponents` 为空即可。

### app.js
- `globalData`：`bank`（题库对象，loadBank 的返回）、`papers`（真题对象）、`bankReady`（bool）。
- `onLaunch`：先 `cloud.initCloud()`（未开通时静默降级）；读 storage 里的 bankCache/papersCache 到 globalData（若有）；然后异步 `loadBank()` 拉新题库（不阻塞启动），成功后更新 globalData；`loadPapers()` 同理（后台拉，失败不报错）；已登录时拉一次云端存档合并（`cloud.pull()`，静默失败），合并后重算错题角标。
- 导出一个 `getApp()` 可用的方法：`ensureBank()` → Promise（保证 bank 已加载，返回 bank；若未加载则调 loadBank）。
- 不要在 app.js 里做复杂逻辑，保持简单。

### app.wxss
- 全局样式：页面背景 `#f6f7fb`；卡片白底、圆角 16rpx、细边框 + 淡阴影；主色用深蓝紫 `#4f46e5`（按钮、标签、进度条）；文字主色 `#1e293b`、次要 `#64748b`。
- 日文用系统字体（`font-family` 里写 `-apple-system, "PingFang SC", "Hiragino Sans", "Noto Sans JP", sans-serif`，不要引 Klee One，小程序不方便内置字体）。
- 深色模式：用 `@media (prefers-color-scheme: dark)` 做深色适配（背景 `#0f172a`、卡片 `#1e293b`、文字反转）。
- 定义几个通用 class：`.card`（白底卡片）、`.btn-primary`（主按钮）、`.btn-ghost`（次按钮）、`.btn-soft`（浅底按钮）、`.muted`（次要文字）、`.tag`（小标签）、`.section-title`（分区标题）、`.row`（左右分布的行）、`.empty`（空状态）、`.progress-track` / `.progress-fill`（进度条）、`.sk`（骨架屏）。

## 页面 SPEC（每个页面 4 个文件：.js/.wxml/.wxss/.json；.json 里至少写 `{}` 或 navigationBarTitleText）

### pages/index（今日，tab 页）
- onShow：确保 bank 已加载（调 `ensureBank()`），取今天 `setDate`（date.js todayStr）的 10 道题；读 answers 统计已答 X/10；算统计（连续天数、累计天数、总正确率、按组正确率，用 answers + bank）。
- 显示：今天日期（date.js formatFull + 星期名）、今天这套（组名，如 A+B）、已答 X/10、开始/继续练习按钮（跳 practice，传 `type=daily&date=<setDate>`）、查看结果与错题（跳 practice 结果或 mistakes）、统计卡片、去复习错题（跳 mistakes tab）。
- 没有新题时（今天 setDate 没有题）：显示提示（i18n key `home.noNewToday`）。
- 连续天数算法（复用 iOS）：从今天（或昨天，若今天还没练）往回数有答题记录的天数。
- 日历：当月网格，表头星期名（i18n.weekdayNames），有题的日期可点（跳那天练习），有答题记录的日期下方打点，今天高亮；翻页限制在题库覆盖的月份内（最早一套 → 最晚一套），「回到本月」回今天所在月。
- 同步状态行（hero 下方）：未开通云开发不显示；未登录显示「未登录，仅保存在本机」；已登录显示「上次同步 HH:MM」或「从未同步」；点整行跳「我的」页。已登录且超过 5 分钟没拉过时，onShow 先 `cloud.pullIfStale()` 再渲染。
- 页面标题：用 i18n key `今日`。

### pages/practice（练习，非 tab 页）
- 参数：`type=daily&date=<setDate>`（每日练习）或 `type=paper&date=<setDate>`（真题整卷）。onLoad 按参数取题目（daily 从 bank.sets[date]，paper 从 papers sessions 里找该 setDate）。
- 题目卡片：显示第 X 题/共 Y 题、组名（group + groupName）、长文章（E 组有 passage 时先显示 passage，再显示 stem；其他组直接显示 stem）、选项（4 个按钮）。
- 答题：点选项立即判对错（该选项变色：对的绿、错的红），并展开解析（四选项完整解析，即 explanation 全文；真题 explanation 为空时显示“暂无解析”——**不要编造**）。
- 关键句高亮：显示解析时，按 SPEC 里的规则取 explanation 首个 `"..."` 引用句，在 passage/stem 里标淡蓝底（用 `<text>` 分段渲染：把 passage/stem 按关键句切成三段，中间一段加 class 标蓝底）。
- 导航：上一题/下一题按钮；题号跳转（宫格，显示每题状态：答对绿/答错红/未答灰，点宫格跳题）；「看结果」按钮（全部答完后可用，或随时可点——按 iOS：全部答完才显示“看结果”，但也可以随时看；简单起见：随时可点，看结果页只统计已答的）。
- 结果页（同一页面内切换显示，不另建页面）：答对 X/Y 题、难度加权百分制估分（按 SPEC 计分）、按 JLPT 换算思路的说明（i18n key）、「重做错题」按钮（跳 mistakes）、「回到今日页」/「回到真题」按钮（按 type 决定）。
- 选项：答后正确项标 ✓（绿）、选错项标 ✗（红），其余变淡；字母圈平时显示 A/B/C/D。
- **不做高亮/划线标记**（小程序限制，v1 不做）。
- 状态：用 `answers` 里已有的答案初始化（某题已答过则直接显示判对错+解析）；答题后调 `store.saveAnswer` 保存，并调 `cloud.schedulePush()`（已登录时防抖同步上云）。
- 页面标题：`练习`（或按 type 显示 `练习结果`/`真题结果` 在结果态）。

### pages/mistakes（错题，tab 页）
- onShow：读 answers，筛出 isCorrect=false 的题（从 bank + papers 的 byID 查题，找不到的跳过），排除已归档的（archivedMistakeIDs），按 answeredDate 倒序。
- 列表：每项显示组名、类别名、题目标题（stem 前 30 字或 listTitle 思路：用 stem 截取）、答错日期（formatMonthDay）。
- 点开：跳 practice 页看完整卡片（传 `type=mistake&questionID=<id>`——practice 页要支持单题模式：只显示这一道题，可重新作答；答对后自动从错题里消失（因为 isCorrect 变 true））。
  - 简化：practice 页的单题模式用 `type=single&questionID=<id>`，只加载这一题，答完显示解析；「重新作答」即再次进入该单题（清除该题答案后重做——实际做法：practice 单题模式下提供「重新作答」按钮，点后清除该题的已选状态，重新选）。
- 每项（或详情里）有「移出错题」按钮：调 `store.archiveMistake(id)`，从列表移除（刷新）。
- Tab 角标：错题数（不计已移出的）。在 app.js 或 index 页 onShow 时调 `wx.setTabBarBadge({index: 1, text: String(count)})`，0 时 `wx.removeTabBarBadge({index: 1})`。角标更新放在 mistakes 页和 practice 页答题后（调一个公共函数 `updateMistakeBadge()`，放在 utils/store.js 或 app.js 里；简单起见，在 app.js 里定义 `updateMistakeBadge()`，各页通过 `getApp().updateMistakeBadge()` 调用）。
- 空状态：显示 `暂无错题` + 说明（i18n keys）。

### pages/archived（以往错题，非 tab 页）
- 列表：已归档的错题（answers 里 isCorrect=false 且在 archivedMistakeIDs 里，题库里找得到），按 answeredDate 倒序。
- 点开：跳 practice 单题模式（`type=single&questionID=<id>`）。
- 每项有「移回错题」按钮：调 `store.unarchiveMistake(id)`，从列表移除。
- 空状态：`暂无以往错题` + 说明。

### pages/papers（真题，tab 页）
- onShow：确保 papers 已加载（loadPapers），显示 30 场列表（每场：场次名如 `2010年7月`（从 setDate 取年月）、题数、状态：已完成（该场题全答过）、未开始（没答过）、已答 X/Y）。
- 点开：跳 practice 页（`type=paper&date=<setDate>`）做整卷。
- 顶部有「同步」按钮（拉取最新真题，调 loadPapers(true)）。
- 没有真题时显示提示（i18n key `还没有真题` / `真题正在导入，稍后再来看看。`）。
- 页脚说明（i18n key `papers.footer`）。

### pages/profile（我的，tab 页）
- 账号 Section：未登录显示占位圆 +「登录账号」+ 主按钮「登录账号」；登录只调 `cloud.login()` 拿 openid，不弹头像昵称授权（微信已废弃旧弹窗接口）。登录后点头像用 `open-type=chooseAvatar` 选头像（上传云存储，失败降级本地临时图），昵称用 `type=nickname` 输入框直接编辑（失焦/确认保存并同步）；未设置头像显示昵称首字占位圆，未设置昵称显示占位文案。已登录时次按钮「退出登录」（确认框提示退出后仅保存在本机）；未开通云开发时弹框提示按「云开发设置步骤」检查。
- 云同步 Section：状态行（已登录/未登录）、上次同步时间（已登录时显示）、说明文字（未开通时显示 `cloud.notEnabled`，未登录时显示 `cloud.desc`）、「立即同步」按钮（调 `cloud.syncNow()`，未登录时禁用）。同步成功/失败用 toast + 结果行显示。
- 错题 Section：`以往错题`入口（带题数，`archived.count` 格式化），跳 archived 页。
- 语言 Section：Picker（`跟随系统/简体中文/繁體中文/English/日本語/한국어`，用 i18n.LANGUAGES 的 name），绑定 store 的 language；改完立即生效（调用各页 onShow 刷新文案；同时调 `wx.showToast` 提示，并立即刷新本页文案），并调 `cloud.schedulePush()` 把语言选择同步上云。
- 题库同步 Section：每日题库（共 X 套 · Y 题）、真题（共 X 场 · Y 题）、来源（`GitHub 远程同步` / 缓存 / 内置）、立即同步按钮（调 loadBank(true) + loadPapers(true)，显示结果文案：`sync.updated` / `sync.unchanged` / `sync.networkFailed` / `sync.githubUnreachable`）。
- 关于 Section：版本 `1.0.0`、题库 `GitHub 远程同步`。
- 页面标题：`我的`。

## 通用规范
- 所有 JS 用 CommonJS（`require` / `module.exports`），不要用 ES6 import（小程序原生支持 CommonJS）。
- 所有网络请求用 `wx.request`，不要用 fetch（小程序没有 fetch）。
- 所有 storage 用 `wx.setStorageSync` / `wx.getStorageSync`（放在 store.js 里封装，页面不要直接调 storage API——除了 app.js 读缓存）。
- 页面间传参用 `wx.navigateTo` 的 url query（`?type=daily&date=...`），参数值用 `encodeURIComponent` 编码。
- 不要引用不存在的文件、图片、函数。tabBar 不写 iconPath。不要在 WXML 里调用未定义的方法。
- 每个页面的 .json 至少写 `{"navigationBarTitleText": "<标题>"}`（标题用简体中文固定值即可）。
- 写完逐个检查：app.json 的 pages 路径和 tabBar pagePath 一致；每个 page 的 4 个文件都存在；没有引用不存在的 util 函数。
