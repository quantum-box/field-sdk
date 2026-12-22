// Chrome ウェブストアに出す zip を作る: node scripts/package.mjs
// 手元の開発用・PR の確認用のアドレスを外し、動くのに要るファイルだけを入れる。
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const STORE_MATCHES = ['https://fieldv2.txcloud.app/*', 'https://app.txfield.com/*'];
const FILES = ['background.js', 'content.js', 'protocol.js', 'icons'];

export function storeManifest(manifest) {
  return {
    ...manifest,
    content_scripts: manifest.content_scripts.map((script) => ({ ...script, matches: STORE_MATCHES })),
  };
}

const script = fileURLToPath(import.meta.url);
if (process.argv[1] && path.resolve(process.argv[1]) === script) {
  const root = path.join(path.dirname(script), '..');
  const manifest = storeManifest(JSON.parse(readFileSync(path.join(root, 'manifest.json'), 'utf8')));
  const out = path.join(root, 'dist', 'package');
  rmSync(path.join(root, 'dist'), { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  for (const file of FILES) cpSync(path.join(root, file), path.join(out, file), { recursive: true });
  writeFileSync(path.join(out, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  const zip = path.join(root, 'dist', `tachyon-field-helper-${manifest.version}.zip`);
  execFileSync('zip', ['-q', '-r', '-X', zip, '.'], { cwd: out });
  console.log(zip);
}
