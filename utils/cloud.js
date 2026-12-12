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

function _emptyUserInfo() {
  return {
    nickName: '', avatarUrl: '', nickUpdatedAt: 0, avatarUpdatedAt: 0,
    updatedAt: 0, custom: false, avatarLocalOnly: false,
    syncedAvatarUrl: '', syncedAvatarUpdatedAt: 0
  };
}

function _currentUserInfo() {
  return store.getUserInfo() || _emptyUserInfo();
}

function _isCloudFile(url) {
  return typeof url === 'string' && url.indexOf('cloud://') === 0;
}

// 保存昵称（「我的」页 type=nickname 输入框失焦/确认时调用）。
// 只改昵称字段并防抖同步；未登录时 schedulePush 会静默跳过，本地仍保存。
function saveNickname(nickName) {
  var info = _currentUserInfo();
  var nick = typeof nickName === 'string' ? nickName.trim() : '';
  if (info.nickName === nick) return info;
  info.nickName = nick;
  info.custom = true;
  info.nickUpdatedAt = Date.now();
  info.updatedAt = Math.max(info.nickUpdatedAt, info.avatarUpdatedAt || 0);
  store.setUserInfo(info);
  schedulePush();
  return info;
}

// 保存头像（chooseAvatar 返回的临时路径）。
// 先把临时路径存本地立即显示，再上传云存储；成功后 avatarUrl 换成 cloud:// fileID
// 并同步。上传失败/未登录/云不可用时只保留本地临时图，resolve 而不 reject，
// 不报错、不阻塞；临时路径不会写进云端快照（见 _snapshot），避免换设备裂图，
// 且保留上一个已同步的云头像，失败不会把云端头像冲掉。
function saveAvatar(tempPath) {
  return new Promise(function (resolve) {
    if (!tempPath) {
      resolve({ avatarUrl: _currentUserInfo().avatarUrl || '', uploaded: false });
      return;
    }
    var now = Date.now();
    var info = _currentUserInfo();
    var syncedAvatarUrl = info.syncedAvatarUrl ||
      (!info.avatarLocalOnly && _isCloudFile(info.avatarUrl) ? info.avatarUrl : '');
    var syncedAvatarUpdatedAt = info.syncedAvatarUpdatedAt ||
      (!info.avatarLocalOnly ? (info.avatarUpdatedAt || 0) : 0);
    info.avatarUrl = tempPath;
    info.avatarLocalOnly = true;
    info.custom = true;
    info.avatarUpdatedAt = now;
    info.syncedAvatarUrl = syncedAvatarUrl;
    info.syncedAvatarUpdatedAt = syncedAvatarUpdatedAt;
    info.updatedAt = Math.max(info.nickUpdatedAt || 0, now);
    store.setUserInfo(info);

    if (!isLoggedIn() || !isCloudAvailable() || !wx.cloud.uploadFile) {
      resolve({ avatarUrl: tempPath, uploaded: false });
      return;
    }
    var extMatch = String(tempPath).split('?')[0].match(/\.(png|jpe?g|webp)$/i);
    var ext = extMatch ? extMatch[1].toLowerCase().replace('jpeg', 'jpg') : 'jpg';
    wx.cloud.uploadFile({
      cloudPath: 'avatars/' + store.getOpenid() + '-' + now + '.' + ext,
      filePath: tempPath,
      success: function (res) {
        var fileID = res && res.fileID;
        var latest = _currentUserInfo();
        if (!fileID || latest.avatarUrl !== tempPath) {
          // 上传期间用户又换了头像：不覆盖最新选择
          resolve({ avatarUrl: latest.avatarUrl || tempPath, uploaded: false });
          return;
        }
        latest.avatarUrl = fileID;
        latest.avatarLocalOnly = false;
        latest.custom = true;
        latest.avatarUpdatedAt = now;
        latest.syncedAvatarUrl = fileID;
        latest.syncedAvatarUpdatedAt = now;
        latest.updatedAt = Math.max(latest.nickUpdatedAt || 0, now);
        store.setUserInfo(latest);
        schedulePush();
        resolve({ avatarUrl: fileID, uploaded: true });
      },
      fail: function (err) {
        console.error('[cloud] avatar upload failed; keeping local temp avatar', err);
        var latest = _currentUserInfo();
        resolve({ avatarUrl: latest.avatarUrl || tempPath, uploaded: false });
      }
    });
  });
}

