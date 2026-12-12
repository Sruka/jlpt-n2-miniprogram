// utils/cloud.js — 微信云开发：登录 + 同步存档
// 登录：调 login 云函数拿 openid（登录标识）。同步：把答题记录、错题、
// 已归档错题、语言、头像昵称存到云数据库 user_progress 集合，按 openid 分文档。
// 未开通云开发或未登录时，所有同步调用静默失败，本地照常使用。
// 同步不碰题库：题库仍从 GitHub 拉（utils/bank.js）。
// 注意：小程序没有划线/高亮标记功能，所以同步数据里没有标记这一项。

var store = require('./store.js');

var COLLECTION = 'user_progress';
var PUSH_DEBOUNCE_MS = 3000; // 防抖：3 秒内多次调用只推最后一次
var PULL_STALE_MS = 300000; // 5 分钟：首页 onShow 拉取节流

var _cloudReady = false;
var _pushTimer = null;
var _pushing = false;
var _pushPending = false;
var _pulling = false;
var _lastPullAt = 0;

function isCloudAvailable() {
  return _cloudReady && typeof wx.cloud !== 'undefined';
}

// 初始化：不写 env，用默认环境（开发者工具里创建的第一个云环境）。
// 未创建环境时会抛错，捕获后降级为纯本地模式。
function initCloud() {
  if (typeof wx.cloud === 'undefined') {
    _cloudReady = false;
    return false;
  }
  try {
    wx.cloud.init();
    _cloudReady = true;
    return true;
  } catch (e) {
    _cloudReady = false;
    return false;
  }
}

function isLoggedIn() {
  return !!store.getOpenid();
}

function getOpenid() {
  return store.getOpenid();
}

// 登录：调 login 云函数拿 openid；成功后先拉云端数据合并、再推一次本地。
// resolve({openid, synced})：synced=false 表示登录成功、但首次同步失败
// （常见原因是还没在控制台建 user_progress 集合），登录本身仍有效。
function login() {
  return new Promise(function (resolve, reject) {
    if (!isCloudAvailable()) {
      reject(new Error('cloud-not-enabled'));
      return;
    }
    wx.cloud.callFunction({
      name: 'login',
      success: function (res) {
        var openid = res && res.result && res.result.openid;
        if (!openid) {
          console.error('[cloud] login: no openid in result', res);
          reject(new Error('no-openid'));
          return;
        }
        store.setOpenid(openid);
        pull().then(function () {
          return pushNow();
        }).then(function () {
          resolve({ openid: openid, synced: true });
        }).catch(function (err) {
          console.error('[cloud] login: first sync failed', err);
          resolve({ openid: openid, synced: false });
        });
      },
      fail: function (err) {
        console.error('[cloud] login callFunction failed', err);
        reject(err || new Error('login-failed'));
      }
    });
  });
}

// 退出登录：只清本地登录态，不删本地数据、不删云端数据。
function logout() {
  if (_pushTimer) {
    clearTimeout(_pushTimer);
    _pushTimer = null;
  }
  store.clearOpenid();
  store.setUserInfo(null);
  store.setLastSyncAt(0);
}

// 拿头像昵称：必须由用户点按钮触发（微信规则）。
// 用户拒绝也不影响登录（只是不显示头像昵称），调用方自行 catch。
function requestUserProfile() {
  return new Promise(function (resolve, reject) {
    wx.getUserProfile({
      desc: '用于在“我的”页面显示头像和昵称',
      success: function (res) {
        var u = res.userInfo || {};
        var info = { nickName: u.nickName || '', avatarUrl: u.avatarUrl || '' };
        store.setUserInfo(info);
        resolve(info);
      },
      fail: function (err) {
        reject(err || new Error('getUserProfile failed'));
      }
    });
  });
}

function _snapshot() {
  return {
    answers: store.getAnswers(),
    archivedIDs: store.getArchivedIDs(),
    language: store.getLanguage(),
    userInfo: store.getUserInfo(),
    updatedAt: Date.now()
  };
}

function _db() {
  return wx.cloud.database();
}

