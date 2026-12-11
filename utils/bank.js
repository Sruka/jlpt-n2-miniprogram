// utils/bank.js — 题库拉取与缓存（wx.request，超时 15 秒）
// 题库来源：GitHub Sruka/jlpt-n2-ios 仓库 Questions/，raw 优先、jsDelivr 兜底。

var store = require('./store.js');

var RAW_BASE = 'https://raw.githubusercontent.com/Sruka/jlpt-n2-ios/main/Questions';
var CDN_BASE = 'https://cdn.jsdelivr.net/gh/Sruka/jlpt-n2-ios@main/Questions';
var RAW_PAPERS = RAW_BASE + '/pastpapers.json';
var CDN_PAPERS = CDN_BASE + '/pastpapers.json';

// 模块内缓存，避免重复拉取
var _bank = null;
var _papers = null;

function _sortById(a, b) {
  return a.id < b.id ? -1 : (a.id > b.id ? 1 : 0);
}

// ---- 网络 ----

// wx.request 拉一个 JSON；非 200 或解析失败则 reject
function fetchJSON(url, timeoutMs) {
  timeoutMs = timeoutMs || 15000;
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

// 先 RAW_BASE，再 CDN_BASE；都失败则 reject
function fetchWithFallback(path) {
  return fetchJSON(RAW_BASE + '/' + path).catch(function () {
    return fetchJSON(CDN_BASE + '/' + path);
  });
}

// ---- 组装 ----

// 把 manifest + 各周文件组装成 bank 对象（{sets, byID, meta}）
// 周文件 questions 是扁平数组，按 setDate 分组；组内按 id 排序
function _buildBank(manifest, weeks) {
  var sets = {};
  var byID = {};
  Object.keys(weeks).forEach(function (filename) {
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
// 供 app.js onLaunch 同步读缓存用；loadBank 内部也用它
function bankFromCache(cache) {
  if (!cache || !cache.manifest || !cache.weeks) return null;
  var bank = _buildBank(cache.manifest, cache.weeks);
  bank.source = 'cached';
  return bank;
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
  if (!cache || !Array.isArray(cache.questions)) return null;
  var papers = _buildPapers(cache.questions);
  papers.source = 'cached';
  return papers;
}

// ---- 每日题库 ----

function loadBank(force) {
  force = !!force;
  // 已加载且不强制刷新：直接返回模块内缓存
  if (_bank && !force) {
    return Promise.resolve(_bank);
  }
  // 有本地缓存且不强制刷新：用缓存，不联网
  if (!force) {
    var cached = bankFromCache(store.getBankCache());
    if (cached) {
      _bank = cached;
      return Promise.resolve(_bank);
    }
  }
  // 拉 manifest，再拉全部周文件，合并后写缓存
  return fetchWithFallback('manifest.json').then(function (manifest) {
    var files = (manifest && manifest.files) || [];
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
      store.setBankCache({ manifest: manifest, weeks: weeks, updatedAt: Date.now() });
      var bank = _buildBank(manifest, weeks);
      bank.source = 'remote';
      _bank = bank;
      return _bank;
    });
  }).catch(function () {
    // 拉取失败：用缓存；缓存也没有则返回空，source='empty'
    var fallback = bankFromCache(store.getBankCache());
    if (fallback) {
      _bank = fallback;
      return _bank;
    }
    _bank = { sets: {}, byID: {}, meta: null, source: 'empty' };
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

function loadPapers(force) {
  force = !!force;
  if (_papers && !force) {
    return Promise.resolve(_papers);
  }
  if (!force) {
    var cached = papersFromCache(store.getPapersCache());
    if (cached) {
      _papers = cached;
      return Promise.resolve(_papers);
    }
  }
  return fetchJSON(RAW_PAPERS).catch(function () {
    return fetchJSON(CDN_PAPERS);
  }).then(function (data) {
    var questions = (data && data.questions) || [];
    store.setPapersCache({ questions: questions, updatedAt: Date.now() });
    var papers = _buildPapers(questions);
    papers.source = 'remote';
    _papers = papers;
    return _papers;
  }).catch(function () {
    var fallback = papersFromCache(store.getPapersCache());
    if (fallback) {
      _papers = fallback;
      return _papers;
    }
    _papers = { sessions: [], byID: {}, source: 'empty' };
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
  RAW_PAPERS: RAW_PAPERS,
  CDN_PAPERS: CDN_PAPERS,
  fetchJSON: fetchJSON,
  fetchWithFallback: fetchWithFallback,
  loadBank: loadBank,
  todaySet: todaySet,
  getQuestionByID: getQuestionByID,
  loadPapers: loadPapers,
  getPaperSession: getPaperSession,
  // 额外导出（SPEC 契约之外）：供 app.js onLaunch 同步读缓存还原用
  bankFromCache: bankFromCache,
  papersFromCache: papersFromCache
};
