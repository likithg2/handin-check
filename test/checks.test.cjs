const {test} = require('node:test');
const assert = require('node:assert/strict');
const {spawnSync} = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const {inspect,counts,rules,dimensions} = require('../checks.js');
function file(name,value) {
  const bytes = Buffer.from(value);
  return {name,size:bytes.length,bytes};
}
const report = (n,name='report.md') => file(name,'test '.repeat(n));
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');

test('word limits are inclusive across 501 generated cases',()=>{
  for(let n=0;n<=500;n++){
    const r = inspect('report',report(n));
    assert.equal(!r.issues.length,n>=200 && n<=250,'words='+n);
  }
});
test('formatting, links, Unicode and raw tokens',()=>{
  assert.deepEqual(counts('# Report\n1. [Hello world](https://example.org) **café** 東京'),{raw:7,words:5});
  assert.equal(counts("We're on-time. 2.5 cases.").words,4);
});
test('whitespace cannot pass',()=>assert.ok(inspect('report',file('report.md','  \n ')).issues.length));
test('long pasted tokens and unfinished links',()=>{
  const input = '['.repeat(50000) + 'word'.repeat(50000);
  assert.equal(inspect('report',file('report.md',input)).words,1);
});
test('raw count warning is separate',()=>{
  const r = inspect('report',file('report.md','# ' + 'item '.repeat(250)));
  assert.equal(r.issues.length,0);
  assert.equal(r.reminders.length,1);
});
test('missing file',()=>assert.match(inspect('image',null).issues[0],/Choose/));
test('empty file',()=>assert.match(inspect('report',report(0)).issues[0],/empty/));
test('size limit checked before reading',()=>{
  const r = inspect('report',{size:10000001,get bytes(){throw Error('unexpected read');}});
  assert.match(r.issues[0],/10 MB/);
});
test('exactly one decimal MB is accepted',()=>{
  const f = file('report.md','test '.repeat(200).padEnd(1000000,' '));
  assert.deepEqual(inspect('report',f,{mb:1}).issues,[]);
});
test('partial read',()=>assert.match(inspect('report',{...report(200),size:501}).issues[0],/Read/));
test('invalid byte sequences and binary text',()=>{
  for(const bytes of [[0,1],[0xc0,0xaf]]) assert.match(inspect('report',file('report.md',bytes)).issues[0],/UTF/);
});
test('rename suggestion preserves file',()=>{
  const f = report(210,'wrong.MD');
  assert.equal(inspect('report',f).rename,'report.md');
  assert.equal(f.name,'wrong.MD');
  assert.equal(inspect('report',report(210,'report.md.txt')).rename,undefined);
});
test('possible email generates a reminder without exposing it',()=>{
  const r=inspect('report',file('report.md','example@example.org'));
  assert.equal(r.reminders.length,1);
  assert.ok(!JSON.stringify(r).includes('example.org'));
});
test('only safe rule fields',()=>{
  for (const bad of [{filename:'../lab.md'},{filename:'NUL.md'},{min:251},{width:0},{bogus:true},{image:1},{mb:21},{mb:1.1},null,[]]) assert.throws(()=>rules(bad));
  assert.equal(rules({filename:'lab 04.md'}).filename,'lab 04.md');
});
test('PNG width boundary and mismatched types',()=>{
  assert.deepEqual(dimensions(png),{format:'png',width:1,height:1});
  assert.deepEqual(inspect('image',file('a.PNG',png),{width:1}).issues,[]);
  assert.match(inspect('image',file('a.png',png)).issues[0],/800/);
  assert.match(inspect('image',file('a.jpg',png)).issues[0],/disagree/);
});
test('JPEG segment length, progressive frames and offset',()=>{
  const b = Buffer.from([0,255,216,255,224,0,4,0,0,255,194,0,8,8,1,0,4,0,1]).subarray(1);
  assert.deepEqual(dimensions(b),{format:'jpeg',width:1024,height:256});
  for(let i=0;i<b.length;i++) assert.equal(dimensions(b.subarray(0,i)),null);
});
test('truncated and malformed inputs never throw',()=>{
  for(let i=0;i<33;i++) assert.equal(dimensions(png.subarray(0,i)),null);
  for(let i=0;i<256;i++) assert.doesNotThrow(()=>dimensions(Buffer.from([255,216,255,i,0,0])));
});
test('CLI reports separate policy and input failures without content',t=>{
  const tmp=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'handin-'));
  t.after(()=>fs.rmSync(tmp,{recursive:true,force:true}));
  const run=(...args)=>spawnSync(process.execPath,[path.resolve(__dirname,'../cli.cjs'),...args],{cwd:tmp,encoding:'utf8'});
  fs.writeFileSync(path.join(tmp,'report.md'),'student '.repeat(220));
  fs.writeFileSync(path.join(tmp,'rules.json'),'{"image":false}');
  const good=run('report.md','-','rules.json');
  assert.equal(good.status,0);
  assert.equal(JSON.parse(good.stdout).passed,true);
  assert.ok(!good.stdout.includes('student'));
  assert.equal(run('report.md').status,1);
  assert.equal(run('missing.md').status,2);
});
