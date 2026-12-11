# JLPT N2 每日练习 — 微信小程序版 SPEC

小程序目录：`~/workspace/jlpt-n2-miniprogram`。只写代码，不打包、不发版、不提交审核、不推 GitHub。
AppID 占位符：`wx0000000000000000`（project.config.json），用户稍后提供真实 AppID 再换。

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

### utils/store.js（本地存储，wx.setStorageSync/getStorageSync）
Storage keys（全部加 `jlpt.` 前缀）：
- `jlpt.answers`：对象，questionID → `{selectedIndex, isCorrect, answeredDate(毫秒时间戳), setDate}`
- `jlpt.archivedMistakeIDs`：数组（题号字符串）
- `jlpt.aiConfig`：`{api, model, key}`（默认 api `https://api.openai.com/v1`，model `gpt-4o-mini`，key ``）
- `jlpt.language`：`'system' | 'zhHans' | 'zhHant' | 'en' | 'ja' | 'ko'`（默认 `'system'`）
- `jlpt.bankCache`：`{manifest, weeks: {filename: weekData}, updatedAt}` 或 null
- `jlpt.papersCache`：`{questions, updatedAt}` 或 null

导出函数（CommonJS，`module.exports = {...}`）：
- `getAnswers()` → 对象（没有返回 `{}`）
- `saveAnswer(question, selectedIndex)` → 存/覆盖一条答案，返回记录 `{selectedIndex, isCorrect, answeredDate, setDate}`
- `getAnswer(questionID)` → 记录或 null
- `getArchivedIDs()` → 数组
- `setArchivedIDs(arr)`
- `archiveMistake(questionID)` / `unarchiveMistake(questionID)` / `isArchived(questionID)` → bool
- `getAIConfig()` → `{api, model, key}`（带默认值）
- `saveAIConfig(cfg)`（cfg 为 `{api, model, key}`）
- `getLanguage()` → 存储的语言码（默认 `'system'`）
- `setLanguage(code)`
- `getBankCache()` / `setBankCache(data)`
- `getPapersCache()` / `setPapersCache(data)`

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
- `RAW_PAPERS = RAW_BASE + '/pastpapers.json'`，`CDN_PAPERS = CDN_BASE + '/pastpapers.json'`

导出函数：
- `fetchJSON(url, timeoutMs=15000)` → Promise，wx.request，返回解析后的 JSON；非 200 或解析失败则 reject。
- `fetchWithFallback(path)` → Promise：先 `RAW_BASE + '/' + path`，失败则 `CDN_BASE + '/' + path`；都失败则 reject。
- `loadBank(force=false)` → Promise，返回 `{sets, byID, meta, source}`：
  - `sets`：对象，setDate → 该天的问题数组（按 id 排序，即 A1..A5,B1..B5 的顺序；按 id 字符串排序即可）。
  - `byID`：对象，id → question。
  - `meta`：manifest 的 meta（或周文件的 meta 合并；直接用 manifest 对象即可）。
  - `source`：`'remote'`（刚从网拉的）/`'cached'`（用的本地缓存）/`'empty'`（都没拿到）。
  - 逻辑：先读 `jlpt.bankCache`；若 force 或无缓存，拉 manifest，再拉 manifest.files 里的**全部**周文件（共 6 个），合并后写缓存；拉取失败时用缓存，缓存也没有则返回空并 source='empty'。
  - 注意：真题不在 bank 里，另见 loadPapers。
- `todaySet(bank, dateStr)` → 该天的问题数组（`bank.sets[dateStr] || []`）。
- `getQuestionByID(bank, id)` → question 或 null。
- `loadPapers(force=false)` → Promise，返回 `{sessions, byID, source}`：
  - `sessions`：数组，每项 `{setDate, count, questions}`，按 setDate 降序（最新在前）。setDate 是考试日期（如 `2010-07-04`）；显示场次名时用 `setDate` 的年月，如 `2010年7月`（用 date.js 的 formatFull 或自行格式化）。
  - `byID`：对象，id → question。
  - 逻辑：先读缓存；force 或无缓存时拉 pastpapers.json（raw 优先、jsDelivr 兜底），写缓存；失败用缓存，都没有则 source='empty'。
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

