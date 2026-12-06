// Test only cache/landing scripts. Never execute the exploit or payloads.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const root = path.resolve(__dirname, '..');
let checks = 0;
function harness(status, firmware = '14.02', online = true) {
  let time = 0, next = 0;
  const tasks = new Map(), nodes = {}, events = {}, navigations = [], store = {};
  const cache = {UNCACHED:0, IDLE:1, CHECKING:2, DOWNLOADING:3, UPDATEREADY:4, OBSOLETE:5,
    status, addEventListener(n,f){(events[n] ||= []).push(f);}, removeEventListener(n,f){events[n]=(events[n]||[]).filter(v=>v!==f);}, swapCache(){this.status=1;}, update(){}};
  function node(id){return nodes[id] ||= {style:{},textContent:'',innerHTML:'',checked:true,
    addEventListener(n,f){this[n]=f;},querySelector(){return {value:'goldhen'};}};}
  const location = {search:'',pathname:'/',reload(){navigations.push('reload');},replace(u){navigations.push(u);}};
  Object.defineProperty(location,'href',{set(u){navigations.push(u);}});
  const storage = {getItem(k){return store[k] || null;},setItem(k,v){store[k]=v;},removeItem(k){delete store[k];}};
  function timer(f, ms, interval){const id=++next;tasks.set(id,{f,at:time+ms,ms,interval});return id;}
  const context = {document:{getElementById:node,documentElement:{hasAttribute(){return true;}},body:{},querySelectorAll(){return [];}},
    navigator:{userAgent:`Mozilla/5.0 (PlayStation 4 ${firmware})`,onLine:online},location,
    sessionStorage:storage,localStorage:storage,history:{replaceState(){}},console,
    setTimeout:(f,ms)=>timer(f,ms,false),setInterval:(f,ms)=>timer(f,ms,true),
    clearTimeout:id=>tasks.delete(id),clearInterval:id=>tasks.delete(id),
    addEventListener(){},removeEventListener(){},hkT:s=>s,applicationCache:cache};
  context.window=context;vm.createContext(context);
  return {cache,nodes,navigations,context,
    run(source){vm.runInContext(source,context);},
    emit(n,state){cache.status=state;const event={type:n,loaded:5,total:10};for(const f of events[n]||[])f(event);if(cache['on'+n])cache['on'+n](event);},
    advance(ms){const end=time+ms;while(true){const due=[...tasks].filter(([,t])=>t.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!due)break;const [id,t]=due;time=t.at;if(t.interval)t.at+=t.ms;else tasks.delete(id);t.f();}time=end;}
  };
}
const launch = fs.readFileSync(path.join(root,'1402/launch.js'),'utf8');
for (const initial of [0,2,3]) {
  const h=harness(initial);h.run(launch);h.advance(30000);
  assert.deepEqual(h.navigations,[], 'must not leave an incomplete initial cache');
  h.emit('progress',3);assert(h.nodes.cache.textContent.includes('50'));
  h.emit('cached',1);assert.deepEqual(h.navigations,['jb.html?afterglow=run&mode=goldhen']);checks++;
}
for (const online of [true,false]) {
  const h=harness(2,'14.02',online);h.run(launch);h.advance(5000);h.emit('error',1);
  assert.deepEqual(h.navigations,['jb.html?afterglow=run&mode=goldhen']);checks++;
}
for (const state of [0,5]) {
  const h=harness(2);h.run(launch);h.advance(5000);h.emit('error',state);h.advance(30000);
  assert.deepEqual(h.navigations,[],'an error without installed cache must stop');checks++;
}
{
 const h=harness(3);h.run(launch);h.advance(5000);h.emit('updateready',4);
 assert.deepEqual(h.navigations,['reload']);checks++;
}
{
 const h=harness(1,'13.00');h.run(launch);h.advance(30000);assert.deepEqual(h.navigations,[]);checks++;
}
for(const route of ['700','900']) for(const suffix of ['','5']) {
 const html=fs.readFileSync(path.join(root,route,`cache${suffix}.html`),'utf8');
 const script=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]).find(s=>s.includes('var appCache ='));
 for(const online of [true,false]) {
  const h=harness(2,'9.00',online);h.run(script);h.emit('error',1);h.advance(1500);
  assert.deepEqual(h.navigations,[`index${suffix}.html`]);checks++;
 }
 const h=harness(2);h.run(script);h.emit('error',0);h.advance(1500);assert.deepEqual(h.navigations,[]);checks++;
 const ready=harness(1);ready.run(script);ready.advance(1500);assert.deepEqual(ready.navigations,[`index${suffix}.html`]);checks++;
}
for(const [route,fw] of [['1300','13.00'],['1352','13.52']]) {
 const html=fs.readFileSync(path.join(root,route,'index.html'),'utf8');
 const script=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]).find(s=>s.includes('var stateEl'));
 const h=harness(2,fw,true);h.run(script);h.emit('error',1);h.advance(1000);
 assert(h.navigations.length>0,route+' must proceed with installed cache');checks++;
}
for(const [route,url] of [['1400','jb.html?log=1&afterglow=run&mode=goldhen'],['1402','jb.html?afterglow=run&mode=goldhen']]) {
 const text=fs.readFileSync(path.join(root,route,'cache.appcache'),'utf8');
 const entries=text.split(/\r?\n/).map(l=>l.split(/\s/)[0]);
 assert(entries.includes('./'));assert(entries.includes(url));checks++;
}
function inline(route, marker) {
 return [...fs.readFileSync(path.join(root,route),'utf8').matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]).find(s=>s.includes(marker));
}
for(const [route,fw] of [['1300','13.00'],['1352','13.52']]) for(const initial of [0,2,3]) {
 const h=harness(initial,fw);h.run(inline(route+'/index.html','var stateEl'));
 h.advance(65000);assert.deepEqual(h.navigations,[]);
 h.emit('cached',1);h.advance(1000);assert(h.navigations.includes('reload'),'late cached event must remain active');checks++;
}
for(const initial of [1,2,3]) {
 const h=harness(initial,'14.00',false);h.run(inline('1400/index.html','var leaving = false'));
 if(initial!==1){h.advance(65000);assert.deepEqual(h.navigations,[]);h.emit(initial===2?'error':'cached',1);}
 h.advance(500);assert.deepEqual(h.navigations,['jb.html?log=1&afterglow=run&mode=goldhen']);checks++;
}
for(const initial of [0,2,3]) {
 const h=harness(initial,'5.05');h.run(inline('505/index.html','var host505Started'));
 // Replace only the final exploit entry point with a spy; test actual cache controller.
 let runs=0;h.context.run505Once=()=>runs++;h.context.start505Host();
 h.advance(65000);assert.equal(runs,0);h.emit('cached',1);h.advance(1000);assert.equal(runs,1);checks++;
}
for(const build of ['latest','stable']) {
 const script=fs.readFileSync(path.join(root,'css',build,'includes/script.js'),'utf8');
 for(const state of [0,2,3]) {
  const h=harness(state,'9.00',false);h.run(script);h.advance(65000);
  assert.notEqual(h.nodes.autoJbLabel.textContent,'İşlem yapılıyor');
  h.emit('cached',1);h.advance(1000);assert.deepEqual(h.navigations,['reload']);checks++;
 }
 const update=harness(2,'9.00');update.run(script);update.emit('error',4);update.advance(1000);
 assert.deepEqual(update.navigations,['reload']);checks++;
 const statusScript=inline('css/'+build+'/index.html',"var cache = window.applicationCache;");
 const empty=harness(0,'9.00',false);empty.run(statusScript);assert.notEqual(empty.nodes.cache.className,'cacheok');checks++;
}
console.log(`${checks} offline cache regression cases passed`);
