import {readFileSync, mkdirSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';

const root = fileURLToPath(new URL('../',import.meta.url));
const read = name => readFileSync(join(root,name),'utf8').replaceAll('\r\n','\n');
const sourceHash = text => "'sha256-" + createHash('sha256').update(text).digest('base64') + "'";
let html = read('index.html');
const css = read('style.css');
assert.doesNotMatch(css,/<\/style/i);
html = html.replace('<link rel="stylesheet" href="style.css">', () => '<style>'+css+'</style>');
const hashes = [];
for (const name of ['checks.js','app.js']) {
  const js = read(name);
  // Parse exactly the bytes being embedded. Never run the application in the builder.
  execFileSync(process.execPath, ['--check', '-'], {input:js});
  assert.doesNotMatch(js,/<\/script/i);
  hashes.push(sourceHash(js));
  html = html.replace('<script src="'+name+'"></script>', () => '<script>'+js+'</script>');
}
// The portable release permits only these exact embedded scripts and stylesheet.
html = html.replace("script-src 'self'", "script-src " + hashes.join(' '))
  .replace("style-src 'self'", "style-src " + sourceHash(css));
assert.ok(html.includes("script-src " + hashes.join(' ') + ';'));
assert.ok(html.includes("style-src " + sourceHash(css) + ';'));
assert.equal(html.split('<script>').length,3);
assert.doesNotMatch(html,/<(?:link|script|img)\b[^>]*(?:href|src)=/i);
assert.ok(html.includes("connect-src 'none'"));
mkdirSync(join(root,'dist'),{recursive:true});
writeFileSync(join(root,'dist','Handin-Check.html'),html);
console.log('Built dist/Handin-Check.html · '+ Buffer.byteLength(html) + ' bytes');
