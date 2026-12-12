// utils/bank.js — 题库（内置兜底 + 本地缓存 + 远程后台更新）
// 核心功能离线可用：包内 data/bundled-bank.json / bundled-papers.json 保证
// 无网络、无缓存、全新安装时也有完整每日题库和最近 5 场真题，永不返回 empty。
// 远程来源：GitHub Sruka/jlpt-n2-ios 仓库 Questions/，依次尝试
// raw.githubusercontent.com → cdn.jsdelivr.net → fastly.jsdelivr.net →
// cdn.jsdmirror.com（后三者均为 jsDelivr GitHub 路径镜像），单次超时 8 秒。

var store = require('./store.js');
var bundledBankData = require('../data/bundled-bank.json');
var bundledPapersData = require('../data/bundled-papers.json');

var RAW_BASE = 'https://raw.githubusercontent.com/Sruka/jlpt-n2-ios/main/Questions';
var CDN_BASE = 'https://cdn.jsdelivr.net/gh/Sruka/jlpt-n2-ios@main/Questions';
var FASTLY_BASE = 'https://fastly.jsdelivr.net/gh/Sruka/jlpt-n2-ios@main/Questions';
var JSDMIRROR_BASE = 'https://cdn.jsdmirror.com/gh/Sruka/jlpt-n2-ios@main/Questions';
var BASES = [RAW_BASE, CDN_BASE, FASTLY_BASE, JSDMIRROR_BASE];
var RAW_PAPERS = RAW_BASE + '/pastpapers.json';
var CDN_PAPERS = CDN_BASE + '/pastpapers.json';

// 模块内缓存，避免重复组装/拉取
var _bank = null;
var _papers = null;

function _sortById(a, b) {
  return a.id < b.id ? -1 : (a.id > b.id ? 1 : 0);
}

// ---- 网络 ----

// wx.request 拉一个 JSON；非 200 或解析失败则 reject
function fetchJSON(url, timeoutMs) {
  timeoutMs = timeoutMs || 8000;
  return new Promise(function (resolve, reject) {
    wx.request({
      url: url,
      method: 'GET',
      dataType: 'json',
      timeout: timeoutMs,
      success: function (res) {
        if (res.statusCode !== 200) {
          reject(new Error('HTTP ' + res.statusCode + ': ' + url));
          return;
        }
        var data = res.data;
        if (typeof data === 'string') {
          try {
            data = JSON.parse(data);
          } catch (e) {
            reject(new Error('JSON parse failed: ' + url));
            return;
          }
        }
        if (data === undefined || data === null) {
          reject(new Error('Empty response: ' + url));
          return;
        }
        resolve(data);
      },
      fail: function (err) {
        reject(new Error('request failed: ' + url + ' ' + (err && err.errMsg ? err.errMsg : '')));
      }
    });
  });
}

// 依次尝试四个镜像（raw → jsDelivr → fastly → jsdmirror），都失败才 reject
function fetchWithFallback(path) {
  var attempt = function (i) {
    return fetchJSON(BASES[i] + '/' + path).catch(function (err) {
      if (i + 1 < BASES.length) return attempt(i + 1);
      throw err;
    });
  };
  return attempt(0);
}

// ---- 组装 ----

// 把 manifest + 各周文件组装成 bank 对象（{sets, byID, meta}）
// 周文件 questions 是扁平数组，按 setDate 分组；组内按 id 排序
function _buildBank(manifest, weeks) {
  var sets = {};
  var byID = {};
  Object.keys(weeks || {}).forEach(function (filename) {
    var week = weeks[filename];
    var questions = (week && week.questions) || [];
    questions.forEach(function (q) {
      if (!q || !q.id || !q.setDate) return;
      byID[q.id] = q;
      if (!sets[q.setDate]) sets[q.setDate] = [];
      sets[q.setDate].push(q);
    });
  });
  Object.keys(sets).forEach(function (date) {
    sets[date].sort(_sortById);
  });
  return { sets: sets, byID: byID, meta: manifest || null };
}

// 把缓存对象（{manifest, weeks, updatedAt}）还原成 bank 对象
function bankFromCache(cache) {
  if (!cache || !cache.manifest || !cache.weeks) return null;
  var bank = _buildBank(cache.manifest, cache.weeks);
  if (!Object.keys(bank.sets).length) return null;
  bank.source = 'cached';
  return bank;
}

