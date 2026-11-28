const CACHE="thapar-study-os-v2-cache-3";const ASSETS=["./","./index.html","./features.js","./manifest.webmanifest"];self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS))));self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k))))));self.addEventListener("fetch",e=>{if(e.request.method!=="GET")return;const u=new URL(e.request.url);if(u.origin!==location.origin)return;e.respondWith(caches.match(e.request).then(c=>c||fetch(e.request).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(cache=>cache.put(e.request,copy))}return r}).catch(()=>caches.match("./index.html"))))});
self.addEventListener("periodicsync",event=>{if(event.tag==="study-os-deadlines")event.waitUntil(checkDeadlineNotifications())});
async function checkDeadlineNotifications(){
  if(!("Notification"in self)||Notification.permission!=="granted"||!("indexedDB"in self))return;
  const state=await new Promise((resolve,reject)=>{const r=indexedDB.open("study-os-reminders",1);r.onupgradeneeded=()=>r.result.createObjectStore("state");r.onsuccess=()=>{const db=r.result,tx=db.transaction("state","readonly"),q=tx.objectStore("state").get("snapshot");q.onsuccess=()=>{resolve(q.result||null);db.close()};q.onerror=()=>reject(q.error)};r.onerror=()=>reject(r.error)}).catch(()=>null);
  if(!state)return;
  const now=Date.now();
  for(const task of (state.tasks||[])){
    if(task.done||!task.due)continue;
    const due=new Date(task.due+"T23:59:00").getTime();
    if(due<now||due-now>24*60*60*1000)continue;
    const tag="study-deadline-"+task.id+"-"+task.due;
    const existing=await self.registration.getNotifications({tag});
    if(!existing.length)await self.registration.showNotification("Study OS: deadline coming up",{body:(task.title||"A task")+" is due "+task.due,tag,data:{url:"./"}});
  }
}
self.addEventListener("notificationclick",event=>{event.notification.close();event.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(clients=>{for(const c of clients){if("focus"in c)return c.focus()}return self.clients.openWindow("./")}))});