### utils/moji.js（Moji 查词）
- `MOJI_BASE = 'https://api.mojidict.com/parse/functions'`
- `MOJI_APP_ID = 'E62VyFVLMiW7kvbtVq3p'`
- `searchWord(word)` → Promise，返回 `{candidates: [{targetId, word, reading, partOfSpeech, meaning, examples}]}`：
  - POST `${MOJI_BASE}/search-all`，头 `Content-Type: application/json`、`X-Parse-Application-Id: MOJI_APP_ID`，体 `{"types":["102","103","106","431"],"text":"<word>"}`。
  - 响应结构（按 iOS MojiAPIService）：`result` 里有搜索结果，取 `result` 下的 `searchResults` 或 `results`（以实际返回为准，兼容两种）；每个结果有 `targetId`（或 `objectId`）、`title`（词）、`pron`（读音）、`excerpt`（释义摘要）。先取 `result.searchResults`，没有则取 `result.results`，再没有则取 `result` 本身是数组的情况。
  - 对每个候选调 `getWordDetail(targetId)` 拿详情（读音、词性、中文意思、例句），详情失败时用搜索结果的摘要兜底。
  - 词为空或接口报错、无结果时 reject（调用方显示“未找到”并给 Moji 链接）。
- `getWordDetail(targetId)` → Promise，返回 `{word, reading, partOfSpeech, meaning, examples}`：
  - POST `${MOJI_BASE}/ui-union-apis-word`，体 `{"skipAccessories":false,"objectId":"<targetId>"}`。
  - 从 `result` 里取：词（`word`/`title`）、读音（`pron`）、词性（`partOfSpeech` 或 `wordType`）、中文意思（`excerpt` 或 `means` 数组的第一条中文）、例句（`examples` 数组，取前 2 条，每条 `{ja, zh}` 或字符串）。
  - 字段名以实际返回为准，做兼容处理（多个可能字段名都试一遍）。
- `mojiWebUrl(word)` → `'https://www.mojidict.com/search/' + encodeURIComponent(word)`（查不到时给用户点开的链接）。
- **不要做发音**：`tts-fetch` 匿名调用拿不到音频，不要做发音按钮。
- **查词失败**：不要在卡片里重试；按 iOS 的决定，显示“未找到”并给「在 Moji 打开」链接（用 web-view 打开或复制链接）。

### utils/ai.js（AI 解析，OpenAI 兼容）
- 系统提示词：**原样**用 `~/workspace/jlpt-n2-ios/JLPTN2Practice/Models/AIService.swift` 里 `systemPrompt` 的全文（从“你是一位经验丰富的 JLPT N2 日语老师”到“复杂语法可适当放宽。”），不要改写、不要缩写。
- 导出函数：
  - `isConfigured()` → bool：store.js 的 aiConfig 三项（api、model、key）去空格后都非空。
  - `ask(question, history=[])` → Promise，返回 AI 回答字符串：
    - 读 store.js 的 aiConfig；未配置则 reject 一个 Error（message 用 i18n key `ai.error.notConfigured` 翻译后的文案）。
    - POST `{api}/chat/completions`（api 去掉末尾 `/`），头 `Content-Type: application/json`、`Authorization: Bearer <key>`，体 `{model, messages: [{role:'system', content: SYSTEM_PROMPT}, ...history, {role:'user', content: question}], temperature: 0.3}`，超时 60 秒（wx.request 的 timeout: 60000）。
    - 非 2xx 时 reject（message 含状态码，用 i18n key `ai.error.http` 格式化）。
    - 返回空内容时 reject（`ai.error.empty`）。
    - 解析失败时 reject（`ai.error.decode`）。
  - `SYSTEM_PROMPT` → 导出系统提示词常量（供需要时引用）。

