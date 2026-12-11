// app.js — App 壳：globalData + 启动时读缓存、后台刷新题库
// 复杂逻辑都在 utils 里，这里只做编排。

var store = require('./utils/store.js');
var bank = require('./utils/bank.js');
var cloud = require('./utils/cloud.js');

App({
  globalData: {
    bank: null,      // loadBank 的返回：{sets, byID, meta, source}
    papers: null,    // loadPapers 的返回：{sessions, byID, source}
    bankReady: false // bank 是否已加载（缓存或远程，任一成功即 true）
  },

  onLaunch: function () {
    var self = this;
    // 0) 云开发初始化（未开通时静默降级为纯本地模式，不影响使用）
    cloud.initCloud();
    // 1) 先同步读本地缓存，秒开有内容
    var bankCache = store.getBankCache();
    if (bankCache) {
      var cachedBank = bank.bankFromCache(bankCache);
      if (cachedBank) {
        self.globalData.bank = cachedBank;
        self.globalData.bankReady = true;
      }
    }
    var papersCache = store.getPapersCache();
    if (papersCache) {
      var cachedPapers = bank.papersFromCache(papersCache);
      if (cachedPapers) {
        self.globalData.papers = cachedPapers;
      }
    }
    // 2) 后台拉新题库（不阻塞启动），成功后更新 globalData；失败静默（已用缓存兜底）
    bank.loadBank(true).then(function (b) {
      self.globalData.bank = b;
      self.globalData.bankReady = b.source !== 'empty';
      self.updateMistakeBadge();
    });
    bank.loadPapers(true).then(function (p) {
      self.globalData.papers = p;
      self.updateMistakeBadge();
    });
    // 3) 启动时先按缓存算一次角标
    self.updateMistakeBadge();
    // 4) 已登录时拉一次云端存档合并（静默失败），合并后重算角标
    if (cloud.isLoggedIn()) {
      cloud.pull().then(function () {
        self.updateMistakeBadge();
      }).catch(function () {});
    }
  },

  // 保证 bank 已加载，返回 Promise<bank>
  ensureBank: function () {
    var self = this;
    if (self.globalData.bank && self.globalData.bankReady) {
      return Promise.resolve(self.globalData.bank);
    }
    return bank.loadBank().then(function (b) {
      self.globalData.bank = b;
      self.globalData.bankReady = b.source !== 'empty';
      return b;
    });
  },

  // 按错题数设置/清除 tabBar 角标（index 1，错题 tab）
  // 错题 = answers 里 isCorrect=false、且不在 archivedMistakeIDs 里、且题库里找得到的题
  // bank 未加载时不设置角标
  updateMistakeBadge: function () {
    var self = this;
    var b = self.globalData.bank;
    if (!b || !self.globalData.bankReady) return;
    var answers = store.getAnswers();
    var archived = store.getArchivedIDs();
    var papers = self.globalData.papers;
    var count = 0;
    Object.keys(answers).forEach(function (id) {
      var rec = answers[id];
      if (!rec || rec.isCorrect) return;
      if (archived.indexOf(id) !== -1) return;
      // 题库里找得到才算（bank + papers 的 byID）
      var found = (b.byID && b.byID[id]) || (papers && papers.byID && papers.byID[id]);
      if (found) count++;
    });
    try {
      if (count > 0) {
        wx.setTabBarBadge({ index: 1, text: String(count) });
      } else {
        wx.removeTabBarBadge({ index: 1 });
      }
    } catch (e) {
      // tabBar 未就绪等情况静默忽略
    }
  }
});
