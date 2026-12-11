// pages/index/index.js — 今日（tab 页）
// onShow：ensureBank → 取今天 10 道题 → 统计已答/连续天数/累计天数/总正确率/按组正确率

var bank = require('../../utils/bank.js');
var store = require('../../utils/store.js');
var date = require('../../utils/date.js');
var i18n = require('../../utils/i18n.js');

var GROUPS = ['A', 'B', 'C', 'D', 'E', 'F'];

// 把毫秒时间戳转成本地 YYYY-MM-DD（用于按答题日期数天数）
// 注意：不能用答案记录的 setDate（真题的 setDate 是考试日期，如 2010-07-04），
// 必须用 answeredDate 才是实际作答那天。
function _dateStrOfTimestamp(ts) {
  var d = new Date(ts);
  var m = d.getMonth() + 1;
  var day = d.getDate();
  return d.getFullYear() + '-' + (m < 10 ? '0' + m : '' + m) + '-' + (day < 10 ? '0' + day : '' + day);
}

Page({
  data: {
    // 文案（onShow 里用 i18n 刷新，语言切换后切页回来即生效）
    txt: {},
    // 今天
    setDate: '',
    dateLabel: '',
    weekdayLabel: '',
    groupLabel: '',
    total: 0,
    answered: 0,
    todayCountText: '',
    answeredText: '',
    hasToday: false,
    noNewTip: '',
    // 统计
    streak: 0,
    totalDays: 0,
    totalAccuracy: null, // null = 还没有任何答题记录
    groupStats: [], // [{group, name, count, pct|null}]
    // 题库脚注
    bankFootnote: '',
    loading: true
  },

  onShow: function () {
    var self = this;
    self._refreshTexts();
    self.setData({ loading: true });
    getApp().ensureBank().then(function (b) {
      self._render(b);
    }).catch(function () {
      self._render(null);
    });
  },

  // 刷新全部文案（不依赖题库的部分）
  _refreshTexts: function () {
    this.setData({
      txt: {
        today: i18n.t('今日'),
        start: i18n.t('开始练习'),
        continue: i18n.t('继续练习'),
        viewResults: i18n.t('查看结果与错题'),
        reviewMistakes: i18n.t('去复习错题'),
        streakLabel: i18n.t('连续练习（天）'),
        totalDaysLabel: i18n.t('累计练习（天）'),
        accuracyLabel: i18n.t('总正确率'),
        noPractice: i18n.t('未练'),
        emptyBank: i18n.t('题库暂无题目，请稍后再试。')
      }
    });
  },

  _render: function (b) {
    var self = this;
    var today = date.todayStr();
    var questions = b ? bank.todaySet(b, today) : [];
    var answers = store.getAnswers();

    // --- 今天这套：组名去重拼接，如 A+B ---
    var groupSet = {};
    questions.forEach(function (q) {
      if (q && q.group) groupSet[q.group] = true;
    });
    var groupLabel = Object.keys(groupSet).sort().join('+');

    // --- 已答 X/10（只数今天这套里的题）---
    var answered = 0;
    questions.forEach(function (q) {
      if (answers[q.id]) answered++;
    });
    var todayCountText = i18n.tf('today.count', questions.length);
    var answeredText = i18n.tf('answered.count', answered, questions.length);

    // --- 没有新题时的提示：题库更新到的最新 setDate ---
    var noNewTip = '';
    var hasToday = questions.length > 0;
    if (!hasToday && b && b.sets) {
      var dates = Object.keys(b.sets).sort();
      var latest = dates.length ? dates[dates.length - 1] : '';
      noNewTip = latest
        ? i18n.tf('home.noNewToday', latest)
        : i18n.t('题库暂无题目，请稍后再试。');
    } else if (!hasToday) {
      noNewTip = i18n.t('题库暂无题目，请稍后再试。');
    }

    // --- 统计：有答题记录的天数集合（按 answeredDate 的本地日期）---
    var daySet = {};
    var totalCorrect = 0;
    var totalAnswered = 0;
    var groupStatMap = {};
    GROUPS.forEach(function (g) {
      groupStatMap[g] = { group: g, name: i18n.t('category.' + g), count: 0, correct: 0 };
    });
    Object.keys(answers).forEach(function (id) {
      var rec = answers[id];
      if (!rec) return;
      if (rec.answeredDate) daySet[_dateStrOfTimestamp(rec.answeredDate)] = true;
      totalAnswered++;
      if (rec.isCorrect) totalCorrect++;
      // 按组正确率：只统计 bank.byID 里找得到的题（每日题库）
      var q = b && b.byID ? b.byID[id] : null;
      if (q && q.group && groupStatMap[q.group]) {
        groupStatMap[q.group].count++;
        if (rec.isCorrect) groupStatMap[q.group].correct++;
      }
    });

    // 连续天数：从今天（今天还没练则从昨天）往回数有答题记录的天数
    var streak = 0;
    var cursor = daySet[today] ? today : date.addDays(today, -1);
    while (daySet[cursor]) {
      streak++;
      cursor = date.addDays(cursor, -1);
    }

    var groupStats = GROUPS.map(function (g) {
      var s = groupStatMap[g];
      return {
        group: s.group,
        name: s.name,
        count: s.count,
        // 有记录才显示百分比，否则显示「未练」
        pct: s.count > 0 ? Math.round(s.correct / s.count * 100) : null,
        label: s.count > 0 ? i18n.tf('home.categoryAccuracy', Math.round(s.correct / s.count * 100), s.count) : i18n.t('未练')
      };
    });

    // --- 题库脚注：共 X 套 · Y 题 · 来源（题库为空时不显示）---
    var bankFootnote = '';
    if (b && b.sets && b.byID && b.source !== 'empty') {
      var setCount = Object.keys(b.sets).length;
      var qCount = Object.keys(b.byID).length;
      var sourceKey = b.source === 'remote' ? 'source.remote'
        : b.source === 'cached' ? 'source.cached'
        : 'source.bundled';
      bankFootnote = i18n.tf('home.bankFootnote', setCount, qCount, i18n.t(sourceKey));
    }

    self.setData({
      setDate: today,
      dateLabel: date.formatFull(today),
      weekdayLabel: i18n.weekdayNames()[date.weekdayIndex(today)],
      groupLabel: groupLabel,
      total: questions.length,
      answered: answered,
      todayCountText: todayCountText,
      answeredText: answeredText,
      hasToday: hasToday,
      noNewTip: noNewTip,
      streak: streak,
      totalDays: Object.keys(daySet).length,
      totalAccuracy: totalAnswered > 0 ? Math.round(totalCorrect / totalAnswered * 100) : null,
      groupStats: groupStats,
      bankFootnote: bankFootnote,
      loading: false
    });
  },

  // 开始 / 继续练习
  onStartPractice: function () {
    wx.navigateTo({
      url: '/pages/practice/practice?type=daily&date=' + encodeURIComponent(this.data.setDate)
    });
  },

  // 查看结果与错题 → 错题 tab
  onViewResults: function () {
    wx.switchTab({ url: '/pages/mistakes/mistakes' });
  },

  // 去复习错题 → 错题 tab
  onReviewMistakes: function () {
    wx.switchTab({ url: '/pages/mistakes/mistakes' });
  }
});
