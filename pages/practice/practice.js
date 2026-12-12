// pages/practice/practice.js — 练习（非 tab 页）
// 三种模式：type=daily&date=（每日练习）、type=paper&date=（真题整卷）、
// type=single&questionID=（单题，用于错题/以往错题点开）。
// 答题后立即判对错 + 展开解析；结果态在同一页内切换显示。

var bank = require('../../utils/bank.js');
var store = require('../../utils/store.js');
var i18n = require('../../utils/i18n.js');
var cloud = require('../../utils/cloud.js');

// 单题难度：优先 question.difficulty；缺失按 group 兜底 A/E=1.5、C/D=1.2、其余 1.0
function difficultyOf(q) {
  if (q && typeof q.difficulty === 'number' && q.difficulty > 0) return q.difficulty;
  var g = q && q.group;
  if (g === 'A' || g === 'E') return 1.5;
  if (g === 'C' || g === 'D') return 1.2;
  return 1.0;
}

// 从 explanation 里取第一个直引号 "..."（或中文引号“...”）包住的句子，至少 4 字；
// 取不到返回 ''（调用方不标高亮）。
function extractKeyQuote(explanation) {
  if (!explanation) return '';
  var m = explanation.match(/"([^"]{4,})"/) || explanation.match(/“([^”]{4,})”/);
  return m ? m[1] : '';
}

// 把 text 按 keyText 切成三段（前 / 关键句 / 后），中间一段 highlight=true。
// keyText 为空、太短（<4 字）或 text 里找不到时，返回整段 highlight=false。
// 供 WXML 用 wx:for 渲染，中间一段加淡蓝底 class。
function splitKeyHighlight(text, keyText) {
  text = text || '';
  if (!keyText || keyText.length < 4) {
    return [{ text: text, highlight: false }];
  }
  var idx = text.indexOf(keyText);
  if (idx === -1) {
    return [{ text: text, highlight: false }];
  }
  var segs = [];
  if (idx > 0) segs.push({ text: text.slice(0, idx), highlight: false });
  segs.push({ text: keyText, highlight: true });
  var rest = text.slice(idx + keyText.length);
  if (rest) segs.push({ text: rest, highlight: false });
  return segs;
}

