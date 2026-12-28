/* Web bài tập về nhà.
   Thêm buổi mới: tạo thư mục <unit>-<lesson>-<text>/ có data.json và audio/, rồi thêm một dòng vào catalog.json.
   Kiểu game có sẵn (data.json > games[].type): pick, pinyin, memory, tickets, order, words, build, speak. */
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
const last=key=>tries(key).slice(-1)[0]||null; // the teacher only wants the latest attempt
function save(key,x){const L=((log[who]??={})[key]??=[]);L.push({t:Date.now(),...x});L.splice(0,Math.max(0,L.length-KEEP));mem.set('btvn-log',log)}
const when=t=>new Date(t).toLocaleString('vi-VN',{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit',year:'numeric'});

/* ---------- catalog and data ---------- */
let CAT=null,U=null,LS=null,T=null,G=null,DIR='',S=null;const cache={};
const json=u=>fetch(u).then(r=>{if(!r.ok)throw Error(u);return r.json()});
const VER='?v='+(document.currentScript?.src.split('?v=')[1]||0); // set in index.html
const load=d=>cache[d]??=json(d+'/data.json'+VER).catch(e=>{delete cache[d];throw e});
const at=h=>{const p=h.replace(/^#/,'').split('-'),u=CAT.units.find(x=>x.id===p[0]),l=u?.lessons.find(x=>x.id===p[1]),t=l?.texts.find(x=>x.id===p[2]);return{u,l,t,g:t?p.slice(3).join('-'):''}};

/* ---------- sound ---------- */
let ac;
function sfx(ok){try{ac??=new(window.AudioContext||window.webkitAudioContext)();ac.resume();
 const note=(f,t,d,type,v,to)=>{const o=ac.createOscillator(),g=ac.createGain(),s=ac.currentTime+t;o.type=type;o.frequency.setValueAtTime(f,s);if(to)o.frequency.exponentialRampToValueAtTime(to,s+d);g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(v,s+.015);g.gain.exponentialRampToValueAtTime(.001,s+d);o.connect(g).connect(ac.destination);o.start(s);o.stop(s+d+.02)};
 if(ok)[[784,0],[988,.1],[1319,.2]].forEach(([f,t])=>{note(f,t,.45,'sine',.22);note(f*2,t,.25,'sine',.06)});else{note(233,0,.2,'triangle',.28,185);note(175,.22,.34,'triangle',.28,123)}}catch(e){}
 return wait(ok?520:620)}
let said=0; // goes up with every sound or answer: a sound that was due later is dropped when something newer came first
const hush=()=>{au.pause();return++said};
function playA(id,btn){
  hush();au.src=DIR+'/audio/'+id+'.mp3'+VER;
  $$('.on').forEach(b=>b.classList.remove('on'));
  if(btn)btn.classList.add('on');
  au.onended=au.onpause=()=>btn&&btn.classList.remove('on');
  return au.play().catch(()=>{btn&&btn.classList.remove('on')});
}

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
const NOTE='Bắt buộc chuyển sang trình duyệt thì mới thu âm cho cô chấm được.',GO=IOS?'Safari':'Chrome';
const how=()=>`<div class="hide" data-how><p>Nếu chưa chuyển được, con bấm dấu ba chấm ở góc màn hình rồi chọn mở bằng trình duyệt. Hoặc chép link rồi dán vào ${GO}:</p><input type="text" readonly aria-label="Link bài tập" value="${esc(pageUrl())}"><p><button class="back" data-cplink>Chép link</button></p></div>`;
const outBox=()=>INAPP?`<div class="card out"><p><b>${NOTE}</b></p><a class="big go send" data-out href="${esc(outUrl())}">Mở bằng ${GO}</a>${how()}</div>`:'';
function wireOut(root=app){
  $$('[data-out]',root).forEach(a=>a.addEventListener('click',()=>{stopAll();setTimeout(()=>{if(!document.hidden)$('[data-how]',a.parentElement)?.classList.remove('hide')},1500)}));
  $$('[data-cplink]',root).forEach(b=>b.addEventListener('click',async()=>{const f=$('input',b.closest('[data-how]'));let ok=false;
    try{await navigator.clipboard.writeText(f.value);ok=true}catch(_){f.focus();f.setSelectionRange(0,999);try{ok=document.execCommand('copy')}catch(_){}}
    b.textContent=ok?'Đã chép link':'Con nhấn giữ vào link ở trên để chép nhé'}));
}
function welcome(){ // asks to move to the real browser as soon as the link is opened inside Zalo
  if(!INAPP||ses.get('stay'))return;const d=document.createElement('div');d.className='veil';
  d.innerHTML=`<div class="card pop" role="dialog" aria-modal="true" aria-labelledby="wt"><h2 id="wt">Cho phép mở bằng ${GO} nhé?</h2><p>Con đang mở bài tập trong ${APP}.</p><p class="must">${NOTE}</p>
   <a class="big go send" data-out href="${esc(outUrl())}">Cho phép</a>${how()}<button class="back" id="stay">Ở lại ${APP}, chỉ làm bài nghe</button></div>`;
  document.body.append(d);wireOut(d);$('.send',d).focus();$('#stay',d).addEventListener('click',()=>{ses.set('stay',1);d.remove()});
}
function login(){
  S=null;chrome();
  app.innerHTML=`<div class="card"><h1>Con tên là gì?</h1><p class="muted">Con gõ đúng tên cô gọi ở lớp, cả tên đệm nhé. Điểm và bản thu sẽ gửi cho cô theo tên này.</p>
  <form id="lf"><p><input id="nm" type="text" maxlength="24" autocomplete="off" required aria-label="Tên của con" placeholder="Ví dụ: Minh Anh"></p><p><button class="big go">Vào làm bài</button></p></form><div id="pl"></div></div>`;
  $('#lf').addEventListener('submit',e=>{e.preventDefault();const n=$('#nm').value.normalize('NFC').trim().replace(/\s+/g,' '),id=idOf(n);if(!id)return;if(!players[id]){players[id]={name:n};mem.set('btvn-players',players)}enter(id)});
  list();
}
function enter(id){who=id;ses.set('btvn-who',id);route()}
function list(){
  const a=Object.entries(players);
  $('#pl').innerHTML=a.length?`<h2 style="margin-top:16px">Hoặc chọn tên đã có</h2><div class="pls">${a.map(([id,p])=>`<span><button data-p="${esc(id)}">${esc(p.name)}</button><button class="rm" data-rm="${esc(id)}" aria-label="Xóa tên ${esc(p.name)}">Xóa</button></span>`).join('')}</div>`:'';
  $$('[data-p]').forEach(b=>b.addEventListener('click',()=>enter(b.dataset.p)));
  $$('[data-rm]').forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.rm;
    if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Xóa cả điểm?';setTimeout(()=>{if(b.isConnected){b.dataset.sure='';b.textContent='Xóa'}},4000);return}
    delete players[id];delete log[id];dropTakes(id);mem.set('btvn-players',players);mem.set('btvn-log',log);list()}));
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
  app.innerHTML=crumb([[U.id,U.t],[U.id+'-'+LS.id,LS.t],[0,T.t]])+`<div class="card"><h1>Bài tập ${T.t}</h1><p class="muted">Con làm lần lượt từng bài. Làm lại thì cô nhận kết quả của lần làm cuối.</p></div>
  <div class="menu">${D.games.map(g=>{const b=last(DIR+'/'+g.k),n=tries(DIR+'/'+g.k).length;return`<a href="#${DIR}-${g.k}"><span class="n zh" style="background:${g.c}">${g.n}</span><span><b>${g.t}</b><span>${g.d}</span><span style="display:block">${b?`${b.st===null?esc(b.score):`${stars5(b.st)}<br>Lần cuối: ${esc(b.score)}`} · đã làm ${n} lần`:'Chưa làm'}</span></span></a>`}).join('')}</div>
  ${D.games.every(g=>tries(DIR+'/'+g.k).length)?`<a class="big go send" href="#${DIR}-${SUM}">Xem kết quả và gửi cho cô ➜</a>`:''}`}
async function pageResults(){chrome('Kết quả của con');
  let h='';
  for(const u of CAT.units)for(const l of u.lessons)for(const t of l.texts){const d=[u.id,l.id,t.id].join('-');let D;try{D=await load(d)}catch(e){continue}
    h+=`<div class="card"><h2>${u.t} · ${l.t} · ${t.t}</h2>${D.games.map(g=>{const a=tries(d+'/'+g.k),b=last(d+'/'+g.k);return`<div class="att"><b>${g.t}</b><br>${a.length?`${b.st===null?esc(b.score):`${stars5(b.st)} Lần cuối: ${esc(b.score)}`}<details><summary>Xem ${a.length} lần làm</summary>${a.slice().reverse().map(x=>`<p><b>${when(x.t)}</b>: ${esc(x.score)}${x.wrong?.length?`<br>Cần xem lại:</p><ul class="zh">${x.wrong.map(w=>`<li>${esc(w)}</li>`).join('')}</ul>`:'</p>'}`).join('')}</details>`:'<span class="muted">Chưa làm</span>'}</div>`}).join('')}</div>`}
  if(location.hash!=='#ket-qua')return;
  app.innerHTML=crumb([[0,'Kết quả']])+`<div class="card"><h1>${esc(nameNow())}</h1><p class="muted">Điểm được lưu trên máy này. Con dùng máy khác thì điểm bắt đầu lại từ đầu.</p></div>`+h}

/* ---------- shared pieces of a game ---------- */
const backBtn=()=>`<button class="back" data-home>← Về ${T.t}</button>`;
function wireBack(){$$('[data-home]').forEach(b=>b.addEventListener('click',()=>{stopAll();location.hash=DIR}))}
function head(i,n,w='Câu'){return`<div class="top">${backBtn()}<span class="muted">${w} ${i+1}/${n}</span></div><div class="card"><div class="qhead"><span>${G.t}</span></div><div class="bar"><i style="width:${i/n*100}%"></i></div>`}
const more=q=>q.x?`<p class="note"><b>Từ mở rộng:</b> ${esc(q.x)}</p>`:''; // extra words, shown once the question is answered
const rule=t=>`<p class="rule">${t}</p>`;
const nextBtn=(i,n,show,w='Câu tiếp theo')=>`<button class="big go ${show?'':'hide'}" id="nx" style="margin-top:12px">${i+1<n?w+' ➜':'Xem kết quả ➜'}</button>`;
function wireNext(n,draw){$('#nx').addEventListener('click',()=>{stopAll();S.i++;S.i<n?(draw(),snap()):result();scrollTo(0,0)})}
const live=s=>S===s;

/* ---------- pick: listen to a sentence, two tries ---------- */
function startPick(){S={k:G.k,i:0,qs:shuffle(G.qs).map(q=>({...q,order:shuffle([0,1,2,3])})),tries:[]};drawPick()}
const SPK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 5V4L7 9z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 5.5a9 9 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
function drawPick(){
  const q=S.qs[S.i],n=S.qs.length,t=S.tries[S.i]||[],done=t.includes(q.ans)||t.length>=2;
  app.innerHTML=head(S.i,n)+`
   <div class="play"><button id="p1">▶ Nghe câu</button><button class="slow" id="p2">▶ Nghe chậm</button></div>
   <p class="qz zh">${esc(q.qz)}<button class="spk" id="pq" aria-label="Nghe câu hỏi">${SPK}</button></p><p class="qv">(${esc(q.qv)})</p>${rule('Con có tối đa 2 lượt chọn cho mỗi câu.')}
   <div class="opts">${q.order.map((j,pos)=>{const o=q.opts[j],cls=t.includes(j)?(j===q.ans?'right':'wrong'):done?(j===q.ans?'right':'dim'):'';
     return`<button class="opt ${cls}" data-j="${j}" ${done||t.includes(j)?'disabled':''}>${q.type==='img'?`<span class="L">${L[pos]}</span><img src="img/${o.img}.jpg" alt="Đáp án ${L[pos]}: ${esc(o.vi)}">`:`<span>${L[pos]}. ${esc(o.vi)}</span>`}</button>`}).join('')}</div>
   <p class="fb" id="fb"></p><div id="lines">${t.map(j=>line(q,j)).join('')}${done&&!t.includes(q.ans)?line(q,q.ans,true):''}</div>${done?more(q):''}${nextBtn(S.i,n,done)}</div>`;
  wireBack();wireLines();
  $('#pq').addEventListener('click',e=>playA(q.id+'-q',e.currentTarget));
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
  const my=hush();drawPick();sfx(ok);const done=ok||t.length>=2;await wait(650);if(!here())return;
  if(said===my)playA(q.id+'-'+(done?q.ans:j)); // after the second miss: straight to the right answer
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
    t.push(j);snap();const my=hush();drawPinyin();const ok=j===q.ans;await sfx(ok);if((ok||t.length>=2)&&live(s)&&S.i===i&&said===my)playA(q.id)}));
  wireNext(n,drawPinyin);
}

