// node scan.js <scene> [step] : renders a small frame every 0.25 s and lists the dark ones (a camera stuck inside a wall). Only planned cuts to black may show up.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import puppeteer from 'puppeteer-core';
const sc=process.argv[2], step=Number(process.argv[3]||0.25);const root=path.resolve('.');const ty={'.js':'text/javascript','.html':'text/html'};
const srv=http.createServer((q,r)=>{const p=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(!p.startsWith(root)||!fs.existsSync(p)){r.writeHead(404);return r.end();}r.writeHead(200,{'Content-Type':ty[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(0);
fs.writeFileSync('scan.html',`<!doctype html><body><script type="module">import * as S from './${sc}';window.S=S;window.ready=true;</script>`);
const b=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage();p.on('pageerror',e=>console.error('ERR',e.message));
await p.goto(`http://localhost:${srv.address().port}/scan.html`);await p.waitForFunction('window.ready===true',{timeout:60000});await p.evaluate(()=>document.fonts.ready);
const D=await p.evaluate(()=>S.duration);const out=[];
for(let t=0;t<D;t+=step){const r=await p.evaluate(t=>{S.renderFrame(t);const c=document.querySelector('canvas:last-of-type'),o=document.createElement('canvas');o.width=54;o.height=96;const x=o.getContext('2d');x.drawImage(c,0,0,54,96);const d=x.getImageData(0,20,54,50).data;let s=0;for(let i=0;i<d.length;i+=4)s+=d[i]*.3+d[i+1]*.59+d[i+2]*.11;const sh=S.shots.find(q=>t>=q.t0&&t<q.t1);return [s/(d.length/4),sh?sh.name:'?']},t);out.push([t.toFixed(2),Math.round(r[0]),r[1]]);}
console.log(out.filter(o=>o[1]<30).map(o=>o.join(' ')).join('\n')||'no dark frames');console.log('min',Math.min(...out.map(o=>o[1])));await b.close();srv.close();