## App 结构

### project.config.json
- `appid`: `"wx0000000000000000"`（占位符，用户稍后提供真实 AppID）
- `projectname`: `"JLPT N2 每日练习"`
- 其他字段按微信开发者工具默认模板写（compileType: miniprogram，libVersion: 3.x，setting 里 es6、enhance、minified 等按默认）。

### app.json
- `pages`（按顺序）：
  - `pages/index/index`（今日）
  - `pages/mistakes/mistakes`（错题）
  - `pages/papers/papers`（真题）
  - `pages/askai/askai`（问AI）
  - `pages/profile/profile`（我的）
  - `pages/practice/practice`（练习，非 tab 页）
  - `pages/archived/archived`（以往错题，非 tab 页）
  - `pages/moji/moji`（查词，非 tab 页）
- `window`：navigationBarTitleText `JLPT N2 每日练习`，navigationBarBackgroundColor `#ffffff`，navigationBarTextStyle `black`，backgroundColor `#f5f5f5`。
- `tabBar`：5 个 tab，顺序 今日/错题/真题/问AI/我的，pagePath 对应上面 5 个 tab 页；文字用简体中文（tabBar 文字不支持运行时多语言，固定中文；页面内的标题用 i18n 翻译）。
  - icon：用微信默认的占位即可，不用画图标——**但 tabBar 的 iconPath 必须指向真实存在的文件，否则打不开**。做法：tabBar 不写 iconPath/iconPath（只写文字），小程序支持无图标的 tabBar（只显示文字）。**不要引用不存在的图片文件**。
- `sitemapLocation`: `sitemap.json`（建一个最简单的 sitemap.json，`{"desc": "...", "rules": [{"action": "allow", "page": "*"}]}`）。
- 不要开 `lazyCodeLoading` 以外的复杂配置；`usingComponents` 为空即可。

### app.js
- `globalData`：`bank`（题库对象，loadBank 的返回）、`papers`（真题对象）、`bankReady`（bool）。
- `onLaunch`：读 storage 里的 bankCache/papersCache 到 globalData（若有）；然后异步 `loadBank()` 拉新题库（不阻塞启动），成功后更新 globalData；`loadPapers()` 同理（后台拉，失败不报错）。
- 导出一个 `getApp()` 可用的方法：`ensureBank()` → Promise（保证 bank 已加载，返回 bank；若未加载则调 loadBank）。
- 不要在 app.js 里做复杂逻辑，保持简单。

### app.wxss
- 全局样式：页面背景 `#f5f5f5`；卡片白底、圆角 12rpx、阴影淡；主色用蓝色 `#2563eb`（按钮）；文字主色 `#1f2937`、次要 `#6b7280`。
- 日文用系统字体（`font-family` 里写 `-apple-system, "PingFang SC", "Hiragino Sans", "Noto Sans JP", sans-serif`，不要引 Klee One，小程序不方便内置字体）。
- 深色模式：用 `@media (prefers-color-scheme: dark)` 做简单的深色适配（背景、卡片、文字颜色反转），不要搞太复杂，能看就行。
- 定义几个通用 class：`.card`（白底卡片）、`.btn-primary`（主按钮）、`.btn-ghost`（次按钮）、`.muted`（次要文字）、`.tag`（小标签）。

## 页面 SPEC（每个页面 4 个文件：.js/.wxml/.wxss/.json；.json 里至少写 `{}` 或 navigationBarTitleText）