function _snapshot() {
  var info = store.getUserInfo();
  var userInfo = null;
  if (info) {
    // 本地临时头像不进云端快照：回退到上一个已同步的云头像（没有则为空），
    // avatarUpdatedAt 也回退，避免用「更新的空头像」冲掉其他设备上的云头像。
    var avatarUrl = info.avatarLocalOnly ? (info.syncedAvatarUrl || '') : info.avatarUrl;
    var avatarUpdatedAt = info.avatarLocalOnly
      ? (info.syncedAvatarUpdatedAt || 0)
      : (info.avatarUpdatedAt || 0);
    userInfo = {
      nickName: info.nickName || '',
      avatarUrl: avatarUrl || '',
      nickUpdatedAt: info.nickUpdatedAt || 0,
      avatarUpdatedAt: avatarUpdatedAt,
      updatedAt: Math.max(info.nickUpdatedAt || 0, avatarUpdatedAt),
      custom: !!info.custom
    };
  }
  return {
    answers: store.getAnswers(),
    archivedIDs: store.getArchivedIDs(),
    language: store.getLanguage(),
    userInfo: userInfo,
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
// 语言只在本地是“跟随系统”时采用云端的；头像昵称按各自字段时间戳取较新的。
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

  // 头像昵称按字段时间戳分别合并；本地临时头像（上传失败降级）不被较旧的
  // 云端资料覆盖，云端较新的 cloud:// 头像则正常采用。
  var localInfo = _currentUserInfo();
  var remoteInfo = store.normalizeUserInfo(data && data.userInfo) || _emptyUserInfo();
  var nickSource = remoteInfo.nickUpdatedAt > localInfo.nickUpdatedAt ? remoteInfo : localInfo;
  var keepLocalAvatar = !!(localInfo.avatarLocalOnly && localInfo.avatarUrl &&
    localInfo.avatarUpdatedAt >= remoteInfo.avatarUpdatedAt);
  var avatarSource = keepLocalAvatar
    ? localInfo
    : (remoteInfo.avatarUpdatedAt > localInfo.avatarUpdatedAt ? remoteInfo : localInfo);
  var syncedAvatarUrl = localInfo.syncedAvatarUrl || '';
  var syncedAvatarUpdatedAt = localInfo.syncedAvatarUpdatedAt || 0;
  if (_isCloudFile(remoteInfo.avatarUrl) && remoteInfo.avatarUpdatedAt >= syncedAvatarUpdatedAt) {
    syncedAvatarUrl = remoteInfo.avatarUrl;
    syncedAvatarUpdatedAt = remoteInfo.avatarUpdatedAt;
  }
  if (!keepLocalAvatar && _isCloudFile(avatarSource.avatarUrl) &&
      avatarSource.avatarUpdatedAt >= syncedAvatarUpdatedAt) {
    syncedAvatarUrl = avatarSource.avatarUrl;
    syncedAvatarUpdatedAt = avatarSource.avatarUpdatedAt;
  }
  store.setUserInfo({
    nickName: nickSource.nickName || '',
    avatarUrl: avatarSource.avatarUrl || '',
    nickUpdatedAt: nickSource.nickUpdatedAt || 0,
    avatarUpdatedAt: avatarSource.avatarUpdatedAt || 0,
    updatedAt: Math.max(nickSource.nickUpdatedAt || 0, avatarSource.avatarUpdatedAt || 0),
    custom: !!(nickSource.custom || avatarSource.custom),
    avatarLocalOnly: keepLocalAvatar,
    syncedAvatarUrl: syncedAvatarUrl,
    syncedAvatarUpdatedAt: syncedAvatarUpdatedAt
  });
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
  saveNickname: saveNickname,
  saveAvatar: saveAvatar,
  pushNow: pushNow,
  schedulePush: schedulePush,
  pull: pull,
  pullIfStale: pullIfStale,
  syncNow: syncNow,
  getSyncStatus: getSyncStatus
};
