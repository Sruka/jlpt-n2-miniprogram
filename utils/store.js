// utils/store.js — 本地存储封装（wx.setStorageSync / wx.getStorageSync）
// 所有 key 均带 jlpt. 前缀。页面不要直接调 storage API，走这里。
// 云同步（utils/cloud.js）读写的数据也经这里：answers / archivedMistakeIDs /
// language / userInfo。

var KEYS = {
  answers: 'jlpt.answers',
  archivedMistakeIDs: 'jlpt.archivedMistakeIDs',
  language: 'jlpt.language',
  bankCache: 'jlpt.bankCache',
  papersCache: 'jlpt.papersCache',
  openid: 'jlpt.openid',
  userInfo: 'jlpt.userInfo',
  lastSyncAt: 'jlpt.lastSyncAt'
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

function _remove(key) {
  try {
    wx.removeStorageSync(key);
  } catch (e) {
    // 忽略
  }
}

// ---- 答题记录 ----
function getAnswers() {
  var v = _get(KEYS.answers, null);
  return v && typeof v === 'object' ? v : {};
}

// 整体替换答题记录（云同步合并后用；单题保存用 saveAnswer）
function setAnswers(obj) {
  _set(KEYS.answers, obj && typeof obj === 'object' ? obj : {});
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

// ---- 登录态（云同步用） ----
function getOpenid() {
  var v = _get(KEYS.openid, null);
  return typeof v === 'string' && v ? v : '';
}

function setOpenid(openid) {
  _set(KEYS.openid, openid || '');
}

function clearOpenid() {
  _remove(KEYS.openid);
}

// 头像昵称：{nickName, avatarUrl, nickUpdatedAt, avatarUpdatedAt, custom,
// avatarLocalOnly, syncedAvatarUrl, syncedAvatarUpdatedAt}。
// 旧版已废弃的头像昵称接口会返回昵称「微信用户」+默认头像；没有 custom 标记、
// 也没有字段时间戳的这种存量资料是假资料，统一当作未设置，避免继续显示/同步。
function normalizeUserInfo(info) {
  if (!info || typeof info !== 'object') return null;
  var nickName = typeof info.nickName === 'string' ? info.nickName : '';
  var avatarUrl = typeof info.avatarUrl === 'string' ? info.avatarUrl : '';
  var nickUpdatedAt = typeof info.nickUpdatedAt === 'number' ? info.nickUpdatedAt : 0;
  var avatarUpdatedAt = typeof info.avatarUpdatedAt === 'number' ? info.avatarUpdatedAt : 0;
  var legacyUpdatedAt = typeof info.updatedAt === 'number' ? info.updatedAt : 0;
  var custom = !!info.custom;
  if (nickName === '微信用户' && !custom && !nickUpdatedAt) {
    nickName = '';
    avatarUrl = '';
    avatarUpdatedAt = 0;
  }
  if (nickName && !nickUpdatedAt) nickUpdatedAt = legacyUpdatedAt;
  if (avatarUrl && !avatarUpdatedAt) avatarUpdatedAt = legacyUpdatedAt;
  return {
    nickName: nickName,
    avatarUrl: avatarUrl,
    nickUpdatedAt: nickUpdatedAt,
    avatarUpdatedAt: avatarUpdatedAt,
    updatedAt: Math.max(nickUpdatedAt, avatarUpdatedAt),
    custom: custom,
    avatarLocalOnly: !!info.avatarLocalOnly,
    syncedAvatarUrl: typeof info.syncedAvatarUrl === 'string' ? info.syncedAvatarUrl : '',
    syncedAvatarUpdatedAt: typeof info.syncedAvatarUpdatedAt === 'number' ? info.syncedAvatarUpdatedAt : 0
  };
}

function getUserInfo() {
  return normalizeUserInfo(_get(KEYS.userInfo, null));
}

function setUserInfo(info) {
  if (!info) {
    _remove(KEYS.userInfo);
    return;
  }
  _set(KEYS.userInfo, normalizeUserInfo(info));
}

// 上次云同步成功的时间戳（毫秒），0 = 从未同步
function getLastSyncAt() {
  var v = _get(KEYS.lastSyncAt, 0);
  return typeof v === 'number' ? v : 0;
}

function setLastSyncAt(ts) {
  _set(KEYS.lastSyncAt, ts || 0);
}

module.exports = {
  getAnswers: getAnswers,
  setAnswers: setAnswers,
  saveAnswer: saveAnswer,
  getAnswer: getAnswer,
  getArchivedIDs: getArchivedIDs,
  setArchivedIDs: setArchivedIDs,
  archiveMistake: archiveMistake,
  unarchiveMistake: unarchiveMistake,
  isArchived: isArchived,
  getLanguage: getLanguage,
  setLanguage: setLanguage,
  getBankCache: getBankCache,
  setBankCache: setBankCache,
  getPapersCache: getPapersCache,
  setPapersCache: setPapersCache,
  getOpenid: getOpenid,
  setOpenid: setOpenid,
  clearOpenid: clearOpenid,
  normalizeUserInfo: normalizeUserInfo,
  getUserInfo: getUserInfo,
  setUserInfo: setUserInfo,
  getLastSyncAt: getLastSyncAt,
  setLastSyncAt: setLastSyncAt
};
