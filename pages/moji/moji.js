// pages/moji/moji.js — 查词（非 tab 页）
// 只在点搜索按钮（或 onLoad 读到 word 参数）时调 moji.searchWord，
// 不在输入框每次 keystroke 时触发（searchWord 是 N+1 次请求）。
// 不做发音：Moji 匿名拿不到音频。
var i18n = require('../../utils/i18n.js');
var moji = require('../../utils/moji.js');

Page({
  data: {
    txt: {},
    // 输入框当前文本
    word: '',
    searching: false,
    // 搜索中提示，如“正在查「食べる」…”
    searchStatus: '',
    // 候选列表：[{targetId, word, reading, partOfSpeech, meaning, examples}]
    candidates: [],
    selectedIndex: 0,
    // 当前选中候选的详情（candidates[selectedIndex]）
    current: null,
    // 查不到时显示的提示
    notFound: false,
    notFoundText: '',
    searchedWord: ''
  },

  onLoad: function (options) {
    this.refreshTexts();
    // practice 页长按选项跳过来时带 word 参数，自动搜索
    if (options && options.word) {
      var w = options.word;
      try {
        w = decodeURIComponent(w);
      } catch (e) {
        w = options.word;
      }
      if (w) {
        this.setData({ word: w });
        this.doSearch(w);
      }
    }
  },

  onShow: function () {
    this.refreshTexts();
  },

  refreshTexts: function () {
    this.setData({
      txt: {
        searchBtn: i18n.t('在 Moji 中搜索'),
        placeholder: i18n.t('输入要查的日语单词'),
        examples: i18n.t('例句'),
        openInMoji: i18n.t('在 Moji 打开'),
        notFoundLong: i18n.t('Moji辞書里没有这个词，换个词试试，或去 Moji 网页搜索。'),
        retry: i18n.t('重试')
      }
    });
  },

  onInput: function (e) {
    // 只更新输入框文本，不触发搜索
    this.setData({ word: e.detail.value });
  },

  onSearchTap: function () {
    this.doSearch(this.data.word);
  },

  onRetry: function () {
    this.doSearch(this.data.searchedWord || this.data.word);
  },

  doSearch: function (word) {
    var w = (word === undefined || word === null) ? '' : String(word).trim();
    if (!w || this.data.searching) return;
    var self = this;
    this.setData({
      searching: true,
      notFound: false,
      notFoundText: '',
      candidates: [],
      selectedIndex: 0,
      current: null,
      searchedWord: w,
      searchStatus: i18n.tf('moji.searching', w)
    });
    moji.searchWord(w).then(function (res) {
      var cands = (res && res.candidates) || [];
      if (!cands.length) {
        self.setData({
          searching: false,
          candidates: [],
          current: null,
          notFound: true,
          notFoundText: i18n.tf('moji.notFound', w),
          searchStatus: ''
        });
        return;
      }
      self.setData({
        searching: false,
        candidates: cands,
        selectedIndex: 0,
        current: cands[0],
        notFound: false,
        searchStatus: ''
      });
    }).catch(function () {
      // 接口报错 / 无结果 / 词为空：都按“查不到”处理，不重试
      self.setData({
        searching: false,
        candidates: [],
        current: null,
        notFound: true,
        notFoundText: i18n.tf('moji.notFound', w),
        searchStatus: ''
      });
    });
  },

  // 多候选时顶部 chips 切换
  onSelectCandidate: function (e) {
    var idx = parseInt(e.currentTarget.dataset.index, 10);
    if (isNaN(idx) || !this.data.candidates[idx]) return;
    this.setData({
      selectedIndex: idx,
      current: this.data.candidates[idx]
    });
  },

  // 不建 webview 页：复制 Moji 链接，让用户去浏览器打开
  onOpenInMoji: function () {
    var w = this.data.searchedWord || this.data.word;
    if (!w) return;
    wx.setClipboardData({
      data: moji.mojiWebUrl(w),
      success: function () {
        wx.showToast({ title: '链接已复制，去浏览器打开', icon: 'none', duration: 2000 });
      }
    });
  }
});
