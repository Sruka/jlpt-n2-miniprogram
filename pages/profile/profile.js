// pages/profile/profile.js — 我的（tab 页）
// 账号占位、以往错题入口、AI 解析配置、语言、词典说明、题库同步、关于。
var i18n = require('../../utils/i18n.js');
var store = require('../../utils/store.js');
var bank = require('../../utils/bank.js');
var ai = require('../../utils/ai.js');

Page({
  data: {
    // 所有 i18n 文案集中在 txt 里，onShow 时重新取（改语言后立即生效）
    txt: {},
    // 语言 Picker：名字数组 + 当前选中下标
    langNames: [],
    langIndex: 0,
    // AI 配置输入框的当前值（只在点保存时才写 store）
    aiApi: '',
    aiModel: '',
    aiKey: '',
    aiConfigured: false,
    // 错题 / 题库统计
    archivedCountText: '',
    bankCountsText: '',
    papersCountsText: '',
    // 同步状态
    syncing: false,
    syncResultText: ''
  },

  onLoad: function () {
    this.refreshTexts();
    this.refreshBankCounts();
  },

  onShow: function () {
    // 每次切回本页都重新取文案（语言可能在别处被改过）并刷新统计
    this.refreshTexts();
    this.refreshBankCounts();
  },

  // 重新读取全部 i18n 文案 + 账号/AI/归档状态
  refreshTexts: function () {
    var cfg = store.getAIConfig();
    var langCode = store.getLanguage();
    var langIndex = 0;
    for (var i = 0; i < i18n.LANGUAGES.length; i++) {
      if (i18n.LANGUAGES[i].code === langCode) {
        langIndex = i;
        break;
      }
    }
    this.setData({
      txt: {
        account: i18n.t('账号'),
        signIn: i18n.t('登录账号'),
        comingSoon: i18n.t('即将上线'),
        archived: i18n.t('以往错题'),
        aiTitle: i18n.t('AI解析'),
        status: i18n.t('状态'),
        configured: i18n.t('已配置'),
        notConfigured: i18n.t('未配置'),
        api: i18n.t('API'),
        model: i18n.t('模型'),
        key: i18n.t('密钥'),
        language: i18n.t('语言'),
        dictionary: i18n.t('词典'),
        syncTitle: i18n.t('题库同步'),
        dailyBank: i18n.t('每日题库'),
        papers: i18n.t('真题'),
        source: i18n.t('来源'),
        syncNow: i18n.t('立即同步'),
        about: i18n.t('关于'),
        version: i18n.t('版本'),
        bank: i18n.t('题库'),
        githubSync: i18n.t('GitHub 远程同步'),
        save: i18n.t('保存')
      },
      langNames: i18n.LANGUAGES.map(function (item) { return item.name; }),
      langIndex: langIndex,
      aiApi: cfg.api,
      aiModel: cfg.model,
      aiKey: cfg.key,
      aiConfigured: ai.isConfigured(),
      archivedCountText: i18n.tf('archived.count', store.getArchivedIDs().length)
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

  // ---- 账号（占位，无操作） ----

  // ---- 以往错题 ----
  goArchived: function () {
    wx.navigateTo({ url: '/pages/archived/archived' });
  },

  // ---- AI 解析 ----
  onApiInput: function (e) {
    this.setData({ aiApi: e.detail.value });
  },

  onModelInput: function (e) {
    this.setData({ aiModel: e.detail.value });
  },

  onKeyInput: function (e) {
    this.setData({ aiKey: e.detail.value });
  },

  onSaveAI: function () {
    store.saveAIConfig({
      api: (this.data.aiApi || '').trim(),
      model: (this.data.aiModel || '').trim(),
      key: (this.data.aiKey || '').trim()
    });
    var configured = ai.isConfigured();
    this.setData({ aiConfigured: configured });
    wx.showToast({
      title: configured ? i18n.t('已配置') : i18n.t('未配置'),
      icon: 'none'
    });
  },

  // ---- 语言 ----
  onLanguageChange: function (e) {
    var idx = parseInt(e.detail.value, 10) || 0;
    var item = i18n.LANGUAGES[idx];
    if (!item) return;
    i18n.setLanguage(item.code);
    // 立即刷新本页全部文案
    this.refreshTexts();
    wx.showToast({ title: item.name, icon: 'success' });
  },

  // ---- 题库同步 ----
  // 强制联网刷新每日题库 + 真题。
  // loadBank/loadPapers 失败时不 reject，而是返回 source='cached'/'empty'，
  // 所以用 source==='remote' 判断这次是否真的从网上拉到了新数据。
  onSyncNow: function () {
    if (this.data.syncing) return;
    var self = this;
    this.setData({ syncing: true, syncResultText: '' });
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
        syncing: false,
        syncResultText: i18n.tf('profile.syncResult', bankText, papersText)
      });
      self.refreshBankCounts();
    }).catch(function () {
      self.setData({
        syncing: false,
        syncResultText: i18n.tf('profile.syncResult',
          i18n.t('sync.networkFailed'), i18n.t('sync.networkFailed'))
      });
    });
  }
});
