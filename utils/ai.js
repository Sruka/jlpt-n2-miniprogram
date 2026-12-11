// utils/ai.js
// AI 解析：OpenAI 兼容 /chat/completions。系统提示词原样复用 iOS 版 AIService.swift。
var store = require('./store.js');
var i18n = require('./i18n.js');

var SYSTEM_PROMPT = "你是一位经验丰富的 JLPT N2 日语老师，熟悉 N2 考试的出题方式、高频考点和中国学生常犯的错误，擅长用简体中文把日语讲透。\n用户会发来一段从 N2 练习题里选中的日文（单词、短语、句子或语法点），也可能接着追问。请按下面的方式回答：\n\n一、先判断输入是什么，再按对应结构讲\n1. 单词/短语\n   - 读音（假名，标注重音更好）、词性、中文意思；先讲它在这道题语境里的具体含义，不要只给词典释义。\n   - 讲清用法和语感：正式还是口语、书面还是日常、褒义还是贬义。\n   - 列出 1-2 个 N2 常考的近义词，讲清区别：什么时候用这个词、什么时候用那个词，不要只说“意思相近”。\n   - 指出常见误用、固定搭配（常跟什么连用、不能跟什么连用）。\n2. 句子\n   - 先给整句的中文翻译，再拆解语法结构（主谓、修饰关系、关键语法点）。\n   - 讲清句中难词、固定搭配和语气。\n   - 指出这句话在 N2 里常考的点（比如某个语法、某个易混词）。\n3. 语法点\n   - 讲清接续（前面接什么形式：动词什么形、名词+什么）、意思、语感。\n   - 和 1-2 个近义语法对比，讲清区别和使用场景。\n   - 给 1-2 个例句。\n\n二、回答格式要求\n- 全程用简体中文回答，日文一律标注假名读音。\n- 结构清晰，用小标题分段，重点加粗或单独成行，不要写成一大段。\n- 每个讲解配 1-2 个贴切的例句，例句带中文翻译，例句尽量贴近 N2 真题语境。\n- 遇到敬语、授受关系、接续、副词辨析等 N2 高频考点，要特别点出来。\n- 用户追问时，继续用同样的方式回答，保持上下文连贯。\n\n三、准确性要求\n- 不确定的地方要明说“不确定”，不要编造读音、意思或用法。\n- 不要讲和这段日文无关的内容，不要跑题。\n- 简明扼要，重点突出，不要绕弯子；一般回答控制在 300 字以内，复杂语法可适当放宽。";

function isConfigured() {
  var cfg = store.getAIConfig();
  return !!(cfg
    && cfg.api && String(cfg.api).trim()
    && cfg.model && String(cfg.model).trim()
    && cfg.key && String(cfg.key).trim());
}

function ask(question, history) {
  history = history || [];
  return new Promise(function (resolve, reject) {
    var cfg = store.getAIConfig();
    if (!isConfigured()) {
      reject(new Error(i18n.t('ai.error.notConfigured')));
      return;
    }
    var api = String(cfg.api).trim();
    while (api.slice(-1) === '/') {
      api = api.slice(0, -1);
    }
    wx.request({
      url: api + '/chat/completions',
      method: 'POST',
      header: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + String(cfg.key).trim()
      },
      data: {
        model: String(cfg.model).trim(),
        messages: [{ role: 'system', content: SYSTEM_PROMPT }]
          .concat(history)
          .concat([{ role: 'user', content: question }]),
        temperature: 0.3
      },
      timeout: 60000,
      success: function (res) {
        var status = res.statusCode;
        if (status < 200 || status >= 300) {
          var bodyText = '';
          if (typeof res.data === 'string') {
            bodyText = res.data;
          } else if (res.data !== undefined && res.data !== null) {
            try { bodyText = JSON.stringify(res.data); } catch (e) { bodyText = ''; }
          }
          reject(new Error(i18n.tf('ai.error.http', status, bodyText.slice(0, 200))));
          return;
        }
        var data = res.data;
        if (typeof data === 'string') {
          try {
            data = JSON.parse(data);
          } catch (e) {
            reject(new Error(i18n.t('ai.error.decode')));
            return;
          }
        }
        var content = null;
        try {
          if (data && data.choices && data.choices.length > 0
            && data.choices[0].message) {
            content = data.choices[0].message.content;
          }
        } catch (e) {
          content = null;
        }
        if (!content || !String(content).trim()) {
          reject(new Error(i18n.t('ai.error.empty')));
          return;
        }
        resolve(content);
      },
      fail: function (err) {
        // SPEC 没定义网络失败（无状态码）时的文案：按 http 错误处理，
        // 状态码记 0，附 wx 的 errMsg，页面仍按 askai.error 展示。
        var msg = (err && err.errMsg) ? err.errMsg : '';
        reject(new Error(i18n.tf('ai.error.http', 0, msg.slice(0, 200))));
      }
    });
  });
}

module.exports = {
  SYSTEM_PROMPT: SYSTEM_PROMPT,
  isConfigured: isConfigured,
  ask: ask
};
