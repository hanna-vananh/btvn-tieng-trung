/* Web bài tập về nhà.
   Thêm buổi mới: tạo thư mục <unit>-<lesson>-<text>/ có data.json và audio/, rồi thêm một dòng vào catalog.json.
   Kiểu game có sẵn (data.json > games[].type): pick, pinyin, memory, tickets, order, speak. */
{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const app=$('#app'),au=$('#au');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const L='ABCD';
const store=s=>({get(k,d=null){try{return JSON.parse(s().getItem(k))??d}catch(e){return d}},set(k,v){try{v==null?s().removeItem(k):s().setItem(k,JSON.stringify(v))}catch(e){}}});
const ses=store(()=>sessionStorage),mem=store(()=>localStorage);
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const stars5=n=>`<span class="st5" role="img" aria-label="${n} trên 5 sao"><i style="width:${Math.min(100,n*20)}%">★★★★★</i>★★★★★</span>`;

/* ---------- students and results, kept on this device ----------
   players: {id:{name}}   log: {id:{'u4-l12-t2/lat-the':[{t,score,st,sub,wrong:[...]}]}} newest last */
const KEEP=15;
const idOf=n=>n.normalize('NFC').trim().replace(/\s+/g,' ').toLowerCase();
let players=mem.get('btvn-players',{}),log=mem.get('btvn-log',{}),who='';
{const w=ses.get('btvn-who');if(w&&players[w])who=w}
const nameNow=()=>players[who]?.name||'';
const tries=key=>log[who]?.[key]||[];
const best=key=>tries(key).reduce((a,x)=>x.st>(a?.st??-1)?x:a,null);
function save(key,x){const L=((log[who]??={})[key]??=[]);L.push({t:Date.now(),...x});L.splice(0,Math.max(0,L.length-KEEP));mem.set('btvn-log',log)}
const when=t=>new Date(t).toLocaleString('vi-VN',{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit',year:'numeric'});

/* ---------- catalog and data ---------- */
let CAT=null,U=null,LS=null,T=null,G=null,DIR='',S=null;const cache={};
const json=u=>fetch(u).then(r=>{if(!r.ok)throw Error(u);return r.json()});
const load=d=>cache[d]??=json(d+'/data.json').catch(e=>{delete cache[d];throw e});
const at=h=>{const p=h.replace(/^#/,'').split('-'),u=CAT.units.find(x=>x.id===p[0]),l=u?.lessons.find(x=>x.id===p[1]),t=l?.texts.find(x=>x.id===p[2]);return{u,l,t,g:t?p.slice(3).join('-'):''}};

/* ---------- sound ---------- */
let ac;
function sfx(ok){try{ac??=new(window.AudioContext||window.webkitAudioContext)();ac.resume();
 const note=(f,t,d,type,v,to)=>{const o=ac.createOscillator(),g=ac.createGain(),s=ac.currentTime+t;o.type=type;o.frequency.setValueAtTime(f,s);if(to)o.frequency.exponentialRampToValueAtTime(to,s+d);g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(v,s+.015);g.gain.exponentialRampToValueAtTime(.001,s+d);o.connect(g).connect(ac.destination);o.start(s);o.stop(s+d+.02)};
 if(ok)[[784,0],[988,.1],[1319,.2]].forEach(([f,t])=>{note(f,t,.45,'sine',.22);note(f*2,t,.25,'sine',.06)});else{note(233,0,.2,'triangle',.28,185);note(175,.22,.34,'triangle',.28,123)}}catch(e){}
 return wait(ok?520:620)}
function playA(id,btn){
  au.pause();au.src=DIR+'/audio/'+id+'.mp3';
  $$('.on').forEach(b=>b.classList.remove('on'));
  if(btn)btn.classList.add('on');
  au.onended=au.onpause=()=>btn&&btn.classList.remove('on');
  return au.play().catch(()=>{btn&&btn.classList.remove('on')});
}
const SPK='<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 18h9l12-10v32L15 30H6z"/><path d="M32 16q6 8 0 16M37 11q11 13 0 26" fill="none" stroke="#1d5f8f" stroke-width="4" stroke-linecap="round"/></svg>';

/* ---------- pages: name, units, lessons, texts, games ---------- */
function chrome(title){
  $('#hdname').textContent=who?'Học sinh: '+nameNow():'';
  $('#crumbhead').innerHTML=title||'Bài tập về nhà';
  $('#tools').innerHTML=who&&!S?'<button id="swap">Đổi tên học sinh</button><a href="#ket-qua">Kết quả của con</a>':'';
  $('#swap')?.addEventListener('click',()=>{who='';ses.set('btvn-who',null);route()});
}
/* ---------- opened inside Zalo, Messenger...: every game works there, but those apps often block the microphone,
   so offer one tap to the phone's own browser. The lesson travels in ?b=, the child's name never does. ---------- */
const HOSTED=!/claude/.test(location.hostname),UA=navigator.userAgent,ANDROID=/Android/.test(UA),IOS=/iPhone|iPad|iPod/.test(UA);
const APP=/Zalo/i.test(UA)?'Zalo':/FBAN|FBAV|FB_IAB|Messenger/.test(UA)?'Facebook':'ứng dụng này';
const INAPP=HOSTED&&(/Zalo|FBAN|FBAV|FB_IAB|Messenger|Instagram|TikTok|musical_ly/i.test(UA)||ANDROID&&/; wv\)/.test(UA)||IOS&&!/Safari\//.test(UA));
const pageUrl=()=>location.origin+location.pathname+(location.hash.length>1?'?b='+encodeURIComponent(location.hash.slice(1)):'');
function outUrl(){const u=pageUrl(),bare=u.replace(/^https?:\/\//,'');
  return ANDROID?`intent://${bare}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(u)};end`:IOS?'x-safari-https://'+bare:u}
const outBox=()=>INAPP?`<div class="card out"><p><b>Con đang mở trong ${APP}.</b> Bài nghe và trò chơi vẫn làm bình thường. Để máy thu âm và chấm bài nói, con bấm nút này nhé:</p>
  <a class="big go send" id="out" href="${esc(outUrl())}">Mở bằng ${IOS?'Safari':'Chrome'}</a>
  <div class="hide" id="outhow"><p>Nếu chưa chuyển được, con bấm dấu ba chấm ở góc màn hình rồi chọn mở bằng trình duyệt. Hoặc chép link rồi dán vào ${IOS?'Safari':'Chrome'}:</p><input type="text" id="outurl" readonly aria-label="Link bài tập" value="${esc(pageUrl())}"><p><button class="back" id="outcp">Chép link</button></p></div></div>`:'';
function wireOut(){
  $('#out')?.addEventListener('click',()=>{stopAll();setTimeout(()=>{if(!document.hidden)$('#outhow')?.classList.remove('hide')},1500)});
  $('#outcp')?.addEventListener('click',async e=>{const b=e.currentTarget,f=$('#outurl');let ok=false;
    try{await navigator.clipboard.writeText(f.value);ok=true}catch(_){f.focus();f.setSelectionRange(0,999);try{ok=document.execCommand('copy')}catch(_){}}
    b.textContent=ok?'Đã chép link':'Con nhấn giữ vào link ở trên để chép nhé'});
}
function login(){
  S=null;chrome();
  app.innerHTML=`<div class="card"><h1>Con tên là gì?</h1><p class="muted">Web lưu điểm từng bài theo tên con. Lần sau con chọn đúng tên này nhé.</p>
  <form id="lf"><p><input id="nm" type="text" maxlength="24" autocomplete="off" required aria-label="Tên của con" placeholder="Ví dụ: Minh Anh"></p><p><button class="big go">Vào làm bài</button></p></form><div id="pl"></div></div>${outBox()}`;
  $('#lf').addEventListener('submit',e=>{e.preventDefault();const n=$('#nm').value.normalize('NFC').trim().replace(/\s+/g,' '),id=idOf(n);if(!id)return;if(!players[id]){players[id]={name:n};mem.set('btvn-players',players)}enter(id)});
  wireOut();list();
}
function enter(id){who=id;ses.set('btvn-who',id);route()}
function list(){
  const a=Object.entries(players);
  $('#pl').innerHTML=a.length?`<h2 style="margin-top:16px">Hoặc chọn tên đã có</h2><div class="pls">${a.map(([id,p])=>`<span><button data-p="${esc(id)}">${esc(p.name)}</button><button class="rm" data-rm="${esc(id)}" aria-label="Xóa tên ${esc(p.name)}">Xóa</button></span>`).join('')}</div>`:'';
  $$('[data-p]').forEach(b=>b.addEventListener('click',()=>enter(b.dataset.p)));
  $$('[data-rm]').forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.rm;
    if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Xóa cả điểm?';setTimeout(()=>{if(b.isConnected){b.dataset.sure='';b.textContent='Xóa'}},4000);return}
    delete players[id];delete log[id];mem.set('btvn-players',players);mem.set('btvn-log',log);list()}));
}
async function progress(texts){let n=0,d=0;for(const dir of texts){try{const x=await load(dir);n+=x.games.length;d+=x.games.filter(g=>tries(dir+'/'+g.k).length).length}catch(e){}}return{n,d}}
function pills(){$$('[data-dirs]').forEach(async p=>{const {n,d}=await progress(p.dataset.dirs.split(','));if(!p.isConnected)return;p.textContent=d>=n&&n?'Đã làm hết '+n+' bài':`Đã làm ${d}/${n} bài`;p.classList.toggle('done',d>=n&&n>0)})}
const dirsU=u=>u.lessons.flatMap(l=>dirsL(u,l)),dirsL=(u,l)=>l.texts.map(t=>[u.id,l.id,t.id].join('-'));
const box=(href,img,b,sub,dirs,side)=>`<a class="unit ${side?'side':''}" href="#${href}"><img src="img/${img}.jpg" alt=""><div><b>${b}</b><span>${sub}</span><br><span class="pill" data-dirs="${dirs.join(',')}">…</span></div></a>`;
const crumb=a=>`<nav class="crumb"><a href="#unit">Tất cả Unit</a>${a.map(([h,t])=>` › ${h?`<a href="#${h}">${t}</a>`:`<b>${t}</b>`}`).join('')}</nav>`;
function pageHome(){chrome();
  app.innerHTML=`<div class="card"><h1>Chào ${esc(nameNow())}!</h1><p class="muted">Con chọn Unit, rồi chọn Lesson và Text cô giao nhé.</p></div>
  <div class="units">${CAT.units.map(u=>box(u.id,u.img,`${u.t} <span class="zh" style="font-size:20px">${u.zh}</span>`,u.lessons.map(l=>`${l.t} · <span class="zh">${l.zh}</span>`).join(', '),dirsU(u))).join('')}</div>`;pills()}
function pageUnit(){chrome(U.t);
  app.innerHTML=crumb([[0,U.t]])+`<div class="units">${U.lessons.map(l=>box(U.id+'-'+l.id,l.img,`${l.t} · <span class="zh" style="font-size:inherit;color:inherit">${l.zh}</span>`,esc(l.vi),dirsL(U,l))).join('')}</div>`;pills()}
function pageLesson(){chrome(`${U.t} · ${LS.t} · <span class="zh">${LS.zh}</span>`);
  app.innerHTML=crumb([[U.id,U.t],[0,LS.t]])+`<div class="units">${LS.texts.map(t=>{const d=[U.id,LS.id,t.id].join('-');return box(d,t.img,t.t,`<span class="zh">${esc(t.vi)}</span>`,[d],1)}).join('')}</div>`;pills()}
const headT=()=>`${U.t} · ${LS.t} · <span class="zh">${LS.zh}</span> · ${T.t}`;
function pageText(D){chrome(headT());
  app.innerHTML=crumb([[U.id,U.t],[U.id+'-'+LS.id,LS.t],[0,T.t]])+`<div class="card"><h1>Bài tập ${T.t}</h1><p class="muted">Con làm lần lượt từng bài. Làm lại được nhiều lần, web giữ điểm cao nhất.</p></div>
  <div class="menu">${D.games.map(g=>{const b=best(DIR+'/'+g.k),n=tries(DIR+'/'+g.k).length;return`<a href="#${DIR}-${g.k}"><span class="n zh" style="background:${g.c}">${g.n}</span><span><b>${g.t}</b><span>${g.d}</span><span style="display:block">${b?`${stars5(b.st)}<br>Cao nhất: ${esc(b.score)} · đã làm ${n} lần`:'Chưa làm'}</span></span></a>`}).join('')}</div>`}
async function pageResults(){chrome('Kết quả của con');
  let h='';
  for(const u of CAT.units)for(const l of u.lessons)for(const t of l.texts){const d=[u.id,l.id,t.id].join('-');let D;try{D=await load(d)}catch(e){continue}
    h+=`<div class="card"><h2>${u.t} · ${l.t} · ${t.t}</h2>${D.games.map(g=>{const a=tries(d+'/'+g.k),b=best(d+'/'+g.k);return`<div class="att"><b>${g.t}</b><br>${a.length?`${stars5(b.st)} Cao nhất: ${esc(b.score)}<details><summary>Xem ${a.length} lần làm</summary>${a.slice().reverse().map(x=>`<p><b>${when(x.t)}</b>: ${esc(x.score)}${x.wrong?.length?`<br>Cần xem lại:</p><ul class="zh">${x.wrong.map(w=>`<li>${esc(w)}</li>`).join('')}</ul>`:'</p>'}`).join('')}</details>`:'<span class="muted">Chưa làm</span>'}</div>`}).join('')}</div>`}
  if(location.hash!=='#ket-qua')return;
  app.innerHTML=crumb([[0,'Kết quả']])+`<div class="card"><h1>${esc(nameNow())}</h1><p class="muted">Điểm được lưu trên máy này. Con dùng máy khác thì điểm bắt đầu lại từ đầu.</p></div>`+h}

/* ---------- shared pieces of a game ---------- */
const backBtn=()=>`<button class="back" data-home>← Về ${T.t}</button>`;
function wireBack(){$$('[data-home]').forEach(b=>b.addEventListener('click',()=>{stopAll();location.hash=DIR}))}
function head(i,n,w='Câu'){return`<div class="top">${backBtn()}<span class="muted">${w} ${i+1}/${n}</span></div><div class="card"><div class="qhead"><span>${G.t}</span></div><div class="bar"><i style="width:${i/n*100}%"></i></div>`}
const rule=t=>`<p class="rule">${t}</p>`;
const nextBtn=(i,n,show,w='Câu tiếp theo')=>`<button class="big go ${show?'':'hide'}" id="nx" style="margin-top:12px">${i+1<n?w+' ➜':'Xem kết quả ➜'}</button>`;
function wireNext(n,draw){$('#nx').addEventListener('click',()=>{stopAll();S.i++;S.i<n?draw():result();scrollTo(0,0)})}
const live=s=>S===s;

/* ---------- pick: listen to a sentence, two tries ---------- */
function startPick(){S={k:G.k,i:0,qs:shuffle(G.qs).map(q=>({...q,order:shuffle([0,1,2,3])})),tries:[]};drawPick()}
function drawPick(){
  const q=S.qs[S.i],n=S.qs.length,t=S.tries[S.i]||[],done=t.includes(q.ans)||t.length>=2;
  app.innerHTML=head(S.i,n)+`
   <div class="play"><button id="p1">▶ Nghe câu</button><button class="slow" id="p2">▶ Nghe chậm</button></div>
   <p class="qz zh">${esc(q.qz)}</p><p class="qv">(${esc(q.qv)})</p>${rule('Con có tối đa 2 lượt chọn cho mỗi câu.')}
   <div class="opts">${q.order.map((j,pos)=>{const o=q.opts[j],cls=t.includes(j)?(j===q.ans?'right':'wrong'):done?(j===q.ans?'right':'dim'):'';
     return`<button class="opt ${cls}" data-j="${j}" ${done||t.includes(j)?'disabled':''}>${q.type==='img'?`<span class="L">${L[pos]}</span><img src="img/${o.img}.jpg" alt="Đáp án ${L[pos]}: ${esc(o.vi)}">`:`<span>${L[pos]}. ${esc(o.vi)}</span>`}</button>`}).join('')}</div>
   <p class="fb" id="fb"></p><div id="lines">${t.map(j=>line(q,j)).join('')}${done&&!t.includes(q.ans)?line(q,q.ans,true):''}</div>${nextBtn(S.i,n,done)}</div>`;
  wireBack();wireLines();
  $('#p1').addEventListener('click',e=>playA(q.id+'-'+q.ans,e.currentTarget));
  $('#p2').addEventListener('click',e=>playA(q.id+'-'+q.ans+'-cham',e.currentTarget));
  $$('.opt').forEach(b=>b.addEventListener('click',()=>pickOne(+b.dataset.j)));
  wireNext(n,drawPick);
  if(t.length)fbText(t.includes(q.ans),t.length);
}
function line(q,j,isKey){const o=q.opts[j],ok=j===q.ans,pos=L[q.order.indexOf(j)];
  return`<div class="said ${ok?'ok':'no'}"><button data-pl="${q.id}-${j}" aria-label="Nghe câu ${pos}">▶</button><div class="tx zh">${esc(o.zh)}<small>${isKey?'Đáp án đúng':'Con chọn'} ${pos} · ${esc(o.vi)} · ${ok?'Đúng':'Chưa đúng'}</small></div></div>`}
function wireLines(){$$('[data-pl]').forEach(b=>b.addEventListener('click',e=>playA(b.dataset.pl,e.currentTarget)))}
function fbText(ok,n){const fb=$('#fb');fb.className='fb '+(ok?'ok':'no');
  fb.textContent=ok?(n===1?'Đúng rồi! Giỏi quá!':'Lần 2 con làm đúng rồi!'):(n>=2?'Hết 2 lượt rồi. Con nghe đáp án đúng nhé.':'Chưa đúng. Con nghe lại và làm thêm 1 lần nữa nhé!')}
async function pickOne(j){
  const s=S,i=S.i,q=S.qs[i],t=S.tries[i]??=[];if(t.includes(j)||t.includes(q.ans)||t.length>=2)return;
  t.push(j);snap();const ok=j===q.ans,here=()=>live(s)&&S.i===i;
  drawPick();sfx(ok);const done=ok||t.length>=2;await wait(650);if(!here())return;
  await playA(q.id+'-'+j);
  if(done&&!ok){await new Promise(r=>{au.onended=r;setTimeout(r,9000)});if(here())playA(q.id+'-'+q.ans)}
  if(done&&here())$('#nx')?.scrollIntoView({behavior:'smooth',block:'nearest'});
}

/* ---------- pinyin: two tries ---------- */
function startPinyin(){
  const a=G.a.map(q=>{const o=shuffle(q.opts);return{id:q.id,zh:q.zh,q:'Nghe và chọn pinyin đúng',opts:o,ans:o.indexOf(q.py)}});
  const b=G.b.map(q=>{const x=shuffle([0,1,2,3]);return{id:q.id,zh:q.zh,q:'Chọn pinyin đúng của từ này',opts:x.map(i=>q.opts[i]),ans:x.indexOf(q.ans),show:true}});
  S={k:G.k,i:0,qs:shuffle(a.concat(b)),tries:[]};drawPinyin();
}
function drawPinyin(){
  const q=S.qs[S.i],n=S.qs.length,t=S.tries[S.i]||[],ok=t.includes(q.ans),done=ok||t.length>=2;
  app.innerHTML=head(S.i,n)+`
   ${q.show?`<p class="hz zh">${esc(q.zh)}</p>`:`<div class="play"><button id="p1">▶ Nghe từ</button></div>`}
   <p class="qz" style="font-size:20px">${esc(q.q)}</p>${rule('Con có tối đa 2 lượt chọn cho mỗi câu.')}
   <div class="opts">${q.opts.map((o,j)=>`<button class="opt py pyf ${t.includes(j)?(j===q.ans?'right':'wrong'):done?(j===q.ans?'right':'dim'):''}" data-j="${j}" ${done||t.includes(j)?'disabled':''}>${esc(o)}</button>`).join('')}</div>
   <p class="fb" id="fb"></p>${done?`<div class="said ${ok?'ok':'no'}"><button data-pl="${q.id}" aria-label="Nghe từ">▶</button><div class="tx"><span class="zh">${esc(q.zh)}</span> <span class="pyf">${esc(q.opts[q.ans])}</span></div></div>`:''}${nextBtn(S.i,n,done)}</div>`;
  wireBack();wireLines();if(t.length)fbText(ok,t.length);
  $('#p1')?.addEventListener('click',e=>playA(q.id,e.currentTarget));
  const s=S,i=S.i;
  $$('.opt').forEach(b=>b.addEventListener('click',async()=>{const t=S.tries[i]??=[],j=+b.dataset.j;if(t.includes(j)||t.includes(q.ans)||t.length>=2)return;
    t.push(j);snap();drawPinyin();const ok=j===q.ans;await sfx(ok);if((ok||t.length>=2)&&live(s)&&S.i===i)playA(q.id)}));
  wireNext(n,drawPinyin);
}

/* ---------- memory tiles: picture + word, picture + sound ---------- */
function startMemory(){S={k:G.k,i:0,miss:0,mixed:{},rounds:G.rounds.map(r=>({cards:shuffle(r.pairs.flatMap((_,w)=>[{w,s:'img'},{w,s:'txt'}])),done:[],seen:[]}))};drawMemory()}
function drawMemory(){
  const R=G.rounds[S.i],st=S.rounds[S.i],n=G.rounds.length,s=S,i=S.i;let open=[],busy=false;
  const face=c=>{const p=R.pairs[c.w];return c.s==='img'?`<img src="img/${p.img}.jpg" alt="">`:R.mode==='loa'?SPK:`<span class="zh">${esc(p.zh)}</span>`};
  app.innerHTML=head(S.i,n,'Vòng')+`<h2>${R.t}</h2>${rule('Càng ít lật nhầm, con càng nhiều sao.')}
   <p class="muted" id="cnt"></p><div class="mem">${st.cards.map((c,x)=>`<button class="tile ${st.done.includes(c.w)?'up ok':''}" data-x="${x}" aria-label="Thẻ ${x+1}"><i class="bk zh">车</i><i class="fr">${face(c)}</i></button>`).join('')}</div>
   <div id="lines"></div>${nextBtn(S.i,n,st.done.length===R.pairs.length,'Vòng tiếp theo')}</div>`;
  wireBack();const count=()=>$('#cnt').textContent=`Tìm được ${st.done.length}/${R.pairs.length} cặp · Lật nhầm ${S.miss} lần`;count();
  const tiles=$$('.tile');
  tiles.forEach((b,x)=>b.addEventListener('click',async()=>{
    const c=st.cards[x];if(busy||open.includes(x)||st.done.includes(c.w))return;
    open.push(x);b.classList.add('up');const p=R.pairs[c.w];if(c.s==='txt')playA(p.a);
    if(open.length<2)return;busy=true;const [a,d]=open,A=st.cards[a],B=st.cards[d];await wait(R.mode==='loa'&&c.s==='txt'?1100:600);if(!live(s)||S.i!==i)return;
    if(A.w===B.w){st.done.push(A.w);[a,d].forEach(k=>tiles[k].classList.add('ok'));
      $('#lines').innerHTML=`<div class="said ok"><button data-pl="${p.a}" aria-label="Nghe lại">▶</button><div class="tx"><span class="zh">${esc(p.zh)}</span> <span class="pyf" style="font-size:17px">${esc(p.py)}</span><small>${esc(p.vi)}</small></div></div>`;wireLines();
      count();snap();await sfx(true);if(live(s)&&S.i===i)playA(p.a);
      if(st.done.length===R.pairs.length){$('#nx').classList.remove('hide');$('#nx').scrollIntoView({behavior:'smooth',block:'nearest'})}
    }else{
      // only a slip when the matching card had already been shown before
      const mate=k=>st.cards.findIndex((z,y)=>y!==k&&z.w===st.cards[k].w);
      if([a,d].some(k=>st.seen.includes(mate(k)))){S.miss++;for(const z of[A,B]){const w=R.pairs[z.w].zh;S.mixed[w]=(S.mixed[w]||0)+1}}
      [a,d].forEach(k=>tiles[k].classList.add('no'));count();sfx(false);await wait(1000);[a,d].forEach(k=>tiles[k].classList.remove('up','no'));
    }
    for(const k of[a,d])if(!st.seen.includes(k))st.seen.push(k);snap();open=[];busy=false;
  }));
  wireNext(n,drawMemory);
}

/* ---------- pinyin tickets for the train ---------- */
function startTickets(){S={k:G.k,i:0,sel:0,rounds:G.rounds.map(r=>({pool:shuffle([...r.words.map(w=>w.py),...r.decoys]),order:shuffle(r.words.map((_,x)=>x)),t:r.words.map(()=>[])}))};drawTickets()}
function drawTickets(fx){
  const R=G.rounds[S.i],st=S.rounds[S.i],n=G.rounds.length,s=S,i=S.i;
  const ok=x=>st.t[x].includes(R.words[x].py),fin=x=>ok(x)||st.t[x].length>=2,all=R.words.every((_,x)=>fin(x));
  if(!all&&fin(S.sel))S.sel=st.order.find(x=>!fin(x));
  const gone=R.words.filter((_,x)=>fin(x)).map(w=>w.py),W=R.words[S.sel];
  app.innerHTML=head(S.i,n,'Chuyến')+`<h2>Phát vé pinyin cho đoàn tàu</h2><p class="muted">Bấm vào một toa để nghe từ, rồi bấm tấm vé pinyin đúng.</p>${rule('Mỗi toa có tối đa 2 lượt. Có vé sai trộn lẫn đấy!')}
   <div class="train">${st.order.map(x=>{const w=R.words[x];return`<button class="wag ${fin(x)?(ok(x)?'ok':'miss'):x===S.sel?'sel':''} ${fx===x?'sh':''}" data-x="${x}"><span class="w zh">${esc(w.zh)}</span><span class="t pyf">${fin(x)?esc(w.py):st.t[x].length?'còn 1 lượt':''}</span></button>`}).join('')}</div>
   <div class="tks">${st.pool.map(p=>`<button class="tk pyf" data-p="${esc(p)}" ${gone.includes(p)||all||!fin(S.sel)&&st.t[S.sel].includes(p)?'disabled':''}>${esc(p)}</button>`).join('')}</div>
   <p class="fb" id="fb"></p><div id="lines"></div>${nextBtn(S.i,n,all,'Chuyến tiếp theo')}</div>`;
  wireBack();
  $$('.wag').forEach(b=>b.addEventListener('click',()=>{const x=+b.dataset.x;if(!fin(x)){S.sel=x;drawTickets()}playA(R.words[x].a)}));
  $$('.tk').forEach(b=>b.addEventListener('click',async()=>{const x=S.sel,p=b.dataset.p;if(fin(x))return;st.t[x].push(p);snap();
    const good=p===W.py,end=fin(x);drawTickets(good?null:x);const fb=$('#fb');fb.className='fb '+(good?'ok':'no');
    fb.textContent=good?'Đúng vé rồi!':end?'Hết 2 lượt rồi. Con nhìn vé đúng trên toa nhé.':`${p} chưa đúng. Con nghe lại rồi chọn thêm 1 lần nữa nhé!`;
    if(end)$('#lines').innerHTML=`<div class="said ${good?'ok':'no'}"><button data-pl="${W.a}" aria-label="Nghe lại">▶</button><div class="tx"><span class="zh">${esc(W.zh)}</span> <span class="pyf" style="font-size:17px">${esc(W.py)}</span><small>${esc(W.vi)}</small></div></div>`,wireLines();
    await sfx(good);if(live(s)&&S.i===i)playA(W.a);if($('#nx')&&!$('#nx').classList.contains('hide'))$('#nx').scrollIntoView({behavior:'smooth',block:'nearest'})}));
  wireNext(n,()=>{S.sel=S.rounds[S.i].order[0];drawTickets()});
}

/* ---------- order: listen, then put the words in order ---------- */
function startOrder(){S={k:G.k,i:0,put:[],qs:shuffle(G.qs).map(q=>({...q,pool:shuffle(q.extra?[...q.tiles,q.extra]:q.tiles)})),tries:[]};drawOrder()}
function drawOrder(mark){
  const q=S.qs[S.i],n=S.qs.length,t=S.tries[S.i]||[],ok=t.some(x=>x.join()===q.tiles.join()),done=ok||t.length>=2,s=S,i=S.i;
  if(done&&!mark)S.put=t[t.length-1].slice();
  const show=mark||done;
  app.innerHTML=head(S.i,n)+`<div class="play"><button id="p1">▶ Nghe câu</button><button class="slow" id="p2">▶ Nghe chậm</button></div>
   <p class="qv">(${esc(q.vi)})</p>${rule('Con có tối đa 2 lượt kiểm tra cho mỗi câu.'+(q.extra?' Có 1 thẻ thừa.':''))}
   <div class="slots zh" aria-label="Câu của con">${S.put.map((w,x)=>`<button class="w1 ${show?(w===q.tiles[x]?'g':'b'):''}" data-out="${x}" ${done?'disabled':''}>${esc(w)}</button>`).join('')||'<span class="muted" style="font-family:Mali">Bấm thẻ chữ bên dưới để xếp vào đây</span>'}${S.put.length===q.tiles.length?`<b style="font-size:26px">${q.end}</b>`:''}</div>
   <div class="pool zh">${done?'':q.pool.filter(w=>!S.put.includes(w)).map(w=>`<button class="w1" data-in="${esc(w)}" ${S.put.length>=q.tiles.length?'disabled':''}>${esc(w)}</button>`).join('')}</div>
   ${done?'':`<button class="big" id="ck" ${S.put.length===q.tiles.length&&!mark?'':'disabled'}>Kiểm tra</button>`}
   <p class="fb" id="fb"></p>${done?`<div class="said ${ok?'ok':'no'}"><button data-pl="${q.id}" aria-label="Nghe lại">▶</button><div class="tx zh">${esc(q.zh)}<small>${ok?'':'Câu đúng · '}${esc(q.vi)}</small></div></div>`:''}${nextBtn(S.i,n,done)}</div>`;
  wireBack();wireLines();if(t.length&&show)fbText(ok,t.length);
  if(mark&&!done)$('#fb').textContent='Thẻ đỏ chưa đúng chỗ. Con bấm thẻ đỏ để lấy ra, xếp lại rồi kiểm tra lần 2 nhé!';
  $('#p1').addEventListener('click',e=>playA(q.id,e.currentTarget));$('#p2').addEventListener('click',e=>playA(q.id+'-cham',e.currentTarget));
  $$('[data-in]').forEach(b=>b.addEventListener('click',()=>{S.put.push(b.dataset.in);snap();drawOrder()}));
  $$('[data-out]').forEach(b=>b.addEventListener('click',()=>{S.put.splice(+b.dataset.out,1);snap();drawOrder()}));
  $('#ck')?.addEventListener('click',async()=>{(S.tries[i]??=[]).push(S.put.slice());snap();const good=S.put.join()===q.tiles.join(),end=good||S.tries[i].length>=2;drawOrder(true);await sfx(good);if(end&&live(s)&&S.i===i){playA(q.id);$('#nx').scrollIntoView({behavior:'smooth',block:'nearest'})}});
  wireNext(n,()=>{S.put=[];drawOrder()});
}

/* ---------- speak: hear a question, say the answer ---------- */
/* Two recognisers: Claude dictation and the browser's own. One bad try never switches scoring off for good:
   after 2 failures (or 3 silent tries) in a row the other one is used, and the self-record mode has a way back. */
let dict=null;const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
const mics={dict:{off:false,bad:0,quiet:0,ok:false},speech:{off:false,bad:0,quiet:0,ok:false}};
const usable=k=>(k==='dict'?dict:SR)&&!mics[k].off&&mics[k].bad<2;
const engine=()=>usable('dict')?'dict':usable('speech')?'speech':'';
const TIP=HOSTED&&!INAPP?' Muốn máy tự chấm, con mở link này bằng Chrome hoặc Safari và bấm cho phép dùng micro.':'';
let noTape=false; // microphone refused: go on without recording and do not ask again
const micReset=()=>{noTape=false;for(const m of Object.values(mics)){m.off=false;m.bad=0;m.quiet=0}};
function micNote(k,res){ // learn from how one try ended; true = nothing was heard, just try again
  const m=mics[k];if(res.text){m.ok=true;m.bad=m.quiet=0;return false}
  if(/^(no-speech|stopped|viewer_stopped)$/.test(res.err)){if(++m.quiet>=3){m.quiet=0;m.bad=2}return true}
  if(/^(not_granted|not-allowed)$/.test(res.err)&&!m.ok){if(!HOSTED)noTape=true;if(k==='dict'){mics.dict.off=mics.speech.off=true}else m.off=true}
  else if(/^(unavailable|service-not-allowed|language-not-supported)$/.test(res.err)&&!m.ok)m.off=true;
  else if(!/^(dismissed|hidden)$/.test(res.err))m.bad++;
  return false}
const MOBILE=/iPhone|iPad|Android/.test(navigator.userAgent)||(/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1);
const askMic=()=>{ses.set('mic',Date.now());snap()},micOk=()=>ses.set('mic',null);
const pyMap=new Map;let pyP=null;const HAN=/[\u3400-\u9fff]/;
const loadPy=()=>pyP??=json('pinyin.json').then(j=>{for(const[k,v]of Object.entries(j))for(const c of v)if(!pyMap.has(c))pyMap.set(c,k)}).catch(()=>{pyP=null});
const NUM={'0':'零','1':'一','2':'二','3':'三','4':'四','5':'五','6':'六','7':'七','8':'八','9':'九','10':'十','11':'十一','12':'十二','30':'半'};
const normT=t=>String(t||'').replace(/(\d+)[:：](\d+)/g,(_,a,b)=>a+'点'+(+b?b:'')).replace(/\d+/g,d=>NUM[d]||d);
function score(zh,text){
  const A=[...zh].filter(c=>HAN.test(c)),B=[...normT(text)].filter(c=>HAN.test(c)),base=k=>k?.replace(/\d$/,'');
  const w=(x,y)=>{if(x===y)return 1;const p=pyMap.get(x),q=pyMap.get(y);return!p||!q?0:p===q?1:base(p)===base(q)?.6:0};
  const D=Array.from({length:A.length+1},()=>new Float32Array(B.length+1));
  for(let i=1;i<=A.length;i++)for(let j=1;j<=B.length;j++)D[i][j]=Math.max(D[i-1][j],D[i][j-1],D[i-1][j-1]+w(A[i-1],B[j-1]));
  const v=A.length?D[A.length][B.length]/A.length:0,vv=Math.max(0,v-Math.max(0,B.length-A.length)/Math.max(1,A.length)*.25);
  return vv?Math.max(1,Math.round(vv*5)):0;
}
function ansScore(q,text){
  const syl=t=>[...normT(t)].filter(c=>HAN.test(c)).map(c=>(pyMap.get(c)||c).replace(/\d$/,'')).join(' '),T=' '+syl(text)+' ';
  if(q.need){ // word groups that must all be heard, in this order
    if(q.alt?.some(a=>T.includes(' '+syl(a)+' ')))return 5;
    let pos=0,hit=0;for(const g of q.need){const f=g.map(a=>{const x=T.indexOf(' '+syl(a)+' ',pos);return x<0?1e9:x}).sort((a,b)=>a-b)[0];if(f<1e9){hit++;pos=f+1}}
    if(hit===q.need.length)return T.trim().split(' ').length<4?4:5;
    return Math.max(1,Math.min(score(q.a,text),hit?3:2));
  }
  let b=0;for(const a of q.ok){if(T.includes(' '+syl(a)+' '))return 5;b=Math.max(b,score(a,text))}
  b=Math.max(b,score(q.a,text));if(q.must?.some(k=>!T.includes(' '+k+' ')))b=Math.min(b,3);
  return Math.max(1,b);
}
function listen(show){
  let end;const p=new Promise(r=>end=r),kind=engine();askMic();
  let halt=()=>{},kill=()=>{},fin='',part='',timer,cap,force,over=0,stopping=0;const now=()=>(fin+part).trim();
  const close=r=>{if(over)return;over=1;[timer,cap,force].forEach(clearTimeout);end(r)};
  const finish=err=>close(now()?{text:now()}:{err});
  // the engine sometimes never says it has stopped, so do not wait for it for ever
  const stop=()=>{if(over||stopping)return;stopping=1;halt();force=setTimeout(()=>{kill();finish('stuck')},2500)};
  const heard=()=>{if(over)return;micOk();show(now());clearTimeout(timer);if(now())timer=setTimeout(stop,2200)};
  const began=()=>{if(!over&&!cap)cap=setTimeout(stop,15000)};
  if(kind==='dict'){
    let mine=false,offs=[];const bye=()=>{offs.forEach(f=>f());offs=[]};
    // events of an earlier session that is still finishing are not ours
    const own=()=>{if(over){dict.stop().catch(()=>{});return}mine=true;began()};
    offs=[dict.onPartial(e=>{if(mine){part=e.text;heard()}}),dict.onFinal(e=>{if(mine){fin+=e.text;part='';heard()}}),
      dict.onState(e=>{if(mine&&e.state==='idle'){bye();finish(e.reason||'upstream_error')}})];
    halt=()=>{dict.stop().catch(()=>{})};kill=bye;
    dict.start({language:'zh'}).then(own,e=>{bye();finish(e?.code||'upstream_error')});
    p.then(bye);
  }else{
    let r,again=0;
    const go=()=>{let err='';r=new SR;r.lang='zh-CN';r.interimResults=true;r.continuous=!MOBILE;r.maxAlternatives=1;
      r.onstart=began;
      r.onresult=e=>{fin='';part='';for(const x of e.results)x.isFinal?fin+=x[0].transcript:part+=x[0].transcript;heard()};
      r.onerror=e=>{err=e.error};
      r.onend=()=>{if(!over&&!stopping&&err==='aborted'&&!now()&&!again){again=1;setTimeout(()=>{if(!over&&!stopping)go();else finish('stopped')},400);return}finish(err||'no-speech')};
      try{r.start()}catch(e){finish('start-failed')}};
    halt=()=>{try{r.stop()}catch(e){}};kill=()=>{try{r.abort()}catch(e){}};go();
  }
  return{p,kind,stop,cancel(){if(over)return;halt();kill();close({err:'cancel'})}};
}
let ear=null,tape=null;
function stopAll(){au.pause();try{ear?.cancel()}catch(e){}ear=null;try{tape?.stop()}catch(e){}}
const ENOUGH=2;
function startSpeak(){S={k:G.k,i:0,qs:shuffle(G.qs).map(q=>q.id),res:{}};drawSpeak()}
const spk=id=>G.qs.find(q=>q.id===id);
function drawSpeak(msg){
  const s=S,q=spk(S.qs[S.i]),n=S.qs.length,r=S.res[q.id]||{s:0,n:0},kind=engine(),open=r.n>=ENOUGH||r.s>=5||(!kind&&noTape);
  app.innerHTML=head(S.i,n)+`
   <div class="play"><button id="p1">▶ Nghe câu hỏi</button><button class="slow" id="p2">▶ Nghe chậm</button></div>
   ${q.img?`<img class="qpic" src="img/${q.img}.jpg" alt="Tranh của câu hỏi"><p class="muted" style="text-align:center">Con nhìn tranh để trả lời nhé.</p>`:''}
   <details><summary class="muted">Con chưa nghe rõ? Bấm xem câu hỏi</summary><p class="zh" style="font-size:22px;margin:4px 0 0">${esc(q.q)}</p><p class="muted">(${esc(q.qv)})</p>${q.hint?`<p class="muted zh">${esc(q.hint)}</p>`:''}</details>
   <div class="stars">${stars5(r.s)}</div>
   ${kind?`<button class="mic" id="mic">${r.n?'Bấm để nói lại':'Bấm để nói câu trả lời'}</button>
     <p class="heard zh" id="said" role="status">${r.said?'Máy nghe được: '+esc(r.said):esc(msg||'Bấm nút vàng rồi nói to câu trả lời bằng tiếng Trung')}</p>`
   :`${noTape?'':`<button class="mic" id="rec">${r.n?'Thu lại':'Bấm để thu câu trả lời'}</button><audio controls class="${r.url?'':'hide'}" style="width:100%;margin-top:8px" src="${r.url||''}"></audio>`}
     <p class="muted">${esc(noTape?'Máy này chưa dùng được micro, con vẫn làm bài bình thường: nghe câu hỏi, nói to câu trả lời, nghe câu mẫu rồi cùng bố mẹ chấm sao nhé.'+TIP:msg||'Máy này chưa tự chấm được giọng nói. Con thu câu trả lời, nghe lại, rồi bố mẹ chấm sao giúp con nhé.'+TIP)}</p>
     <div class="row rate ${r.url||noTape?'':'hide'}">${[1,2,3,4,5].map(v=>`<button data-v="${v}" class="${r.s===v&&r.self?'sel':''}">${v} ★</button>`).join('')}</div>${dict||SR?'<p style="text-align:center"><button class="back" id="auto">Thử cho máy chấm lại</button></p>':''}`}
   <div class="row" style="margin-top:10px"><button id="ma" style="background:${open?'var(--mint)':'#eee'}" ${open?'':'disabled'}>${open?'Câu trả lời mẫu':`Câu trả lời mẫu (${r.n}/${ENOUGH})`}</button></div>
   <div class="ans hide" id="ans"><p class="zh" style="font-size:22px;margin:0">${esc(q.a)}</p><p class="pyf muted" style="margin:0">${esc(q.apy)}</p></div>${nextBtn(S.i,n,r.n)}</div>${kind?'':outBox()}`;
  wireBack();wireOut();
  $('#p1').addEventListener('click',e=>{stopAll();playA(q.id,e.currentTarget)});
  $('#p2').addEventListener('click',e=>{stopAll();playA(q.id+'-cham',e.currentTarget)});
  $('#ma').addEventListener('click',()=>{const a=$('#ans');a.classList.toggle('hide');if(!a.classList.contains('hide'))playA(q.id+'-mau')});
  wireNext(n,drawSpeak);
  const give=async(v,said,extra)=>{if(!live(s))return;S.res[q.id]={...r,...extra,s:extra?.self?v:Math.max(v,r.s),n:r.n+1,said:said??r.said};snap();drawSpeak();await sfx(v>=3)};
  if(kind){
    const btn=$('#mic');btn.addEventListener('click',async()=>{
      if(ear)return ear.stop();au.pause();try{ac?.suspend()}catch(e){}
      const said=$('#said'),idle=t=>{btn.classList.remove('hot');btn.textContent='Bấm để nói câu trả lời';said.textContent=t};btn.classList.add('hot');btn.textContent='Đang nghe con nói… nói xong bấm lại';said.textContent='';
      const h=ear=listen(t=>{if(ear===h)said.textContent=t}),res=await h.p;if(ear===h)ear=null;
      if(!btn.isConnected||ear)return;if(res.err==='cancel')return idle('Bấm nút vàng rồi nói to câu trả lời bằng tiếng Trung');
      const quiet=micNote(h.kind,res);await loadPy();if(!btn.isConnected||ear)return;
      if(res.err){
        if(!engine())return drawSpeak();
        idle(quiet?'Máy chưa nghe thấy. Con nói to hơn một chút nhé':res.err==='network'?'Mạng đang yếu nên máy chưa nghe được. Con bấm lại nhé':'Phần nghe đang bận. Con bấm lại nhé');return}
      give(ansScore(q,res.text),res.text.trim());
    });
  }else{
    $('#auto')?.addEventListener('click',()=>{stopAll();micReset();drawSpeak()});
    const btn=$('#rec');btn?.addEventListener('click',async()=>{
      if(tape)return tape.stop();au.pause();askMic();
      try{const m=await navigator.mediaDevices.getUserMedia({audio:true}),parts=[];tape=new MediaRecorder(m);tape.ondataavailable=e=>parts.push(e.data);micOk();
        tape.onstop=()=>{m.getTracks().forEach(t=>t.stop());const url=URL.createObjectURL(new Blob(parts,{type:tape.mimeType}));tape=null;if(!live(s)||S.qs[S.i]!==q.id)return;S.res[q.id]={...r,url};drawSpeak('Con nghe lại giọng mình, rồi nhờ bố mẹ chấm sao nhé.')};
        tape.start();btn.textContent='Đang thu… nói xong bấm để dừng';btn.classList.add('hot');
      }catch(e){tape=null;micOk();noTape=true;drawSpeak()}
    });
    $$('[data-v]').forEach(b=>b.addEventListener('click',()=>give(+b.dataset.v,null,{self:true,url:S.res[q.id]?.url})));
  }
}

/* ---------- results: count, save under the child's name, show ---------- */
function twoTry(rows){ // rows: {n:number of tries, ok, html, txt}
  const a=rows.filter(r=>r.ok&&r.n===1).length,b=rows.filter(r=>r.ok&&r.n===2).length,n=rows.length,w=rows.filter(r=>!(r.ok&&r.n===1));
  return{st:(a+b*.5)/n*5,score:`${a+b}/${n} câu đúng`,sub:`Đúng ngay lần 1: ${a} câu · Đúng ở lần 2: ${b} câu · Sai cả 2 lần: ${n-a-b} câu`,wrong:w.map(r=>r.txt),body:w.map(r=>`<div class="err">${r.html}</div>`).join('')}}
const chose=(arr,good)=>arr.map((x,k)=>`<span class="${x===good?'v':'x'}">Lần ${k+1}: ${esc(x)}${x===good?' (đúng)':''}</span>`).join('<br>');
const TALLY={
 pick:()=>twoTry(S.qs.map((q,i)=>{const t=S.tries[i]||[],key=q.opts[q.ans];return{n:t.length,ok:t.includes(q.ans),txt:`${q.qz} Đáp án: ${key.vi}. ${key.zh}`,html:`<b>Câu ${i+1}.</b> <span class="zh">${esc(q.qz)}</span> (${esc(q.qv)})<br>${chose(t.map(j=>q.opts[j].vi),key.vi)}<br><span class="v">Đáp án: ${esc(key.vi)}</span> · <span class="zh">${esc(key.zh)}</span>`}})),
 pinyin:()=>twoTry(S.qs.map((q,i)=>{const t=S.tries[i]||[],key=q.opts[q.ans];return{n:t.length,ok:t.includes(q.ans),txt:`${q.zh}: ${key}`,html:`<b>Câu ${i+1}.</b> <span class="zh">${esc(q.zh)}</span><br><span class="pyf">${chose(t.map(j=>q.opts[j]),key)}<br><span class="v">Đáp án đúng: ${esc(key)}</span></span>`}})),
 tickets:()=>{const r=twoTry(G.rounds.flatMap((R,i)=>R.words.map((w,x)=>{const t=S.rounds[i].t[x];return{n:t.length,ok:t.includes(w.py),txt:`${w.zh}: ${w.py}`,html:`<span class="zh" style="font-size:20px">${esc(w.zh)}</span> (${esc(w.vi)})<br><span class="pyf">${chose(t,w.py)}<br><span class="v">Vé đúng: ${esc(w.py)}</span></span>`}})));r.score=r.score.replace('câu','vé');r.sub=r.sub.replaceAll('câu','vé');return r},
 order:()=>twoTry(S.qs.map((q,i)=>{const t=(S.tries[i]||[]).map(x=>x.join(' ')),key=q.tiles.join(' ');return{n:t.length,ok:t.includes(key),txt:`${q.zh} (${q.vi})`,html:`<b>Câu ${i+1}.</b> ${esc(q.vi)}<br><span class="zh">${chose(t,key)}<br><span class="v">Câu đúng: ${esc(q.zh)}</span></span>`}})),
 memory:()=>{const n=G.rounds.reduce((a,r)=>a+r.pairs.length,0),m=Object.entries(S.mixed).sort((a,b)=>b[1]-a[1]).slice(0,5),info=Object.fromEntries(G.rounds.flatMap(r=>r.pairs.map(p=>[p.zh,p])));
   return{st:Math.max(2,5-Math.max(0,S.miss-2)*.25),score:`${n}/${n} cặp, lật nhầm ${S.miss} lần`,sub:'Chỉ tính nhầm khi con đã từng lật trúng thẻ đó rồi.',wrong:m.map(([w])=>`${w} ${info[w].py} (${info[w].vi})`),body:m.map(([w,k])=>`<div class="err"><span class="zh" style="font-size:22px">${esc(w)}</span> <span class="pyf">${esc(info[w].py)}</span> · ${esc(info[w].vi)} · nhầm ${k} lần</div>`).join('')}},
 speak:()=>{const qs=S.qs.map(spk),st=qs.reduce((a,q)=>a+(S.res[q.id]?.s||0),0)/qs.length;
   return{st,score:`${Math.round(st*10)/10}/5 sao`,sub:'',title:'Chi tiết từng câu',wrong:qs.filter(q=>(S.res[q.id]?.s||0)<5).map(q=>{const r=S.res[q.id]||{s:0};return`${q.q} ${r.s} sao${r.self?' (bố mẹ chấm)':''}. ${r.said?'Con nói: '+r.said+'. ':''}Câu mẫu: ${q.a}`}),
   body:qs.map((q,i)=>{const r=S.res[q.id]||{s:0};return`<div class="err"><b>Câu ${i+1}.</b> <span class="zh">${esc(q.q)}</span><br>${stars5(r.s)} ${r.self?'<span class="muted">(bố mẹ chấm)</span>':''}<br><span class="zh">${r.said?'Con nói: '+esc(r.said):r.n?'':'<span class="x">Con chưa trả lời</span>'}</span>${r.s<5?`<br><span class="v zh">Câu mẫu: ${esc(q.a)}</span>`:''}</div>`}).join('')}}
};
/* Google Form that collects results. The child's name is never put in the link: the child picks it in the form. */
const FORM={url:'https://docs.google.com/forms/d/e/1FAIpQLSf80lif-xG5nditGcyhqL1JSLEnOmXL7QjrbPRdfTV3lX5xww/viewform',lesson:'entry.1944163471',score:'entry.1350688219',wrong:'entry.1387042515'};
function formLink(r,r5,now){
  let w=r.wrong.join('\n');if(w.length>600)w=w.slice(0,600)+'…';
  const v=(k,t)=>'&'+k+'='+encodeURIComponent(t);
  return FORM.url+'?usp=pp_url'+v(FORM.lesson,`${U.t} ${LS.t} ${T.t} · ${G.t}`)+v(FORM.score,`${r.score.endsWith("sao")?"":r5+" sao · "}${r.score} · ${now}`)+v(FORM.wrong,w||'Không có');
}
function result(){
  const r=TALLY[G.type]();ses.set('st',null);S=null;r.st=Math.round(r.st*10)/10;
  save(DIR+'/'+G.k,{score:r.score,st:r.st,wrong:r.wrong});
  const r5=Math.round(r.st*2)/2,msg=r5>=4.5?'Xuất sắc!':r5>=4?'Giỏi lắm!':r5>=3?'Khá tốt, cố thêm chút nữa nhé!':'Con luyện lại thêm nhé!',now=when(Date.now());
  chrome(headT());
  app.innerHTML=`<div class="top">${backBtn()}</div><div class="card rs"><p class="who">${esc(nameNow())}</p><p class="muted">${G.t}<br>${U.t} · ${LS.t} · ${T.t} · ${now}</p>
   <p class="score" ${r.score.length>15?'style="font-size:24px"':''}>${r.score}</p><div class="stars">${stars5(r5)}</div><p style="font-weight:700;font-size:20px">${msg}</p>${r.sub?`<p class="muted">${r.sub}</p>`:''}<p class="saved" id="sv">Đã lưu kết quả cho ${esc(nameNow())}</p></div>
   <div class="card"><h2>${r.title||'Các câu cần xem lại'}</h2>${r.body||'<p class="v" style="text-align:center">Đúng hết ngay lần đầu. Tuyệt vời!</p>'}</div>
   <div class="card" style="text-align:center"><p>Con bấm nút để gửi kết quả cho Yunying <span class="zh">老师</span>. Phiếu mở ra đã có sẵn điểm, con chỉ cần chọn tên mình rồi bấm nút gửi ở cuối phiếu (Gửi / Submit / <span class="zh">提交</span>).</p>
    <a class="big go send" id="send" ${INAPP?'':'target="_blank" rel="noopener"'} href="${esc(formLink(r,r5,now))}">Gửi kết quả cho cô</a>
    <p class="muted">Nếu phiếu không mở được, con chép kết quả rồi dán vào Zalo gửi cô nhé.</p><button class="back" id="cp">Chép kết quả</button></div>
   <div class="row"><button class="big" id="again">Làm lại</button><button class="big go" data-home>Bài khác</button></div>`;
  if(!mem.get('btvn-log')){const e=$('#sv');e.textContent='Máy này không cho lưu điểm. Con nhớ bấm Gửi kết quả cho cô nhé.';e.style.cssText='background:#fdeaee;color:#9b1c31'}
  wireBack();$('#again').addEventListener('click',()=>route());
  $('#cp').addEventListener('click',async e=>{const b=e.currentTarget,tx=[`${nameNow()} · ${U.t} ${LS.t} ${T.t} · ${G.t}`,`${r.score} · ${r5} sao · ${now}`,...(r.wrong.length?['Cần xem lại:',...r.wrong.map(w=>'- '+w)]:[])].join('\n');
    try{await navigator.clipboard.writeText(tx);b.textContent='Đã chép, con dán vào Zalo nhé'}catch(_){b.textContent='Chưa chép được, con chụp màn hình nhé'}});
  scrollTo(0,0);
}

/* ---------- routing, and state across the microphone reload ---------- */
const START={pick:startPick,pinyin:startPinyin,memory:startMemory,tickets:startTickets,order:startOrder,speak:startSpeak};
const DRAW={pick:drawPick,pinyin:drawPinyin,memory:drawMemory,tickets:drawTickets,order:drawOrder,speak:drawSpeak};
function snap(){if(S)ses.set('st',{S:{...S,res:S.res&&Object.fromEntries(Object.entries(S.res).map(([k,v])=>[k,{...v,url:null}]))},h:location.hash,who})}
let turn=0;
async function route(back){
  const my=++turn;stopAll();S=null;
  try{CAT??=await json('catalog.json')}catch(e){return fail()}
  if(my!==turn)return;
  if(!who)return login();
  const h=location.hash;
  if(h==='#ket-qua'){scrollTo(0,0);return pageResults()}
  const p=at(h);U=p.u;LS=p.l;T=p.t;G=null;
  if(!U)pageHome();else if(!LS)pageUnit();else if(!T)pageLesson();
  else{DIR=[U.id,LS.id,T.id].join('-');let D;try{D=await load(DIR)}catch(e){return fail()}if(my!==turn)return;
    G=D.games.find(g=>g.k===p.g);
    if(!G)pageText(D);
    else{const sv=back===true&&ses.get('st'),mic=ses.get('mic');
      if(sv&&sv.h===h&&sv.who===who){S=sv.S;chrome(headT());G.type==='speak'?drawSpeak(mic&&Date.now()-mic<120000?'Đã cho phép micro. Con bấm nút vàng lần nữa để nói nhé!':''):DRAW[G.type]()}
      else{ses.set('st',null);START[G.type]();chrome(headT())}}
  }
  scrollTo(0,0);
}
function fail(){app.innerHTML='<div class="card"><h1>Chưa mở được bài</h1><p>Con kiểm tra mạng rồi bấm thử lại nhé.</p><button class="big go" id="rt">Thử lại</button></div>';$('#rt').addEventListener('click',()=>route())}
{const b=new URLSearchParams(location.search).get('b');if(b!==null)history.replaceState(null,'',location.pathname+(/^[a-z0-9-]+$/.test(b)?'#'+b:location.hash))}
addEventListener('hashchange',()=>route());
route(true).then(()=>ses.set('mic',null));
window.claude?.use?.('dictation')?.then(d=>{dict=d;if(d&&G?.type==='speak'&&S&&!ear&&!tape)drawSpeak()}).catch(()=>{});
loadPy();
}
