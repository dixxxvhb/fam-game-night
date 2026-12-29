// Are we there yet? Opens with no signal, and hands Lenny's notes to the lock screen.
const C='awty-29f326be',F=['./','index.html','day.bin','icon.png','manifest.json'],keep=()=>caches.open('awty-keep');
const fill=async()=>{const c=await caches.open(C),need=async f=>await c.match(f)||c.add(new Request(f,{cache:'reload'}));await Promise.all(['./','day.bin'].map(need));Promise.allSettled(F.map(need))};
self.addEventListener('install',e=>e.waitUntil(fill().then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('awty-')&&x!==C&&x!=='awty-keep').map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;if(e.request.mode==='navigate')e.waitUntil(fill().catch(()=>{}));e.respondWith(caches.open(C).then(c=>c.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request).then(n=>{if(n.ok&&new URL(e.request.url).origin===location.origin)c.put(e.request,n.clone());return n}))))});
const pages=()=>self.clients.matchAll({type:'window',includeUncontrolled:true}).then(a=>a.filter(c=>c.url.startsWith(self.registration.scope)));
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch(x){}
  e.waitUntil(Promise.all([self.registration.showNotification(d.t||'Lenny',{body:d.b||'psst',icon:'icon.png',tag:d.g||'lenny',renotify:true,data:{v:d.v||'home'}}),keep().then(c=>c.put('got',new Response('1'))),pages().then(a=>a.forEach(p=>p.postMessage({got:1}))),Promise.resolve(self.navigator.setAppBadge?.(1)).catch(()=>{})]))});
self.addEventListener('notificationclick',e=>{e.notification.close();const v=e.notification.data?.v||'home';
  e.waitUntil(pages().then(async a=>{if(a[0]){await a[0].focus().catch(()=>{});a[0].postMessage({go:v});return}
    let k='';try{k=await(await(await keep()).match('key')).text()}catch(x){}return self.clients.openWindow('./#'+(k?k+'.'+(v==='home'?'road':v):''))}))});