### pages/index（今日，tab 页）
- onShow：确保 bank 已加载（调 `ensureBank()`），取今天 `setDate`（date.js todayStr）的 10 道题；读 answers 统计已答 X/10；算统计（连续天数、累计天数、总正确率、按组正确率，用 answers + bank）。
- 显示：今天日期（date.js formatFull + 星期名）、今天这套（组名，如 A+B）、已答 X/10、开始/继续练习按钮（跳 practice，传 `type=daily&date=<setDate>`）、查看结果与错题（跳 practice 结果或 mistakes）、统计卡片、去复习错题（跳 mistakes tab）。
- 没有新题时（今天 setDate 没有题）：显示提示（i18n key `home.noNewToday`）。
- 连续天数算法（复用 iOS）：从今天（或昨天，若今天还没练）往回数有答题记录的天数。
- 页面标题：用 i18n key `今日`。

### pages/practice（练习，非 tab 页）
- 参数：`type=daily&date=<setDate>`（每日练习）或 `type=paper&date=<setDate>`（真题整卷）。onLoad 按参数取题目（daily 从 bank.sets[date]，paper 从 papers sessions 里找该 setDate）。
- 题目卡片：显示第 X 题/共 Y 题、组名（group + groupName）、长文章（E 组有 passage 时先显示 passage，再显示 stem；其他组直接显示 stem）、选项（4 个按钮）。
- 答题：点选项立即判对错（该选项变色：对的绿、错的红），并展开解析（四选项完整解析，即 explanation 全文；真题 explanation 为空时显示“暂无解析”——**不要编造**）。
- 关键句高亮：显示解析时，按 SPEC 里的规则取 explanation 首个 `"..."` 引用句，在 passage/stem 里标淡蓝底（用 `<text>` 分段渲染：把 passage/stem 按关键句切成三段，中间一段加 class 标蓝底）。
- 导航：上一题/下一题按钮；题号跳转（宫格，显示每题状态：答对绿/答错红/未答灰，点宫格跳题）；「看结果」按钮（全部答完后可用，或随时可点——按 iOS：全部答完才显示“看结果”，但也可以随时看；简单起见：随时可点，看结果页只统计已答的）。
- 结果页（同一页面内切换显示，不另建页面）：答对 X/Y 题、难度加权百分制估分（按 SPEC 计分）、按 JLPT 换算思路的说明（i18n key）、「重做错题」按钮（跳 mistakes）、「回到今日页」/「回到真题」按钮（按 type 决定）。
- Moji 查词入口：每道题卡片下方放一个「查词」按钮（i18n key 用 `Moji 辞书` 或 `查词`），点开跳到 moji 页（可输入词查）；词汇题（B 组）的选项支持长按查词（`bindlongpress`，用该选项文本跳 moji 页并自动查）。
- 「问AI」按钮：解析下方放一个「问AI」按钮，点后跳到 askai 页并预填该题的题干（stem）文本（用 `wx.navigateTo` 传参，文本用 `encodeURIComponent`）。
- **不做高亮/划线标记**（小程序限制，v1 不做）。
- 状态：用 `answers` 里已有的答案初始化（某题已答过则直接显示判对错+解析）；答题后调 `store.saveAnswer` 保存。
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
- 账号 Section：`登录账号` + `即将上线`（占位）。
- 错题 Section：`以往错题`入口（带题数，`archived.count` 格式化），跳 archived 页。
- AI解析 Section：状态（`已配置`/`未配置`）、API 输入框、模型输入框、密钥输入框（password 类型）、保存按钮（调 store.saveAIConfig）；说明文字（i18n key，复用 iOS 的长说明，但把“钥匙串”改成“只存在本机，不会上传”——**注意**：i18n-core.json 里的那条长说明原文提到“钥匙串”，小程序没有钥匙串；profile 页的说明文字直接写小程序版：`API 须为 OpenAI 兼容格式（/chat/completions）。密钥只存在本机，不会上传到题库或任何服务器。`，用这个简版，不用 i18n key）。
- 语言 Section：Picker（`跟随系统/简体中文/繁體中文/English/日本語/한국어`，用 i18n.LANGUAGES 的 name），绑定 store 的 language；改完立即生效（调用各页 onShow 刷新文案；同时调 `wx.reLaunch` 到 index 页或提示用户切页后生效——简单起见：改完后 `wx.showToast` 提示，并立即刷新本页文案）。
- 词典 Section：只写一行说明（不用选择器）：`查词统一用 Moji 辞书。小程序没有 Apple 系统词典。`（用 i18n key `Moji 辞书` 拼一句，或直接写中文；为简单起见，这行说明直接写死中文，不走 i18n）。
- 题库同步 Section：每日题库（共 X 套 · Y 题）、真题（共 X 场 · Y 题）、来源（`GitHub 远程同步` / 缓存 / 内置）、立即同步按钮（调 loadBank(true) + loadPapers(true)，显示结果文案：`sync.updated` / `sync.unchanged` / `sync.networkFailed` / `sync.githubUnreachable`）。
- 关于 Section：版本 `1.0.0`、题库 `GitHub 远程同步`。
- 页面标题：`我的`。