// 内置每日题库（data/bundled-bank.json，结构与缓存一致：{manifest, weeks}）
function bankFromBundled() {
  var bank = _buildBank(bundledBankData.manifest, bundledBankData.weeks);
  bank.source = 'bundled';
  return bank;
}

// 合并多个 bank：按 setDate 取并集，参数靠后者优先级更高
// （调用方按 内置 → 缓存 → 远程 传入，即远程 > 缓存 > 内置）。
// 同一 setDate 整套以高优先级为准；byID 从合并后的 sets 重建，避免残留旧题。
function mergeBanks() {
  var sets = {};
  var meta = null;
  for (var i = 0; i < arguments.length; i++) {
    var b = arguments[i];
    if (!b || !b.sets) continue;
    if (b.meta) meta = b.meta;
    Object.keys(b.sets).forEach(function (date) {
      if (b.sets[date] && b.sets[date].length) sets[date] = b.sets[date].slice();
    });
  }
  var byID = {};
  Object.keys(sets).forEach(function (date) {
    sets[date].sort(_sortById);
    sets[date].forEach(function (q) { byID[q.id] = q; });
  });
  return { sets: sets, byID: byID, meta: meta, source: 'bundled' };
}

// 本地可用题库：内置 + 缓存合并，同步返回，永远有数据（app.js 启动用）
function bankFromLocal() {
  var cached = bankFromCache(store.getBankCache());
  var merged = mergeBanks(bankFromBundled(), cached);
  merged.source = cached ? 'cached' : 'bundled';
  return merged;
}

// 把真题 questions 扁平数组组装成 papers 对象（{sessions, byID}）
// 按 setDate 分组为一场，按 setDate 降序（最新在前）
function _buildPapers(questions) {
  var byDate = {};
  var byID = {};
  (questions || []).forEach(function (q) {
    if (!q || !q.id || !q.setDate) return;
    byID[q.id] = q;
    if (!byDate[q.setDate]) byDate[q.setDate] = [];
    byDate[q.setDate].push(q);
  });
  var sessions = Object.keys(byDate).sort().reverse().map(function (date) {
    var qs = byDate[date].sort(_sortById);
    return { setDate: date, count: qs.length, questions: qs };
  });
  return { sessions: sessions, byID: byID };
}

// 把缓存对象（{questions, updatedAt}）还原成 papers 对象
function papersFromCache(cache) {
  if (!cache || !Array.isArray(cache.questions) || !cache.questions.length) return null;
  var papers = _buildPapers(cache.questions);
  if (!papers.sessions.length) return null;
  papers.source = 'cached';
  return papers;
}

// 内置真题子集（data/bundled-papers.json，最近 5 场；联网同步后换全量 30 场）
function papersFromBundled() {
  var papers = _buildPapers(bundledPapersData.questions);
  papers.source = 'bundled';
  papers.bundledOnly = true;
  return papers;
}

// 合并多个 papers：按场次日期取并集，参数靠后者优先级更高
// （内置 → 缓存 → 远程）。同一场整场以高优先级为准；byID 重建。
function mergePapers() {
  var byDate = {};
  for (var i = 0; i < arguments.length; i++) {
    var p = arguments[i];
    if (!p || !p.sessions) continue;
    p.sessions.forEach(function (s) {
      if (s && s.setDate && s.questions && s.questions.length) {
        byDate[s.setDate] = s.questions.slice();
      }
    });
  }
  var questions = [];
  Object.keys(byDate).forEach(function (date) {
    questions = questions.concat(byDate[date]);
  });
  var merged = _buildPapers(questions);
  merged.source = 'bundled';
  merged.bundledOnly = merged.sessions.length <= 5;
  return merged;
}

// 本地可用真题：内置 5 场 + 缓存合并，同步返回，永远有数据（app.js 启动用）
function papersFromLocal() {
  var cached = papersFromCache(store.getPapersCache());
  var merged = mergePapers(papersFromBundled(), cached);
  merged.source = cached ? 'cached' : 'bundled';
  merged.bundledOnly = !cached && merged.sessions.length <= 5;
  return merged;
}

