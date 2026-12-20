import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { updateHolidays } from '../update-holidays.mjs';

// 内閣府CSVと同じShift_JISで見出しと1955年の2件を保存したサンプル。
const sample = Buffer.from(
  '8d9196af82cc8f6a93fa81458b7893fa8c8e93fa2c8d9196af82cc8f6a93fa81458b7893fa96bc8fcc0d0a' +
  '313935352f312f312c8cb393fa0d0a313935352f31312f32332c8bce984a8ab48ed382cc93fa0d0a', 'hex'
);

test('CSV更新は全件の検証後にJSONを置き換え、失敗時は既存データを保持する', async (t) => {
  const folder = await mkdtemp(join(tmpdir(), 'datelens-holidays-'));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const path = join(folder, 'holidays.json');
  await writeFile(path, '{}');
  await assert.rejects(updateHolidays(path, async () => new Response(null, { status: 503 })), /HTTP 503/);
  const truncated = sample.subarray(0, sample.lastIndexOf('1955/11/23,'));
  await assert.rejects(updateHolidays(path, async () => new Response(truncated)), /欠けています/);
  assert.equal(await readFile(path, 'utf8'), '{}');
  assert.deepEqual(await updateHolidays(path, async () => new Response(sample)), ['1955']);
  assert.deepEqual(JSON.parse(await readFile(path, 'utf8')), {
    1955: { '01-01': '元日', '11-23': '勤労感謝の日' },
  });
});
