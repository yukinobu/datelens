import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { validateSettings } from './src/date.mjs';

const [template, source, organization, holidays, icon] = await Promise.all([
  ...['src/index.html', 'src/date.mjs', 'data/organization.json', 'data/holidays.json']
    .map((path) => readFile(path, 'utf8')),
  readFile('src/icon.png', 'base64'),
]);
validateSettings(JSON.parse(organization), JSON.parse(holidays));

const replacements = {
  ORGANIZATION: organization.trim().replaceAll('<', '\\u003c'),
  HOLIDAYS: holidays.trim().replaceAll('<', '\\u003c'),
  DATE: source.replace(/^export /gm, '').trimEnd(),
};
const html = template.replace('ICON_BASE64', icon)
  .replace(/<!-- (ORGANIZATION|HOLIDAYS|DATE) -->/g, (_, name) => replacements[name]);
const script = html.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
const hash = createHash('sha256').update(script).digest('base64');
await mkdir('dist', { recursive: true });
await writeFile('dist/datelens.html', html.replace('SCRIPT_HASH', hash));
console.log('dist/datelens.html を作成しました。');