/* ---------- memory tiles: the picture says the word, the word card is silent ---------- */
function startMemory(){S={k:G.k,i:0,miss:0,mixed:{},rounds:G.rounds.map(r=>({cards:shuffle(r.pairs.flatMap((_,w)=>[{w,s:'img'},{w,s:'txt'}])),done:[],seen:[]}))};drawMemory()}
function drawMemory(){
  const R=G.rounds[S.i],st=S.rounds[S.i],n=G.rounds.length,s=S,i=S.i;let open=[],busy=false;
  const face=c=>{const p=R.pairs[c.w];return c.s==='img'?`<img src="img/${p.img}.jpg" alt="">`:`<span class="zh">${esc(p.zh)}</span>`};
  app.innerHTML=head(S.i,n,'Vòng')+`<h2>${R.t}</h2><p class="muted">Lật tranh để nghe từ, rồi tìm thẻ chữ Hán đúng. Thẻ chữ không có tiếng.</p>${rule('Càng ít lật nhầm, con càng nhiều sao.')}
   <p class="muted" id="cnt"></p><div class="mem">${st.cards.map((c,x)=>`<button class="tile ${st.done.includes(c.w)?'up ok':''}" data-x="${x}" aria-label="Thẻ ${x+1}"><i class="bk zh">车</i><i class="fr">${face(c)}</i></button>`).join('')}</div>
   <div id="lines"></div>${nextBtn(S.i,n,st.done.length===R.pairs.length,'Vòng tiếp theo')}</div>`;
  wireBack();const count=()=>$('#cnt').textContent=`Tìm được ${st.done.length}/${R.pairs.length} cặp · Lật nhầm ${S.miss} lần`;count();
  const tiles=$$('.tile');
  tiles.forEach((b,x)=>b.addEventListener('click',async()=>{
    const c=st.cards[x];if(busy||open.includes(x)||st.done.includes(c.w))return;
    open.push(x);b.classList.add('up');const p=R.pairs[c.w];if(c.s==='img')playA(p.a); // the word card stays silent, so the child has to read it
    if(open.length<2)return;busy=true;const [a,d]=open,A=st.cards[a],B=st.cards[d];await wait(c.s==='img'?1100:600);if(!live(s)||S.i!==i)return;
    if(A.w===B.w){st.done.push(A.w);[a,d].forEach(k=>tiles[k].classList.add('ok'));
      $('#lines').innerHTML=`<div class="said ok"><button data-pl="${p.a}" aria-label="Nghe lại">▶</button><div class="tx"><span class="zh">${esc(p.zh)}</span> <span class="pyf" style="font-size:17px">${esc(p.py)}</span><small>${esc(p.vi)}</small></div></div>`;wireLines();
      count();snap();await sfx(true);if(!live(s)||S.i!==i)return;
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
  $$('.tk').forEach(b=>b.addEventListener('click',async()=>{const x=S.sel,p=b.dataset.p;if(fin(x))return;st.t[x].push(p);snap();const my=hush();
    const good=p===W.py,end=fin(x);drawTickets(good?null:x);const fb=$('#fb');fb.className='fb '+(good?'ok':'no');
    fb.textContent=good?'Đúng vé rồi!':end?'Hết 2 lượt rồi. Con nhìn vé đúng trên toa nhé.':`${p} chưa đúng. Con nghe lại rồi chọn thêm 1 lần nữa nhé!`;
    if(end)$('#lines').innerHTML=`<div class="said ${good?'ok':'no'}"><button data-pl="${W.a}" aria-label="Nghe lại">▶</button><div class="tx"><span class="zh">${esc(W.zh)}</span> <span class="pyf" style="font-size:17px">${esc(W.py)}</span><small>${esc(W.vi)}</small></div></div>`,wireLines();
    await sfx(good);if(live(s)&&S.i===i&&said===my)playA(W.a);if($('#nx')&&!$('#nx').classList.contains('hide'))$('#nx').scrollIntoView({behavior:'smooth',block:'nearest'})}));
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
   <p class="fb" id="fb"></p>${done?`<div class="said ${ok?'ok':'no'}"><button data-pl="${q.id}" aria-label="Nghe lại">▶</button><div class="tx zh">${esc(q.zh)}<small>${ok?'':'Câu đúng · '}${esc(q.vi)}</small></div></div>${more(q)}`:''}${nextBtn(S.i,n,done)}</div>`;
  wireBack();wireLines();if(t.length&&show)fbText(ok,t.length);
  if(mark&&!done)$('#fb').textContent='Thẻ đỏ chưa đúng chỗ. Con bấm thẻ đỏ để lấy ra, xếp lại rồi kiểm tra lần 2 nhé!';
  $('#p1').addEventListener('click',e=>playA(q.id,e.currentTarget));$('#p2').addEventListener('click',e=>playA(q.id+'-cham',e.currentTarget));
  $$('[data-in]').forEach(b=>b.addEventListener('click',()=>{S.put.push(b.dataset.in);snap();drawOrder()}));
  $$('[data-out]').forEach(b=>b.addEventListener('click',()=>{S.put.splice(+b.dataset.out,1);snap();drawOrder()}));
  $('#ck')?.addEventListener('click',async()=>{(S.tries[i]??=[]).push(S.put.slice());snap();const my=hush();const good=S.put.join()===q.tiles.join(),end=good||S.tries[i].length>=2;drawOrder(true);await sfx(good);if(end&&live(s)&&S.i===i){if(said===my)playA(q.id);$('#nx').scrollIntoView({behavior:'smooth',block:'nearest'})}});
  wireNext(n,()=>{S.put=[];drawOrder()});
}

/* ---------- words: see the picture, choose the characters; then see the characters, choose the picture ---------- */
function startWords(){
  const mk=(w,m)=>m?{w,m,opts:shuffle([w,...shuffle(G.words.filter(x=>x!==w)).slice(0,3)]).map(x=>x.img),ans:w.img}:{w,m,opts:shuffle([w,...shuffle(G.words.filter(x=>x!==w)).slice(0,3)]).map(x=>x.zh),ans:w.zh};
  S={k:G.k,i:0,qs:[...shuffle(G.words).map(w=>mk(w,0)),...shuffle(G.words).map(w=>mk(w,1))],tries:[]};drawWords()}
function drawWords(){
  const q=S.qs[S.i],w=q.w,n=S.qs.length,t=S.tries[S.i]||[],ok=t.includes(q.ans),done=ok||t.length>=2,s=S,i=S.i;
  const cls=o=>t.includes(o)?(o===q.ans?'right':'wrong'):done?(o===q.ans?'right':'dim'):'';
  const face=(o,x)=>{if(q.m)return `<span class="L">${L[x]}</span><img src="img/${o}.jpg" alt="Tranh ${L[x]}">`;return `<span class="zh" style="font-size:26px">${o}</span>`};
  app.innerHTML=head(i,n)+(q.m?`<p class="hz zh">${esc(w.zh)}</p>`:`<img class="qpic" src="img/${w.img}.jpg" alt=""><p class="qv" style="font-size:20px;text-align:center"><span class="pyf">${esc(w.py)}</span> · ${esc(w.vi)}</p>`)+`
   <div class="play"><button id="p1">▶ Nghe từ</button></div><p class="qz" style="font-size:20px">${q.m?'Tranh nào đúng với từ này?':'Chữ Hán nào đúng với tranh?'}</p>${rule('Con có tối đa 2 lượt chọn cho mỗi câu.')}
   <div class="opts">${q.opts.map((o,x)=>`<button class="opt ${cls(o)}" data-o="${o}" ${done||t.includes(o)?'disabled':''}>${face(o,x)}</button>`).join('')}</div>
   <p class="fb" id="fb"></p>${done?`<div class="said ${ok?'ok':'no'}"><button data-pl="${w.a}" aria-label="Nghe lại">▶</button><div class="tx"><span class="zh">${esc(w.zh)}</span> <span class="pyf" style="font-size:17px">${esc(w.py)}</span><small>${esc(w.vi)}</small></div></div>`:''}${nextBtn(i,n,done)}</div>`;
  wireBack();wireLines();if(t.length)fbText(ok,t.length);
  $('#p1').addEventListener('click',e=>playA(w.a,e.currentTarget));
  $$('.opt').forEach(b=>b.addEventListener('click',async()=>{const t=S.tries[i]??=[],o=b.dataset.o;if(t.includes(o)||t.includes(q.ans)||t.length>=2)return;
    t.push(o);snap();const my=hush();drawWords();const good=o===q.ans;await sfx(good);if((good||t.length>=2)&&live(s)&&S.i===i){if(said===my)playA(w.a);$('#nx')?.scrollIntoView({behavior:'smooth',block:'nearest'})}}));
  wireNext(n,drawWords);
}

/* ---------- build: put two parts together to make the character ---------- */
/* The frame is drawn in a 100 x 100 square after the character's real structure. Each of the two places has
   an outline (d) and the box its part is fitted into (b: x, y, width, height). First place = left, top or outside. */
const FRAME={
 lr:[{d:'M4 4H45V96H4Z',b:[8,10,33,80]},{d:'M50 4H96V96H50Z',b:[54,10,38,80]}],
 tb:[{d:'M4 4H96V46H4Z',b:[16,8,68,34]},{d:'M4 51H96V96H4Z',b:[16,55,68,37]}],
 s3:[{d:'M4 4H96V96H78V26H22V96H4Z',b:[8,8,84,84]},{d:'M27 31H73V96H27Z',b:[32,42,36,40]}],
 tl:[{d:'M4 4H96V30H30V96H4Z',b:[8,7,84,85]},{d:'M35 35H96V96H35Z',b:[40,40,50,51]}],
 bl:[{d:'M4 4H52V70H96V96H4Z',b:[7,8,46,84]},{d:'M57 4H96V65H57Z',b:[60,12,32,46]}]};
const pen=document.createElement('canvas').getContext('2d'),HAN='"LXGW WenKai GB Screen","LXGW WenKai Screen","PingFang SC","Microsoft YaHei",sans-serif';
function glyph(c,[x,y,w,h]){ // scale the ink of a part to its box, but never squash it beyond recognition
  const n=G.names?.[c];if(n?.d){const[X,Y,W,H]=n.b;let a=w/W,b=h/H;a=Math.min(a,b*1.7);b=Math.min(b,a*1.7);return`<path class="gl" d="${n.d}" transform="translate(${x+(w-W*a)/2-X*a} ${y+(h-H*b)/2-Y*b}) scale(${a} ${b})"/>`} // a part most phones have no letter for
  pen.font='100px '+HAN;const m=pen.measureText(c),l=-m.actualBoundingBoxLeft,t=-m.actualBoundingBoxAscent,W=m.actualBoundingBoxRight-l||100,H=m.actualBoundingBoxDescent-t||100;
  let a=w/W,b=h/H;a=Math.min(a,b*(w>h*1.3?1.7:1.15));b=Math.min(b,a*1.7);
  return`<text class="gl t" font-size="100" transform="translate(${x+(w-W*a)/2-l*a} ${y+(h-H*b)/2-t*b}) scale(${a} ${b})">${c}</text>`}
document.fonts?.addEventListener?.('loadingdone',()=>{if(S&&G?.type==='build'&&$('.frame'))$$('.frame .gl.t').forEach(g=>{g.outerHTML=glyph(g.textContent,FRAME[S.qs[S.i].lay][g.closest('.ink').dataset.ink].b)})});
function startBuild(){S={k:G.k,i:0,put:[null,null],sel:0,qs:[...shuffle(G.qs.filter(q=>q.les===G.les)),...shuffle(G.qs.filter(q=>q.les!==G.les))].map(q=>({...q,pool:shuffle([...q.parts,...q.extra])})),tries:[]};drawBuild()}
const madeOf=(q,x)=>[...x].sort().join()===[...q.parts].sort().join();
const pt=p=>G.names[p]?.t||p; // a part in plain words, for the results
const ph=p=>{const n=G.names[p];return n?.d?`<svg class="ph" viewBox="${n.b.join(' ')}" role="img" aria-label="${esc(n.t)}"><path d="${n.d}"/></svg>`:p};
const partLine=(p,q)=>{const n=G.names[p];return`<p class="mean"><b class="zh">${ph(p)}</b><span><b>${n.d&&p!==q.rad?'Phần dưới':(p===q.rad?'Bộ ':'')+esc(n.hv)}</b>: ${esc(n.m)}.</span></p>`};
function drawBuild(hint=''){
  const q=S.qs[S.i],n=S.qs.length,t=S.tries[S.i]||[],ok=t.some(x=>madeOf(q,x)),done=ok||t.length>=2,s=S,i=S.i,bad=t.length&&!done&&!S.put.some(Boolean);
  const slot=x=>`<g data-slot="${x}" role="button" tabindex="0" aria-label="Ô ${x+1}${S.put[x]?': '+S.put[x]:''}" class="${S.put[x]?'full':''} ${S.sel===x&&!S.put[x]?'sel':''}"><path d="${FRAME[q.lay][x].d}"/></g>`,ink=x=>`<g class="ink" data-ink="${x}">${S.put[x]?glyph(S.put[x],FRAME[q.lay][x].b):''}</g>`; // ink above both places, so no part is cut off
  app.innerHTML=head(i,n)+`<p class="muted" style="text-align:center;margin:8px 0 0">Đặt 2 mảnh vào đúng chỗ trong khung</p>
   <p class="hz zh" style="margin:4px 0">${esc(done?q.word:q.word.replaceAll(q.zh,'□'))}</p><p class="qv" style="text-align:center"><span class="pyf">${esc(q.wpy)}</span> · ${esc(q.vi)}</p>
   <div class="play"><button id="p1">▶ Nghe từ</button></div>${rule('Tối đa 2 lượt. Bấm ô, rồi bấm mảnh.')}
   ${done?`<div class="made zh ${ok?'ok':'no'}">${q.zh}</div>`:`<svg class="frame" viewBox="0 0 100 100">${slot(0)}${slot(1)}${ink(0)}${ink(1)}</svg>`}
   <p class="lay">${q.les===G.les?`Bộ thủ của Lesson ${G.les}`:`Ôn bộ thủ đã học ở Lesson ${q.les}`}<br>Kết cấu: ${esc(G.lay[q.lay])}</p>
   ${done?'':`<div class="parts-pool">${q.pool.map(p=>`<button class="pt" data-in="${p}" ${S.put.includes(p)?'disabled':''}><span class="zh">${ph(p)}</span><small><b>${esc(G.names[p].hv)}</b><br>${esc(G.names[p].s)}</small></button>`).join('')}</div>`}
   <p class="fb" id="fb"></p>${done?`<div class="said ${ok?'ok':'no'}"><button data-pl="${q.a}" aria-label="Nghe lại">▶</button><div class="tx"><span class="zh">${q.parts.map(ph).join(' + ')} = ${q.zh}</span>${q.parts.map(p=>partLine(p,q)).join('')}<p class="tip">${esc(q.note).replace(/⺮/g,ph)}</p></div></div>`:''}${nextBtn(i,n,done)}</div>`;
  wireBack();wireLines();const say=x=>{const f=$('#fb');f.className='fb no';f.textContent=x};
  if(done)fbText(ok,t.length);else if(hint)say(hint);else if(bad)say(`${t[0].map(pt).join(' + ')} chưa đúng. Con ghép lại 1 lần nữa nhé!`);
  $('#p1').addEventListener('click',e=>playA(q.a,e.currentTarget));
  $$('[data-slot]').forEach(g=>{const f=()=>{const x=+g.dataset.slot;S.put[x]=null;S.sel=x;snap();drawBuild()};g.addEventListener('click',f);g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();f()}})});
  $$('[data-in]').forEach(b=>b.addEventListener('click',async()=>{
    if(S.put.every(Boolean))return;if(S.put[S.sel])S.sel=1-S.sel;
    S.put[S.sel]=b.dataset.in;S.sel=1-S.sel;snap();drawBuild();if(!S.put.every(Boolean))return;
    const x=S.put;await wait(650);if(!live(s)||S.i!==i||S.put!==x||!x.every(Boolean))return; // a moment to see the two parts, or take one back
    const good=madeOf(q,x);S.put=[null,null];S.sel=0;
    if(good&&x[0]!==q.parts[0]){snap();return drawBuild('Đúng 2 mảnh rồi nhưng chưa đúng chỗ. Con đổi chỗ 2 mảnh nhé! (Không mất lượt.)')}
    const t=S.tries[i]??=[];t.push(x);snap();const my=hush();drawBuild();await sfx(good);
    if((good||t.length>=2)&&live(s)&&S.i===i){if(said===my)playA(q.a);$('#nx')?.scrollIntoView({behavior:'smooth',block:'nearest'})}}));
  wireNext(n,()=>{S.put=[null,null];S.sel=0;drawBuild()});
}

/* ---------- speak: hear a question, record the answer, the teacher listens and marks later ----------
   Recordings go to the teacher's own Google Drive through an Apps Script web app. They are never stored on this site. */
const REC_URL='https://script.google.com/macros/s/AKfycby_nc9nsU0MJjAK3ZJrGscILbJRmSRo_KQEIgksZPnzoPgQkjMxH_WhrhtAv7kYeTba4w/exec';
const spk=id=>G.qs.find(q=>q.id===id);
const kv={db:null,open(){return this.db??=new Promise((ok,no)=>{const r=indexedDB.open('btvn-ghi-am',2);r.onupgradeneeded=()=>{const d=r.result;for(const[n,k]of[['q','id'],['keep','key']])if(!d.objectStoreNames.contains(n))d.createObjectStore(n,{keyPath:k})};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})},
  async run(mode,f,name='q'){try{const s=(await this.open()).transaction(name,mode).objectStore(name),r=f(s);return await new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}catch(e){return null}}};
/* outbox: a recording stays on the phone until the teacher's side says it has it, so a bad connection loses nothing */
const outbox=new Map,boxState=id=>outbox.get(id)?.state||((mem.get('btvn-sent')||[]).includes(id)?'ok':'bad');let sending=false,again=0,onBox=null;
const b64=b=>new Promise((ok,no)=>{const r=new FileReader;r.onload=()=>ok(String(r.result).split(',')[1]||'');r.onerror=()=>no(r.error);r.readAsDataURL(b)});
const DEV=mem.get('btvn-may')||Math.random().toString(36).slice(2,8).padEnd(6,'0');mem.set('btvn-may',DEV);
const sameWork=(a,b)=>['kind','name','lesson','no'].every(k=>a.meta[k]===b.meta[k]);
const forget=o=>{outbox.delete(o.id);kv.run('readwrite',s=>s.delete(o.id))};
function queue(blob,meta){for(const x of[...outbox.values()])if(/wait|retry/.test(x.state)&&sameWork(x,{meta}))forget(x);
  const id=DEV+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10),o={id,blob,meta,state:'wait'};outbox.set(id,o);kv.run('readwrite',s=>s.put({id,blob,meta}));pump();return id}
async function pump(){
  if(sending)return;sending=true;clearTimeout(again);let bad=0;
  for(const o of[...outbox.values()]){if(o.state!=='wait'&&o.state!=='retry')continue;
    o.state='sending';paintBox();const c=new AbortController,t=setTimeout(()=>c.abort(),120000);let r=null;
    try{r=await fetch(REC_URL,{method:'POST',body:JSON.stringify(o.blob?{id:o.id,...o.meta,type:o.blob.type,data:await b64(o.blob)}:{id:o.id,...o.meta}),signal:c.signal}).then(x=>x.json())}catch(e){}clearTimeout(t);
    if(r?.ok){o.state='ok';mem.set('btvn-sent',[...(mem.get('btvn-sent')||[]),o.id].slice(-300));kv.run('readwrite',s=>s.delete(o.id))}
    else if(/^(size|data)$/.test(r?.why)){o.state='bad';kv.run('readwrite',s=>s.delete(o.id))}
    else if([...outbox.values()].some(x=>x.state==='wait'&&sameWork(x,o)))forget(o);
    else{o.state='retry';bad++}
    paintBox()}
  sending=false;if([...outbox.values()].some(o=>o.state==='wait'))return pump();
  if(bad)again=setTimeout(pump,15000)}
addEventListener('online',()=>pump());
addEventListener('beforeunload',e=>{if([...outbox.values()].some(o=>/wait|sending|retry/.test(o.state)))e.preventDefault()});
kv.run('readonly',s=>s.getAll()).then(a=>{for(const x of a||[])if(!outbox.has(x.id))outbox.set(x.id,{...x,state:'wait'});paintBox();if(a?.length)pump()});
const BOX={wait:'Chờ gửi',sending:'Đang gửi…',ok:'Đã gửi cho cô ✓',retry:'Mạng yếu, web sẽ tự gửi lại',bad:'Chưa gửi được, con thu lại câu này nhé'};
function paintBox(){
  $$('[data-box]').forEach(e=>{const st=boxState(e.dataset.box);e.textContent=BOX[st];e.className='sent '+st});
  onBox?.();const all=$('#boxall');if(!all)return;const a=all.dataset.ids.split(' ').filter(Boolean).map(boxState),k=a.filter(x=>x==='ok').length,w=a.some(x=>/wait|sending|retry/.test(x));
  all.textContent=!a.length?'Con chưa thu âm câu nào.':k===a.length?'Cô đã nhận đủ bản thu của con. Cô sẽ nghe và chấm nhé!':w?`Đã gửi ${k}/${a.length} câu. Con đợi gửi xong rồi hãy đóng trang nhé.`:'Có câu chưa gửi được, con làm lại bài giúp cô nhé.';
  $('#resend')?.classList.toggle('hide',!a.includes('retry'))}

const MIME=['audio/mp4;codecs=mp4a.40.2','audio/webm;codecs=opus','audio/mp4','audio/webm','audio/ogg;codecs=opus'];
const askMic=()=>{ses.set('mic',Date.now());snap()},micOk=()=>ses.set('mic',null);
let tape=null,micErr='';const deaf=new Set;
function stopAll(){hush();$$('audio').forEach(a=>a.pause());if(tape){tape.drop=true;tape.stop()}}
async function record(onTick){ // resolves when recording has begun; .done gives {blob,quiet}
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw{name:'NoRecorder'};
  const m=await navigator.mediaDevices.getUserMedia({audio:true});let r,cx,peak=0,heard=false,iv,cap;const parts=[],t0=Date.now();
  const off=()=>{clearInterval(iv);clearTimeout(cap);m.getTracks().forEach(t=>t.stop());try{cx?.close()}catch(e){}};
  let lev=()=>0;try{cx=new(window.AudioContext||window.webkitAudioContext)();cx.resume();const an=cx.createAnalyser(),d=new Uint8Array(an.fftSize=1024);cx.createMediaStreamSource(m).connect(an);
    lev=()=>{if(cx.state!=='running')return 0;heard=true;an.getByteTimeDomainData(d);let p=0;for(const v of d)p=Math.max(p,Math.abs(v-128)/128);peak=Math.max(peak,p);return p}}catch(e){}
  // a phone may claim a format and then fail to encode it: if nothing was recorded, carry on with the next format
  const kinds=[...MIME.filter(t=>!deaf.has(t)&&MediaRecorder.isTypeSupported?.(t)),''];let asked=false,end;
  const h={drop:false,stop(){asked=true;if(r?.state==='recording'||r?.state==='paused')r.stop()}};
  h.done=new Promise(ok=>end=ok);
  const finish=()=>{off();const type=(r?.mimeType||parts[0]?.type||'audio/mp4').replace(/^video/,'audio');end({blob:new Blob(parts,{type}),quiet:heard&&peak<.02,ms:Date.now()-t0})};
  const begin=k=>{const kind=kinds[k];let over=false;
    const stopped=()=>{if(over)return;over=true;if(!parts.length&&!asked&&k+1<kinds.length){deaf.add(kind);begin(k+1)}else finish()};
    try{r=new MediaRecorder(m,kind?{mimeType:kind}:{});r.ondataavailable=e=>{if(e.data?.size)parts.push(e.data)};r.onstop=stopped;r.onerror=()=>setTimeout(stopped,400);r.start()}catch(e){stopped()}};
  m.getTracks().forEach(t=>t.onended=()=>h.stop());
  begin(0);iv=setInterval(()=>onTick(Math.floor((Date.now()-t0)/1000),lev()),120);cap=setTimeout(()=>h.stop(),30000);return h}
function micHelp(){
  if(INAPP)return`Trong ${APP} máy chưa cho thu âm. Con bấm nút mở bằng ${IOS?'Safari':'Chrome'} ở bên dưới nhé.`;
  if(/NotAllowed|Security/.test(micErr))return IOS?'Micro đang bị chặn. Con bấm nút ở đầu hoặc cuối thanh địa chỉ, chọn Cài đặt trang web, mục Micrô chọn Cho phép, rồi thử lại nhé.':ANDROID?'Micro đang bị chặn. Con bấm biểu tượng bên trái địa chỉ trang, chọn Quyền, bật Micrô, rồi thử lại nhé.':'Micro đang bị chặn. Con bấm biểu tượng bên trái địa chỉ trang, cho phép Micrô, rồi thử lại nhé.';
  if(/NotFound/.test(micErr))return'Máy này không có micro.';
  if(/NotReadable|Abort/.test(micErr))return'Ứng dụng khác đang dùng micro. Con đóng ứng dụng đó rồi thử lại nhé.';
  return`Trình duyệt này chưa thu âm được. Con mở link bằng ${IOS?'Safari':'Chrome'} nhé.`}

function startSpeak(){micErr='';S={k:G.k,i:0,qs:shuffle(G.qs).map(q=>q.id),res:{}};drawSpeak()}
function drawSpeak(msg){
  const s=S,q=spk(S.qs[S.i]),n=S.qs.length,r=S.res[q.id]||{n:0},last=S.i+1>=n,open=r.n>=2||r.box;
  app.innerHTML=head(S.i,n)+`
   <div class="play"><button id="p1">▶ Nghe câu hỏi</button><button class="slow" id="p2">▶ Nghe chậm</button></div>
   ${q.img?`<img class="qpic" src="img/${q.img}.jpg" alt="Tranh của câu hỏi"><p class="muted" style="text-align:center">Con nhìn tranh để trả lời nhé.</p>`:''}
   <details><summary class="muted">Con chưa nghe rõ? Bấm xem câu hỏi</summary><p class="zh" style="font-size:22px;margin:4px 0 0">${esc(q.q)}</p><p class="muted">(${esc(q.qv)})</p>${q.hint?`<p class="muted zh">${esc(q.hint)}</p>`:''}</details>
   <button class="mic" id="rec" style="margin-top:12px">${r.url||r.box?'Thu lại câu này':'Bấm để thu âm câu trả lời'}</button><div class="lev hide" id="lev"><i></i></div>
   <p class="heard" id="said" role="status">${esc(msg||(micErr?micHelp():r.box?'':'Con nghe câu hỏi, bấm nút vàng rồi trả lời to bằng tiếng Trung.'))}${r.box?`<span data-box="${r.box}"></span>`:''}</p>
   ${micErr?`<label class="back filebtn">${ANDROID?'Thu bằng máy ghi âm của điện thoại':'Quay video ngắn để trả lời'}<input type="file" id="file" accept="${ANDROID?'audio/*':'video/*,audio/*'}" capture="user"></label>`:''}
   ${r.url?`<audio controls src="${r.url}" style="width:100%;margin-top:8px"></audio>`:''}
   <div class="row" style="margin-top:10px"><button id="ma" style="background:${open?'var(--mint)':'#eee'}" ${open?'':'disabled'}>${open?'Câu trả lời mẫu':`Câu trả lời mẫu (mở sau 2 lần thu)`}</button></div>
   <div class="ans hide" id="ans"><p class="zh" style="font-size:22px;margin:0">${esc(q.a)}</p><p class="pyf muted" style="margin:0">${esc(q.apy)}</p></div>
   ${r.url||r.box?`<button class="big go" id="ok" style="margin-top:12px">${last?'Xong, xem kết quả ➜':'Xong, sang câu tiếp ➜'}</button>`:`<p style="text-align:center"><button class="back" id="skip">Bỏ qua câu này</button></p>`}</div>${micErr?outBox():''}`;
  wireBack();wireOut();paintBox();
  $('#p1').addEventListener('click',e=>{stopAll();playA(q.id,e.currentTarget)});
  $('#p2').addEventListener('click',e=>{stopAll();playA(q.id+'-cham',e.currentTarget)});
  $('#ma').addEventListener('click',()=>{const a=$('#ans');a.classList.toggle('hide');if(!a.classList.contains('hide'))playA(q.id+'-mau')});
  const keep=(blob,note)=>{if(r.url)URL.revokeObjectURL(r.url);S.res[q.id]={n:r.n+1,blob,url:URL.createObjectURL(blob)};snap();drawSpeak(note||'Con nghe lại giọng mình. Ưng rồi thì bấm nút xanh nhé.')};
  const next=()=>{stopAll();S.i++;S.i<n?drawSpeak():resultSpeak();scrollTo(0,0)};
  $('#skip')?.addEventListener('click',next);
  $('#ok')?.addEventListener('click',()=>{if(r.blob&&!r.box){const id=queue(r.blob,{name:nameNow(),lesson:lessonName(),no:G.qs.indexOf(q)+1,q:q.q,a:q.a});S.res[q.id]={...r,box:id};keepTake(q.id,r.blob,id)}next()});
  $('#file')?.addEventListener('change',e=>{const f=e.target.files?.[0];if(!f)return;if(f.size>20*1024*1024)return drawSpeak('Đoạn quay dài quá. Con quay lại ngắn hơn 10 giây nhé.');keep(f.type?f:new Blob([f],{type:IOS?'video/quicktime':'audio/mp4'}))});
  const btn=$('#rec');let asking=false;btn.addEventListener('click',async()=>{
    if(tape)return tape.stop();if(asking)return;asking=true;au.pause();$$('audio').forEach(a=>a.pause());askMic();const said=$('#said'),lv=$('#lev');said.textContent='Con bấm Cho phép nếu máy hỏi dùng micro nhé.';
    let h;try{h=await record((sec,p)=>{btn.textContent=`Đang thu ${sec} giây… nói xong bấm vào đây`;lv.firstChild.style.width=Math.min(100,p*220)+'%'})}
    catch(e){asking=false;micErr=e?.name||'Error';micOk();if(live(s)&&btn.isConnected)drawSpeak();return}
    micOk();micErr='';asking=false;if(!live(s)||!btn.isConnected){h.stop();return}
    tape=h;btn.classList.add('hot');lv.classList.remove('hide');btn.textContent='Đang thu… nói xong bấm vào đây';said.textContent='Con nói to câu trả lời nhé.';
    const o=await h.done;tape=null;if(h.drop||!live(s)||!btn.isConnected){if(live(s)&&btn.isConnected)drawSpeak();return}
    if(!o.blob.size||o.ms<500)return drawSpeak('Bản thu bị trống. Con bấm thu lại nhé.');
    keep(o.blob,o.quiet?'Máy gần như không nghe thấy tiếng con. Con nghe thử, rồi thu lại và nói to hơn nhé.':'')});
}
function resultSpeak(){
  const s=S,rows=s.qs.map((id,i)=>({q:spk(id),r:s.res[id]||{},i})),ids=rows.map(x=>x.r.box).filter(Boolean),n=rows.length;ses.set('st',null);S=null;
  save(DIR+'/'+G.k,{score:`Đã thu ${ids.length}/${n} câu`,st:null,wrong:[]});chrome(headT());
  app.innerHTML=`<div class="card rs"><p class="who">${esc(nameNow())}</p><p class="muted">${G.t}<br>${U.t} · ${LS.t} · ${T.t} · ${when(Date.now())}</p>
   <p class="score" style="font-size:30px">Đã thu ${ids.length}/${n} câu</p><p class="saved" id="boxall" role="status" data-ids="${ids.join(' ')}"></p><button class="back hide" id="resend">Gửi lại ngay</button></div>
   <div class="card"><h2>Từng câu của con</h2>${rows.map(({q,r,i})=>`<div class="err"><b>Câu ${i+1}.</b> <span class="zh">${esc(q.q)}</span> ${r.box?`<span data-box="${r.box}"></span>`:'<span class="x">Con chưa thu</span>'}${r.url?`<audio controls src="${r.url}" style="width:100%;margin-top:6px"></audio>`:''}<br><span class="v zh">Câu mẫu: ${esc(q.a)}</span></div>`).join('')}</div>
   <div id="foot"></div>`;
  paintBox();foot();$('#resend').addEventListener('click',()=>pump());scrollTo(0,0);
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
 words:()=>twoTry(S.qs.map((q,i)=>{const t=S.tries[i]||[],w=q.w,nm=o=>q.m?G.words.find(x=>x.img===o).vi:o;return{n:t.length,ok:t.includes(q.ans),txt:`${w.zh} ${w.py}: ${w.vi}`,html:`<b>Câu ${i+1}.</b> <span class="zh">${esc(w.zh)}</span> <span class="pyf">${esc(w.py)}</span> (${esc(w.vi)})<br>${chose(t.map(nm),nm(q.ans))}<br><span class="v">Đáp án: ${esc(nm(q.ans))}</span>`}})),
 build:()=>{const r=twoTry(S.qs.map((q,i)=>{const t=S.tries[i]||[],key=q.parts.map(pt).join(' + ');return{n:t.length,ok:t.some(x=>madeOf(q,x)),txt:`${q.zh} = ${key} (${q.word}: ${q.vi})`,html:`<b>Chữ ${i+1}.</b> <span class="zh" style="font-size:24px">${q.zh}</span> <span class="pyf">${esc(q.wpy)}</span> (${esc(q.vi)})<br><span class="zh">${chose(t.map(x=>madeOf(q,x)?key:x.map(pt).join(' + ')),key)}<br><span class="v">${key} = ${q.zh}</span></span>`}}));r.score=r.score.replace('câu','chữ');r.sub=r.sub.replaceAll('câu','chữ');return r},
 memory:()=>{const n=G.rounds.reduce((a,r)=>a+r.pairs.length,0),m=Object.entries(S.mixed).sort((a,b)=>b[1]-a[1]).slice(0,5),info=Object.fromEntries(G.rounds.flatMap(r=>r.pairs.map(p=>[p.zh,p])));
   return{st:Math.max(2,5-Math.max(0,S.miss-2)*.25),score:`${n}/${n} cặp, lật nhầm ${S.miss} lần`,sub:'Chỉ tính nhầm khi con đã từng lật trúng thẻ đó rồi.',wrong:m.map(([w])=>`${w} ${info[w].py} (${info[w].vi})`),body:m.map(([w,k])=>`<div class="err"><span class="zh" style="font-size:22px">${esc(w)}</span> <span class="pyf">${esc(info[w].py)}</span> · ${esc(info[w].vi)} · nhầm ${k} lần</div>`).join('')}}
};
function result(){
  const r=TALLY[G.type]();ses.set('st',null);S=null;r.st=Math.round(r.st*10)/10;
  save(DIR+'/'+G.k,{score:r.score,st:r.st,wrong:r.wrong});
  const r5=Math.round(r.st*2)/2,msg=r5>=4.5?'Xuất sắc!':r5>=4?'Giỏi lắm!':r5>=3?'Khá tốt, cố thêm chút nữa nhé!':'Con luyện lại thêm nhé!',now=when(Date.now());
  chrome(headT());
  app.innerHTML=`<div class="card rs"><p class="who">${esc(nameNow())}</p><p class="muted">${G.t}<br>${U.t} · ${LS.t} · ${T.t} · ${now}</p>
   <p class="score" ${r.score.length>15?'style="font-size:24px"':''}>${r.score}</p><div class="stars">${stars5(r5)}</div><p style="font-weight:700;font-size:20px">${msg}</p>${r.sub?`<p class="muted">${r.sub}</p>`:''}<p class="saved" id="sv">Đã lưu kết quả cho ${esc(nameNow())}</p></div>
   <div class="card"><h2>${r.title||'Các câu cần xem lại'}</h2>${r.body||'<p class="v" style="text-align:center">Đúng hết ngay lần đầu. Tuyệt vời!</p>'}</div>
   <div id="foot"></div>`;
  if(!mem.get('btvn-log')){const e=$('#sv');e.textContent='Máy này không cho lưu điểm. Con làm hết các bài một lần rồi gửi cô nhé.';e.style.cssText='background:#fdeaee;color:#9b1c31'}
  wireBack();
  foot();
  scrollTo(0,0);
}

/* ---------- summary of one text: every game, the child's own recordings, and the one button that sends it all to the teacher ---------- */
const SUM='tong-ket';
const lessonName=()=>`${U.t} ${LS.t} ${T.t}`;
/* the latest recording of each question stays on this device so the child can hear it again on the summary */
const takes=new Map,takeKey=(q,d=DIR)=>`${who}|${d}|${q}`;
function keepTake(q,blob,boxId){const x={key:takeKey(q),blob,box:boxId};takes.set(x.key,x);kv.run('readwrite',s=>s.put(x),'keep')}
async function getTake(q){const k=takeKey(q);return takes.get(k)||await kv.run('readonly',s=>s.get(k),'keep')||null}
function dropTakes(id){for(const k of takes.keys())if(k.startsWith(id+'|'))takes.delete(k);kv.run('readwrite',s=>s.delete(IDBKeyRange.bound(id+'|',id+'|\uffff')),'keep')}
const sentLog=()=>mem.get('btvn-nop',{});
function foot(){ // what comes after a game: the next one not done yet, or the summary
  $('#tools').innerHTML=''; // only one button on this screen
  const f=$('#foot');if(!f)return;const k=G.k;
  load(DIR).then(D=>{if(!f.isConnected)return;const i=D.games.findIndex(g=>g.k===k),nx=[...D.games.slice(i+1),...D.games.slice(0,i)].find(g=>!tries(DIR+'/'+g.k).length);
    f.innerHTML=nx?`<a class="big go send" href="#${DIR}-${nx.k}">Bài tiếp theo ➜</a>`:`<a class="big go send" href="#${DIR}-${SUM}">Xem kết quả cả buổi ➜</a>`})}
async function pageSum(D,my){
  const sp=D.games.find(g=>g.type==='speak'),rec=sp?await Promise.all(sp.qs.map(async q=>({q,x:await getTake(q.id)}))):[];
  if(my!==turn)return;chrome(headT());
  const done=D.games.filter(g=>tries(DIR+'/'+g.k).length),left=D.games.filter(g=>!done.includes(g)),got=rec.filter(r=>r.x);
  const data={lesson:lessonName(),name:nameNow(),done:`${done.length}/${D.games.length}`,rec:sp?`${got.length}/${rec.length}`:'',
    games:done.map(g=>{const b=last(DIR+'/'+g.k);return{t:g.t,score:g===sp?`Đã thu ${got.length}/${rec.length} câu`:b.score,st:b.st,wrong:b.wrong||[]}})};
  const sig=JSON.stringify([data,got.map(r=>r.x.box)]);
  app.innerHTML=`<div class="top">${backBtn()}</div><div class="card rs"><p class="who">${esc(nameNow())}</p><p class="muted">${U.t} · ${LS.t} · ${T.t}</p><p class="score" style="font-size:28px">Đã làm ${data.done} bài</p></div>
   ${D.games.map(g=>{const b=last(DIR+'/'+g.k),speak=g===sp;return`<div class="card"><h2>${g.t}</h2>${b?(speak?`<p><b>Đã thu ${got.length}/${rec.length} câu</b>. Con bấm nghe lại giọng của mình nhé.</p>`:`<p>${stars5(b.st)} <b>${esc(b.score)}</b></p>${b.wrong?.length?`<details><summary>Xem ${b.wrong.length} câu cần ôn lại</summary><ul class="zh">${b.wrong.map(w=>`<li>${esc(w)}</li>`).join('')}</ul></details>`:'<p class="v">Đúng hết ngay lần đầu. Tuyệt vời!</p>'}`):`<p class="x">Con chưa làm bài này.</p>`}
    ${speak&&b?rec.map(({q,x},i)=>`<div class="err"><span class="zh">${esc(q.q)}</span> ${x?`<span data-box="${x.box}"></span><audio controls preload="metadata" src="${URL.createObjectURL(x.blob)}" style="width:100%;margin-top:6px"></audio>`:'<span class="x">Con chưa thu</span>'}</div>`).join(''):''}</div>`}).join('')}
   <div class="card" style="text-align:center">${left.length?`<p class="must">Con còn ${left.length} bài chưa làm. Làm hết rồi gửi cô nhé.</p><a class="big go send" href="#${DIR}-${left[0].k}">Bài tiếp theo ➜</a>`:'<button class="big go" id="sendall">Gửi kết quả cho cô</button>'}<p class="saved" id="sendst" role="status" style="margin-top:12px"></p><button class="back hide" id="cp">Chép kết quả để gửi qua Zalo</button></div>`;
  wireBack();
  const paint=()=>{const b=$('#sendall'),e=$('#sendst');if(!b)return;const sent=sentLog()[who]?.[DIR],same=sent?.sig===sig,st=same?boxState(sent.id):'';
    const wt=got.filter(r=>/wait|sending|retry/.test(boxState(r.x.box))).length;
    b.disabled=same&&st!=='bad';b.textContent=same&&st==='ok'?'Đã gửi cho cô ✓':same&&st!=='bad'?'Đang gửi…':sent?'Gửi lại kết quả mới cho cô':'Gửi kết quả cho cô';
    e.textContent=st==='ok'?(wt?`Cô đã nhận điểm. Còn ${wt} bản thu đang gửi, con đợi một chút nhé.`:`Cô đã nhận kết quả của con lúc ${when(sent.t)}. Con làm tốt lắm!`):/wait|sending/.test(st)?'Đang gửi, con đợi một chút nhé.':st==='retry'?'Mạng yếu, web sẽ tự gửi lại. Con giữ trang này mở nhé.':st==='bad'?'Chưa gửi được. Con bấm gửi lại nhé.':'';
    e.classList.toggle('hide',!e.textContent);$('#cp').classList.toggle('hide',!/retry|bad/.test(st))};
  onBox=paint;if(left.length)$('#sendst').classList.add('hide');paintBox();
  $('#sendall')?.addEventListener('click',()=>{const id=queue(null,{kind:'ket-qua',...data}),l=sentLog();(l[who]??={})[DIR]={id,sig,t:Date.now()};mem.set('btvn-nop',l);paint()});
  $('#cp').addEventListener('click',async e=>{const b=e.currentTarget,tx=[`${data.name} · ${data.lesson}`,...data.games.map(g=>`${g.t}: ${g.score}${g.st===null?'':` (${g.st} sao)`}`)].join('\n');
    try{await navigator.clipboard.writeText(tx);b.textContent='Đã chép, con dán vào Zalo nhé'}catch(_){b.textContent='Chưa chép được, con chụp màn hình nhé'}});
}

/* ---------- routing, and state across the microphone reload ---------- */
const START={pick:startPick,pinyin:startPinyin,memory:startMemory,tickets:startTickets,order:startOrder,words:startWords,build:startBuild,speak:startSpeak};
const DRAW={pick:drawPick,pinyin:drawPinyin,memory:drawMemory,tickets:drawTickets,order:drawOrder,words:drawWords,build:drawBuild,speak:drawSpeak};
function snap(){if(S)ses.set('st',{S:{...S,res:S.res&&Object.fromEntries(Object.entries(S.res).map(([k,v])=>[k,{n:v.n,box:v.box}]))},h:location.hash,who,v:VER})}
let turn=0;
async function route(back){
  const my=++turn;stopAll();S=null;onBox=null;
  try{CAT??=await json('catalog.json'+VER)}catch(e){return fail()}
  if(my!==turn)return;
  if(!who)return login();
  const h=location.hash;
  if(h==='#ket-qua'){scrollTo(0,0);return pageResults()}
  const p=at(h);U=p.u;LS=p.l;T=p.t;G=null;
  if(!U)pageHome();else if(!LS)pageUnit();else if(!T)pageLesson();
  else{DIR=[U.id,LS.id,T.id].join('-');let D;try{D=await load(DIR)}catch(e){return fail()}if(my!==turn)return;
    G=D.games.find(g=>g.k===p.g);
    if(p.g===SUM)await pageSum(D,my);else if(!G)pageText(D);
    else{const sv=back===true&&ses.get('st');
      if(sv&&sv.h===h&&sv.who===who&&sv.v===VER){S=sv.S;chrome(headT());G.type==='speak'?drawSpeak():DRAW[G.type]()}
      else{ses.set('st',null);START[G.type]();chrome(headT())}}
  }
  scrollTo(0,0);
}
function fail(){app.innerHTML='<div class="card"><h1>Chưa mở được bài</h1><p>Con kiểm tra mạng rồi bấm thử lại nhé.</p><button class="big go" id="rt">Thử lại</button></div>';$('#rt').addEventListener('click',()=>route())}
{const b=new URLSearchParams(location.search).get('b');if(b!==null)history.replaceState(null,'',location.pathname+(/^[a-z0-9-]+$/.test(b)?'#'+b:location.hash))}
addEventListener('hashchange',()=>route());
route(true);welcome();
}
