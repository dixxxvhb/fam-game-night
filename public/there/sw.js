// Are we there yet? Opens with no signal, and hands Lenny's notes to the lock screen.
const C='awty-e0a57fad',F=['./','index.html','day.bin','icon.png','manifest.json'],H={"./": "a59dc0ba10ceaaa4", "index.html": "a59dc0ba10ceaaa4", "day.bin": "8e33db358c8b05fa"},keep=()=>caches.open('awty-keep');
// the server can hand out a new worker and an old page for a few minutes after a ship. Only keep the page this worker was built with.
const same=async(f,r)=>!H[f]||[...new Uint8Array(await crypto.subtle.digest('SHA-256',await r.arrayBuffer()))].map(x=>x.toString(16).padStart(2,'0')).join('').startsWith(H[f]);
const fill=async()=>{const c=await caches.open(C),need=async f=>{if(await c.match(f))return;const r=await fetch(new Request(f,{cache:'reload'}));if(!r.ok||!await same(f,r.clone()))throw new Error('not yet '+f);await c.put(f,r)};await Promise.all(['./','day.bin'].map(need));Promise.allSettled(F.map(need))};
// a request caught in the takeover can die (seen on Chromium, never on WebKit). shell.html asks again, so leave that in.
self.addEventListener('install',e=>e.waitUntil(fill().then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('awty-')&&x!==C&&x!=='awty-keep').map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;if(e.request.mode==='navigate')e.waitUntil(fill().catch(()=>{}));e.respondWith(caches.open(C).then(c=>c.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).then(n=>{if(n.ok&&new URL(e.request.url).origin===location.origin)c.put(e.request,n.clone());return n}))))});
const pages=()=>self.clients.matchAll({type:'window',includeUncontrolled:true}).then(a=>a.filter(c=>c.url.startsWith(self.registration.scope)));
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch(x){}
  e.waitUntil(Promise.all([self.registration.showNotification(d.t||'Lenny',{body:d.b||'psst',icon:'icon.png',tag:d.g||'lenny',renotify:true,data:{v:d.v||'home'}}),keep().then(c=>c.put('got',new Response('1'))),pages().then(a=>a.forEach(p=>p.postMessage({got:1}))),Promise.resolve(self.navigator.setAppBadge?.(1)).catch(()=>{})]))});
self.addEventListener('notificationclick',e=>{e.notification.close();const v=e.notification.data?.v||'home';
  e.waitUntil(pages().then(async a=>{if(a[0]){await a[0].focus().catch(()=>{});a[0].postMessage({go:v});return}
    let k='';try{k=await(await(await keep()).match('key')).text()}catch(x){}return self.clients.openWindow('./#'+(k?k+'.'+(v==='home'?'road':v):''))}))});
