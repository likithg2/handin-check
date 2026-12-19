import {readFileSync, mkdirSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {Script} from 'node:vm';
import assert from 'node:assert/strict';

const root = fileURLToPath(new URL('../',import.meta.url));
const read = name => readFileSync(join(root,name),'utf8').replaceAll('\r\n','\n');
let html = read('index.html');
const css = read('style.css');
html = html.replace('<link rel="stylesheet" href="style.css">', () => '<style>'+css+'</style>');
for (const name of ['checks.js','app.js']) {
  const js = read(name);
  new Script(js,{filename:name});
  assert.doesNotMatch(js,/<\/script/i);
  html = html.replace('<script src="'+name+'"></script>', () => '<script>'+js+'</script>');
}
assert.equal(html.split('<script>').length,3);
assert.doesNotMatch(html,/<(?:link|script|img)\b[^>]*(?:href|src)=/i);
assert.ok(html.includes("connect-src 'none'"));
mkdirSync(join(root,'dist'),{recursive:true});
writeFileSync(join(root,'dist','Handin-Check.html'),html);
console.log('Built dist/Handin-Check.html · '+ Buffer.byteLength(html) + ' bytes');