### pages/askai（问AI，tab 页）
- 对话界面：消息列表（用户提问在右、AI 回答在左），输入框 + 发送按钮。
- 未配置时：显示提示（i18n key `还没设置 AI...`）+ 「去设置」按钮（跳 profile 页）。
- 发送：调 `ai.ask(question, history)`，显示 loading（`AI 思考中…`），返回后追加 AI 回答；报错时显示错误文案（`askai.error` 格式化）。
- 预填：支持页面参数 `prefill`（encodeURIComponent 编码的文本），onLoad 时填入输入框并自动聚焦（focus）。
- 空状态说明：显示 i18n 的两条说明（工具栏问AI的说明 + AI 回答仅供参考）。
- 历史不持久化（只存本页内存）。

### pages/moji（查词，非 tab 页）
- 输入框 + 搜索按钮；支持页面参数 `word`（自动查该词）。
- 查 Moji：调 `moji.searchWord(word)`，显示卡片（词、读音、词性、中文意思、例句）；多候选时顶部可切换（候选词 chips）。
- 查不到：显示提示（i18n key `moji.notFound` / `Moji辞書里没有这个词...`）+ 「在 Moji 打开」按钮（用 `wx.navigateTo` 打开 web-view——**注意**：web-view 需要在 app.json 里配一个 webview 页；简单起见，用 `wx.setClipboardData` 复制 Moji 链接并提示用户在浏览器打开，或者直接 `wx.navigateTo` 到一个 `pages/webview` 页。**不要建 webview 页**（会增加复杂度）；用复制链接 + 提示的方式：点「在 Moji 打开」时 `wx.setClipboardData({data: mojiWebUrl(word)})` 并 toast 提示“链接已复制，去浏览器打开”。）
- 长按选项查词从 practice 页跳过来时，moji 页 onLoad 读 `word` 参数自动搜索。

## 通用规范
- 所有 JS 用 CommonJS（`require` / `module.exports`），不要用 ES6 import（小程序原生支持 CommonJS）。
- 所有网络请求用 `wx.request`，不要用 fetch（小程序没有 fetch）。
- 所有 storage 用 `wx.setStorageSync` / `wx.getStorageSync`（放在 store.js 里封装，页面不要直接调 storage API——除了 app.js 读缓存）。
- 页面间传参用 `wx.navigateTo` 的 url query（`?type=daily&date=...`），参数值用 `encodeURIComponent` 编码。
- 不要引用不存在的文件、图片、函数。tabBar 不写 iconPath。不要在 WXML 里调用未定义的方法。
- 每个页面的 .json 至少写 `{"navigationBarTitleText": "<标题>"}`（标题用简体中文固定值即可）。
- 写完逐个检查：app.json 的 pages 路径和 tabBar pagePath 一致；每个 page 的 4 个文件都存在；没有引用不存在的 util 函数。
