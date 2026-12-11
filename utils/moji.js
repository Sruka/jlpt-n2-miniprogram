// utils/moji.js
// Moji 辞书查词（api.mojidict.com，Parse 接口）。不做发音：
// tts-fetch 匿名调用拿不到音频，不做发音按钮。
var MOJI_BASE = 'https://api.mojidict.com/parse/functions';
var MOJI_APP_ID = 'E62VyFVLMiW7kvbtVq3p';

function post(path, body) {
  return new Promise(function (resolve, reject) {
    wx.request({
      url: MOJI_BASE + path,
      method: 'POST',
      header: {
        'Content-Type': 'application/json',
        'X-Parse-Application-Id': MOJI_APP_ID
      },
      data: body,
      success: function (res) {
        if (res.statusCode < 200 || res.statusCode >= 300) {
          reject(new Error('Moji request failed: ' + res.statusCode));
          return;
        }
        resolve(res.data);
      },
      fail: function (err) {
        reject(new Error((err && err.errMsg) || 'Moji request failed'));
      }
    });
  });
}

// 搜索结果列表兼容：先取 result.searchResults，没有取 result.results，
// 再没有取 result 本身是数组的情况。
function pickSearchList(data) {
  var result = (data && data.result !== undefined) ? data.result : data;
  if (!result) {
    return [];
  }
  if (Array.isArray(result.searchResults)) {
    return result.searchResults;
  }
  if (Array.isArray(result.results)) {
    return result.results;
  }
  if (Array.isArray(result)) {
    return result;
  }
  return [];
}

function firstString(value) {
  if (typeof value === 'string') {
    return value;
  }
  return '';
}

// means 数组第一条中文：元素可能是字符串，也可能是对象
//（取 excerpt / means / title 兜底）。
function firstMeaning(means) {
  if (!means) {
    return '';
  }
  if (typeof means === 'string') {
    return means;
  }
  if (Array.isArray(means) && means.length > 0) {
    var first = means[0];
    if (typeof first === 'string') {
      return first;
    }
    if (first && typeof first === 'object') {
      return firstString(first.excerpt) || firstString(first.means)
        || firstString(first.title) || '';
    }
  }
  return '';
}

// 例句兼容：元素可能是字符串，也可能是 {ja, zh} / {sentence, translation} 等对象。
function normalizeExamples(examples) {
  if (!Array.isArray(examples)) {
    return [];
  }
  return examples.slice(0, 2).map(function (ex) {
    if (typeof ex === 'string') {
      return { ja: ex, zh: '' };
    }
    if (ex && typeof ex === 'object') {
      return {
        ja: firstString(ex.ja) || firstString(ex.sentence)
          || firstString(ex.example) || firstString(ex.text) || '',
        zh: firstString(ex.zh) || firstString(ex.translation)
          || firstString(ex.meaning) || ''
      };
    }
    return { ja: '', zh: '' };
  });
}

// getWordDetail(targetId) → {word, reading, partOfSpeech, meaning, examples}
// 字段名做兼容：词取 word/title，读音取 pron，词性取 partOfSpeech/wordType，
// 意思取 excerpt/means[0]，例句取 examples 前 2 条。
function getWordDetail(targetId) {
  return post('/ui-union-apis-word', {
    skipAccessories: false,
    objectId: targetId
  }).then(function (data) {
    var result = (data && data.result !== undefined) ? data.result : data;
    if (!result || typeof result !== 'object') {
      return Promise.reject(new Error('Moji detail empty'));
    }
    return {
      word: firstString(result.word) || firstString(result.title) || '',
      reading: firstString(result.pron) || '',
      partOfSpeech: firstString(result.partOfSpeech) || firstString(result.wordType) || '',
      meaning: firstString(result.excerpt) || firstMeaning(result.means) || '',
      examples: normalizeExamples(result.examples)
    };
  });
}

// searchWord(word) → {candidates: [{targetId, word, reading, partOfSpeech, meaning, examples}]}
// 每个候选调 getWordDetail 拿详情，详情失败时用搜索摘要兜底。
// 词为空、无结果、接口报错时 reject。
function searchWord(word) {
  var text = (word === undefined || word === null) ? '' : String(word).trim();
  if (!text) {
    return Promise.reject(new Error('Moji: empty word'));
  }
  return post('/search-all', {
    types: ['102', '103', '106', '431'],
    text: text
  }).then(function (data) {
    var list = pickSearchList(data);
    if (!list.length) {
      return Promise.reject(new Error('Moji: no results'));
    }
    var jobs = list.map(function (item) {
      var summary = {
        targetId: item.targetId || item.objectId || '',
        word: firstString(item.title) || '',
        reading: firstString(item.pron) || '',
        partOfSpeech: '',
        meaning: firstString(item.excerpt) || '',
        examples: []
      };
      if (!summary.targetId) {
        return Promise.resolve(summary);
      }
      return getWordDetail(summary.targetId).then(function (detail) {
        return {
          targetId: summary.targetId,
          word: detail.word || summary.word,
          reading: detail.reading || summary.reading,
          partOfSpeech: detail.partOfSpeech || summary.partOfSpeech,
          meaning: detail.meaning || summary.meaning,
          examples: (detail.examples && detail.examples.length)
            ? detail.examples : summary.examples
        };
      }).catch(function () {
        // 详情失败时用搜索摘要兜底
        return summary;
      });
    });
    return Promise.all(jobs).then(function (candidates) {
      if (!candidates.length) {
        return Promise.reject(new Error('Moji: no results'));
      }
      return { candidates: candidates };
    });
  });
}

function mojiWebUrl(word) {
  return 'https://www.mojidict.com/search/' + encodeURIComponent(word);
}

module.exports = {
  MOJI_BASE: MOJI_BASE,
  MOJI_APP_ID: MOJI_APP_ID,
  searchWord: searchWord,
  getWordDetail: getWordDetail,
  mojiWebUrl: mojiWebUrl
};