// ---- 每日题库 ----

// 不强制刷新：直接返回内置+缓存合并结果，不等网络。
// 强制刷新：拉远程，成功写缓存并与内置/旧缓存合并（远程优先），
// 失败回退内置+缓存。任何情况下都不返回 empty。
function loadBank(force) {
  force = !!force;
  if (_bank && !force) {
    return Promise.resolve(_bank);
  }
  if (!force) {
    _bank = bankFromLocal();
    return Promise.resolve(_bank);
  }
  return fetchWithFallback('manifest.json').then(function (manifest) {
    var files = (manifest && manifest.files) || [];
    if (!files.length) throw new Error('manifest has no files');
    var jobs = files.map(function (f) {
      return fetchWithFallback(f).then(function (week) {
        return { file: f, data: week };
      });
    });
    return Promise.all(jobs).then(function (results) {
      var weeks = {};
      results.forEach(function (r) {
        weeks[r.file] = r.data;
      });
      var remote = _buildBank(manifest, weeks);
      if (!Object.keys(remote.sets).length) throw new Error('remote bank is empty');
      var cached = bankFromCache(store.getBankCache());
      store.setBankCache({ manifest: manifest, weeks: weeks, updatedAt: Date.now() });
      var merged = mergeBanks(bankFromBundled(), cached, remote);
      merged.source = 'remote';
      _bank = merged;
      return _bank;
    });
  }).catch(function () {
    _bank = bankFromLocal();
    return _bank;
  });
}

function todaySet(bank, dateStr) {
  if (!bank || !bank.sets) return [];
  return bank.sets[dateStr] || [];
}

function getQuestionByID(bank, id) {
  if (!bank || !bank.byID) return null;
  return bank.byID[id] || null;
}

// ---- 真题 ----

// 不强制刷新：直接返回内置 5 场 + 缓存合并结果，不等网络。
// 强制刷新：拉远程全量，成功写缓存并合并（远程优先），
// 失败回退内置+缓存。任何情况下都不返回 empty。
function loadPapers(force) {
  force = !!force;
  if (_papers && !force) {
    return Promise.resolve(_papers);
  }
  if (!force) {
    _papers = papersFromLocal();
    return Promise.resolve(_papers);
  }
  return fetchWithFallback('pastpapers.json').then(function (data) {
    var questions = (data && data.questions) || [];
    if (!questions.length) throw new Error('remote papers are empty');
    var remote = _buildPapers(questions);
    if (!remote.sessions.length) throw new Error('remote papers are empty');
    var cached = papersFromCache(store.getPapersCache());
    store.setPapersCache({ questions: questions, updatedAt: Date.now() });
    var merged = mergePapers(papersFromBundled(), cached, remote);
    merged.source = 'remote';
    merged.bundledOnly = false;
    _papers = merged;
    return _papers;
  }).catch(function () {
    _papers = papersFromLocal();
    return _papers;
  });
}

function getPaperSession(papers, setDate) {
  if (!papers || !papers.sessions) return [];
  for (var i = 0; i < papers.sessions.length; i++) {
    if (papers.sessions[i].setDate === setDate) {
      return papers.sessions[i].questions;
    }
  }
  return [];
}

module.exports = {
  RAW_BASE: RAW_BASE,
  CDN_BASE: CDN_BASE,
  FASTLY_BASE: FASTLY_BASE,
  JSDMIRROR_BASE: JSDMIRROR_BASE,
  BASES: BASES,
  RAW_PAPERS: RAW_PAPERS,
  CDN_PAPERS: CDN_PAPERS,
  fetchJSON: fetchJSON,
  fetchWithFallback: fetchWithFallback,
  loadBank: loadBank,
  todaySet: todaySet,
  getQuestionByID: getQuestionByID,
  loadPapers: loadPapers,
  getPaperSession: getPaperSession,
  bankFromCache: bankFromCache,
  papersFromCache: papersFromCache,
  bankFromBundled: bankFromBundled,
  papersFromBundled: papersFromBundled,
  bankFromLocal: bankFromLocal,
  papersFromLocal: papersFromLocal,
  mergeBanks: mergeBanks,
  mergePapers: mergePapers
};
