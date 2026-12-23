import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { cp, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

test('配布用HTMLのCSPは外部通信を許可せず、HTMLとCSSに外部参照がない', async (t) => {
  const folder = await mkdtemp(join(tmpdir(), 'datelens-build-'));
  t.after(() => rm(folder, { recursive: true, force: true }));
  await Promise.all(['src', 'data'].map((name) =>
    cp(new URL(`../${name}/`, import.meta.url), join(folder, name), { recursive: true })));
  const build = fileURLToPath(new URL('../build.mjs', import.meta.url));
  await promisify(execFile)(process.execPath, [build], { cwd: folder });
  const html = await readFile(join(folder, 'dist/datelens.html'), 'utf8');

  // shortcut: 生成したHTMLの定型構造を検査する。任意のHTMLを検査する場合はパーサーを使う。
  const markup = html.replace(/<!--[\s\S]*?-->|(<script\b(?:[^"'<>]|"[^"]*"|'[^']*')*>)[\s\S]*?<\/script\s*>/gi, '$1');
  const head = markup.split('</head>', 1)[0];
  const policy = head.match(/<meta http-equiv="Content-Security-Policy" content="([^"]*)">/i)?.[1] ?? '';
  assert.match(policy, /^default-src 'none'; script-src 'sha256-[A-Za-z0-9+/]{43}='; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'$/);

  const icon = /<link rel="icon" type="image\/png" sizes="192x192" href="data:image\/png;base64,([A-Za-z0-9+/]+={0,2})">/;
  const iconData = await readFile(new URL('../src/icon.png', import.meta.url), 'base64');
  assert.equal(head.match(icon)?.[1], iconData, 'favicon が HTML に埋め込まれていません。');
  assert.match(head.slice(0, head.search(icon)), /id="organization"[\s\S]*id="holidays"/,
    '組織と祝日の設定を favicon より前に置きます。');

  const reference = /<[a-z][\w:-]*(?:[^"'<>]|"[^"]*"|'[^']*')*[\s/](?:(?:href|xlink:href)\s*=(?!\s*["']?#)|(?:src|srcset|imagesrcset|poster|background|data|ping|action|formaction|manifest|srcdoc)\s*=)/i;
  assert.equal(markup.replace(icon, '').match(reference)?.[0], undefined, 'HTMLに外部参照の属性があります。');
  assert.equal(markup.match(/<meta\b[^>]*\shttp-equiv\s*=\s*["']?refresh\b/i)?.[0], undefined,
    'HTMLに自動転送を指定するmeta要素があります。');

  const styles = markup.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>|\sstyle\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi);
  for (const [, block, doubleQuoted, singleQuoted, unquoted] of styles) {
    const css = block ?? doubleQuoted ?? singleQuoted ?? unquoted;
    assert.equal(css.match(/@import\b|\b(?:url|image-set)\s*\(/i)?.[0], undefined, 'CSSに外部参照があります。');
  }
});
