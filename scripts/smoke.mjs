import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
const pages = new Map(['/test/browser.html','/dist/Handin-Check.html'].map(path =>
  [path,readFileSync(new URL('..'+path,import.meta.url))]));
const ci = process.argv.includes('--ci');
const server = createServer((request,response)=>{
  if (ci && request.method === 'POST' && request.url === '/result' &&
      request.headers.origin === 'http://127.0.0.1:4177') {
    let message = '';
    request.setEncoding('utf8');
    request.on('data',chunk=>{message=(message+chunk).slice(0,4096);});
    request.on('end',()=>{
      console.log(message);
      const passes = message.split('\n').filter(line=>line.startsWith('PASS '));
      process.exitCode = message.endsWith('ALL PASSED') && passes.length===12 ? 0 : 1;
      response.end('Recorded');
      server.close();
    });
    return;
  }
  if (request.url === '/test/browser.html?ci') request.url = '/test/browser.html';
  const data = pages.get(request.url);
  response.writeHead(data ? 200 : 404,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
  response.end(data);
});
server.listen(4177,'127.0.0.1',()=>console.log(ci ? 'Waiting for browser result' : 'Open http://127.0.0.1:4177/test/browser.html · closes in five minutes'));
setTimeout(()=>{
  if (ci) { console.error('Browser result timed out'); process.exitCode=1; }
  server.close();
},ci ? 60000 : 300000).unref();