Page({
  data: {
    // 文案（onShow 里刷新）
    txt: {},
    // 模式
    type: 'daily', // daily | paper | single
    setDate: '',
    questionID: '',
    // 题目与状态
    questions: [],
    currentIndex: 0,
    // qStates[i] = { selectedIndex: null|number, isCorrect: null|bool }
    qStates: [],
    // 当前题的渲染数据（_renderCurrent 生成）
    cur: null,
    // 宫格
    showGrid: false,
    gridItems: [],
    // 结果态
    showResult: false,
    result: null,
    // 状态
    loading: true,
    empty: false,
    isPaper: false // 真题模式：explanation 为空时显示“暂无解析”，不编造
  },

  onLoad: function (options) {
    var self = this;
    options = options || {};
    var type = options.type || 'daily';
    if (type !== 'daily' && type !== 'paper' && type !== 'single') type = 'daily';
    self.setData({
      type: type,
      setDate: options.date ? decodeURIComponent(options.date) : '',
      questionID: options.questionID ? decodeURIComponent(options.questionID) : '',
      isPaper: type === 'paper'
    });
    self._refreshTexts();
    self._loadQuestions();
  },

  onShow: function () {
    // 语言切换后切页回来即刷新文案；同时重算当前题的 i18n 派生文案
    this._refreshTexts();
    if (this.data.questions.length) {
      this._renderCurrent();
      this._buildGridItems();
      if (this.data.showResult) this._computeResult();
    }
  },

  // ---- 文案 ----
  _refreshTexts: function () {
    this.setData({
      txt: {
        prev: i18n.t('上一题'),
        next: i18n.t('下一题'),
        jump: i18n.t('题号跳转'),
        seeResult: i18n.t('看结果'),
        close: i18n.t('关闭'),
        redoSingle: i18n.t('重新作答'),
        redoMistakes: i18n.t('重做错题'),
        backToday: i18n.t('回到今日页'),
        backPapers: i18n.t('回到真题'),
        explanation: i18n.t('解析'),
        noExplanation: i18n.t('暂无解析'),
        unanswered: i18n.t('未作答'),
        resultNote: i18n.t('按 JLPT 换算思路估算：难题分值高、易题分值低，\n仅供参考，不是官方分数。'),
        perfect: i18n.t('全对，漂亮。'),
        emptyBank: i18n.t('题库暂无题目，请稍后再试。')
      }
    });
  },

  // ---- 取题目 ----
  _loadQuestions: function () {
    var self = this;
    var type = self.data.type;

    if (type === 'daily') {
      getApp().ensureBank().then(function (b) {
        self._setQuestions(bank.todaySet(b, self.data.setDate));
      });
    } else if (type === 'paper') {
      var app = getApp();
      var load = app.globalData.papers
        ? Promise.resolve(app.globalData.papers)
        : bank.loadPapers();
      load.then(function (p) {
        app.globalData.papers = p;
        self._setQuestions(bank.getPaperSession(p, self.data.setDate));
      });
    } else {
      // single：先在每日题库找，找不到再到真题找
      getApp().ensureBank().then(function (b) {
        var q = bank.getQuestionByID(b, self.data.questionID);
        if (q) {
          self._setQuestions([q]);
        } else {
          bank.loadPapers().then(function (p) {
            getApp().globalData.papers = p;
            var pq = p.byID ? p.byID[self.data.questionID] : null;
            self._setQuestions(pq ? [pq] : []);
          });
        }
      });
    }
  },

  _setQuestions: function (questions) {
    questions = (questions || []).slice();
    // 题目按 id 排序（bank 内部已排过序，这里再排一次保底）
    questions.sort(function (a, b) {
      return a.id < b.id ? -1 : (a.id > b.id ? 1 : 0);
    });
    // 用 store 里已有的答案初始化每题的已选状态
    var answers = store.getAnswers();
    var qStates = questions.map(function (q) {
      var rec = answers[q.id];
      if (rec && typeof rec.selectedIndex === 'number') {
        return { selectedIndex: rec.selectedIndex, isCorrect: rec.isCorrect };
      }
      return { selectedIndex: null, isCorrect: null };
    });
    this.setData({
      questions: questions,
      qStates: qStates,
      currentIndex: 0,
      loading: false,
      empty: questions.length === 0
    });
    if (questions.length) {
      this._renderCurrent();
      this._buildGridItems();
    }
  },

  // ---- 当前题渲染 ----
  _renderCurrent: function () {
    var questions = this.data.questions;
    var idx = this.data.currentIndex;
    if (!questions.length || idx < 0 || idx >= questions.length) return;
    var q = questions[idx];
    var st = this.data.qStates[idx] || { selectedIndex: null, isCorrect: null };
    var answered = st.selectedIndex !== null && st.selectedIndex !== undefined;

    // 关键句高亮：只在已作答、显示解析时标
    var keyText = answered ? extractKeyQuote(q.explanation) : '';
    var passageSegs = splitKeyHighlight(q.passage || '', keyText);
    // 题干显示：stem 内嵌了 passage（E 组 stem = 问题 + 文章，F 组 stem 含通知原文），
    // passage 已单独成卡，题干卡只显示问题，避免长文本重复出现两次。
    var stemText = q.stem || '';
    if (q.passage) {
      if (q.question) {
        stemText = q.question;
      } else if (stemText.indexOf(q.passage) !== -1) {
        stemText = stemText.replace(q.passage, '').trim();
      }
    }
    var stemSegs = splitKeyHighlight(stemText, keyText);

    // 选项样式：对的绿（✓）、错的红（✗，同时标出正确选项），未选的变淡
    var options = (q.options || []).map(function (opt, i) {
      var cls = '';
      var mark = ['A', 'B', 'C', 'D'][i];
      if (answered) {
        if (i === q.correctIndex) {
          cls = 'opt-correct';
          mark = '✓';
        } else if (i === st.selectedIndex) {
          cls = 'opt-wrong';
          mark = '✗';
        } else {
          cls = 'opt-dim';
        }
      }
      return { text: opt, cls: cls, mark: mark };
    });

    var feedback = '';
    if (answered) {
      feedback = st.isCorrect
        ? i18n.t('○ 答对了')
        : i18n.tf('question.wrongFeedback', q.correctIndex + 1);
    }

    this.setData({
      cur: {
        index: idx,
        total: questions.length,
        progressPct: questions.length > 0 ? Math.round((idx + 1) / questions.length * 100) : 0,
        numberText: i18n.tf('question.number', idx + 1),
        id: q.id,
        group: q.group,
        groupName: q.groupName || '',
        categoryName: q.group ? i18n.t('category.' + q.group) : i18n.t('category.unknown'),
        hasPassage: !!q.passage,
        passageSegs: passageSegs,
        hasStem: !!stemText,
        stemSegs: stemSegs,
        options: options,
        answered: answered,
        selectedIndex: st.selectedIndex,
        isCorrect: st.isCorrect,
        feedback: feedback,
        // 真题 explanation 为空时显示“暂无解析”，不要编造
        explanation: q.explanation ? q.explanation : this.data.txt.noExplanation
      }
    });
  },

  _buildGridItems: function () {
    var self = this;
    var items = this.data.questions.map(function (q, i) {
      var st = self.data.qStates[i] || {};
      var cls = 'grid-unanswered';
      if (st.selectedIndex !== null && st.selectedIndex !== undefined) {
        cls = st.isCorrect ? 'grid-correct' : 'grid-wrong';
      }
      return { index: i, num: i + 1, cls: cls, current: i === self.data.currentIndex };
    });
    this.setData({ gridItems: items });
  },

  // ---- 答题 ----
  onSelectOption: function (e) {
    var idx = e.currentTarget.dataset.idx;
    var cur = this.data.cur;
    if (!cur || cur.answered) return; // 已答过不允许改选（单题模式用「重新作答」）
    var q = this.data.questions[this.data.currentIndex];
    var record = store.saveAnswer(q, idx);
    var qStates = this.data.qStates.slice();
    qStates[this.data.currentIndex] = {
      selectedIndex: idx,
      isCorrect: record.isCorrect
    };
    this.setData({ qStates: qStates });
    this._renderCurrent();
    this._buildGridItems();
    getApp().updateMistakeBadge();
    // 已登录时把这条答题记录同步上云（防抖 3 秒）
    cloud.schedulePush();
  },

  // ---- 导航 ----
  onPrev: function () {
    if (this.data.currentIndex <= 0) return;
    this.setData({ currentIndex: this.data.currentIndex - 1, showGrid: false });
    this._renderCurrent();
    this._buildGridItems();
  },

  onNext: function () {
    if (this.data.currentIndex >= this.data.questions.length - 1) return;
    this.setData({ currentIndex: this.data.currentIndex + 1, showGrid: false });
    this._renderCurrent();
    this._buildGridItems();
  },

  onToggleGrid: function () {
    this.setData({ showGrid: !this.data.showGrid });
  },

  onJumpTo: function (e) {
    var idx = e.currentTarget.dataset.index;
    if (typeof idx !== 'number' || idx < 0 || idx >= this.data.questions.length) return;
    this.setData({ currentIndex: idx, showGrid: false });
    this._renderCurrent();
    this._buildGridItems();
  },

  // ---- 结果态（同一页内切换） ----
  onShowResults: function () {
    this._computeResult();
    this.setData({ showResult: true, showGrid: false });
    var title = this.data.type === 'paper' ? i18n.t('真题结果') : i18n.t('练习结果');
    wx.setNavigationBarTitle({ title: title });
  },

  _computeResult: function () {
    var questions = this.data.questions;
    var qStates = this.data.qStates;
    var correct = 0;
    var totalW = 0;
    var correctW = 0;
    var wrongList = [];
    questions.forEach(function (q, i) {
      var w = difficultyOf(q);
      totalW += w;
      var st = qStates[i] || {};
      if (st.selectedIndex !== null && st.selectedIndex !== undefined && st.isCorrect) {
        correct++;
        correctW += w;
      } else if (st.selectedIndex !== null && st.selectedIndex !== undefined && !st.isCorrect) {
        wrongList.push({
          index: i,
          num: i + 1,
          shortStem: (q.stem || '').slice(0, 30)
        });
      }
    });
    var total = questions.length;
    var pct = total > 0 ? Math.round(correct / total * 100) : 0;
    var score = totalW > 0 ? Math.round(correctW / totalW * 100) : 0;
    this.setData({
      result: {
        correct: correct,
        total: total,
        correctText: i18n.tf('results.correctCount', correct, total, pct),
        scoreText: i18n.tf('results.score', score),
        perfect: total > 0 && correct === total,
        wrongList: wrongList,
        wrongTitle: i18n.tf('results.reviewTitle', wrongList.length)
      }
    });
  },

  // 结果页点某道错题：回到该题继续看解析/重做
  onReviewJump: function (e) {
    var idx = e.currentTarget.dataset.index;
    if (typeof idx !== 'number') return;
    this.setData({ showResult: false, currentIndex: idx });
    wx.setNavigationBarTitle({ title: '练习' }); // 恢复默认标题（与 practice.json 一致）
    this._renderCurrent();
    this._buildGridItems();
  },

  // 单题模式：重新作答（只清本地已选状态，不删 store 里的答案；重新选后 saveAnswer 会覆盖）
  onRedoSingle: function () {
    if (this.data.type !== 'single') return;
    var qStates = this.data.qStates.slice();
    qStates[this.data.currentIndex] = { selectedIndex: null, isCorrect: null };
    this.setData({ qStates: qStates, showResult: false });
    this._renderCurrent();
    this._buildGridItems();
  },

  // 重做错题 → 错题 tab
  onRedoMistakes: function () {
    wx.switchTab({ url: '/pages/mistakes/mistakes' });
  },

  // 回到今日页 / 回到真题 / 单题返回
  onBack: function () {
    var type = this.data.type;
    if (type === 'daily') {
      wx.switchTab({ url: '/pages/index/index' });
    } else if (type === 'paper') {
      wx.switchTab({ url: '/pages/papers/papers' });
    } else {
      wx.navigateBack({
        fail: function () {
          wx.switchTab({ url: '/pages/index/index' });
        }
      });
    }
  }
});

// 供复用/单测：关键句切分与引用提取
module.exports = {
  splitKeyHighlight: splitKeyHighlight,
  extractKeyQuote: extractKeyQuote,
  difficultyOf: difficultyOf
};
