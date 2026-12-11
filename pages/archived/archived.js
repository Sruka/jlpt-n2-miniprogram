// pages/archived/archived.js — 以往错题列表（非 tab 页）
// onShow 读 answers，筛 isCorrect=false 且在 archivedMistakeIDs 里、题库里找得到的题，按答错时间倒序。
// 列表样式与 mistakes 页一致。
var store = require('../../utils/store.js');
var bank = require('../../utils/bank.js');
var dateUtil = require('../../utils/date.js');
var i18n = require('../../utils/i18n.js');
var cloud = require('../../utils/cloud.js');

// 毫秒时间戳 -> YYYY-MM-DD（本地时区），再交给 date.formatMonthDay
function _dateStrFromTs(ts) {
  var d = new Date(ts);
  var m = d.getMonth() + 1;
  var day = d.getDate();
  return d.getFullYear() + '-' + (m < 10 ? '0' + m : '' + m) + '-' + (day < 10 ? '0' + day : '' + day);
}

function _buildItem(q, rec) {
  var stem = q.stem || '';
  return {
    id: q.id,
    group: q.group || '',
    groupName: q.groupName || i18n.t('category.' + (q.group || 'unknown')),
    title: stem.slice(0, 30),
    dateText: dateUtil.formatMonthDay(_dateStrFromTs(rec.answeredDate))
  };
}

Page({
  data: {
    items: [],
    emptyTitle: '',
    emptyDesc: '',
    unarchiveText: '',
    ctaText: ''
  },

  onShow: function () {
    // 文案每次 onShow 重新取，改语言后即生效
    this.setData({
      emptyTitle: i18n.t('暂无以往错题'),
      emptyDesc: i18n.t('在错题详情里点「移出错题」，那道题会移到这里来。'),
      unarchiveText: i18n.t('移回错题'),
      ctaText: i18n.t('去复习错题')
    });
    this._refresh();
  },

  // 保证 bank 已加载，再取 papers（globalData 里没有就拉一次），然后渲染
  _refresh: function () {
    var self = this;
    var app = getApp();
    app.ensureBank().then(function (b) {
      var papers = app.globalData.papers;
      if (papers) {
        self._render(b, papers);
        return;
      }
      return bank.loadPapers().then(function (p) {
        app.globalData.papers = p;
        self._render(b, p);
      });
    });
  },

  _render: function (b, papers) {
    var answers = store.getAnswers();
    var archived = store.getArchivedIDs();
    var rows = [];
    Object.keys(answers).forEach(function (id) {
      var rec = answers[id];
      if (!rec || rec.isCorrect) return;
      if (archived.indexOf(id) === -1) return;
      var q = (b && b.byID && b.byID[id]) || (papers && papers.byID && papers.byID[id]);
      if (!q) return;
      rows.push({ q: q, rec: rec });
    });
    rows.sort(function (a, c) {
      return c.rec.answeredDate - a.rec.answeredDate;
    });
    this.setData({
      items: rows.map(function (r) {
        return _buildItem(r.q, r.rec);
      })
    });
  },

  // 点开：practice 单题模式
  onTapItem: function (e) {
    var id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: '/pages/practice/practice?type=single&questionID=' + encodeURIComponent(id)
    });
  },

  // 移回错题：取消归档，从列表移除，更新 tab 角标（catchtap 阻止冒泡，不触发点开）
  onUnarchive: function (e) {
    var id = e.currentTarget.dataset.id;
    store.unarchiveMistake(id);
    getApp().updateMistakeBadge();
    cloud.schedulePush();
    var items = this.data.items.filter(function (it) {
      return it.id !== id;
    });
    this.setData({ items: items });
  },

  // 空状态 CTA：回错题页复习
  goMistakes: function () {
    wx.switchTab({ url: '/pages/mistakes/mistakes' });
  }
});
