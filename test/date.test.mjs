import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { calendarDay, dateKey, formatResult, parseInput, validateSettings } from '../src/date.mjs';

const holidays = JSON.parse(readFileSync(new URL('../data/holidays.json', import.meta.url)));
const settings = { holidays, organization: { closed: {}, open: {} } };
const today = new Date(2026, 7, 10);
const dateLabel = { format: 'slash', withWeekday: true, abbreviation: 'none' };

test('文章から単日・期間を読み取り、日付以外の時刻を除く', () => {
  for (const [input, start, end] of [
    ['提出期限は2026/12/20(日)です。', '2026-12-20'],
    ['2026年の提出期限は12月20日です。', '2026-12-20'],
    ['締切は20です。', '2026-08-20'],
    ['会議は20日 14時から', '2026-08-20'],
    ['会議は20日 14:00から', '2026-08-20'],
    ['受付期間は12/20～24です。', '2026-12-20', '2026-12-24'],
    ['２０２６／１２／２０（日）', '2026-12-20'],
    ['2025/12/20 ～ 24', '2025-12-20', '2025-12-24'],
    ['2026/12/31(木) ～ 2027/01/04(月)', '2026-12-31', '2027-01-04'],
    ['12-20', '2026-12-20'],
    ['12 - 20', '2026-08-12', '2026-08-20'],
    ['12～20', '2026-08-12', '2026-08-20'],
    ...['～', '~', '-', '－'].map((dash) => [`2026-12-20${dash}2026-12-24`, '2026-12-20', '2026-12-24']),
  ]) {
    const result = parseInput(input, settings, today);
    assert.equal(dateKey(result.start), start, input);
    assert.equal(result.end ? dateKey(result.end) : undefined, end, input);
  }
  for (const input of [
    '候補は20と24です。', '候補は2026/12/20と2026/12/24です。', '受付は12/20～24、予備日は25日です。',
  ]) {
    assert.throws(() => parseInput(input, settings, today), /複数/);
  }
  assert.throws(() => parseInput('会議は14:00から', settings, today), /読み取れません/);
});

test('箇条書き番号を除いて単日や期間を読み取る', () => {
  const single = parseInput('12月20日(日)', settings, today);
  for (const input of [
    '①12月20日(日)', '㊿ 12月20日(日)', '1.12月20日(日)', '予定\n　１２． １２月２０日（日）',
    '　①12月20日(日) ②', '予定：①12月20日(日)②', '予定：１．１２月２０日（日） ２．',
    '予定は2026/12/20. ②', '予定は2026-12-20. 2.', '会議は12月20日(日) 14:00.',
  ]) {
    assert.deepEqual(parseInput(input, settings, today), single, input);
  }
  const period = '12/20(日) ～ 24(木) [4営業日]';
  const range = parseInput(period, settings, today);
  assert.deepEqual(parseInput('1. ' + period, settings, today), range);
  assert.deepEqual(parseInput('予定：①' + period + ' ②', settings, today), range);
  assert.throws(() => parseInput('①12月20日(月) ②', settings, today), /日曜日/);
  assert.throws(() => parseInput('①12月20日\n2. 12月24日', settings, today), /複数/);
  assert.throws(() => parseInput('①12月20日 ②12月24日', settings, today), /複数/);
  assert.throws(() => parseInput('1. 締切', settings, today), /読み取れません/);
});

test('区切りなしの年月日と月日を読み取り、日付と曜日を検証する', () => {
  for (const [input, expected] of [
    ['20240229(木)', '2024-02-29'],
    ['予定：１．１２２０（日）', '2026-12-20'],
    ['締切は20261220.', '2026-12-20'],
    ['締切は0101.', '2026-01-01'],
  ]) {
    const result = parseInput(input, settings, today);
    assert.equal(dateKey(result.start), expected, input);
    assert.equal(formatResult(result, settings, { format: 'compact' }), expected.replaceAll('-', ''), input);
  }
  for (const [input, error] of [
    ['20260229', /存在しません/], ['0229', /存在しません/], ['20261220(月)', /日曜日/],
    ['122', /読み取れません/], ['202612200', /読み取れません/],
  ]) {
    assert.throws(() => parseInput(input, settings, today), error, input);
  }
});

