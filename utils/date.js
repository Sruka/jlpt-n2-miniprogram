// utils/date.js — 日期纯函数，不依赖 i18n，不依赖 wx

function _pad(n) {
  return n < 10 ? '0' + n : '' + n;
}

function _fmt(d) {
  return d.getFullYear() + '-' + _pad(d.getMonth() + 1) + '-' + _pad(d.getDate());
}

// 今天 YYYY-MM-DD（本地时区）
function todayStr() {
  return _fmt(new Date());
}

// 解析 YYYY-MM-DD（本地时区，避免 new Date('YYYY-MM-DD') 被当成 UTC）
function toDate(s) {
  var parts = String(s).split('-');
  return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
}

function addDays(s, n) {
  var d = toDate(s);
  d.setDate(d.getDate() + n);
  return _fmt(d);
}

// M月d日，如 12月10日
function formatMonthDay(s) {
  var d = toDate(s);
  return (d.getMonth() + 1) + '月' + d.getDate() + '日';
}

// YYYY年M月D日
function formatFull(s) {
  var d = toDate(s);
  return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日';
}

// 0（周日）–6（周六）
function weekdayIndex(s) {
  return toDate(s).getDay();
}

function isSameDay(a, b) {
  return String(a) === String(b);
}

module.exports = {
  todayStr: todayStr,
  toDate: toDate,
  addDays: addDays,
  formatMonthDay: formatMonthDay,
  formatFull: formatFull,
  weekdayIndex: weekdayIndex,
  isSameDay: isSameDay
};