// 立即推送本地快照到云端（文档 ID = openid，不存在时自动创建）。
function pushNow() {
  return new Promise(function (resolve, reject) {
    if (!isLoggedIn() || !isCloudAvailable()) {
      reject(new Error('not-logged-in'));
      return;
    }
    if (_pushing) {
      // 正在推：记下来，等这轮推完再补推一次
      _pushPending = true;
      resolve(false);
      return;
    }
    _pushing = true;
    var snap = _snapshot();
    _db().collection(COLLECTION).doc(store.getOpenid()).set({
      data: snap,
      success: function () {
        _pushing = false;
        store.setLastSyncAt(Date.now());
        resolve(true);
        if (_pushPending) {
          _pushPending = false;
          pushNow().catch(function () {});
        }
      },
      fail: function (err) {
        _pushing = false;
        console.error('[cloud] push failed', err);
        reject(err || new Error('push failed'));
      }
    });
  });
}

// 防抖推送：作答/归档/改语言后调用，3 秒内多次调用只推最后一次。
function schedulePush() {
  if (!isLoggedIn() || !isCloudAvailable()) return;
  if (_pushTimer) clearTimeout(_pushTimer);
  _pushTimer = setTimeout(function () {
    _pushTimer = null;
    pushNow().catch(function () {});
  }, PUSH_DEBOUNCE_MS);
}

// 拉取云端数据并合并到本地。
// resolve(true) = 拉到并合并了；resolve(false) = 无云端数据或正在拉。
// 文档不存在（第一次登录）不算错，按无云端数据处理。
function pull() {
  return new Promise(function (resolve) {
    if (!isLoggedIn() || !isCloudAvailable()) {
      resolve(false);
      return;
    }
    if (_pulling) {
      resolve(false);
      return;
    }
    _pulling = true;
    _db().collection(COLLECTION).doc(store.getOpenid()).get({
      success: function (res) {
        _pulling = false;
        var data = res && res.data;
        if (data) {
          _mergeDown(data);
          store.setLastSyncAt(Date.now());
          resolve(true);
        } else {
          resolve(false);
        }
      },
      fail: function (err) {
        _pulling = false;
        console.error('[cloud] pull failed', err);
        resolve(false);
      }
    });
  });
}

// 5 分钟内拉过就跳过（首页 onShow 用，避免每次切页都读库）。
function pullIfStale() {
  if (!isLoggedIn() || !isCloudAvailable()) return Promise.resolve(false);
  if (Date.now() - _lastPullAt < PULL_STALE_MS) return Promise.resolve(false);
  _lastPullAt = Date.now();
  return pull();
}

// 合并策略：答题记录按 answeredDate 取较新的；归档取并集；
// 语言只在本地是“跟随系统”时采用云端的；头像昵称只在本地没有时采用云端的。
function _mergeDown(data) {
  var local = store.getAnswers();
  var cloudAnswers = (data && data.answers) || {};
  var merged = {};
  var ids = {};
  Object.keys(local).forEach(function (id) { ids[id] = true; });
  Object.keys(cloudAnswers).forEach(function (id) { ids[id] = true; });
  Object.keys(ids).forEach(function (id) {
    var l = local[id];
    var c = cloudAnswers[id];
    if (l && c) {
      merged[id] = ((c.answeredDate || 0) > (l.answeredDate || 0)) ? c : l;
    } else {
      merged[id] = l || c;
    }
  });
  store.setAnswers(merged);

  var arch = {};
  store.getArchivedIDs().forEach(function (id) { arch[id] = true; });
  ((data && data.archivedIDs) || []).forEach(function (id) { arch[id] = true; });
  store.setArchivedIDs(Object.keys(arch));

  if (store.getLanguage() === 'system' && data && data.language && data.language !== 'system') {
    store.setLanguage(data.language);
  }

  var lu = store.getUserInfo();
  if ((!lu || !lu.nickName) && data && data.userInfo && data.userInfo.nickName) {
    store.setUserInfo(data.userInfo);
  }
}

// 手动同步：先拉后推，收敛到一致。
function syncNow() {
  return pull().then(function () {
    return pushNow();
  });
}

function getSyncStatus() {
  return {
    cloudReady: isCloudAvailable(),
    loggedIn: isLoggedIn(),
    lastSyncAt: store.getLastSyncAt() || 0
  };
}

module.exports = {
  COLLECTION: COLLECTION,
  isCloudAvailable: isCloudAvailable,
  initCloud: initCloud,
  isLoggedIn: isLoggedIn,
  getOpenid: getOpenid,
  login: login,
  logout: logout,
  requestUserProfile: requestUserProfile,
  pushNow: pushNow,
  schedulePush: schedulePush,
  pull: pull,
  pullIfStale: pullIfStale,
  syncNow: syncNow,
  getSyncStatus: getSyncStatus
};