test('区切りなしの日付を期間に使い、終了日の年を開始日から補う', () => {
  const expected = parseInput('2026/12/20 ～ 24', settings, today);
  for (const input of ['1220-1224', '1220-24', '12-20-1224', '1220-2026-12-24', '20261220-20261224']) {
    assert.deepEqual(parseInput(input, settings, today), expected, input);
  }
  assert.equal(dateKey(parseInput('1220-12-24', settings, today).start), '1220-12-24');
  assert.equal(dateKey(parseInput('20251220～1224', settings, today).end), '2025-12-24');
  assert.equal(dateKey(parseInput('20261231－20270104', settings, today).end), '2027-01-04');
});

test('うるう年・改元日・曜日と終了日の不一致を検証する', () => {
  assert.equal(dateKey(parseInput('2024/02/29(木)', settings).start), '2024-02-29');
  for (const [input, error] of [
    ['2026/02/29', /存在しません/], ['2026/12/20(月)', /日曜日/],
    ['令和元年4月30日', /元号の範囲外/], ['平成31年5月1日', /元号の範囲外/],
    ['2026/12/31 ～ 01/04', /終了日が開始日より前/],
    ['締切は2026-01-032です。', /日付形式が不正/],
    ['2026/12', /日付形式が不正/],
  ]) {
    assert.throws(() => parseInput(input, settings), error);
  }
  const period = parseInput('平成31年4月30日 ～ 令和元年5月1日', settings);
  assert.equal(formatResult(period, settings, dateLabel), '2019/04/30(火)～2019/05/01(水)');
  assert.equal(formatResult(period, settings, { ...dateLabel, format: 'japanese', abbreviation: 'month' }),
    '平成31年4月30日(火)～令和元年5月1日(水)');
  assert.equal(formatResult(parseInput('2026/12/20(日)', settings), settings, { ...dateLabel, format: 'japanese' }),
    '令和8年12月20日(日)');
});

test('範囲を含めて営業日を数え、終了日の省略と日数注記を往復できる', () => {
  const input = '2026/12/20(日) ～ 24(木)';
  const range = parseInput(input, settings);
  assert.equal(range.businessDays, 4);
  assert.equal(parseInput('2026/09/18(金) ～ 2026/09/24(木)', settings).businessDays, 2);
  assert.equal(parseInput('2026/12/26(土) ～ 2026/12/26(土)', settings).businessDays, 0);
  for (const [options, value] of [
    [{ abbreviation: 'none', withWeekday: false }, '2026/12/20～2026/12/24'],
    [{ abbreviation: 'year', format: 'hyphen', withBusinessDays: true }, '2026-12-20(日)～12-24(木) [4営業日]'],
    [{ abbreviation: 'none', format: 'compact', withWeekday: false }, '20261220-20261224'],
    [{ abbreviation: 'year', format: 'compact', withBusinessDays: true }, '20261220(日)-1224(木) [4営業日]'],
    [{ abbreviation: 'month', format: 'compact', withWeekday: false }, '20261220-24'],
    [{ abbreviation: 'month', format: 'compact' }, '20261220(日)-24(木)'],
    [{ abbreviation: 'month' }, '2026/12/20(日)～24(木)'],
    [{ abbreviation: 'month', format: 'japanese' }, '令和8年12月20日(日)～24日(木)'],
    [{ abbreviation: 'none', format: 'gregorian-kanji', withWeekday: false }, '2026年12月20日～2026年12月24日'],
    [{ abbreviation: 'year', format: 'gregorian-kanji', withBusinessDays: true }, '2026年12月20日(日)～12月24日(木) [4営業日]'],
    [{ abbreviation: 'month', format: 'gregorian-kanji' }, '2026年12月20日(日)～24日(木)'],
  ]) {
    const text = formatResult(range, settings, { ...dateLabel, ...options });
    assert.equal(text, value);
    assert.deepEqual(parseInput(text, settings), range);
  }
  assert.throws(() => parseInput(input + ' [3営業日]', settings), /4営業日/);
  const unknown = parseInput('2027/12/31 ～ 2028/01/05', settings);
  assert.equal(unknown.businessDays, null);
  assert.equal(formatResult(unknown, settings, { ...dateLabel, withBusinessDays: true }),
    '2027/12/31(金)～2028/01/05(水)');
  assert.throws(() => parseInput('2027/12/31 ～ 2028/01/05 [3営業日]', settings), /確認できません/);
});

