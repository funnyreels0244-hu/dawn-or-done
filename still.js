// node still.js <scene> <outDir> <times or shot names...> : full-size stills (shot names render at 50% of the shot). Used by the nightly self-review.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import puppeteer from 'puppeteer-core';
const [sc,out,...ts]=process.argv.slice(2);const root=path.resolve('.');const ty={'.js':'text/javascript','.html':'text/html'};
const srv=http.createServer((q,r)=>{const p=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(!p.startsWith(root)||!fs.existsSync(p)){r.writeHead(404);return r.end();}r.writeHead(200,{'Content-Type':ty[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(0);
const PG=`still_${process.pid}.html`;fs.writeFileSync(PG,`<!doctype html><body><script type="module">import * as S from './${sc}';window.S=S;window.ready=true;</script>`);
const b=await puppeteer.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
try{const p=await b.newPage();p.on('pageerror',e=>console.error('ERR',e.message));p.on('console',m=>console.log(m.text().slice(0,900)));
await p.goto(`http://localhost:${srv.address().port}/${PG}`);await p.waitForFunction('window.ready===true',{timeout:60000});await p.evaluate(()=>document.fonts.ready);
fs.mkdirSync(out,{recursive:true});let i=0;for(const a of ts){const [nm,f]=a.split('@');const t=isNaN(nm)?await p.evaluate((n,f)=>{const s=S.shots.find(s=>s.name===n);return s?s.t0+(s.t1-s.t0)*f:null},nm,Number(f??0.5)):Number(nm);if(t===null){console.log('no shot',a);continue;}
const t0=Date.now();const d=await p.evaluate(t=>{S.renderFrame(t);return document.querySelector('canvas:last-of-type').toDataURL('image/jpeg',.9).split(',')[1]},t);fs.writeFileSync(`${out}/${String(i++).padStart(3,'0')}_${String(nm).replace(/\W/g,'_')}.jpg`,Buffer.from(d,'base64'));console.log(a,t.toFixed(2),Date.now()-t0+'ms');}
}finally{await b.close();srv.close();fs.unlinkSync(PG);}
