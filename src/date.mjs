export const DAY = 86_400_000;
export const weekdays = '日月火水木金土';

const eras = [
  ['令和', 2019, '2019-05-01'],
  ['平成', 1989, '1989-01-08'],
  ['昭和', 1926, '1926-12-25'],
  ['大正', 1912, '1912-07-30'],
  ['明治', 1868, '1873-01-01'],
];

const eraNames = eras.map(([name]) => name).join('|');
const timePattern = String.raw`\d{1,2}(?::\d{2}(?::\d{2})?|時(?:\s*\d{1,2}分)?(?:\s*\d{1,2}秒)?)`;
const compactPattern = String.raw`(?:\d{4})?\d{4}(?!\d)`;
const listNumber = new RegExp(String.raw`(?<!\d|\d[./:-])(?!${compactPattern}\.)\d+\.`, 'g');
const datePattern = [
  String.raw`(?:${eraNames})(?:元|\d+)年\d+月\d+日|\d{4}年\d+月\d+日`,
  String.raw`\d{4}/\d+(?:/\d+)?|\d{4}-\d{1,2}-\d+`,
  // ハイフンの後ろが日付として読める桁数なら、期間の区切りにできるようにする。
  String.raw`\d{4}-(?!\d{1,2}(?!\d)|${compactPattern})\d+(?:-\d+)?`,
  String.raw`\d+月\d+日|\d{1,2}(?:/|-(?!${compactPattern}))\d+|\d+日`,
  String.raw`${compactPattern}(?!年)|\d{1,2}`,
].join('|');
const tokens = new RegExp(
  String.raw`(?<time>(?<![\d/])(?:${timePattern})(?!\d))|\[(?<count>\d+)営業日\]|(?<![\d/])(?<date>${datePattern})(?![\d/])(?:\s*\((?<label>[日月火水木金土祝休])\))?`, 'gu'
);

export function civilDate(year, month, day) {
  const result = new Date(0);
  result.setUTCFullYear(year, month - 1, day);
  return result;
}

export function dateKey(day) {
  return day.toISOString().split('T')[0];
}

export function checkedDate(year, month, day) {
  const result = civilDate(year, month, day);
  if (year < 1 || year > 9999 || result.getUTCFullYear() !== year ||
      result.getUTCMonth() + 1 !== month || result.getUTCDate() !== day) {
    throw new Error(`${year}年${month}月${day}日は存在しません。`);
  }
  return result;
}

function eraOf(day) {
  const key = dateKey(day);
  return eras.find(([, , start]) => key >= start);
}

function parseDate(value, base) {
  const japanese = value.match(new RegExp(`^(${eraNames})(元|[0-9]+)年([0-9]+)月([0-9]+)日$`));
  if (japanese) {
    const [, name, number, month, day] = japanese;
    if (number.length > 3 || month.length > 2 || day.length > 2) {
      throw new Error(`${value}の日付形式が不正です。`);
    }
    const [, startYear] = eras.find(([era]) => era === name);
    const yearOfEra = number === '元' ? 1 : Number(number);
    const result = checkedDate(startYear + yearOfEra - 1, Number(month), Number(day));
    if (!yearOfEra || eraOf(result)?.[0] !== name) {
      throw new Error(`${value}は元号の範囲外です。`);
    }
    return result;
  }
  const year = base.getUTCFullYear();
  const compact = /^(?:(\d{4}))?(\d{2})(\d{2})$/.exec(value);
  if (compact) {
    const [, fullYear, month, day] = compact;
    return checkedDate(Number(fullYear ?? year), Number(month), Number(day));
  }
  const fields = value.replace(/日$/, '').split(/[\/年月-]/);
  if (fields.at(-1).length > 2 ||
      (fields.length === 3 && fields[1].length > 2) ||
      (fields.length === 2 && fields[0].length > 2)) {
    throw new Error(`${value}の日付形式が不正です。`);
  }
  const parts = fields.map(Number);
  if (parts.length === 3) return checkedDate(...parts);
  if (parts.length === 2) return checkedDate(year, ...parts);
  return checkedDate(year, base.getUTCMonth() + 1, parts[0]);
}

export function calendarDay(day, { holidays, organization }) {
  const key = dateKey(day);
  const holiday = holidays[key.slice(0, 4)]?.[key.slice(5)];
  const { closed, open } = organization;
  const weekday = weekdays[day.getUTCDay()];
  if (Object.hasOwn(closed, key)) return { color: 'red', label: '休', name: closed[key], business: false };
  if (Object.hasOwn(open, key)) return { color: '', label: weekday, name: open[key], business: true };
  if (holiday) return { color: 'red', label: '祝', name: holiday, business: false };
  return {
    color: weekday === '日' ? 'red' : weekday === '土' ? 'blue' : '',
    label: weekday,
    business: weekday !== '日' && weekday !== '土',
  };
}

function validateLabel(day, label, { holidays, organization }) {
  const key = dateKey(day);
  const year = key.slice(0, 4);
  if (!label) return;
  if (label === '祝') {
    if (!Object.hasOwn(holidays, year)) throw new Error(`${year}年の祝日データがありません。`);
    if (!Object.hasOwn(holidays[year], key.slice(5))) {
      throw new Error(`${key}は日本の祝日・休日ではありません。`);
    }
  } else if (label === '休') {
    if (!Object.hasOwn(organization.closed, key)) {
      throw new Error(`${key}は組織の休業日に登録されていません。`);
    }
  } else if (label !== weekdays[day.getUTCDay()]) {
    throw new Error(`${key}は${weekdays[day.getUTCDay()]}曜日です。`);
  }
}

