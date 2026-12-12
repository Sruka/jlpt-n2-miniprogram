// pages/profile/profile.js — 我的（tab 页）
// 登录（微信云开发 openid）、云同步状态、以往错题入口、语言、题库同步、关于。
var i18n = require('../../utils/i18n.js');
var store = require('../../utils/store.js');
var bank = require('../../utils/bank.js');
var cloud = require('../../utils/cloud.js');

// 毫秒时间戳 → HH:MM（上次同步时间用）
// 把云开发错误整理成可读详情：errCode + errMsg/message（排查登录失败用）
function _errDetail(err) {
  if (!err) return 'unknown error';
  var parts = [];
  if (err.errCode !== undefined && err.errCode !== null) parts.push('errCode: ' + err.errCode);
  var msg = err.errMsg || err.message || '';
  if (msg) parts.push(msg);
  return parts.length ? parts.join('\n') : String(err);
}

function _fmtTime(ts) {
  var d = new Date(ts);
  var h = d.getHours();
  var m = d.getMinutes();
  return (h < 10 ? '0' + h : '' + h) + ':' + (m < 10 ? '0' + m : '' + m);
}

Page({
  data: {
    // 所有 i18n 文案集中在 txt 里，onShow 时重新取（改语言后立即生效）
    txt: {},
    // 语言 Picker：名字数组 + 当前选中下标
    langNames: [],
    langIndex: 0,
    // 登录态
    loggedIn: false,
    cloudReady: false,
    nickName: '',
    avatarUrl: '',
    avatarText: '?',
    avatarUploading: false,
    // 云同步
    syncing: false,
    syncStatusText: '',
    syncTimeText: '',
    syncMsg: '',
    // 错题 / 题库统计
    archivedCountText: '',
    bankCountsText: '',
    papersCountsText: '',
    // 题库同步状态
    bankSyncing: false,
    bankSyncResultText: ''
  },

  onLoad: function () {
    this.refreshTexts();
    this.refreshBankCounts();
  },

  onShow: function () {
    // 每次切回本页都重新取文案（语言可能在别处被改过）并刷新统计
    this.refreshTexts();
    this.refreshBankCounts();
    this.refreshSyncStatus();
  },

  // 重新读取全部 i18n 文案 + 登录态
  refreshTexts: function () {
    var langCode = store.getLanguage();
    var langIndex = 0;
    for (var i = 0; i < i18n.LANGUAGES.length; i++) {
      if (i18n.LANGUAGES[i].code === langCode) {
        langIndex = i;
        break;
      }
    }
    var userInfo = store.getUserInfo();
    var nickName = userInfo && userInfo.nickName ? userInfo.nickName : '';
    this.setData({
      txt: {
        account: i18n.t('账号'),
        signIn: i18n.t('登录账号'),
        signOut: i18n.t('cloud.signOut'),
        signedIn: i18n.t('cloud.signedIn'),
        localOnly: i18n.t('cloud.localOnly'),
        cloudSyncTitle: i18n.t('cloud.syncTitle'),
        status: i18n.t('状态'),
        cloudDesc: i18n.t('cloud.desc'),
        nicknamePlaceholder: i18n.t('profile.nicknamePlaceholder'),
        profileHint: i18n.t('profile.profileHint'),
        profileSaved: i18n.t('profile.profileSaved'),
        syncing: i18n.t('cloud.syncing'),
        cloudNotEnabled: i18n.t('cloud.notEnabled'),
        archived: i18n.t('以往错题'),
        language: i18n.t('语言'),
        syncTitle: i18n.t('题库同步'),
        dailyBank: i18n.t('每日题库'),
        papers: i18n.t('真题'),
        source: i18n.t('来源'),
        syncNow: i18n.t('立即同步'),
        about: i18n.t('关于'),
        version: i18n.t('版本'),
        bank: i18n.t('题库'),
        githubSync: i18n.t('GitHub 远程同步')
      },
      langNames: i18n.LANGUAGES.map(function (item) { return item.name; }),
      langIndex: langIndex,
      loggedIn: cloud.isLoggedIn(),
      cloudReady: cloud.isCloudAvailable(),
      nickName: nickName,
      avatarUrl: userInfo && userInfo.avatarUrl ? userInfo.avatarUrl : '',
      avatarText: nickName ? nickName.slice(0, 1) : '?',
      archivedCountText: i18n.tf('archived.count', store.getArchivedIDs().length)
    });
  },

  // 云同步状态行：状态 + 上次同步时间
  refreshSyncStatus: function () {
    var st = cloud.getSyncStatus();
    var statusText = st.loggedIn ? i18n.t('cloud.signedIn') : i18n.t('cloud.notSignedIn');
    var timeText = '';
    if (st.loggedIn) {
      timeText = st.lastSyncAt > 0
        ? i18n.tf('cloud.lastSync', _fmtTime(st.lastSyncAt))
        : i18n.t('cloud.neverSynced');
    }
    this.setData({
      syncStatusText: statusText,
      syncTimeText: timeText
    });
  },

  // 读缓存里的题库/真题，刷新“共 X 套 · Y 题”两行（不联网）
  refreshBankCounts: function () {
    var self = this;
    bank.loadBank().then(function (b) {
      var sets = b && b.sets ? Object.keys(b.sets).length : 0;
      var questions = b && b.byID ? Object.keys(b.byID).length : 0;
      self.setData({ bankCountsText: i18n.tf('bank.counts', sets, questions) });
    });
    bank.loadPapers().then(function (p) {
      var sessions = p && p.sessions ? p.sessions.length : 0;
      var questions = p && p.byID ? Object.keys(p.byID).length : 0;
      self.setData({ papersCountsText: i18n.tf('bank.counts', sessions, questions) });
    });
  },

  // ---- 登录 ----
  // 点登录按钮只调 login 云函数拿 openid。头像昵称登录后在账号卡里
  // 用 chooseAvatar 按钮 + type=nickname 输入框单独设置（微信现行做法）。
  onLogin: function () {
    var self = this;
    if (!cloud.isCloudAvailable()) {
      wx.showModal({
        title: i18n.t('cloud.syncTitle'),
        content: i18n.t('cloud.notEnabled'),
        showCancel: false,
        confirmText: i18n.t('知道了')
      });
      return;
    }
    if (this.data.syncing) return;
    self.setData({ syncing: true, syncMsg: '' });
    cloud.login().then(function (res) {
      self.setData({ syncing: false });
      self.refreshTexts();
      self.refreshSyncStatus();
      wx.showToast({
        title: i18n.t(res.synced ? 'cloud.syncSuccess' : 'cloud.syncFailed'),
        icon: 'none'
      });
      if (!res.synced) {
        self.setData({ syncMsg: i18n.t('cloud.syncFailed') });
      }
    }).catch(function (err) {
      console.error('[profile] login failed', err);
      self.setData({ syncing: false });
      wx.showModal({
        title: i18n.t('cloud.loginFailed'),
        content: i18n.tf('cloud.loginFailedDetail', _errDetail(err)),
        showCancel: false,
        confirmText: i18n.t('知道了')
      });
    });
  },

  // ---- 头像昵称（登录后设置） ----
  // chooseAvatar 返回临时路径：先本地显示，云存储上传在 cloud.saveAvatar 里做，
  // 失败静默降级为本地临时图，不弹错误。
  onChooseAvatar: function (e) {
    var tempPath = e && e.detail && e.detail.avatarUrl;
    if (!tempPath || this.data.avatarUploading) return;
    var self = this;
    self.setData({ avatarUrl: tempPath, avatarUploading: true });
    cloud.saveAvatar(tempPath).then(function (res) {
      self.setData({ avatarUploading: false });
      self.refreshTexts();
      if (res && res.uploaded) {
        wx.showToast({ title: i18n.t('profile.profileSaved'), icon: 'success' });
      }
    });
  },

  _saveNickname: function (value) {
    var nick = typeof value === 'string' ? value.trim() : '';
    if (nick === this.data.nickName) return;
    cloud.saveNickname(nick);
    this.setData({
      nickName: nick,
      avatarText: nick ? nick.slice(0, 1) : '?'
    });
    wx.showToast({ title: i18n.t('profile.profileSaved'), icon: 'success' });
  },

  onNicknameBlur: function (e) {
    this._saveNickname(e && e.detail && e.detail.value);
  },

  onNicknameConfirm: function (e) {
    this._saveNickname(e && e.detail && e.detail.value);
  },

  // 退出登录：只清本地登录态，不删本地数据、不删云端数据。
  onLogout: function () {
    var self = this;
    wx.showModal({
      title: i18n.t('cloud.signOut'),
      content: i18n.t('cloud.localOnly'),
      confirmText: i18n.t('cloud.signOut'),
      cancelText: i18n.t('关闭'),
      success: function (res) {
        if (!res.confirm) return;
        cloud.logout();
        self.refreshTexts();
        self.refreshSyncStatus();
      }
    });
  },

  // ---- 云同步（手动） ----
  onSyncNow: function () {
    var self = this;
    if (this.data.syncing || !cloud.isLoggedIn()) return;
    this.setData({ syncing: true, syncMsg: '' });
    cloud.syncNow().then(function () {
      self.setData({ syncing: false, syncMsg: i18n.t('cloud.syncSuccess') });
      self.refreshSyncStatus();
      getApp().updateMistakeBadge();
    }).catch(function (err) {
      console.error('[profile] sync failed', err);
      self.setData({ syncing: false, syncMsg: i18n.t('cloud.syncFailed') });
    });
  },

  // ---- 以往错题 ----
  goArchived: function () {
    wx.navigateTo({ url: '/pages/archived/archived' });
  },

  // ---- 语言 ----
  onLanguageChange: function (e) {
    var idx = parseInt(e.detail.value, 10) || 0;
    var item = i18n.LANGUAGES[idx];
    if (!item) return;
    i18n.setLanguage(item.code);
    // 立即刷新本页全部文案，并把语言选择同步上云
    this.refreshTexts();
    cloud.schedulePush();
    wx.showToast({ title: item.name, icon: 'success' });
  },

  // ---- 题库同步 ----
  // 强制联网刷新每日题库 + 真题。
  // loadBank/loadPapers 失败时不 reject，而是返回 source='cached'/'bundled'（永不 empty），
  // 所以用 source==='remote' 判断这次是否真的从网上拉到了新数据。
  onSyncBank: function () {
    if (this.data.bankSyncing) return;
    var self = this;
    this.setData({ bankSyncing: true, bankSyncResultText: '' });
    Promise.all([bank.loadBank(true), bank.loadPapers(true)]).then(function (results) {
      var b = results[0] || {};
      var p = results[1] || {};
      var bankOk = b.source === 'remote';
      var papersOk = p.source === 'remote';
      var bankText = bankOk
        ? i18n.tf('sync.updated',
          b.sets ? Object.keys(b.sets).length : 0,
          b.byID ? Object.keys(b.byID).length : 0)
        : i18n.t('sync.networkFailed');
      var papersText = papersOk
        ? i18n.tf('sync.updated',
          p.sessions ? p.sessions.length : 0,
          p.byID ? Object.keys(p.byID).length : 0)
        : i18n.t('sync.networkFailed');
      self.setData({
        bankSyncing: false,
        bankSyncResultText: i18n.tf('profile.syncResult', bankText, papersText)
      });
      self.refreshBankCounts();
    }).catch(function () {
      self.setData({
        bankSyncing: false,
        bankSyncResultText: i18n.tf('profile.syncResult',
          i18n.t('sync.networkFailed'), i18n.t('sync.networkFailed'))
      });
    });
  }
});
