// utils/store.js — 本地存储封装（wx.setStorageSync / wx.getStorageSync）
// 所有 key 均带 jlpt. 前缀。页面不要直接调 storage API，走这里。

var KEYS = {
  answers: 'jlpt.answers',
  archivedMistakeIDs: 'jlpt.archivedMistakeIDs',
  aiConfig: 'jlpt.aiConfig',
  language: 'jlpt.language',
  bankCache: 'jlpt.bankCache',
  papersCache: 'jlpt.papersCache'
};

var DEFAULT_AI_CONFIG = {
  api: 'https://api.openai.com/v1',
  model: 'gpt-4o-mini',
  key: ''
};

function _get(key, fallback) {
  try {
    var v = wx.getStorageSync(key);
    return v === undefined || v === null || v === '' ? fallback : v;
  } catch (e) {
    return fallback;
  }
}

function _set(key, value) {
  try {
    wx.setStorageSync(key, value);
  } catch (e) {
    // 存储失败时静默忽略，调用方不因此崩溃
  }
}

// ---- 答题记录 ----
function getAnswers() {
  var v = _get(KEYS.answers, null);
  return v && typeof v === 'object' ? v : {};
}

function saveAnswer(question, selectedIndex) {
  var answers = getAnswers();
  var record = {
    selectedIndex: selectedIndex,
    isCorrect: selectedIndex === question.correctIndex,
    answeredDate: Date.now(),
    setDate: question.setDate
  };
  answers[question.id] = record;
  _set(KEYS.answers, answers);
  return record;
}

function getAnswer(questionID) {
  var answers = getAnswers();
  return answers[questionID] || null;
}

// ---- 归档错题 ----
function getArchivedIDs() {
  var v = _get(KEYS.archivedMistakeIDs, null);
  return Array.isArray(v) ? v : [];
}

function setArchivedIDs(arr) {
  _set(KEYS.archivedMistakeIDs, Array.isArray(arr) ? arr : []);
}

function archiveMistake(questionID) {
  var ids = getArchivedIDs();
  if (ids.indexOf(questionID) === -1) {
    ids.push(questionID);
    setArchivedIDs(ids);
  }
}

function unarchiveMistake(questionID) {
  var ids = getArchivedIDs();
  var i = ids.indexOf(questionID);
  if (i !== -1) {
    ids.splice(i, 1);
    setArchivedIDs(ids);
  }
}

function isArchived(questionID) {
  return getArchivedIDs().indexOf(questionID) !== -1;
}

// ---- AI 配置 ----
function getAIConfig() {
  var v = _get(KEYS.aiConfig, null);
  if (!v || typeof v !== 'object') {
    return { api: DEFAULT_AI_CONFIG.api, model: DEFAULT_AI_CONFIG.model, key: DEFAULT_AI_CONFIG.key };
  }
  return {
    api: v.api || DEFAULT_AI_CONFIG.api,
    model: v.model || DEFAULT_AI_CONFIG.model,
    key: v.key || ''
  };
}

function saveAIConfig(cfg) {
  cfg = cfg || {};
  _set(KEYS.aiConfig, {
    api: cfg.api || DEFAULT_AI_CONFIG.api,
    model: cfg.model || DEFAULT_AI_CONFIG.model,
    key: cfg.key || ''
  });
}

// ---- 语言 ----
function getLanguage() {
  var v = _get(KEYS.language, null);
  return v || 'system';
}

function setLanguage(code) {
  _set(KEYS.language, code);
}

// ---- 题库缓存 ----
function getBankCache() {
  return _get(KEYS.bankCache, null);
}

function setBankCache(data) {
  _set(KEYS.bankCache, data);
}

function getPapersCache() {
  return _get(KEYS.papersCache, null);
}

function setPapersCache(data) {
  _set(KEYS.papersCache, data);
}

module.exports = {
  getAnswers: getAnswers,
  saveAnswer: saveAnswer,
  getAnswer: getAnswer,
  getArchivedIDs: getArchivedIDs,
  setArchivedIDs: setArchivedIDs,
  archiveMistake: archiveMistake,
  unarchiveMistake: unarchiveMistake,
  isArchived: isArchived,
  getAIConfig: getAIConfig,
  saveAIConfig: saveAIConfig,
  getLanguage: getLanguage,
  setLanguage: setLanguage,
  getBankCache: getBankCache,
  setBankCache: setBankCache,
  getPapersCache: getPapersCache,
  setPapersCache: setPapersCache
};
