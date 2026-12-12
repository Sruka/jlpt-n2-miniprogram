// pages/papers/papers.js — 真题场次列表（tab 页）
// onShow 确保 papers 已加载，显示 30 场列表；点开跳 practice 整卷；顶部同步按钮拉最新真题。
var store = require('../../utils/store.js');
var bank = require('../../utils/bank.js');
var dateUtil = require('../../utils/date.js');
var i18n = require('../../utils/i18n.js');

Page({
  data: {
    sessions: [],       // [{setDate, name, countText, status, statusText}]
    totalSessions: 0,
    totalQuestions: 0,
    summaryText: '',
    footerText: '',
    emptyTitle: '',
    emptyDesc: '',
    syncText: '',
    syncMsg: '',
    bundledHint: '',
    syncing: false
  },

  onShow: function () {
    // 文案每次 onShow 重新取，改语言后即生效
    this.setData({
      emptyTitle: i18n.t('还没有真题'),
      emptyDesc: i18n.t('真题正在导入，稍后再来看看。'),
      syncText: i18n.t('同步')
    });
    this._refresh();
  },

  // 先调 ensureBank，再取 globalData.papers；为空则调 loadPapers() 加载
  _refresh: function () {
    var self = this;
    var app = getApp();
    app.ensureBank().then(function () {
      var papers = app.globalData.papers;
      if (papers) {
        self._render(papers);
        return;
      }
      return bank.loadPapers().then(function (p) {
        app.globalData.papers = p;
        self._render(p);
      });
    });
  },

  _render: function (papers) {
    var answers = store.getAnswers();
    var sessions = (papers && papers.sessions) || [];
    var totalQ = 0;
    var list = sessions.map(function (s) {
      var answered = 0;
      s.questions.forEach(function (q) {
        if (answers[q.id]) answered++;
      });
      totalQ += s.count;
      var status = answered === 0 ? 'none' : (answered >= s.count ? 'done' : 'partial');
      var statusText = status === 'done'
        ? i18n.t('已完成')
        : (status === 'none' ? i18n.t('未开始') : i18n.tf('history.count', answered, s.count));
      // 场次名：从 setDate 取年月，如 2010年7月
      var d = dateUtil.toDate(s.setDate);
      return {
        setDate: s.setDate,
        name: d.getFullYear() + '年' + (d.getMonth() + 1) + '月',
        countText: i18n.tf('papers.totalQuestions', s.count),
        status: status,
        statusText: statusText
      };
    });
    this.setData({
      // 只有内置 5 场（还没同步到全量 30 场）时提示联网同步
      bundledHint: (papers && papers.bundledOnly) ? i18n.t('papers.bundledOnlyHint') : '',
      sessions: list,
      totalSessions: list.length,
      totalQuestions: totalQ,
      summaryText: i18n.tf('bank.counts', list.length, totalQ),
      footerText: i18n.tf('papers.footer', list.length, totalQ)
    });
  },

  // 点开：practice 页做整卷
  onTapSession: function (e) {
    var setDate = e.currentTarget.dataset.date;
    wx.navigateTo({
      url: '/pages/practice/practice?type=paper&date=' + encodeURIComponent(setDate)
    });
  },

  // 同步：强制拉最新真题；成功显示 sync.updated，失败显示 sync.networkFailed
  // 注意：loadPapers(true) 拉取失败时会用缓存兜底（source='cached'），
  // 强制同步没拿到远程数据即视为同步失败。
  onSync: function () {
    var self = this;
    if (this.data.syncing) return;
    this.setData({ syncing: true, syncMsg: '' });
    bank.loadPapers(true).then(function (p) {
      getApp().globalData.papers = p;
      self.setData({ syncing: false });
      if (p && p.source === 'remote') {
        var totalQ = 0;
        (p.sessions || []).forEach(function (s) {
          totalQ += s.count;
        });
        self.setData({
          syncMsg: i18n.tf('sync.updated', (p.sessions || []).length, totalQ)
        });
        self._render(p);
      } else {
        self.setData({ syncMsg: i18n.t('sync.networkFailed') });
        self._render(p);
      }
    }).catch(function () {
      self.setData({ syncing: false, syncMsg: i18n.t('sync.networkFailed') });
    });
  }
});