test('西暦の年月日表記を出力し、再入力できる', () => {
  const options = { ...dateLabel, format: 'gregorian-kanji', replaceWeekday: true };
  for (const [input, expected] of [
    ['令和8年12月25日(金)', '2026年12月25日(金)'],
    ['2026/01/01(木)', '2026年1月1日(祝)'],
    ['0001/01/01', '0001年1月1日(月)'],
  ]) {
    const result = parseInput(input, settings, today);
    const text = formatResult(result, settings, options);
    assert.equal(text, expected);
    assert.deepEqual(parseInput(text, settings, today), result);
  }
});

test('組織の指定、祝日、土日の色・注記・営業日の優先順位を保つ', () => {
  const custom = {
    holidays: { ...holidays, 2026: { ...holidays[2026], '12-26': '祝日のテスト' } },
    organization: { closed: { '2026-12-23': '創立記念日', '2026-01-01': '休業日' }, open: {
      '2026-12-20': '臨時営業日',
    } },
  };
  const options = { ...dateLabel, replaceWeekday: true, abbreviation: 'month' };
  const range = parseInput('2026/12/20(日) ～ 23(水)', custom);
  assert.equal(range.businessDays, 3);
  assert.equal(formatResult(range, custom, options), '2026/12/20(日)～23(休)');
  assert.equal(formatResult(range, custom, { ...options, replaceWeekday: false }), '2026/12/20(日)～23(水)');
  assert.equal(formatResult(range, custom, { ...options, withWeekday: false }), '2026/12/20～23');
  assert.deepEqual(parseInput('2026/12/20(日) ～ 23(休)', custom), range);
  assert.throws(() => parseInput('2026/12/23(休)', settings), /登録されていません/);
  assert.throws(() => parseInput('2026/12/23(祝)', custom), /祝日・休日ではありません/);
  const newYear = parseInput('01/01(祝)', custom, today);
  assert.equal(calendarDay(newYear.start, custom).color, 'red');
  assert.equal(formatResult(newYear, custom, options), '2026/01/01(休)');
  assert.equal(formatResult(newYear, settings, options), '2026/01/01(祝)');
  const openHoliday = { ...settings, organization: { closed: {}, open: { '2026-01-01': '臨時営業日' } } };
  const openRange = parseInput('2026/01/01(祝) ～ 01(祝)', openHoliday);
  assert.equal(openRange.businessDays, 1);
  assert.equal(calendarDay(openRange.start, openHoliday).color, '');
  assert.equal(formatResult(openRange, openHoliday, options), '2026/01/01(木)～01(木)');
  const saturday = parseInput('2026/12/26', settings).start;
  assert.equal(calendarDay(saturday, settings).color, 'blue');
  assert.equal(calendarDay(saturday, custom).color, 'red');
  assert.equal(calendarDay(range.start, custom).color, '');
});

test('編集した設定の構造、日付、名称と重複を検証する', () => {
  assert.doesNotThrow(() => validateSettings(settings.organization, holidays));
  for (const [organization, data, error] of [
    [{ closed: null, open: {} }, holidays, /JSONオブジェクト/],
    [{ closed: { '2026-01-01': '休業日' }, open: { '2026-01-01': '営業日' } }, holidays, /両方/],
    [{ closed: { '2026-02-29': '休業日' }, open: {} }, holidays, /日付が不正/],
    [settings.organization, { 2026: { '01-01': '' } }, /名称/],
  ]) {
    assert.throws(() => validateSettings(organization, data), error);
  }
});
