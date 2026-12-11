// pages/askai/askai.js — 问AI（tab 页）
// 对话只存在本页 data 内存里，不持久化。
// history 传给 ai.ask()：之前对话的 [{role, content}]，user/assistant 交替，
// ask() 会把它追加在 system prompt 之后、当前问题之前。
var i18n = require('../../utils/i18n.js');
var ai = require('../../utils/ai.js');

Page({
  data: {
    // 静态文案（onShow 重新取，改语言后生效）
    txt: {},
    configured: false,
    // 消息列表：{role: 'user'|'assistant', content: string, isError: bool}
    messages: [],
    input: '',
    inputFocus: false,
    sending: false,
    // scroll-view 滚动定位：最后一条消息的 id
    scrollInto: ''
  },

  onLoad: function (options) {
    this.refreshTexts();
    this.setData({ configured: ai.isConfigured() });
    // 预填：practice 页传来的题干（encodeURIComponent 编码过）
    // 注意：小程序框架对 url query 已做过一次解码，decodeURIComponent 可能抛错
    //（如原文含 %），失败时直接用原值。
    if (options && options.prefill) {
      var prefill = options.prefill;
      try {
        prefill = decodeURIComponent(prefill);
      } catch (e) {
        prefill = options.prefill;
      }
      if (prefill) {
        this.setData({ input: prefill, inputFocus: true });
      }
    }
  },

  onShow: function () {
    this.refreshTexts();
    this.setData({ configured: ai.isConfigured() });
  },

  refreshTexts: function () {
    this.setData({
      txt: {
        notConfigured: i18n.t('还没设置 AI：请先在「我的」>「AI解析」里填 API、模型和密钥。'),
        goToSettings: i18n.t('去设置'),
        disclaimer: i18n.t('AI 回答仅供参考，关键结论请以官方解析和词典为准。'),
        // 注意：下面这条长提示在 i18n 字典里没有对应 key，
        // t() 查不到会原样返回 key 本身（简体中文兜底），其他语言下仍显示中文。
        inputHint: i18n.t('也可以直接在这里输入要问的单词、短语或句子，AI 会按 N2 老师的方式讲解：读音、意思、用法、易混点和例句。'),
        placeholder: i18n.t('输入要问的日文或问题…'),
        send: i18n.t('发送'),
        thinking: i18n.t('AI 思考中…')
      }
    });
  },

  onInput: function (e) {
    this.setData({ input: e.detail.value });
  },

  goSettings: function () {
    wx.switchTab({ url: '/pages/profile/profile' });
  },

  onSend: function () {
    var question = (this.data.input || '').trim();
    if (!question || this.data.sending) return;
    if (!ai.isConfigured()) {
      this.setData({ configured: false });
      return;
    }
    // history = 此刻之前的对话（user/assistant 交替），不含当前这条提问
    var history = this.data.messages
      .filter(function (m) { return !m.isError; })
      .map(function (m) { return { role: m.role, content: m.content }; });
    var messages = this.data.messages.concat([{ role: 'user', content: question }]);
    var self = this;
    this.setData({
      messages: messages,
      input: '',
      sending: true,
      scrollInto: 'msg-' + (messages.length - 1)
    });
    ai.ask(question, history).then(function (answer) {
      var updated = self.data.messages.concat([{ role: 'assistant', content: answer }]);
      self.setData({
        messages: updated,
        sending: false,
        scrollInto: 'msg-' + (updated.length - 1)
      });
    }).catch(function (err) {
      var msg = (err && err.message) ? err.message : '';
      var updated = self.data.messages.concat([{
        role: 'assistant',
        content: i18n.tf('askai.error', msg),
        isError: true
      }]);
      self.setData({
        messages: updated,
        sending: false,
        scrollInto: 'msg-' + (updated.length - 1)
      });
    });
  }
});
