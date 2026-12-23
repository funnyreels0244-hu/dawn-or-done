// node qa.js <scene> <outPrefix> [times...] : stills only
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import puppeteer from 'puppeteer-core';
const [sc,out,...ts]=process.argv.slice(2);const root=path.resolve('.');const ty={'.js':'text/javascript','.html':'text/html'};
const srv=http.createServer((q,r)=>{const p=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(!p.startsWith(root)||!fs.existsSync(p)){r.writeHead(404);return r.end();}r.writeHead(200,{'Content-Type':ty[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(0);
fs.writeFileSync('qa.html',`<!doctype html><body><script type="module">import * as S from './${sc}';window.S=S;window.ready=true;</script>`);
const b=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage();p.on('pageerror',e=>console.error('ERR',e.message));p.on('console',m=>console.log(m.text()));
await p.goto(`http://localhost:${srv.address().port}/qa.html`);await p.waitForFunction('window.ready===true',{timeout:60000});await p.evaluate(()=>document.fonts.ready);
let list=ts.map(Number);if(!list.length)list=await p.evaluate(()=>S.shots.map(s=>s.t0+(s.t1-s.t0)*.6));
const names=await p.evaluate(l=>l.map(t=>S.shots.find(s=>t>=s.t0&&t<s.t1)?.name),list);
fs.mkdirSync(out,{recursive:true});let i=0;for(const t of list){const d=await p.evaluate(t=>{S.renderFrame(t);const c=document.querySelector('canvas:last-of-type'),o=document.createElement('canvas');o.width=360;o.height=640;const x=o.getContext('2d');x.drawImage(c,0,0,360,640);return o.toDataURL('image/jpeg',.9).split(',')[1]},t);fs.writeFileSync(`${out}/${String(i++).padStart(3,'0')}.jpg`,Buffer.from(d,'base64'));}
console.log(names.map((n,i)=>i+':'+n+'@'+list[i].toFixed(1)).join(' '));await b.close();srv.close();
// With no times given it renders one still per shot at 60% of the shot. Tile them: ffmpeg -i out/%03d.jpg -vf "scale=270:-1,tile=9x2" sheet%d.png
