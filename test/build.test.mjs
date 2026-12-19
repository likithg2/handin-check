import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import '../scripts/build.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url),'utf8');
const policy = html => {
  const raw = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
  return new Map(raw.split(';').map(d => {
    const [name,...allowed] = d.trim().split(/\s+/);
    return [name,allowed];
  }));
};

test('source page uses local assets and keeps connections disabled',()=>{
  const rules = policy(read('index.html'));
  for (const name of ['script-src','style-src']) assert.deepEqual(rules.get(name),["'self'"]);
  for (const name of ['default-src','connect-src','form-action','base-uri']) {
    assert.deepEqual(rules.get(name),["'none'"]);
  }
});

test('portable policy allows exactly the shipped script and style bytes',()=>{
  const html = read('dist/Handin-Check.html');
  const rules = policy(html);
  const blocks = [...html.matchAll(/<(script|style)>([\s\S]*?)<\/\1>/g)];
  for (const [kind,expected] of [['script',2],['style',1]]) {
    const contents = blocks.filter(m=>m[1]===kind).map(m=>m[2]);
    assert.equal(contents.length,expected);
    const allowed = contents.map(content=>"'sha256-"+createHash('sha256').update(content).digest('base64')+"'");
    assert.deepEqual(rules.get(kind+'-src'),allowed);
  }
  assert.deepEqual(rules.get('connect-src'),["'none'"]);
});
