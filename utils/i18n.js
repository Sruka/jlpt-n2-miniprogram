// utils/i18n.js
// 多语言：字典内嵌（158 个 key，见 i18n-core.json；中文 key 本身就是 zhHans，语义 key（如 archived.count）带显式 zhHans 值）。
// t() 每次调用重新判定当前语言，改语言后页面 onShow 重新取文案即生效。
var store = require('./store.js');

var STRINGS = {
 "AI 回答仅供参考，关键结论请以官方解析和词典为准。": {  "zhHant": "AI 回答僅供參考，關鍵結論請以官方解析和詞典為準。",   "en": "AI answers are for reference only. For key conclusions, rely on official explanations and dictionaries.",   "ja": "AIの回答は参考用です。重要な結論は公式の解説や辞書で確認してください。",   "ko": "AI 답변은 참고용입니다. 중요한 결론은 공식 해설과 사전을 확인하세요."},
 "AI 思考中…": {  "zhHant": "AI 思考中…",   "en": "AI is thinking…",   "ja": "AIが考え中…",   "ko": "AI가 생각 중…"},
 "AI解析": {  "zhHant": "AI解析",   "en": "AI Explanations",   "ja": "AI解説",   "ko": "AI 해설"},
 "API": {  "zhHant": "API",   "en": "API",   "ja": "API",   "ko": "API"},
 "API 须为 OpenAI 兼容格式（/chat/completions）。密钥只存在本机钥匙串，不会上传到题库或任何服务器。配好后，在题目里选中日文点工具栏「问AI」即可提问。": {  "zhHant": "API 須為 OpenAI 相容格式（/chat/completions）。金鑰只存在本機鑰匙圈，不會上傳到題庫或任何伺服器。設定好後，在題目裡選中日文點工具列「問AI」即可提問。",   "en": "The API must be OpenAI-compatible (/chat/completions). The key is stored only in the on-device Keychain and is never uploaded. Once set up, select Japanese text in a question and tap “Ask AI” in the toolbar.",   "ja": "APIはOpenAI互換形式（/chat/completions）である必要があります。キーは端末内のキーチェーンにのみ保存され、アップロードされることはありません。設定後、問題文で日本語を選択し、ツールバーの「AIに質問」をタップしてください。",   "ko": "API는 OpenAI 호환 형식(/chat/completions)이어야 합니다. 키는 기기 내 키체인에만 저장되며 업로드되지 않습니다. 설정 후 문제에서 일본어를 선택하고 도구 모음의 「AI에게 묻기」를 탭하세요."},
 "Apple 词典": {  "zhHant": "Apple 詞典",   "en": "Apple Dictionary",   "ja": "Apple 辞書",   "ko": "Apple 사전"},
 "GitHub 远程同步": {  "zhHant": "GitHub 遠端同步",   "en": "Synced from GitHub",   "ja": "GitHubから同期",   "ko": "GitHub에서 동기화"},
 "Moji 辞书": {  "zhHant": "Moji 辭書",   "en": "Moji Dictionary",   "ja": "Moji辞書",   "ko": "Moji 사전"},
 "Moji辞書里没有这个词，换个词试试，或去 Moji 网页搜索。": {  "zhHant": "Moji辭書裡沒有這個詞，換個詞試試，或去 Moji 網頁搜尋。",   "en": "This word is not in the Moji dictionary. Try another word, or search on the Moji website.",   "ja": "この語はMoji辞書にありません。別の語で試すか、Mojiのウェブで検索してください。",   "ko": "이 단어는 Moji 사전에 없습니다. 다른 단어로 시도하거나 Moji 웹사이트에서 검색하세요."},
 "ai.error.badURL": {  "zhHans": "API 地址不对，请检查「我的」>「AI解析」里的 API 设置。",   "zhHant": "API 位址不對，請檢查「我的」>「AI解析」裡的 API 設定。",   "en": "The API address is invalid. Please check the API setting under Profile > AI Explanations.",   "ja": "APIアドレスが正しくありません。「マイページ」>「AI解説」のAPI設定を確認してください。",   "ko": "API 주소가 올바르지 않습니다. 「마이페이지」>「AI 해설」의 API 설정을 확인하세요."},
 "ai.error.decode": {  "zhHans": "返回内容解析失败，请检查 API 是否为 OpenAI 兼容格式。",   "zhHant": "返回內容解析失敗，請檢查 API 是否為 OpenAI 相容格式。",   "en": "Failed to parse the response. Please check that the API is OpenAI-compatible.",   "ja": "応答の解析に失敗しました。APIがOpenAI互換形式か確認してください。",   "ko": "응답을 파싱하지 못했습니다. API가 OpenAI 호환 형식인지 확인하세요."},
 "ai.error.empty": {  "zhHans": "AI 没有返回内容，请重试。",   "zhHant": "AI 沒有返回內容，請重試。",   "en": "The AI returned nothing. Please try again.",   "ja": "AIから応答がありませんでした。再試行してください。",   "ko": "AI가 아무것도 반환하지 않았습니다. 다시 시도하세요."},
 "ai.error.http": {  "zhHans": "请求失败（%d）：%@",   "zhHant": "請求失敗（%d）：%@",   "en": "Request failed (%d): %@",   "ja": "リクエストに失敗しました（%d）：%@",   "ko": "요청에 실패했습니다(%d): %@"},
 "ai.error.notConfigured": {  "zhHans": "请先在「我的」>「AI解析」里设置 API、模型和密钥。",   "zhHant": "請先在「我的」>「AI解析」裡設定 API、模型和金鑰。",   "en": "Please set the API, model, and key under Profile > AI Explanations first.",   "ja": "先に「マイページ」>「AI解説」でAPI、モデル、キーを設定してください。",   "ko": "먼저 「마이페이지」>「AI 해설」에서 API, 모델, 키를 설정하세요."},
 "answered.count": {  "zhHans": "已答 %d / %d 题",   "zhHant": "已答 %d / %d 題",   "en": "Answered %d / %d",   "ja": "%d / %d問 回答済み",   "ko": "%d / %d문제 답변 완료"},
 "archived.count": {  "zhHans": "%d 道",   "zhHant": "%d 道",   "en": "%d",   "ja": "%d問",   "ko": "%d개"},
 "askai.error": {  "zhHans": "出错了：%@",   "zhHant": "出錯了：%@",   "en": "Error: %@",   "ja": "エラーが発生しました：%@",   "ko": "오류가 발생했습니다: %@"},
 "backup.exportFailed": {  "zhHans": "导出失败：%@",   "zhHant": "匯出失敗：%@",   "en": "Export failed: %@",   "ja": "書き出しに失敗しました：%@",   "ko": "내보내기에 실패했습니다: %@"},
 "backup.importFailed": {  "zhHans": "导入失败：%@",   "zhHant": "匯入失敗：%@",   "en": "Import failed: %@",   "ja": "読み込みに失敗しました：%@",   "ko": "가져오기에 실패했습니다: %@"},
 "backup.selectFailed": {  "zhHans": "选择文件失败：%@",   "zhHant": "選擇檔案失敗：%@",   "en": "Could not select file: %@",   "ja": "ファイルを選択できませんでした：%@",   "ko": "파일을 선택하지 못했습니다: %@"},
 "bank.counts": {  "zhHans": "共 %d 套 · %d 题",   "zhHant": "共 %d 套 · %d 題",   "en": "%d sets · %d questions",   "ja": "%dセット・%d問",   "ko": "%d세트 · %d문제"},
 "category.A": {  "zhHans": "文法·句子排序",   "zhHant": "文法·句子排序",   "en": "Grammar · Sentence Order",   "ja": "文法・並べ替え",   "ko": "문법 · 문장 배열"},
 "category.B": {  "zhHans": "词汇·用法与近义",   "zhHant": "詞彙·用法與近義",   "en": "Vocabulary · Usage & Synonyms",   "ja": "語彙",   "ko": "어휘 · 용법 및 유의어"},
 "category.C": {  "zhHans": "文法·敬语授受接续",   "zhHant": "文法·敬語授受接續",   "en": "Grammar · Honorifics & Giving/Receiving",   "ja": "文法・敬語",   "ko": "문법 · 경어 및 수수 표현"},
 "category.D": {  "zhHans": "短篇阅读",   "zhHant": "短篇閱讀",   "en": "Short Reading",   "ja": "読解・短文",   "ko": "단문 독해"},
 "category.E": {  "zhHans": "长篇阅读·作者观点",   "zhHant": "長篇閱讀·作者觀點",   "en": "Long Reading · Author's View",   "ja": "読解・長文",   "ko": "장문 독해 · 저자 관점"},
 "category.F": {  "zhHans": "信息检索",   "zhHant": "資訊檢索",   "en": "Information Retrieval",   "ja": "情報検索",   "ko": "정보 검색"},
 "category.unknown": {  "zhHans": "练习",   "zhHant": "練習",   "en": "Practice",   "ja": "練習",   "ko": "연습"},
 "history.correct": {  "zhHans": "答对 %d/%d 题",   "zhHant": "答對 %d/%d 題",   "en": "%d/%d correct",   "ja": "%d/%d問正解",   "ko": "%d/%d문제 정답"},
 "history.count": {  "zhHans": "%d/%d 题",   "zhHant": "%d/%d 題",   "en": "%d/%d",   "ja": "%d/%d問",   "ko": "%d/%d문제"},
 "home.bankFootnote": {  "zhHans": "题库共 %d 套 · %d 题 · 来源：%@",   "zhHant": "題庫共 %d 套 · %d 題 · 來源：%@",   "en": "%d sets · %d questions · Source: %@",   "ja": "%dセット・%d問・ソース：%@",   "ko": "%d세트 · %d문제 · 출처: %@"},
 "home.categoryAccuracy": {  "zhHans": "%d%% · %d题",   "zhHant": "%d%% · %d題",   "en": "%d%% · %d questions",   "ja": "%d%%・%d問",   "ko": "%d%% · %d문제"},
 "home.noNewToday": {  "zhHans": "今天没有新题（题库更新到 %@）",   "zhHant": "今天沒有新題（題庫更新到 %@）",   "en": "No new questions today (bank updated through %@)",   "ja": "今日の新しい問題はありません（問題バンクは%@まで更新）",   "ko": "오늘은 새 문제가 없습니다(문제은행 %@까지 업데이트됨)"},
 "moji.notFound": {  "zhHans": "未找到「%@」",   "zhHant": "未找到「%@」",   "en": "“%@” not found",   "ja": "「%@」が見つかりませんでした",   "ko": "「%@」을(를) 찾을 수 없습니다"},
 "moji.searching": {  "zhHans": "正在查「%@」…",   "zhHant": "正在查「%@」…",   "en": "Looking up “%@”…",   "ja": "「%@」を調べています…",   "ko": "「%@」을(를) 검색 중…"},
 "papers.footer": {  "zhHans": "共 %d 套 · %d 题\n答案为非官方参考答案，仅供参考；真题暂无逐题解析。",   "zhHant": "共 %d 套 · %d 題\n答案為非官方參考答案，僅供參考；真題暫無逐題解析。",   "en": "%d sets · %d questions\nAnswers are unofficial references for guidance only; past papers have no per-question explanations.",   "ja": "%dセット・%d問\n解答は非公式の参考解答です。過去問には問題ごとの解説はありません。",   "ko": "%d세트 · %d문제\n답은 비공식 참고 답안이며 참고용입니다. 기출문제에는 문제별 해설이 없습니다."},
 "papers.totalQuestions": {  "zhHans": "%d 题",   "zhHant": "%d 題",   "en": "%d questions",   "ja": "%d問",   "ko": "%d문제"},
 "profile.syncResult": {  "zhHans": "每日题库：%@\n真题：%@",   "zhHant": "每日題庫：%@\n真題：%@",   "en": "Daily Bank: %@\nPast Papers: %@",   "ja": "デイリー問題集：%@\n過去問：%@",   "ko": "일일 문제은행: %@\n기출문제: %@"},
 "question.number": {  "zhHans": "第 %d 题",   "zhHant": "第 %d 題",   "en": "Question %d",   "ja": "第%d問",   "ko": "%d번 문제"},
 "question.numberAccessibility": {  "zhHans": "第 %d 题，%@",   "zhHant": "第 %d 題，%@",   "en": "Question %d, %@",   "ja": "第%d問、%@",   "ko": "%d번 문제, %@"},
 "question.optionAccessibility": {  "zhHans": "选项 %d：%@",   "zhHant": "選項 %d：%@",   "en": "Option %d: %@",   "ja": "選択肢%d：%@",   "ko": "선택지 %d: %@"},
 "question.wrongFeedback": {  "zhHans": "× 答错了，正确答案是第 %d 项",   "zhHant": "× 答錯了，正確答案是第 %d 項",   "en": "× Wrong. The correct answer is option %d.",   "ja": "× 不正解。正解は%d番です。",   "ko": "× 오답입니다. 정답은 %d번입니다."},
 "results.correctCount": {  "zhHans": "答对 %d / %d 题 · 正确率 %d%%",   "zhHant": "答對 %d / %d 題 · 正確率 %d%%",   "en": "%d / %d correct · %d%% accuracy",   "ja": "%d / %d問正解・正答率%d%%",   "ko": "%d / %d문제 정답 · 정답률 %d%%"},
 "results.reviewTitle": {  "zhHans": "错题回顾 (%d)",   "zhHant": "錯題回顧 (%d)",   "en": "Mistake Review (%d)",   "ja": "間違いの復習 (%d)",   "ko": "오답 복습 (%d)"},
 "results.score": {  "zhHans": "估分 %d",   "zhHant": "估分 %d",   "en": "Estimated Score %d",   "ja": "推定スコア %d",   "ko": "예상 점수 %d"},
 "source.bundled": {  "zhHans": "内置题库",   "zhHant": "內建題庫",   "en": "Bundled bank",   "ja": "内蔵バンク",   "ko": "내장 문제은행"},
 "source.cached": {  "zhHans": "远程题库（上次更新）",   "zhHant": "遠端題庫（上次更新）",   "en": "Remote bank (last update)",   "ja": "リモートバンク（前回更新）",   "ko": "원격 문제은행(마지막 업데이트)"},
 "source.remote": {  "zhHans": "远程题库（已更新）",   "zhHant": "遠端題庫（已更新）",   "en": "Remote bank (updated)",   "ja": "リモートバンク（更新済み）",   "ko": "원격 문제은행(업데이트됨)"},
 "sync.githubUnreachable": {  "zhHans": "同步失败：无法连接到 GitHub，请检查网络。国内网络有时无法直接访问 GitHub，可以稍后再试或换个网络。",   "zhHant": "同步失敗：無法連接到 GitHub，請檢查網路。中國大陸網路有時無法直接存取 GitHub，可以稍後再試或換個網路。",   "en": "Sync failed: cannot reach GitHub. Please check your connection. Networks in mainland China sometimes cannot reach GitHub directly — try again later or switch networks.",   "ja": "同期に失敗しました：GitHubに接続できません。ネットワークを確認してください。中国本土のネットワークではGitHubに直接接続できないことがあります。しばらく待つか、別のネットワークをお試しください。",   "ko": "동기화에 실패했습니다. GitHub에 연결할 수 없습니다. 네트워크를 확인하세요. 중국 본토 네트워크에서는 GitHub에 직접 연결되지 않는 경우가 있습니다. 나중에 다시 시도하거나 네트워크를 바꾸세요."},
 "sync.invalidBank": {  "zhHans": "同步失败：题库校验没通过（%@），已保留旧题库。",   "zhHant": "同步失敗：題庫校驗沒通過（%@），已保留舊題庫。",   "en": "Sync failed: the question bank failed validation (%@). The previous bank was kept.",   "ja": "同期に失敗しました：問題バンクの検証に失敗しました（%@）。以前のバンクを保持しています。",   "ko": "동기화에 실패했습니다. 문제은행 검증에 실패했습니다(%@). 이전 문제은행을 유지했습니다."},
 "sync.networkFailed": {  "zhHans": "同步失败：网络不通或服务器无响应，请检查网络后重试。",   "zhHant": "同步失敗：網路不通或伺服器無回應，請檢查網路後重試。",   "en": "Sync failed: network error or no response from the server. Please check your connection and try again.",   "ja": "同期に失敗しました：ネットワークに接続できないか、サーバーから応答がありません。ネットワークを確認して再試行してください。",   "ko": "동기화에 실패했습니다. 네트워크에 연결되지 않았거나 서버 응답이 없습니다. 네트워크를 확인하고 다시 시도하세요."},
 "sync.shrunk": {  "zhHans": "同步失败：远程题库套数比当前少（可能误推送），已保留旧题库。",   "zhHant": "同步失敗：遠端題庫套數比目前少（可能誤推送），已保留舊題庫。",   "en": "Sync failed: the remote bank has fewer sets than the current one (possible bad push). The previous bank was kept.",   "ja": "同期に失敗しました：リモートの問題バンクのセット数が現在より少なくなっています（誤ったプッシュの可能性）。以前のバンクを保持しています。",   "ko": "동기화에 실패했습니다. 원격 문제은행의 세트 수가 현재보다 적습니다(잘못된 푸시 가능성). 이전 문제은행을 유지했습니다."},
 "sync.unchanged": {  "zhHans": "已是最新，无需更新。",   "zhHant": "已是最新，無需更新。",   "en": "Already up to date.",   "ja": "最新版です。",   "ko": "이미 최신 버전입니다."},
 "sync.updated": {  "zhHans": "已更新到 %d 套 · %d 题。",   "zhHant": "已更新到 %d 套 · %d 題。",   "en": "Updated to %d sets · %d questions.",   "ja": "%dセット・%d問に更新しました。",   "ko": "%d세트 · %d문제로 업데이트했습니다."},
 "today.count": {  "zhHans": "今天共 %d 题",   "zhHant": "今天共 %d 題",   "en": "%d questions today",   "ja": "今日は%d問",   "ko": "오늘 총 %d문제"},
 "○ 答对了": {  "zhHant": "○ 答對了",   "en": "○ Correct",   "ja": "○ 正解",   "ko": "○ 정답"},
 "上一题": {  "zhHant": "上一題",   "en": "Previous",   "ja": "前の問題",   "ko": "이전 문제"},
 "下一题": {  "zhHant": "下一題",   "en": "Next",   "ja": "次の問題",   "ko": "다음 문제"},
 "也可以直接在这里输入要问的单词、短语或句子，AI 会按 N2 老师的方式讲解：读音、意思、用法、易混点和例句。": {  "zhHant": "也可以直接在這裡輸入要問的單字、短語或句子，AI 會按 N2 老師的方式講解：讀音、意思、用法、易混點和例句。",   "en": "You can also type a word, phrase, or sentence directly here. The AI will explain it like an N2 teacher: reading, meaning, usage, common confusions, and example sentences.",   "ja": "単語、フレーズ、文をここに直接入力することもできます。AIはN2の先生のように、読み方、意味、使い方、混同しやすい点、例文を解説します。",   "ko": "단어, 구, 문장을 여기에 직접 입력할 수도 있습니다. AI가 N2 선생님처럼 발음, 의미, 용법, 헷갈리기 쉬운 점, 예문을 설명해 줍니다."},
 "今日": {  "zhHant": "今日",   "en": "Today",   "ja": "今日",   "ko": "오늘"},
 "以往错题": {  "zhHant": "以往錯題",   "en": "Archived Mistakes",   "ja": "過去の間違い",   "ko": "이전 오답"},
 "例句": {  "zhHant": "例句",   "en": "Examples",   "ja": "例文",   "ko": "예문"},
 "保存": {  "zhHant": "儲存",   "en": "Save",   "ja": "保存",   "ko": "저장"},
 "做了一部分": {  "zhHant": "做了一部分",   "en": "Partially done",   "ja": "一部完了",   "ko": "일부 완료"},
 "做完了": {  "zhHant": "做完了",   "en": "Completed",   "ja": "完了",   "ko": "완료"},
 "全对，漂亮。": {  "zhHant": "全對，漂亮。",   "en": "Perfect! Well done.",   "ja": "全問正解、素晴らしい！",   "ko": "전부 정답! 잘했어요."},
 "关于": {  "zhHant": "關於",   "en": "About",   "ja": "このアプリについて",   "ko": "정보"},
 "关闭": {  "zhHant": "關閉",   "en": "Close",   "ja": "閉じる",   "ko": "닫기"},
 "划线": {  "zhHant": "劃線",   "en": "Underline",   "ja": "下線",   "ko": "밑줄"},
 "即将上线": {  "zhHant": "即將上線",   "en": "Coming Soon",   "ja": "近日公開",   "ko": "곧 출시"},
 "去复习错题": {  "zhHant": "去複習錯題",   "en": "Review Mistakes",   "ja": "間違いを復習する",   "ko": "오답 복습하기"},
 "去设置": {  "zhHant": "去設定",   "en": "Go to Settings",   "ja": "設定へ",   "ko": "설정으로 이동"},
 "发送": {  "zhHant": "發送",   "en": "Send",   "ja": "送信",   "ko": "보내기"},
 "取消标记": {  "zhHant": "取消標記",   "en": "Remove Mark",   "ja": "マークを外す",   "ko": "표시 제거"},
 "同步": {  "zhHant": "同步",   "en": "Sync",   "ja": "同期",   "ko": "동기화"},
 "回到今日页": {  "zhHant": "回到今日頁",   "en": "Back to Today",   "ja": "今日へ戻る",   "ko": "오늘로 돌아가기"},
 "回到本月": {  "zhHant": "回到本月",   "en": "Back to This Month",   "ja": "今月に戻る",   "ko": "이번 달로 돌아가기"},
 "回到真题": {  "zhHant": "回到真題",   "en": "Back to Past Papers",   "ja": "過去問へ戻る",   "ko": "기출문제로 돌아가기"},
 "国内网络有时无法直接访问 GitHub，可以稍后再试或换个网络。题库仍用上次更新的版本。": {  "zhHant": "中國大陸網路有時無法直接存取 GitHub，可以稍後再試或換個網路。題庫仍用上次更新的版本。",   "en": "Networks in mainland China sometimes cannot reach GitHub directly. Try again later or switch networks. The question bank will keep using the last updated version.",   "ja": "中国本土のネットワークではGitHubに直接接続できないことがあります。しばらく待つか、別のネットワークをお試しください。問題バンクは前回更新されたバージョンを使い続けます。",   "ko": "중국 본토 네트워크에서는 GitHub에 직접 연결되지 않는 경우가 있습니다. 나중에 다시 시도하거나 네트워크를 바꾸세요. 문제은행은 마지막으로 업데이트된 버전을 계속 사용합니다."},
 "在 Moji 中搜索": {  "zhHant": "在 Moji 中搜尋",   "en": "Search in Moji",   "ja": "Mojiで検索",   "ko": "Moji에서 검색"},
 "在 Moji 打开": {  "zhHant": "在 Moji 開啟",   "en": "Open in Moji",   "ja": "Mojiで開く",   "ko": "Moji에서 열기"},
 "在错题详情里点「移出错题」，那道题会移到这里来。": {  "zhHant": "在錯題詳情裡點「移出錯題」，那道題會移到這裡來。",   "en": "Tap “Remove from Mistakes” in a mistake's detail view, and it will move here.",   "ja": "間違いの詳細で「間違いから外す」をタップすると、その問題がここに移動します。",   "ko": "오답 상세에서 「오답에서 제외」를 탭하면 해당 문제가 여기로 이동합니다."},
 "在题目里选中日文，点工具栏「问AI」，选中的文本会自动填到输入框。": {  "zhHant": "在題目裡選中日文，點工具列「問AI」，選中的文本會自動填到輸入框。",   "en": "Select Japanese text in a question and tap “Ask AI” in the toolbar — the selected text will be filled into the input box.",   "ja": "問題文で日本語を選択し、ツールバーの「AIに質問」をタップすると、選択したテキストが入力欄に自動入力されます。",   "ko": "문제에서 일본어를 선택하고 도구 모음의 「AI에게 묻기」를 탭하면 선택한 텍스트가 입력란에 자동으로 입력됩니다."},
 "备份": {  "zhHant": "備份",   "en": "Backup",   "ja": "バックアップ",   "ko": "백업"},
 "备份失败。": {  "zhHant": "備份失敗。",   "en": "Backup failed.",   "ja": "バックアップに失敗しました。",   "ko": "백업에 실패했습니다."},
 "好": {  "zhHant": "好",   "en": "OK",   "ja": "OK",   "ko": "확인"},
 "密钥": {  "zhHant": "金鑰",   "en": "API Key",   "ja": "APIキー",   "ko": "API 키"},
 "导入备份": {  "zhHant": "匯入備份",   "en": "Import Backup",   "ja": "バックアップを読み込む",   "ko": "백업 가져오기"},
 "导出备份": {  "zhHant": "匯出備份",   "en": "Export Backup",   "ja": "バックアップを書き出す",   "ko": "백업 내보내기"},
 "已临时用内存模式运行：做题记录与标记不会保存。重装 App 后，可在今日页右上角菜单里导入备份恢复。": {  "zhHant": "已臨時用記憶體模式運行：做題記錄與標記不會保存。重裝 App 後，可在今日頁右上角選單裡匯入備份恢復。",   "en": "Running temporarily in memory mode: your answers and marks will not be saved. After reinstalling the app, you can restore them by importing a backup from the menu at the top right of the Today page.",   "ja": "一時的にメモリモードで実行中です：解答記録とマークは保存されません。アプリを再インストールした後、今日ページ右上のメニューからバックアップを読み込んで復元できます。",   "ko": "임시로 메모리 모드로 실행 중입니다. 문제 풀이 기록과 표시가 저장되지 않습니다. 앱을 다시 설치한 후 오늘 페이지 오른쪽 위 메뉴에서 백업을 가져와 복원할 수 있습니다."},
 "已完成": {  "zhHant": "已完成",   "en": "Completed",   "ja": "完了",   "ko": "완료"},
 "已配置": {  "zhHant": "已設定",   "en": "Configured",   "ja": "設定済み",   "ko": "설정됨"},
 "开始练习": {  "zhHant": "開始練習",   "en": "Start Practice",   "ja": "練習を始める",   "ko": "연습 시작"},
 "总正确率": {  "zhHant": "總正確率",   "en": "Overall Accuracy",   "ja": "全体正答率",   "ko": "전체 정답률"},
 "我的": {  "zhHant": "我的",   "en": "Profile",   "ja": "マイページ",   "ko": "마이페이지"},
 "按 JLPT 换算思路估算：难题分值高、易题分值低，\n仅供参考，不是官方分数。": {  "zhHant": "按 JLPT 換算思路估算：難題分值高、易題分值低，\n僅供參考，不是官方分數。",   "en": "Estimated using JLPT scoring logic: harder questions are worth more. For reference only — not an official score.",   "ja": "JLPTの換算方法に基づく推定：難しい問題ほど配点が高くなります。参考用であり、公式スコアではありません。",   "ko": "JLPT 환산 방식으로 추정한 점수입니다. 어려운 문제일수록 배점이 높습니다. 참고용이며 공식 점수가 아닙니다."},
 "播放发音": {  "zhHant": "播放發音",   "en": "Play pronunciation",   "ja": "発音を再生",   "ko": "발음 재생"},
 "改成划线": {  "zhHant": "改成劃線",   "en": "Change to Underline",   "ja": "下線に変更",   "ko": "밑줄로 변경"},
 "改成高亮": {  "zhHant": "改成高亮",   "en": "Change to Highlight",   "ja": "ハイライトに変更",   "ko": "강조로 변경"},
 "无法连接到 GitHub": {  "zhHant": "無法連接到 GitHub",   "en": "Cannot Reach GitHub",   "ja": "GitHubに接続できません",   "ko": "GitHub에 연결할 수 없습니다"},
 "暂无以往错题": {  "zhHant": "暫無以往錯題",   "en": "No Archived Mistakes",   "ja": "過去の間違いはまだありません",   "ko": "이전 오답이 없습니다"},
 "暂无解析": {  "zhHant": "暫無解析",   "en": "No explanation available",   "ja": "解説はありません",   "ko": "해설이 없습니다"},
 "暂无错题": {  "zhHant": "暫無錯題",   "en": "No Mistakes Yet",   "ja": "間違えた問題はまだありません",   "ko": "아직 오답이 없습니다"},
 "未作答": {  "zhHant": "未作答",   "en": "Unanswered",   "ja": "未回答",   "ko": "미답변"},
 "未开始": {  "zhHant": "未開始",   "en": "Not started",   "ja": "未開始",   "ko": "시작 안 함"},
 "未答": {  "zhHant": "未答",   "en": "Unanswered",   "ja": "未回答",   "ko": "미답변"},
 "未练": {  "zhHant": "未練",   "en": "Not practiced",   "ja": "未学習",   "ko": "학습 안 함"},
 "未配置": {  "zhHant": "未設定",   "en": "Not Configured",   "ja": "未設定",   "ko": "설정 안 됨"},
 "本机数据库打不开": {  "zhHant": "本機資料庫打不開",   "en": "Local Database Unavailable",   "ja": "ローカルデータベースを開けません",   "ko": "로컬 데이터베이스를 열 수 없습니다"},
 "来源": {  "zhHant": "來源",   "en": "Source",   "ja": "ソース",   "ko": "출처"},
 "查看结果与错题": {  "zhHant": "查看結果與錯題",   "en": "View Results & Mistakes",   "ja": "結果と間違いを見る",   "ko": "결과 및 오답 보기"},
 "查词失败": {  "zhHant": "查詞失敗",   "en": "Lookup Failed",   "ja": "検索に失敗しました",   "ko": "검색 실패"},
 "模型": {  "zhHant": "模型",   "en": "Model",   "ja": "モデル",   "ko": "모델"},
 "正在播放发音": {  "zhHant": "正在播放發音",   "en": "Playing pronunciation",   "ja": "発音を再生中",   "ko": "발음 재생 중"},
 "每日题库": {  "zhHant": "每日題庫",   "en": "Daily Bank",   "ja": "デイリー問題集",   "ko": "일일 문제은행"},
 "没有题": {  "zhHant": "沒有題",   "en": "No questions",   "ja": "問題なし",   "ko": "문제 없음"},
 "没能打开 Moji辞書，请检查网络后重试。": {  "zhHant": "沒能開啟 Moji辭書，請檢查網路後重試。",   "en": "Could not open the Moji dictionary. Please check your connection and try again.",   "ja": "Moji辞書を開けませんでした。ネットワークを確認して再試行してください。",   "ko": "Moji 사전을 열 수 없습니다. 네트워크를 확인하고 다시 시도하세요."},
 "点某天看那天的题目": {  "zhHant": "點某天看那天的題目",   "en": "Tap a day to view its questions",   "ja": "日をタップしてその日の問題を見る",   "ko": "날짜를 탭하여 해당 날짜의 문제를 봅니다"},
 "版本": {  "zhHant": "版本",   "en": "Version",   "ja": "バージョン",   "ko": "버전"},
 "状态": {  "zhHant": "狀態",   "en": "Status",   "ja": "ステータス",   "ko": "상태"},
 "登录账号": {  "zhHant": "登入帳號",   "en": "Sign In",   "ja": "ログイン",   "ko": "로그인"},
 "看结果": {  "zhHant": "看結果",   "en": "See Results",   "ja": "結果を見る",   "ko": "결과 보기"},
 "真题": {  "zhHant": "真題",   "en": "Past Papers",   "ja": "過去問",   "ko": "기출문제"},
 "真题正在导入，稍后再来看看。": {  "zhHant": "真題正在匯入，稍後再來看看。",   "en": "Past papers are being imported. Please check back later.",   "ja": "過去問を読み込み中です。しばらくしてからご確認ください。",   "ko": "기출문제를 가져오는 중입니다. 나중에 다시 확인하세요."},
 "真题结果": {  "zhHant": "真題結果",   "en": "Past Paper Results",   "ja": "過去問の結果",   "ko": "기출문제 결과"},
 "知道了": {  "zhHant": "知道了",   "en": "OK",   "ja": "了解",   "ko": "알겠습니다"},
 "移出错题": {  "zhHant": "移出錯題",   "en": "Remove from Mistakes",   "ja": "間違いから外す",   "ko": "오답에서 제외"},
 "移回错题": {  "zhHant": "移回錯題",   "en": "Move Back to Mistakes",   "ja": "間違いに戻す",   "ko": "오답으로 되돌리기"},
 "立即同步": {  "zhHant": "立即同步",   "en": "Sync Now",   "ja": "今すぐ同期",   "ko": "지금 동기화"},
 "答对": {  "zhHant": "答對",   "en": "Correct",   "ja": "正解",   "ko": "정답"},
 "答错": {  "zhHant": "答錯",   "en": "Wrong",   "ja": "不正解",   "ko": "오답"},
 "答错的题目会出现在这里，方便随时回顾。": {  "zhHant": "答錯的題目會出現在這裡，方便隨時回顧。",   "en": "Questions you answer incorrectly will appear here for easy review.",   "ja": "間違えた問題はここに表示され、いつでも復習できます。",   "ko": "틀린 문제는 여기에 표시되어 언제든 복습할 수 있습니다."},
 "累计练习（天）": {  "zhHant": "累計練習（天）",   "en": "Total Days",   "ja": "累計学習日数",   "ko": "누적 학습일"},
 "练习结果": {  "zhHant": "練習結果",   "en": "Practice Results",   "ja": "練習結果",   "ko": "연습 결과"},
 "继续练习": {  "zhHant": "繼續練習",   "en": "Continue Practice",   "ja": "練習を続ける",   "ko": "계속 연습"},
 "解析": {  "zhHant": "解析",   "en": "Explanation",   "ja": "解説",   "ko": "해설"},
 "词典": {  "zhHant": "詞典",   "en": "Dictionary",   "ja": "辞書",   "ko": "사전"},
 "语言": {  "zhHant": "語言",   "en": "Language",   "ja": "言語",   "ko": "언어"},
 "账号": {  "zhHant": "帳號",   "en": "Account",   "ja": "アカウント",   "ko": "계정"},
 "跳到下一道未答题": {  "zhHant": "跳到下一道未答題",   "en": "Next Unanswered Question",   "ja": "次の未回答の問題へ",   "ko": "다음 미답변 문제로"},
 "输入要查的日语单词": {  "zhHant": "輸入要查的日語單詞",   "en": "Enter a Japanese word to look up",   "ja": "調べたい日本語の単語を入力",   "ko": "찾을 일본어 단어를 입력하세요"},
 "输入要问的日文或问题…": {  "zhHant": "輸入要問的日文或問題…",   "en": "Type Japanese text or a question…",   "ja": "質問したい日本語や質問を入力…",   "ko": "질문할 일본어나 질문을 입력…"},
 "还没有真题": {  "zhHant": "還沒有真題",   "en": "No Past Papers Yet",   "ja": "過去問はまだありません",   "ko": "기출문제가 아직 없습니다"},
 "还没设置 AI：请先在「我的」>「AI解析」里填 API、模型和密钥。": {  "zhHant": "還沒設定 AI：請先在「我的」>「AI解析」裡填 API、模型和金鑰。",   "en": "AI is not set up yet. Please fill in the API, model, and key under Profile > AI Explanations first.",   "ja": "AIがまだ設定されていません。「マイページ」>「AI解説」でAPI、モデル、キーを入力してください。",   "ko": "AI가 아직 설정되지 않았습니다. 「마이페이지」>「AI 해설」에서 API, 모델, 키를 먼저 입력하세요."},
 "连续练习（天）": {  "zhHant": "連續練習（天）",   "en": "Day Streak",   "ja": "連続学習日数",   "ko": "연속 학습일"},
 "选词太长了，换个短一点的词试试。": {  "zhHant": "選詞太長了，換個短一點的詞試試。",   "en": "The selection is too long. Try a shorter word.",   "ja": "選択した語が長すぎます。もっと短い語で試してください。",   "ko": "선택한 단어가 너무 깁니다. 더 짧은 단어로 시도하세요."},
 "选词查词时用的词典。Moji 辞书适合查日语；Apple 词典用系统自带词典，查不到时会回到 Moji。": {  "zhHant": "選詞查詞時用的詞典。Moji 辭書適合查日語；Apple 詞典用系統自帶詞典，查不到時會回到 Moji。",   "en": "Dictionary used when looking up a selected word. Moji is best for Japanese; Apple Dictionary uses the system dictionaries and falls back to Moji when no definition is found.",   "ja": "単語を選択して調べるときに使う辞書。Moji辞書は日本語の検索に最適です。Apple辞書はシステム内蔵の辞書を使い、見つからない場合はMojiに戻ります。",   "ko": "단어를 선택해 찾을 때 사용하는 사전입니다. Moji 사전은 일본어 검색에 적합하고, Apple 사전은 시스템 내장 사전을 사용하며 정의를 찾지 못하면 Moji로 돌아갑니다."},
 "重做错题": {  "zhHant": "重做錯題",   "en": "Redo Mistakes",   "ja": "間違いをやり直す",   "ko": "오답 다시 풀기"},
 "重新作答": {  "zhHant": "重新作答",   "en": "Redo",   "ja": "もう一度解く",   "ko": "다시 풀기"},
 "重试": {  "zhHant": "重試",   "en": "Retry",   "ja": "再試行",   "ko": "다시 시도"},
 "错题": {  "zhHant": "錯題",   "en": "Mistakes",   "ja": "間違えた問題",   "ko": "오답"},
 "错题详情": {  "zhHant": "錯題詳情",   "en": "Mistake Detail",   "ja": "間違いの詳細",   "ko": "오답 상세"},
 "问AI": {  "zhHant": "問AI",   "en": "Ask AI",   "ja": "AIに質問",   "ko": "AI에게 묻기"},
 "题号跳转": {  "zhHant": "題號跳轉",   "en": "Jump to Question",   "ja": "問題へジャンプ",   "ko": "문제로 이동"},
 "题库": {  "zhHant": "題庫",   "en": "Question Bank",   "ja": "問題バンク",   "ko": "문제은행"},
 "题库同步": {  "zhHant": "題庫同步",   "en": "Question Bank Sync",   "ja": "問題バンク同期",   "ko": "문제은행 동기화"},
 "题库暂无题目，请稍后再试。": {  "zhHant": "題庫暫無題目，請稍後再試。",   "en": "No questions in the bank yet. Please try again later.",   "ja": "問題バンクにまだ問題がありません。しばらくしてからお試しください。",   "ko": "문제은행에 아직 문제가 없습니다. 나중에 다시 시도하세요."},
 "高亮": {  "zhHant": "高亮",   "en": "Highlight",   "ja": "ハイライト",   "ko": "강조"}
};

