import { mkdtemp, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { checkedDate, dateKey } from './src/date.mjs';

const source = 'https://www8.cao.go.jp/chosei/shukujitsu/syukujitsu.csv';
const header = '国民の祝日・休日月日,国民の祝日・休日名称';

function readHolidays(bytes) {
  const [first, ...rows] = new TextDecoder('shift_jis', { fatal: true })
    .decode(bytes).trimEnd().split(/\r?\n/);
  if (first !== header) throw new Error('CSVの見出しが想定と異なります。');
  const result = {};
  // shortcut: 内閣府のCSVは1行1件。名称が複数行になる場合はCSVの解析方法を変更する。
  for (const [index, row] of rows.entries()) {
    const match = /^(\d{4})\/(\d{1,2})\/(\d{1,2}),("[^"]*(?:""[^"]*)*"|[^",]+)$/.exec(row);
    if (!match) throw new Error(`CSVの${index + 2}行目の形式が不正です。`);
    const [, year, month, day, name] = match;
    const key = dateKey(checkedDate(Number(year), Number(month), Number(day))).slice(5);
    const label = name.startsWith('"') ? name.slice(1, -1).replaceAll('""', '"') : name;
    const dates = (result[year] ??= {});
    if (!label.trim() || Object.hasOwn(dates, key)) {
      throw new Error(`${year}-${key}の名称が空か日付が重複しています。`);
    }
    dates[key] = label;
  }
  const years = Object.keys(result);
  if (!years.length || years.some((year, index) =>
    Number(year) !== 1955 + index || !result[year]['01-01'] || !result[year]['11-23'])) {
    throw new Error('CSVの年または主要な祝日が欠けています。');
  }
  return result;
}

export async function updateHolidays(destination, download = fetch) {
  const response = await download(source, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`CSVを取得できませんでした（HTTP ${response.status}）。`);
  const data = readHolidays(await response.arrayBuffer());
  const temp = await mkdtemp(join(dirname(destination), '.holidays-'));
  try {
    const path = join(temp, 'holidays.json');
    await writeFile(path, JSON.stringify(data, null, 2) + '\n');
    await rename(path, destination);
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
  return Object.keys(data);
}

if (import.meta.main) {
  try {
    const years = await updateHolidays('data/holidays.json');
    console.log(`data/holidays.json を更新しました（${years[0]}年～${years.at(-1)}年）。`);
  } catch (error) {
    console.error(`祝日更新に失敗しました。 ${error.message}`);
    process.exitCode = 1;
  }
}