function countBusinessDays(start, end, settings) {
  let count = 0;
  for (let time = +start; time <= +end; time += DAY) {
    const day = new Date(time);
    if (!Object.hasOwn(settings.holidays, dateKey(day).slice(0, 4))) return null;
    if (calendarDay(day, settings).business) count++;
  }
  return count;
}

export function parseInput(input, settings, now = new Date()) {
  // 丸数字は NFKC で通常の数字になるため、先に空白へ置き換える。
  const text = input.replace(/[⓪①-⑳㉑-㉟㊱-㊿]/gu, ' ').normalize('NFKC')
    .replace(listNumber, ' ');
  const matches = [...text.matchAll(tokens)];
  const dates = matches.filter(({ groups }) => groups.date);
  const notes = matches.filter(({ groups }) => groups.count);
  if (!dates.length) throw new Error('日付を読み取れませんでした。');
  const [first, second] = dates;
  const isRange = dates.length === 2 &&
    /^\s*[~\-]\s*$/.test(text.slice(first.index + first[0].length, second.index));
  if (dates.length > 1 && !isRange) throw new Error('日付や期間の候補が複数あります。');

  const today = civilDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
  const start = parseDate(first.groups.date, today);
  const end = isRange ? parseDate(second.groups.date, start) : null;
  if (end && end < start) {
    throw new Error('終了日が開始日より前です。月や年をまたぐ場合は終了日の年月も入力してください。');
  }
  validateLabel(start, first.groups.label, settings);
  if (end) validateLabel(end, second.groups.label, settings);
  const businessDays = end ? countBusinessDays(start, end, settings) : null;
  if (notes.length) {
    const [note] = notes;
    if (!end || notes.length > 1 || text.slice(second.index + second[0].length, note.index).trim() ||
        note.index < second.index + second[0].length) {
      throw new Error('営業日数は期間の直後に1つだけ入力してください。');
    }
    if (businessDays === null) throw new Error('祝日データがないため営業日数を確認できません。');
    if (Number(note.groups.count) !== businessDays) {
      throw new Error(`この期間は${businessDays}営業日です。`);
    }
  }
  return { start, end, businessDays };
}

export function formatResult({ start, end, businessDays }, settings, options) {
  const { format, withWeekday, replaceWeekday, abbreviation, withBusinessDays } = options;
  function formatDate(day, omitYear = false, omitMonth = false) {
    const [year, month, date] = dateKey(day).split('-');
    let value;
    if (format === 'japanese' || format === 'gregorian-kanji') {
      let yearLabel = year;
      if (format === 'japanese') {
        const era = eraOf(day);
        if (!era) throw new Error('和暦への変換は1873/01/01(水)以降に対応しています。');
        const [name, firstYear] = era;
        const eraYear = Number(year) - firstYear + 1;
        yearLabel = `${name}${eraYear === 1 ? '元' : eraYear}`;
      }
      value = (omitYear ? '' : `${yearLabel}年`) +
        (omitMonth ? '' : `${Number(month)}月`) + `${Number(date)}日`;
    } else {
      value = [!omitYear && year, !omitMonth && month, date].filter(Boolean)
        .join(format === 'compact' ? '' : format === 'hyphen' ? '-' : '/');
    }
    if (!withWeekday) return value;
    const label = replaceWeekday ? calendarDay(day, settings).label : weekdays[day.getUTCDay()];
    return `${value}(${label})`;
  }
  const first = formatDate(start);
  if (!end) return first;
  const sameYear = start.getUTCFullYear() === end.getUTCFullYear();
  const sameEra = format !== 'japanese' || eraOf(start) === eraOf(end);
  const omitYear = abbreviation !== 'none' && sameYear && sameEra;
  const omitMonth = omitYear && abbreviation === 'month' && start.getUTCMonth() === end.getUTCMonth();
  const suffix = withBusinessDays && businessDays !== null ? ` [${businessDays}営業日]` : '';
  const separator = format === 'compact' ? '-' : '～';
  return `${first}${separator}${formatDate(end, omitYear, omitMonth)}${suffix}`;
}

export function validateSettings(organization, holidays) {
  function object(value, path) {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error(`${path}はJSONオブジェクトで指定してください。`);
    }
    return Object.entries(value);
  }
  function entry(key, name, path) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
    if (!match) throw new Error(`${path}の日付形式が不正です。`);
    try {
      checkedDate(...match.slice(1).map(Number));
    } catch (error) {
      throw new Error(`${path}の日付が不正です。 ${error.message}`);
    }
    if (typeof name !== 'string' || !name.trim()) {
      throw new Error(`${path}の名称を入力してください。`);
    }
  }
  object(organization, 'organization');
  for (const group of ['closed', 'open']) {
    for (const [key, name] of object(organization[group], `organization.${group}`)) {
      entry(key, name, `organization.${group}.${key}`);
    }
  }
  for (const key of Object.keys(organization.closed)) {
    if (Object.hasOwn(organization.open, key)) {
      throw new Error(`${key}が休業日と臨時営業日の両方に登録されています。`);
    }
  }
  for (const [year, days] of object(holidays, 'holidays')) {
    if (!/^\d{4}$/.test(year) || year === '0000') throw new Error(`holidaysの年「${year}」が不正です。`);
    for (const [monthDay, name] of object(days, `holidays.${year}`)) {
      entry(`${year}-${monthDay}`, name, `holidays.${year}.${monthDay}`);
    }
  }
}