var LANGUAGES = [
  { code: 'system', name: '跟随系统' },
  { code: 'zhHans', name: '简体中文' },
  { code: 'zhHant', name: '繁體中文' },
  { code: 'en', name: 'English' },
  { code: 'ja', name: '日本語' },
  { code: 'ko', name: '한국어' }
];

var WEEKDAY_NAMES = {
  zhHans: ['周日', '周一', '周二', '周三', '周四', '周五', '周六'],
  zhHant: ['週日', '週一', '週二', '週三', '週四', '週五', '週六'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  ja: ['日', '月', '火', '水', '木', '金', '土'],
  ko: ['일', '월', '화', '수', '목', '금', '토']
};

function getLanguage() {
  return store.getLanguage();
}

function setLanguage(code) {
  store.setLanguage(code);
}

// 实际生效的语言：存的不是 'system' 就返回它；
// 是 'system' 时按系统语言判定。
function currentLanguage() {
  var code = store.getLanguage();
  if (code && code !== 'system') {
    return code;
  }
  var lang = '';
  try {
    lang = wx.getSystemInfoSync().language || '';
  } catch (e) {
    lang = '';
  }
  if (/^zh-(Hant|TW|HK|MO)/i.test(lang)) {
    return 'zhHant';
  }
  if (/^en/i.test(lang)) {
    return 'en';
  }
  if (/^ja/i.test(lang)) {
    return 'ja';
  }
  if (/^ko/i.test(lang)) {
    return 'ko';
  }
  return 'zhHans';
}

function t(key) {
  var lang = currentLanguage();
  var entry = STRINGS[key];
  if (entry && entry[lang]) {
    return entry[lang];
  }
  // 查不到返回 key 本身：中文 key 本身就是简体中文；语义 key 都有显式 zhHans 值，不会走到这里。
  return key;
}

// 把翻译里的 %d / %s / %@ 按顺序替换为 args。
// 注：i18n-core.json 里不少 key 用的是 %@（如 ai.error.http、askai.error、
// home.noNewToday），所以 %@ 也要替换，否则会原样显示出来。
function tf(key) {
  var args = Array.prototype.slice.call(arguments, 1);
  var text = t(key);
  var i = 0;
  return text.replace(/%[ds@]/g, function (m) {
    if (i >= args.length) {
      return m;
    }
    var v = args[i++];
    return v === undefined || v === null ? '' : String(v);
  });
}

function weekdayNames() {
  return WEEKDAY_NAMES[currentLanguage()] || WEEKDAY_NAMES.zhHans;
}

module.exports = {
  t: t,
  tf: tf,
  getLanguage: getLanguage,
  setLanguage: setLanguage,
  currentLanguage: currentLanguage,
  LANGUAGES: LANGUAGES,
  weekdayNames: weekdayNames
};
