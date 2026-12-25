// node page.js id1 id2 ... -> idle-scenes.html, self-contained, scenes in that order
const fs = require('fs'), ids = process.argv.slice(2);
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Islet idle scenes</title>
<style>:root{--bg:#14151b;--line:#333644;--ink:#f1f1f5;--dim:#a9acbb}body{margin:0;padding:24px 16px 40px;background:var(--bg);color:var(--ink);font:15px/1.45 "Segoe UI",system-ui,sans-serif}
header,main{max-width:1160px;margin:auto}header{display:flex;justify-content:space-between;align-items:center;gap:16px;margin-bottom:20px}h1{font-size:21px;margin:0}h2{font-size:17px;margin:0}p{margin:2px 0 0;color:var(--dim)}
main{display:grid;gap:26px}canvas{image-rendering:pixelated;display:block}.big{width:100%;border-radius:14px}.row{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:10px}.real{border-radius:8px;flex:none}
button{font:inherit;color:var(--ink);background:#20222b;border:1px solid var(--line);border-radius:8px;padding:10px 18px;cursor:pointer}button:focus-visible{outline:2px solid #8fb7ff;outline-offset:2px}@media(max-width:560px){.real{display:none}}</style>
<header><div><h1>Islet idle scenes</h1><p>Drawn at the island's real pixel count. The small one on the right is taskbar size.</p></div><button id="play">Pause</button></header><main></main>
<script>${fs.readFileSync('engine.js', 'utf8')}</script>${ids.map(i => `<script>${fs.readFileSync('scenes/' + i + '.js', 'utf8')}</script>`).join('')}
<script>const ids=${JSON.stringify(ids)},main=document.querySelector('main'),dpr=devicePixelRatio||1;
const v=ids.map((id,n)=>{if(n===6)main.insertAdjacentHTML('beforeend','<h1>The other version of each</h1>');const s=PX.scenes[id],e=document.createElement('article');e.innerHTML='<canvas class="big" width="232" height="42" role="img"></canvas><div class="row"><div><h2></h2><p></p></div><canvas class="real" width="232" height="42" aria-hidden="true"></canvas></div>';e.querySelector('h2').textContent=(n+1)+'. '+s.title;e.querySelector('p').textContent=s.note;const[b,r]=e.querySelectorAll('canvas');b.setAttribute('aria-label',s.title+': '+s.note);r.style.width=232/dpr+'px';r.style.height=42/dpr+'px';main.append(e);return{s,g:PX.Canvas(232,42),e,b:b.getContext('2d'),r:r.getContext('2d'),seen:true}});
const io=new IntersectionObserver(l=>l.forEach(x=>v.find(o=>o.e===x.target).seen=x.isIntersecting));v.forEach(o=>io.observe(o.e));
let t=5,last=0,on=!matchMedia('(prefers-reduced-motion: reduce)').matches;const b=document.getElementById('play');
function draw(all){v.forEach(o=>{if(!o.seen&&!all)return;o.s.draw(o.g,t);const im=new ImageData(new Uint8ClampedArray(o.g.image(o.s.levels)),232,42);o.b.putImageData(im,0,0);o.r.putImageData(im,0,0)})}
b.onclick=()=>{on=!on;b.textContent=on?'Pause':'Play'};b.textContent=on?'Pause':'Play';
function loop(n){const d=n-last;if(d>45){last=n;if(on){t+=Math.min(d,100)/1000;draw()}}requestAnimationFrame(loop)}draw(true);requestAnimationFrame(loop);</script></html>`;
fs.writeFileSync('idle-scenes.html', html); console.log(ids.length + ' scenes, ' + html.length + ' bytes');
