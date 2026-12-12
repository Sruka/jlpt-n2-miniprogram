// utils/i18n.js
// 多语言：字典内嵌（135 个 key，见 i18n-core.json；中文 key 本身就是 zhHans，语义 key（如 archived.count）带显式 zhHans 值）。
// t() 每次调用重新判定当前语言，改语言后页面 onShow 重新取文案即生效。
var store = require('./store.js');

var STRINGS = {
 "GitHub 远程同步": {  "zhHant": "GitHub 遠端同步",   "en": "Synced from GitHub",   "ja": "GitHubから同期",   "ko": "GitHub에서 동기화"},
 "answered.count": {  "zhHans": "已答 %d / %d 题",   "zhHant": "已答 %d / %d 題",   "en": "Answered %d / %d",   "ja": "%d / %d問 回答済み",   "ko": "%d / %d문제 답변 완료"},
 "archived.count": {  "zhHans": "%d 道",   "zhHant": "%d 道",   "en": "%d",   "ja": "%d問",   "ko": "%d개"},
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
 "papers.footer": {  "zhHans": "共 %d 套 · %d 题\n答案为非官方参考答案，仅供参考；真题暂无逐题解析。",   "zhHant": "共 %d 套 · %d 題\n答案為非官方參考答案，僅供參考；真題暫無逐題解析。",   "en": "%d sets · %d questions\nAnswers are unofficial references for guidance only; past papers have no per-question explanations.",   "ja": "%dセット・%d問\n解答は非公式の参考解答です。過去問には問題ごとの解説はありません。",   "ko": "%d세트 · %d문제\n답은 비공식 참고 답안이며 참고용입니다. 기출문제에는 문제별 해설이 없습니다."},
 "papers.totalQuestions": {  "zhHans": "%d 题",   "zhHant": "%d 題",   "en": "%d questions",   "ja": "%d問",   "ko": "%d문제"},
 "papers.bundledOnlyHint": {  "zhHans": "当前为内置的最近 5 场真题，联网点「同步」可获取全部 30 场。",   "zhHant": "目前為內建的最近 5 場真題，連網點「同步」可取得全部 30 場。",   "en": "Showing the 5 most recent bundled past papers. Tap Sync while online to get all 30 sets.",   "ja": "内蔵の直近5セットを表示しています。オンラインで「同期」をタップすると全30セットを取得できます。",   "ko": "내장된 최근 5세트를 표시 중입니다. 온라인에서 '동기화'를 누르면 전체 30세트를 받을 수 있습니다."},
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
 "今日": {  "zhHant": "今日",   "en": "Today",   "ja": "今日",   "ko": "오늘"},
 "以往错题": {  "zhHant": "以往錯題",   "en": "Archived Mistakes",   "ja": "過去の間違い",   "ko": "이전 오답"},
 "做了一部分": {  "zhHant": "做了一部分",   "en": "Partially done",   "ja": "一部完了",   "ko": "일부 완료"},
 "做完了": {  "zhHant": "做完了",   "en": "Completed",   "ja": "完了",   "ko": "완료"},
 "全对，漂亮。": {  "zhHant": "全對，漂亮。",   "en": "Perfect! Well done.",   "ja": "全問正解、素晴らしい！",   "ko": "전부 정답! 잘했어요."},
 "关于": {  "zhHant": "關於",   "en": "About",   "ja": "このアプリについて",   "ko": "정보"},
 "关闭": {  "zhHant": "關閉",   "en": "Close",   "ja": "閉じる",   "ko": "닫기"},
 "划线": {  "zhHant": "劃線",   "en": "Underline",   "ja": "下線",   "ko": "밑줄"},
 "去复习错题": {  "zhHant": "去複習錯題",   "en": "Review Mistakes",   "ja": "間違いを復習する",   "ko": "오답 복습하기"},
 "取消标记": {  "zhHant": "取消標記",   "en": "Remove Mark",   "ja": "マークを外す",   "ko": "표시 제거"},
 "同步": {  "zhHant": "同步",   "en": "Sync",   "ja": "同期",   "ko": "동기화"},
 "回到今日页": {  "zhHant": "回到今日頁",   "en": "Back to Today",   "ja": "今日へ戻る",   "ko": "오늘로 돌아가기"},
 "回到本月": {  "zhHant": "回到本月",   "en": "Back to This Month",   "ja": "今月に戻る",   "ko": "이번 달로 돌아가기"},
 "回到真题": {  "zhHant": "回到真題",   "en": "Back to Past Papers",   "ja": "過去問へ戻る",   "ko": "기출문제로 돌아가기"},
 "国内网络有时无法直接访问 GitHub，可以稍后再试或换个网络。题库仍用上次更新的版本。": {  "zhHant": "中國大陸網路有時無法直接存取 GitHub，可以稍後再試或換個網路。題庫仍用上次更新的版本。",   "en": "Networks in mainland China sometimes cannot reach GitHub directly. Try again later or switch networks. The question bank will keep using the last updated version.",   "ja": "中国本土のネットワークではGitHubに直接接続できないことがあります。しばらく待つか、別のネットワークをお試しください。問題バンクは前回更新されたバージョンを使い続けます。",   "ko": "중국 본토 네트워크에서는 GitHub에 직접 연결되지 않는 경우가 있습니다. 나중에 다시 시도하거나 네트워크를 바꾸세요. 문제은행은 마지막으로 업데이트된 버전을 계속 사용합니다."},
 "在错题详情里点「移出错题」，那道题会移到这里来。": {  "zhHant": "在錯題詳情裡點「移出錯題」，那道題會移到這裡來。",   "en": "Tap “Remove from Mistakes” in a mistake's detail view, and it will move here.",   "ja": "間違いの詳細で「間違いから外す」をタップすると、その問題がここに移動します。",   "ko": "오답 상세에서 「오답에서 제외」를 탭하면 해당 문제가 여기로 이동합니다."},
 "备份": {  "zhHant": "備份",   "en": "Backup",   "ja": "バックアップ",   "ko": "백업"},
 "备份失败。": {  "zhHant": "備份失敗。",   "en": "Backup failed.",   "ja": "バックアップに失敗しました。",   "ko": "백업에 실패했습니다."},
 "好": {  "zhHant": "好",   "en": "OK",   "ja": "OK",   "ko": "확인"},
 "导入备份": {  "zhHant": "匯入備份",   "en": "Import Backup",   "ja": "バックアップを読み込む",   "ko": "백업 가져오기"},
 "导出备份": {  "zhHant": "匯出備份",   "en": "Export Backup",   "ja": "バックアップを書き出す",   "ko": "백업 내보내기"},
 "已临时用内存模式运行：做题记录与标记不会保存。重装 App 后，可在今日页右上角菜单里导入备份恢复。": {  "zhHant": "已臨時用記憶體模式運行：做題記錄與標記不會保存。重裝 App 後，可在今日頁右上角選單裡匯入備份恢復。",   "en": "Running temporarily in memory mode: your answers and marks will not be saved. After reinstalling the app, you can restore them by importing a backup from the menu at the top right of the Today page.",   "ja": "一時的にメモリモードで実行中です：解答記録とマークは保存されません。アプリを再インストールした後、今日ページ右上のメニューからバックアップを読み込んで復元できます。",   "ko": "임시로 메모리 모드로 실행 중입니다. 문제 풀이 기록과 표시가 저장되지 않습니다. 앱을 다시 설치한 후 오늘 페이지 오른쪽 위 메뉴에서 백업을 가져와 복원할 수 있습니다."},
 "已完成": {  "zhHant": "已完成",   "en": "Completed",   "ja": "完了",   "ko": "완료"},
 "开始练习": {  "zhHant": "開始練習",   "en": "Start Practice",   "ja": "練習を始める",   "ko": "연습 시작"},
 "总正确率": {  "zhHant": "總正確率",   "en": "Overall Accuracy",   "ja": "全体正答率",   "ko": "전체 정답률"},
 "我的": {  "zhHant": "我的",   "en": "Profile",   "ja": "マイページ",   "ko": "마이페이지"},
 "按 JLPT 换算思路估算：难题分值高、易题分值低，\n仅供参考，不是官方分数。": {  "zhHant": "按 JLPT 換算思路估算：難題分值高、易題分值低，\n僅供參考，不是官方分數。",   "en": "Estimated using JLPT scoring logic: harder questions are worth more. For reference only — not an official score.",   "ja": "JLPTの換算方法に基づく推定：難しい問題ほど配点が高くなります。参考用であり、公式スコアではありません。",   "ko": "JLPT 환산 방식으로 추정한 점수입니다. 어려운 문제일수록 배점이 높습니다. 참고용이며 공식 점수가 아닙니다."},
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
 "本机数据库打不开": {  "zhHant": "本機資料庫打不開",   "en": "Local Database Unavailable",   "ja": "ローカルデータベースを開けません",   "ko": "로컬 데이터베이스를 열 수 없습니다"},
 "来源": {  "zhHant": "來源",   "en": "Source",   "ja": "ソース",   "ko": "출처"},
 "查看结果与错题": {  "zhHant": "查看結果與錯題",   "en": "View Results & Mistakes",   "ja": "結果と間違いを見る",   "ko": "결과 및 오답 보기"},
 "每日题库": {  "zhHant": "每日題庫",   "en": "Daily Bank",   "ja": "デイリー問題集",   "ko": "일일 문제은행"},
 "没有题": {  "zhHant": "沒有題",   "en": "No questions",   "ja": "問題なし",   "ko": "문제 없음"},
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
 "语言": {  "zhHant": "語言",   "en": "Language",   "ja": "言語",   "ko": "언어"},
 "账号": {  "zhHant": "帳號",   "en": "Account",   "ja": "アカウント",   "ko": "계정"},
 "跳到下一道未答题": {  "zhHant": "跳到下一道未答題",   "en": "Next Unanswered Question",   "ja": "次の未回答の問題へ",   "ko": "다음 미답변 문제로"},
 "还没有真题": {  "zhHant": "還沒有真題",   "en": "No Past Papers Yet",   "ja": "過去問はまだありません",   "ko": "기출문제가 아직 없습니다"},
 "连续练习（天）": {  "zhHant": "連續練習（天）",   "en": "Day Streak",   "ja": "連続学習日数",   "ko": "연속 학습일"},
 "重做错题": {  "zhHant": "重做錯題",   "en": "Redo Mistakes",   "ja": "間違いをやり直す",   "ko": "오답 다시 풀기"},
 "重新作答": {  "zhHant": "重新作答",   "en": "Redo",   "ja": "もう一度解く",   "ko": "다시 풀기"},
 "错题": {  "zhHant": "錯題",   "en": "Mistakes",   "ja": "間違えた問題",   "ko": "오답"},
 "错题详情": {  "zhHant": "錯題詳情",   "en": "Mistake Detail",   "ja": "間違いの詳細",   "ko": "오답 상세"},
 "题号跳转": {  "zhHant": "題號跳轉",   "en": "Jump to Question",   "ja": "問題へジャンプ",   "ko": "문제로 이동"},
 "题库": {  "zhHant": "題庫",   "en": "Question Bank",   "ja": "問題バンク",   "ko": "문제은행"},
 "题库同步": {  "zhHant": "題庫同步",   "en": "Question Bank Sync",   "ja": "問題バンク同期",   "ko": "문제은행 동기화"},
 "题库暂无题目，请稍后再试。": {  "zhHant": "題庫暫無題目，請稍後再試。",   "en": "No questions in the bank yet. Please try again later.",   "ja": "問題バンクにまだ問題がありません。しばらくしてからお試しください。",   "ko": "문제은행에 아직 문제가 없습니다. 나중에 다시 시도하세요."},
 "高亮": {  "zhHant": "高亮",   "en": "Highlight",   "ja": "ハイライト",   "ko": "강조"},
 "cloud.signOut": {  "zhHans": "退出登录",   "zhHant": "退出登入",   "en": "Sign Out",   "ja": "ログアウト",   "ko": "로그아웃"},
 "cloud.signedIn": {  "zhHans": "已登录",   "zhHant": "已登入",   "en": "Signed in",   "ja": "ログイン済み",   "ko": "로그인됨"},
 "cloud.notSignedIn": {  "zhHans": "未登录",   "zhHant": "未登入",   "en": "Not signed in",   "ja": "未ログイン",   "ko": "로그인 안 됨"},
 "cloud.syncTitle": {  "zhHans": "云同步",   "zhHant": "雲端同步",   "en": "Cloud Sync",   "ja": "クラウド同期",   "ko": "클라우드 동기화"},
 "cloud.lastSync": {  "zhHans": "上次同步 %@",   "zhHant": "上次同步 %@",   "en": "Last synced %@",   "ja": "前回同期 %@",   "ko": "마지막 동기화 %@"},
 "cloud.neverSynced": {  "zhHans": "从未同步",   "zhHant": "從未同步",   "en": "Never synced",   "ja": "同期したことがありません",   "ko": "동기화한 적 없음"},
 "cloud.localOnly": {  "zhHans": "未登录，仅保存在本机",   "zhHant": "未登入，僅保存在本機",   "en": "Not signed in — saved on this device only",   "ja": "未ログイン、この端末のみに保存",   "ko": "로그인 안 됨, 이 기기에만 저장"},
 "cloud.syncSuccess": {  "zhHans": "同步成功",   "zhHant": "同步成功",   "en": "Sync successful",   "ja": "同期しました",   "ko": "동기화 성공"},
 "cloud.syncFailed": {  "zhHans": "同步失败，请检查网络后重试",   "zhHant": "同步失敗，請檢查網路後重試",   "en": "Sync failed. Please check your connection and try again.",   "ja": "同期に失敗しました。ネットワークを確認して再試行してください。",   "ko": "동기화에 실패했습니다. 네트워크를 확인하고 다시 시도하세요."},
 "cloud.notEnabled": {  "zhHans": "云开发未开通：请先在开发者工具里创建云环境，并部署 login 云函数",   "zhHant": "雲開發未開通：請先在開發者工具裡建立雲環境，並部署 login 雲函數",   "en": "Cloud development is not enabled. Create a cloud environment in the devtools and deploy the login function first.",   "ja": "クラウド開発が有効になっていません。開発者ツールでクラウド環境を作成し、login 関数をデプロイしてください。",   "ko": "클라우드 개발이 활성화되지 않았습니다. 개발자 도구에서 클라우드 환경을 만들고 login 함수를 배포하세요."},
 "cloud.loginFailed": {  "zhHans": "登录失败，请重试",   "zhHant": "登入失敗，請重試",   "en": "Sign-in failed. Please try again.",   "ja": "ログインに失敗しました。再試行してください。",   "ko": "로그인에 실패했습니다. 다시 시도하세요."},
 "cloud.loginFailedDetail": {  "zhHans": "错误详情：%@\n请确认云函数 login 已用「上传并部署：云端安装依赖」部署后重试。",   "zhHant": "錯誤詳情：%@\n請確認雲函數 login 已用「上傳並部署：雲端安裝依賴」部署後重試。",   "en": "Error details: %@\nMake sure the login cloud function was deployed with 'Upload and deploy: install dependencies in the cloud', then try again.",   "ja": "エラー詳細：%@\nlogin クラウド関数が「アップロードしてデプロイ：クラウドで依存関係をインストール」でデプロイされているか確認して再試行してください。",   "ko": "오류 세부 정보: %@\nlogin 클라우드 함수가 '업로드 및 배포: 클라우드에서 종속성 설치'로 배포되었는지 확인한 뒤 다시 시도하세요."},
 "cloud.syncing": {  "zhHans": "同步中…",   "zhHant": "同步中…",   "en": "Syncing…",   "ja": "同期中…",   "ko": "동기화 중…"},
 "cloud.desc": {  "zhHans": "登录后，做题记录、错题和设置会自动同步到云端，换设备也能接着练。未登录时只保存在本机。",   "zhHant": "登入後，作答記錄、錯題和設定會自動同步到雲端，換裝置也能接著練習。未登入時只儲存在本機。",   "en": "After signing in, your answers, mistakes, and settings sync to the cloud automatically, so you can continue on another device. When signed out, everything stays on this device only.",   "ja": "ログインすると、解答記録、間違い、設定が自動的にクラウドへ同期され、別の端末でも続けられます。未ログイン時はこの端末のみに保存されます。",   "ko": "로그인하면 문제 풀이 기록, 오답, 설정이 자동으로 클라우드에 동기화되어 다른 기기에서도 이어서 학습할 수 있습니다. 로그인하지 않으면 이 기기에만 저장됩니다."},
 "profile.nicknamePlaceholder": {"zhHans": "设置昵称", "zhHant": "設定暱稱", "en": "Set nickname", "ja": "ニックネームを設定", "ko": "닉네임 설정"},
 "profile.profileHint": {"zhHans": "点头像更换头像，点昵称可编辑", "zhHant": "點頭像更換頭像，點暱稱可編輯", "en": "Tap the avatar to change it, or tap the nickname to edit", "ja": "アバターをタップして変更、ニックネームをタップして編集", "ko": "아바타를 눌러 바꾸고 닉네임을 눌러 편집하세요"},
 "profile.profileSaved": {"zhHans": "已保存", "zhHant": "已儲存", "en": "Saved", "ja": "保存しました", "ko": "저장됨"}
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
// 注：i18n-core.json 里不少 key 用的是 %@（如 home.noNewToday、
// profile.syncResult），所以 %@ 也要替换，否则会原样显示出来。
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
