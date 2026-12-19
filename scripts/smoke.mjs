import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
const pages = new Map(['/test/browser.html','/dist/Handin-Check.html'].map(path =>
  [path,readFileSync(new URL('..'+path,import.meta.url))]));
const server = createServer((request,response)=>{
  const data = pages.get(request.url);
  response.writeHead(data ? 200 : 404,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
  response.end(data);
});
server.listen(4177,'127.0.0.1',()=>console.log('Open http://127.0.0.1:4177/test/browser.html · closes in five minutes'));
setTimeout(()=>server.close(),300000).unref();
