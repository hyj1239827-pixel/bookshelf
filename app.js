// 예시 데이터. cover / spine 에 이미지 주소가 들어오면 그대로 화면에 쓰입니다.
// t:제목 a:지은이 d:읽은 날 w:두께 h:높이 bg/fg:대체 색
const BOOKS=[
 ['아침의 문장들','김하늘','2026-10-04',34,180,'#8c2f28','#f4dfb8'],
 ['느리게 걷는 법','박서준','2026-10-11',26,164,'#e8dcc0','#3d3226'],
 ['바다가 들리는 방','이도윤','2026-10-19',42,190,'#1f4e68','#e6f0f2'],
 ['작은 가게의 철학','정유진','2026-10-27',30,172,'#d39a2c','#2e2208'],
 ['밤의 정류장','최민호','2026-11-02',38,184,'#23283d','#e9c46a'],
 ['초록을 키우는 마음','한소리','2026-11-07',28,170,'#4d6b45','#f0ead2'],
 ['돈의 얼굴','오태식','2026-11-12',46,194,'#171717','#d8b45a'],
 ['우리가 여행한 계절','윤지아','2026-11-16',32,176,'#c7654b','#fff1e0'],
 ['생각 정리 노트','강현우','2026-11-22',22,160,'#b9c4c9','#233038'],
 ['파도와 모닥불','서은재','2026-11-27',36,186,'#5b3b66','#f1dcea']
].map(([t,a,d,w,h,bg,fg],i)=>({id:'b'+i,t,a,d,w,h,bg,fg,cover:null,spine:null,pages:[320,168,452,256,388,212,540,296,128,344][i],genre:['에세이','에세이','소설','경제·경영','소설','에세이','경제·경영','에세이','자기계발','소설'][i],rating:[4,3,5,4,4,3,5,4,3,5][i],s:d.slice(0,8)+String(Math.max(1,+d.slice(8)-3)).padStart(2,'0'),note:'<p>예시 기록이에요. 책을 읽고 남긴 글이 여기에 보여요.</p><blockquote>마음에 남은 문장</blockquote><details><summary>토글: 더 적어둔 생각</summary><p>접어둔 내용이에요.</p></details>',sample:true}));

// 검색 연결 자리: API를 붙일 때 이 함수만 바꾸면 됩니다.
const CATALOG=[['숲의 속도','문가온',184],['우주를 걷는 밤','배지후',496],['편지를 쓰는 오후','신나래',232],['작은 숲 큰 마음','도하린',312],['우주 정류장의 아침','남태윤',148]].map(([t,a,pages])=>({t,a,pages,cover:null,spine:null}));
const BOOKS_API='https://vpmnvppmekonsycwzbtb.supabase.co/functions/v1/books';
async function searchBooks(q){
  try{
    const r=await fetch(BOOKS_API+'?q='+encodeURIComponent(q));
    if(!r.ok)return null;
    const j=await r.json();
    return (j.items||[]).filter(x=>x.t);
  }catch{return null}
}
// API 연결 자리: 나중에 이 함수 안에서 {cover, spine} 주소를 받아오면 됩니다.
async function fetchBookArt(book){ return {cover:book.cover, spine:book.spine}; }

const $=id=>document.getElementById(id);
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
let sort=store.get('sort')||'date';
if(!['date','title','custom'].includes(sort))sort='date';
let custom=store.get('order')||[];
const SAMPLES=BOOKS.slice();
let saved=store.get('books')||{};   // 저장된 책: {id: 책 또는 {deleted:true}}
function rebuild(){
  const m=new Map(SAMPLES.map(b=>[b.id,b]));
  for(const [id,v] of Object.entries(saved)){v.deleted?m.delete(id):m.set(id,{...v,id})}
  BOOKS.splice(0,BOOKS.length,...[...m.values()].map(b=>b.pages?{...b,w:thick(b.pages)}:b));
}
const byId=id=>BOOKS.find(b=>b.id===id);
// 가져온 쪽수로 책 두께를 정함 (쪽수가 없으면 원래 두께)
const thick=p=>Math.round(Math.min(60,Math.max(18,12+p*.085)));
let desc=store.get('desc')||{date:false,title:false};   // 내림차순 여부
let year=null;   // 지금 보고 있는 책장의 연도 (다 읽은 날 기준)
// 책 상태: 읽는 중(reading) · 읽고 싶음(st:'want') · 중단(st:'stop') · 그 외는 다 읽음
const isWant=b=>b.st==='want',isStop=b=>b.st==='stop',isFin=b=>!b.reading&&!b.st;
const lastStop=b=>(b.stops||[]).slice(-1)[0];
const isUnd=b=>isFin(b)&&!b.d&&!b.dm&&!b.dy;   // 읽은 날을 전혀 모르는 책
const inYear=()=>BOOKS.filter(b=>{
  if(year==='all')return isFin(b);
  if(year==='none')return isUnd(b);
  return (b.d||b.dm||b.dy||'').startsWith(year)});
const yLab=()=>year==='all'?'전체':year==='none'?'날짜 없음':`${year}년`;
// 추가한 시각 (수정해도 안 바뀜). 예전 책은 번호에 들어 있는 시각을 씀
const cr=b=>{if(b.c)return b.c;const n=parseInt(String(b.id||'').slice(1),36);return n>1e11?n:0};
// 날짜 등급: 0 날짜 있음(월까지만 있는 책은 그 달 32일로 셈) · 1 연도만 · 2 날짜 모름
const dtier=b=>b.d||b.dm?0:b.dy?1:2;
const dkey=b=>b.d||(b.dm?b.dm+'-32':'');
const wk=b=>b.d||(b.dm?b.dm+'-32':'')||b.s||'9999';
const dcmp=(x,y)=>{const a=dtier(x),b=dtier(y);return a-b||(a===0?dkey(x).localeCompare(dkey(y)):a===1?x.dy.localeCompare(y.dy):0)||cr(x)-cr(y)};
const gname=b=>b.genre||'미분류';
const gkey=b=>(b.genre?'0':'1')+gname(b);
const ordered=(l=inYear())=>{
  if(sort==='custom'){const ix=id=>{const i=custom.indexOf(id);return i<0?1e9:i};return l.sort((x,y)=>ix(x.id)-ix(y.id)||dcmp(x,y))}
  const sg=desc[sort]?-1:1;
  return l.sort((x,y)=>sort==='title'?sg*x.t.localeCompare(y.t,'ko'):dtier(x)-dtier(y)||sg*dcmp(x,y))};
const fmt=d=>{const[y,m,dd]=d.split('-');return `${y}. ${+m}. ${+dd}.`};

const wall=$('wall'), els={};
let drag=null,noClick=0,lastPt={x:0,y:0};
const NOTILT=matchMedia('(prefers-reduced-motion:reduce)').matches;
// 책마다 같은 값이 나오는 난수(새로고침해도 자리가 그대로)
const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
const rn=(id,k)=>{let t=(hash(id)+k*0x6D2B79F5)>>>0;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};
// 표지를 칸에 놓되 크기·위치·기울기를 조금씩 다르게
function scatter(list,W,o={}){
  const n=list.length;
  let cols=o.cols||Math.max(2,Math.min(o.maxCol||8,Math.floor(W/(o.cell||190))));
  if(!o.cols&&n<cols)cols=Math.max(1,n);
  // 홀수 줄은 칸의 1/3만 밀어서 살짝 엇갈리게
  const mob=innerWidth<=600;
  const stag=!mob&&cols>=3&&n>cols,cw=W/(cols+(stag?1/3:0)),sh=stag?cw/3:0;
  const w0=Math.min(o.maxW||190,cw*(mob?.7:.66)),h0=w0*1.45,ch=h0*1.32,items=[];
  const rows=Math.ceil(n/cols);
  list.forEach((b,i)=>{
    const row=Math.floor(i/cols),col=i%cols,odd=stag&&row%2;
    const inRow=row===rows-1?n-row*cols:cols;
    const off=inRow===cols?(W-cols*cw-sh)/2+(odd?sh:0):(W-inRow*cw)/2;
    const sc=mob?.95+rn(b.id,1)*.1:.94+rn(b.id,1)*.12,w=w0*sc,h=h0*sc;
    const jx=.5,jy=.5;
    const mx=Math.max(0,(cw-w)/2-1),cx=off+col*cw+cw/2+(mob?Math.max(-mx,Math.min(mx,(rn(b.id,2)-.5)*2*W*.03)):(rn(b.id,2)-.5)*Math.max(0,cw-w)*jx);
    const cy=row*ch+ch/2+(rn(b.id,3)-.5)*Math.max(0,ch-h)*jy;
    items.push({x:cx-w/2,y:cy-h/2,w,h,r:+((rn(b.id,4)-.5)*7).toFixed(1)});
  });
  return {items,h:rows*ch};
}
function coverEl(b){
  const e=document.createElement('button');e.type='button';e.className='cv';e.setAttribute('aria-label',b.t);
  const fl=document.createElement('span'),inn=document.createElement('span'),tt=document.createElement('b');
  fl.className='cfl';inn.className='cin';tt.className='ctt';tt.textContent=b.t;
  inn.style.setProperty('--bg',b.bg);inn.style.setProperty('--fg',b.fg);inn.append(tt);
  if(b.cover){const i=new Image();i.referrerPolicy='no-referrer';i.alt='';i.draggable=false;i.onload=()=>{inn.classList.add('img');inn.prepend(i)};i.src=b.cover}
  if(b.reading){const m=document.createElement('i');m.className='crd';if(b.s){const x=document.createElement('s');x.textContent='읽는 중 · ';m.append(x,`${dayCount(b.s)}일째`)}else m.textContent='읽는 중';{const pc=pct(b);if(pc){const u=document.createElement('u');u.textContent=` · ${pc}%`;m.append(u)}}inn.append(m)}
  if(isStop(b)){const m=document.createElement('i');m.className='crd';m.textContent='중단';{const pc=pct(b);if(pc){const u=document.createElement('u');u.textContent=` · ${pc}%`;m.append(u)}}inn.append(m);const ls=lastStop(b);if(ls?.r)e.title=ls.r}
  fl.append(inn);e.append(fl);
  e.dataset.id=b.id;if(b.reading)e.classList.add('rd');if(isStop(b))e.classList.add('pz');
  {const P=4.5,Q=1.2,R=(a)=>((Math.random()*2-1)*a).toFixed(2);
   fl.style.setProperty('--ax',R(P)+'px');fl.style.setProperty('--ay',R(P)+'px');fl.style.setProperty('--ar',R(Q)+'deg');
   fl.style.setProperty('--bx',R(P)+'px');fl.style.setProperty('--by',R(P)+'px');fl.style.setProperty('--br',R(Q)+'deg');
   fl.style.setProperty('--dd',(7+Math.random()*7).toFixed(2)+'s');fl.style.setProperty('--dl',(-Math.random()*12).toFixed(2)+'s')}
  e.onclick=()=>{if(Date.now()<noClick)return;openRead(b.id)};
  if(!NOTILT){
    const MAX=21;
    const tilt=ev=>{
      if(drag?.on)return;
      const r=e.getBoundingClientRect();
      const x=Math.min(1,Math.max(0,(ev.clientX-r.left)/r.width)),y=Math.min(1,Math.max(0,(ev.clientY-r.top)/r.height));
      const set=(k,v)=>inn.style.setProperty(k,v);
      set('--ry',((x-.5)*2*MAX).toFixed(2)+'deg');set('--rx',((.5-y)*2*MAX).toFixed(2)+'deg');
      set('--sx',((.5-x)*26).toFixed(1)+'px');set('--sy',((y-.5)*14).toFixed(1)+'px');
      e.classList.add('tl');
    };
    const rest=()=>{e.classList.remove('tl');['--rx','--ry','--sx','--sy'].forEach(k=>inn.style.removeProperty(k))};
    e.addEventListener('pointermove',tilt);e.addEventListener('pointerdown',tilt);
    e.addEventListener('pointerleave',rest);e.addEventListener('pointercancel',rest);
    e.addEventListener('pointerup',ev=>{if(ev.pointerType==='touch')rest()});
  }
  return e;
}
// 자리를 정하고, 전에 있던 자리가 있으면 "어디서 어디로" 정보를 돌려줌
let zoom=store.get('zoom')||0;   // 한 줄에 보일 책 수 (0이면 화면 너비에 맞춰 자동)
const dragW=()=>Math.max(200,wall.clientWidth-48);
const colsNow=()=>zoom||Math.max(2,Math.min(8,Math.floor(dragW()/190)));
// 책 덩어리를 화면 가운데에 놓는 자리 계산
function wscat(list){
  const W=dragW(),c=colsNow(),rd=list.filter(b=>b.reading).length;
  const cw=W/c,w0=Math.min(520,cw*.7);
  // 읽는 중인 책: 맨 앞줄 가운데, 1.25배, 똑바로
  const items=[];let rh=0;
  if(rd){
    const w=w0*1.25,h=w*1.45,ch=h*1.2,rows=Math.ceil(rd/c);
    for(let i=0;i<rd;i++){
      const row=Math.floor(i/c),col=i%c,inRow=row===rows-1?rd-row*c:c,off=(W-inRow*cw)/2;
      items.push({x:off+col*cw+cw/2-w/2,y:row*ch+ch/2-h/2,w,h,r:0});
    }
    rh=rows*ch+12;
  }
  const rest=list.slice(rd),sp=rest.length?scatter(rest,W,{cols:c,maxW:520}):{items:[],h:0};
  sp.items.forEach(p=>{p.y+=rh;items.push(p)});
  const total=rh+sp.h;
  const avail=Math.max(260,innerHeight-($('bar').offsetHeight||60)-16);
  const oy=Math.max(0,(avail-total)/2);
  items.forEach(p=>{p.y+=oy});
  return {items,h:total,H:Math.max(avail,total)+8};
}
const place=(e,p,ox)=>{
  const old=e._p,nw={cx:p.x+ox+p.w/2,cy:p.y+p.h/2,w:p.w,r:p.r};
  e.style.left=p.x+ox+'px';e.style.top=p.y+'px';e.style.width=p.w+'px';e.style.height=p.h+'px';e.style.setProperty('--r',p.r+'deg');e.style.setProperty('--cw',p.w+'px');e.classList.toggle('tiny',p.w<130);e.classList.toggle('mini',p.w<56);
  e._p=nw;
  return old&&(Math.abs(old.cx-nw.cx)>1||Math.abs(old.cy-nw.cy)>1)?{e,old,nw}:null;
};
// 옛 자리에서 새 자리로 슉 날아가게
function runMoves(ms){
  if(NOTILT)return;
  ms.forEach((m,i)=>{
    const {e,old,nw}=m,s=old.w/nw.w;
    e.classList.add('mv');
    const a=e.animate([
      {transform:`translate(${old.cx-nw.cx}px,${old.cy-nw.cy}px) rotate(${old.r}deg) scale(${s})`},
      {transform:`rotate(${nw.r}deg) scale(1)`}
    ],{duration:640,delay:Math.min(i*12,240),easing:'cubic-bezier(.14,.92,.2,1)',fill:'backwards'});
    a.onfinish=a.oncancel=()=>e.classList.remove('mv');
  });
}
let filt=null;   // 모아보기 조건 {kind,key,title}
const monthKey=b=>(b.reading||isStop(b))?(b.s||'').slice(0,7):b.d?b.d.slice(0,7):b.dm?b.dm:(b.dy&&year!=='all'?b.dy+'-00':'0000-00');
// 지은이 칸에서 첫 번째 저자만 뽑기 (공저자·옮긴이·'저/역' 표시는 뺌)
const authorOf=b=>{let t=(b.a||'').trim();if(!t)return '작가 미상';
  t=t.split(/\s*[,，、;/&]\s*|\s+(?:외|and)\s+/)[0].replace(/\s*[\(\[（].*?[\)\]）]\s*/g,' ').replace(/^(?:저자|지은이|글)\s*[:：]\s*/,'')
   .replace(/\s+(?:저|저자|지음|지은이|글|그림|글·그림|옮김|옮긴이|역|엮음|편저?|감수)\s*$/,'').trim();
  return t||'작가 미상'};
const matchF=b=>{
  if(!filt)return true;
  const k=filt.key;
  switch(filt.kind){
    case 'tag':return !!b.tags?.includes(k);
    case 'month':return monthKey(b)===k;
    case 'genre':return gname(b)===k;
    case 'author':return authorOf(b)===k;
    default:return String(b.rating||0)===k;
  }
};
const wallList=()=>{
  const rd=BOOKS.filter(b=>b.reading&&matchF(b)).sort((a,b)=>(a.s||'').localeCompare(b.s||''));
  const sp=BOOKS.filter(b=>isStop(b)&&matchF(b)).sort((a,b)=>(b.sd||'').localeCompare(a.sd||''));
  const fin=filt&&(filt.kind==='tag'||filt.kind==='author')?ordered(BOOKS.filter(b=>isFin(b)&&matchF(b))):ordered().filter(matchF);
  return [...rd,...sp,...fin];
};
function setFilter(G){
  filt={kind,key:G.key,title:`${G.title} · ${G.books.length}권`};
  $('funt').textContent=filt.title;$('funx').hidden=false;
  vsTo(0);layout(true);
}
function clearFilter(){filt=null;$('funx').hidden=true}

function syncBooks(){
  Object.values(els).forEach(e=>e.remove());
  for(const k in els)delete els[k];
  wallList().forEach(b=>{els[b.id]=coverEl(b)});
}
function layout(anim=false){
  const list=wallList();
  if(!list.length){
    const p=document.createElement('p');p.className='wempty';p.textContent=filt?'조건에 맞는 책이 없어요.':'아직 책이 없어요. 위의 "책 추가"로 첫 책을 올려보세요.';
    wall.style.height='';wall.replaceChildren(p);VS&&vsResize();return;
  }
  const pos=wscat(list);
  wall.style.height=pos.H+'px';
  $('zr').value=colsNow();$('zv').textContent=colsNow();
  const moves=[];
  wall.replaceChildren(...list.map((b,i)=>{const e=els[b.id]||(els[b.id]=coverEl(b));const m=place(e,pos.items[i],24);if(m)moves.push(m);return e}));
  if(anim)runMoves(moves);
  VS&&vsResize();
}
function showBook(id){vsShow(els[id],false)}
function setSort(s,anim=false){
  if(!['date','title','custom'].includes(s))s='date';
  sort=s;store.set('sort',s);
  document.querySelectorAll('#sort button').forEach(b=>{
    const k=b.dataset.s;b.setAttribute('aria-pressed',k===s);
    const name=k==='date'?'날짜순':k==='title'?'제목순':'내 맘대로';
    b.textContent=name+(k===s&&k!=='custom'?(desc[k]?' ↓':' ↑'):'');
    b.setAttribute('aria-label',name+(k===s&&k!=='custom'?(desc[k]?', 내림차순':', 오름차순')+'. 다시 누르면 순서 바꿈':k==='custom'?'. 표지를 끌어서 순서를 바꿔요':''));
  });
  wall.classList.toggle('custom',s==='custom');
  layout(anim);
}
function setColor(c){
  document.body.dataset.c=c;store.set('color2',c);
  document.querySelectorAll('#colors button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===c));
}
$('sort').onclick=e=>{const k=e.target.dataset.s;if(!k)return;
  if(k===sort&&k!=='custom'){desc[k]=!desc[k];store.set('desc',desc)}
  setSort(k,true);
  if(k==='custom')say('표지를 끌어서 원하는 자리로 옮겨보세요 (키보드: Alt+←/→)')};
$('colors').onclick=e=>{if(e.target.dataset.c)setColor(e.target.dataset.c)};
$('zr').oninput=()=>{zoom=+$('zr').value;store.set('zoom',zoom);layout(true)};
let rzw=0;addEventListener('resize',()=>{clearTimeout(rzw);rzw=setTimeout(()=>layout(),120)});

// ───── 내 맘대로: 표지를 끌어서 순서 바꾸기
const readingN=()=>BOOKS.filter(b=>b.reading||isStop(b)).length;
const saveOrder=list=>{const ids=list.map(b=>b.id);custom=[...ids,...custom.filter(x=>!ids.includes(x))];store.set('order',custom);store.set('orderU',Date.now());syncPush(['__order'])};
function ptWall(){const r=wall.getBoundingClientRect();return{x:lastPt.x-r.left,y:lastPt.y-r.top}}
function dragStart(){
  const d=drag;if(!d||d.on)return;
  d.on=true;d.list=wallList();d.idx=d.list.findIndex(x=>x.id===d.b.id);
  const e=d.e,w=ptWall();d.gx=w.x-e._p.cx;d.gy=w.y-e._p.cy;
  e.classList.add('drag');e.classList.remove('tl');
  try{e.setPointerCapture(d.pid)}catch{}
  navigator.vibrate?.(10);
  d.scroll=setInterval(()=>{const y=lastPt.y;if(y<80)vsBy(-16);else if(y>innerHeight-80)vsBy(16);else return;dragMove()},16);
  dragMove();
}
function dragMove(){
  const d=drag;if(!d||!d.on)return;
  const w=ptWall(),cx=w.x-d.gx,cy=w.y-d.gy,e=d.e;
  d.cx=cx;d.cy=cy;
  e.style.transform=`translate(${cx-e._p.cx}px,${cy-e._p.cy}px) rotate(0deg) scale(1.08)`;
  const pos=wscat(d.list);
  let best=d.idx,bd=1e12;
  pos.items.forEach((p,i)=>{const dx=p.x+24+p.w/2-cx,dy=p.y+p.h/2-cy,dd=dx*dx+dy*dy;if(dd<bd){bd=dd;best=i}});
  best=Math.max(best,readingN());
  if(best!==d.idx){
    d.list.splice(d.idx,1);d.list.splice(best,0,d.b);d.idx=best;
    const np=wscat(d.list),moves=[];
    d.list.forEach((b,k)=>{if(b.id===d.b.id)return;const m=place(els[b.id],np.items[k],24);if(m)moves.push(m)});
    runMoves(moves);
  }
}
function dragEnd(){
  const d=drag;drag=null;clearInterval(d.scroll);
  noClick=Date.now()+400;
  const e=d.e,np=wscat(d.list),slot=np.items[d.idx];
  e.classList.remove('drag');e.style.transform='';
  e._p={cx:d.cx,cy:d.cy,w:e._p.w*1.08,r:0};
  try{e.releasePointerCapture(d.pid)}catch{}
  wall.replaceChildren(...d.list.map(b=>els[b.id]));
  const m=place(e,slot,24);if(m)runMoves([m]);
  saveOrder(d.list);
}
wall.addEventListener('pointerdown',ev=>{
  if(sort!=='custom'||ev.button>0)return;
  const e=ev.target.closest('.cv');if(!e)return;
  if(filt){if(!filt.told){filt.told=1;say('모아보기 중에는 순서를 옮길 수 없어요. 원래대로 돌린 뒤 옮겨주세요')}return}
  const b=byId(e.dataset.id);if(!b||b.reading||isStop(b))return;
  lastPt={x:ev.clientX,y:ev.clientY};
  drag={e,b,pid:ev.pointerId,sx:ev.clientX,sy:ev.clientY,on:false,touch:ev.pointerType==='touch'};
  if(drag.touch){const d=drag;d.timer=setTimeout(()=>{if(drag===d&&!d.on)dragStart()},320)}
});
addEventListener('pointermove',ev=>{
  if(!drag)return;
  lastPt={x:ev.clientX,y:ev.clientY};
  if(!drag.on){
    const far=Math.hypot(ev.clientX-drag.sx,ev.clientY-drag.sy);
    if(drag.touch){if(far>10){clearTimeout(drag.timer);drag=null}}
    else if(far>6)dragStart();
    return;
  }
  dragMove();
});
const dragStop=()=>{if(!drag)return;clearTimeout(drag.timer);if(drag.on)dragEnd();else drag=null};
addEventListener('pointerup',dragStop);addEventListener('pointercancel',dragStop);
addEventListener('touchmove',ev=>{if(drag?.on)ev.preventDefault()},{passive:false});
wall.addEventListener('contextmenu',ev=>{if(sort==='custom')ev.preventDefault()});
wall.addEventListener('keydown',ev=>{
  if(sort!=='custom'||filt||!ev.altKey||!/^Arrow(Left|Right)$/.test(ev.key))return;
  const e=ev.target.closest('.cv');if(!e)return;
  const id=e.dataset.id,list=wallList(),i=list.findIndex(x=>x.id===id),j=i+(ev.key==='ArrowLeft'?-1:1);
  ev.preventDefault();
  if(i<0||list[i].reading||isStop(list[i])||j<readingN()||j>=list.length)return;
  [list[i],list[j]]=[list[j],list[i]];saveOrder(list);
  layout(true);els[id]?.focus();
});

let GROUPS=[], kind='month';
let cur=0;
const label=m=>`${m.slice(0,4)}년 ${+m.slice(5)}월`;
// 카드 팩을 뜯은 것처럼 가운데서 흩어져 올라가 둥둥 떠 있게
function burst(es,pos,W){
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const cx=W/2,cy=pos.h/2;
  es.forEach((e,i)=>{
    const p=pos.items[i],dx=cx-(p.x+p.w/2),dy=cy+30-(p.y+p.h/2);
    e.animate([
      {transform:`translate(${dx}px,${dy}px) rotate(${(i%2?1:-1)*(14+rn(i,9)*18)}deg) scale(.25)`,opacity:0},
      {opacity:1,offset:.22},
      {transform:`rotate(${p.r}deg) scale(1)`,opacity:1}
    ],{duration:760,delay:Math.min(i*55,900),easing:'cubic-bezier(.17,.9,.27,1.1)',fill:'backwards'});
  });
}
function showGroup(i,anim=true){
  cur=i;const G=GROUPS[i];
  $('mt').textContent=G.title;$('prev').disabled=i===0;$('next').disabled=i===GROUPS.length-1;
  const W=Math.min(innerWidth-32,1000,Math.min(G.books.length,5)*250),pos=scatter(G.books,W,{cell:210,maxW:185,maxCol:5});
  const pile=$('pile');pile.style.width=W+'px';pile.style.height=pos.h+'px';
  const es=G.books.map((b,k)=>{
    const e=coverEl(b);place(e,pos.items[k],0);
    e.style.setProperty('--fd',(3.4+rn(b.id,7)*2.6).toFixed(2)+'s');e.style.setProperty('--fdl',(-rn(b.id,8)*5).toFixed(2)+'s');return e});
  pile.replaceChildren(...es);
  $('foot').textContent=G.foot;
  $('stage').classList.add('on');
  if(anim)burst(es,pos,W);
}
let rz=0;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if($('stage').classList.contains('on')&&GROUPS[cur])showGroup(cur,false)},150)});
function buildGroups(){
  if(kind==='tag'){
    const map=new Map();
    BOOKS.filter(b=>b.tags?.length&&!isWant(b)).sort((a,b)=>(a.d||a.s||'').localeCompare(b.d||b.s||'')).forEach(b=>b.tags.forEach(t=>{if(!map.has(t))map.set(t,[]);map.get(t).push(b)}));
    return [...map.entries()].sort((a,b)=>b[1].length-a[1].length||a[0].localeCompare(b[0],'ko'))
      .map(([k,list])=>({key:k,label:'#'+k,title:'#'+k,foot:`#${k} · ${list.length}권`,books:list}));
  }
  if(kind==='author'){
    const map=new Map();
    BOOKS.filter(b=>!isWant(b)).sort((a,b)=>wk(a).localeCompare(wk(b))).forEach(b=>{const k=authorOf(b);if(!map.has(k))map.set(k,[]);map.get(k).push(b)});
    return [...map.entries()].sort((a,b)=>(a[0]==='작가 미상')-(b[0]==='작가 미상')||b[1].length-a[1].length||a[0].localeCompare(b[0],'ko'))
      .map(([k,list])=>({key:k,label:k,title:k,foot:`${k} · ${list.length}권`,books:list}));
  }
  const rdb=year==='none'?[]:BOOKS.filter(b=>b.reading||isStop(b));
  const wide=year==='all'||year==='none';
  const books=[...inYear(),...rdb].filter(b=>kind!=='month'||(monthKey(b)&&(wide||monthKey(b).startsWith(year)))).sort((a,b)=>wk(a).localeCompare(wk(b)));
  const keyOf={month:monthKey,genre:gname,rating:b=>String(b.rating||0)}[kind];
  const map=new Map();
  books.forEach(b=>{const k=keyOf(b);if(!map.has(k))map.set(k,[]);map.get(k).push(b)});
  const order={month:(a,b)=>(a.endsWith('-00')-b.endsWith('-00'))||a.localeCompare(b),genre:(a,b)=>(a==='미분류')-(b==='미분류')||a.localeCompare(b,'ko'),rating:(a,b)=>b-a}[kind];
  return [...map.keys()].sort(order).map(k=>{
    const list=map.get(k),n=list.length;
    const und=kind==='month'&&k.endsWith('-00');
    const label=kind==='month'?(und?'날짜 없음':year==='all'?`${k.slice(0,4)}년 ${+k.slice(5)}월`:`${+k.slice(5)}월`):kind==='genre'?k:+k?`★ ${(+k).toFixed(1)}`:'평점 없음';
    const title=kind==='month'?(wide||year==='all'?label:`${year}년 ${label}`):`${yLab()} · ${label}`;
    const foot=kind==='month'?(und?`날짜 없이 넣은 책 ${n}권`:`${label}에 ${n}권 읽었어요`):kind==='genre'?`${label} ${n}권`:+k?`${(+k).toFixed(1)}점을 준 책 ${n}권`:`평점 없는 책 ${n}권`;
    return {key:k,label,title,foot,books:list};
  });
}
function renderMonths(){
  GROUPS=buildGroups();
  $('kinds').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.g===kind));
  if(kind==='tag'&&!GROUPS.length){const p=document.createElement('p');p.className='none';p.textContent='아직 해시태그가 없어요. 책 기록에서 #태그를 달아보세요.';$('months').replaceChildren(p);return}
  $('months').replaceChildren(...GROUPS.map((G,i)=>{
    const b=document.createElement('button');const l=document.createElement('span'),c=document.createElement('small');l.textContent=G.label;c.textContent=`${G.books.length}권`;b.append(l,c);
    b.onclick=()=>setFilter(G);return b;
  }));
}

// ───── 달력: 완독한 날에 표지가 들어가요
let calY=new Date().getFullYear(),calM=new Date().getMonth();
function miniCover(b){
  const e=document.createElement('button');e.type='button';e.className='mc';e.setAttribute('aria-label',b.t);
  e.style.setProperty('--bg',b.bg||'#456');e.style.setProperty('--fg',b.fg||'#fff');
  const t=document.createElement('b');t.textContent=b.t;e.append(t);
  if(b.cover){const i=new Image();i.referrerPolicy='no-referrer';i.alt='';i.draggable=false;i.onload=()=>{t.remove();e.prepend(i)};i.src=b.cover}
  e.onclick=()=>openRead(b.id);
  return e;
}
// 책등: 예스24 옆면 이미지를 세워서 쓰고, 없으면 책 색으로 칠한 막대
// 예스24가 책등 사진이 없는 책에 돌려주는 기본 이미지는 여러 책에서 똑같이 나오므로, 같은 그림이 두 책 이상에 보이면 색 막대로 대신함
const spSeen=new Map(),spBlank=new Set((()=>{try{return JSON.parse(localStorage.getItem('spblank')||'[]')}catch{return[]}})());
function spSig(c){
  try{const t=document.createElement('canvas');t.width=8;t.height=16;const x=t.getContext('2d');x.drawImage(c,0,0,8,16);
    const d=x.getImageData(0,0,8,16).data;let r='';for(let i=0;i<d.length;i+=4)r+=String.fromCharCode(65+(d[i]>>5),65+(d[i+1]>>5),65+(d[i+2]>>5));return r}catch{return ''}
}
function spineEl(b){
  const e=document.createElement('span');e.className='sp';e.title=b.t;
  e.style.setProperty('--bg',b.bg||'#456');e.style.setProperty('--fg',b.fg||'#fff');
  e.style.setProperty('--h',(90+Math.round(rn(b.id,3)*10))+'%');e.style.setProperty('--tw',b.w||30);
  if(b.spine){
    const im=new Image();im.referrerPolicy='no-referrer';im.alt='';im.decoding='async';
    im.onload=()=>{
      const nw=im.naturalWidth,nh=im.naturalHeight;if(!nw||!nh)return;
      try{
        const l=nw>nh,W=l?nh:nw,H=l?nw:nh,c=document.createElement('canvas');c.width=W;c.height=H;
        const x=c.getContext('2d');if(l)x.setTransform(0,1,-1,0,W,0);x.drawImage(im,0,0);
        const sig=spSig(c);
        if(sig){
          if(spBlank.has(sig)){return}
          const m=spSeen.get(sig)||new Map();m.set(b.id,e);spSeen.set(sig,m);
          if(m.size>=2){spBlank.add(sig);try{localStorage.setItem('spblank',JSON.stringify([...spBlank].slice(-20)))}catch{}
            m.forEach(x=>{x.classList.remove('img');x.querySelector('canvas')?.remove()});return}
        }
        e.classList.add('img');e.append(c);
      }catch{}
    };
    im.src=b.spine;
  }
  return e;
}
// 하루 칸: 위 줄에 기록한 책(최대 3권, 넘으면 +N), 아래에 완독한 책 크게
function dayBlocks(fin,rows){
  const ids=new Set((fin||[]).map(b=>b.id));
  const lg=(rows||[]).map(r=>r.b).filter(b=>!ids.has(b.id));
  let top=null,bot=null;
  if(lg.length){
    top=document.createElement('div');top.className='dtop';
    const over=lg.length>3,shown=over?lg.slice(0,2):lg;
    top.append(...shown.map(miniCover));
    if(over){const m=document.createElement('span');m.className='dmore';m.textContent='+'+(lg.length-2);top.append(m)}
  }
  if(fin&&fin.length){
    const sh=fin.slice(0,2);
    bot=document.createElement('div');bot.className='cs n'+sh.length;
    bot.append(...sh.map(miniCover));
    if(fin.length>2){const m=document.createElement('span');m.className='cmore bot';m.textContent='+'+(fin.length-2);bot.append(m)}
  }
  return {top,bot};
}
function renderCal(){
  const pad=n=>String(n).padStart(2,'0'),key=`${calY}-${pad(calM+1)}`;
  $('ctitle').textContent=`${calY}년 ${calM+1}월`;
  const by={};BOOKS.filter(b=>!b.reading&&b.d&&b.d.startsWith(key)).sort((a,b)=>a.t.localeCompare(b.t,'ko')).forEach(b=>{(by[+b.d.slice(8,10)]??=[]).push(b)});
  const n=Object.values(by).reduce((a,l)=>a+l.length,0);
  const lby={};BOOKS.forEach(b=>allLogs(b).forEach(l=>{if(l.d&&l.d.startsWith(key))(lby[+l.d.slice(8,10)]??=[]).push(l)}));
  const sby={};BOOKS.forEach(b=>{const f={};allLogs(b).forEach(l=>{if(l.d&&l.d.startsWith(key)){const dd=+l.d.slice(8,10);f[dd]=Math.min(f[dd]??Infinity,l.u||0)}});for(const dd in f)(sby[dd]??=[]).push({b,u:f[dd]})});
  for(const dd in sby)sby[dd].sort((x,y)=>x.u-y.u);
  const ln=Object.values(lby).reduce((a,l)=>a+l.length,0);
  $('cn').textContent=(n?`이 달에 ${n}권 완독`:'이 달에 완독한 책이 없어요')+(ln?` · 기록 ${ln}개`:'');
  const first=new Date(calY,calM,1).getDay(),days=new Date(calY,calM+1,0).getDate(),now=today();
  const cells=[];
  for(let i=0;i<first;i++){const c=document.createElement('div');c.className='cd out';cells.push(c)}
  for(let d=1;d<=days;d++){
    const c=document.createElement('div');c.className='cd'+(`${key}-${pad(d)}`===now?' today':'');c.dataset.dd=`${key}-${pad(d)}`;
    const sm=document.createElement('small'),dn=document.createElement('span');dn.className='dn';dn.textContent=d;sm.append(dn);
    {const seen=new Set(),cols=[];(by[d]||[]).forEach(b=>seen.add(b.id));(sby[d]||[]).map(x=>x.b).forEach(b=>{if(!seen.has(b.id)&&cols.length<3){seen.add(b.id);cols.push(b.bg||'#456')}});
     if(cols.length){const ds=document.createElement('span');ds.className='cdots';cols.forEach(col=>{const i=document.createElement('i');i.style.background=col;ds.append(i)});sm.append(ds)}}
    if(lby[d]){if(by[d]){const dot=document.createElement('i');dot.className='ldot';sm.append(dot)}c.classList.add('hasl');c.dataset.k=`${key}-${pad(d)}`;c.tabIndex=0;c.setAttribute('role','button');c.setAttribute('aria-label',`${calM+1}월 ${d}일 기록 ${lby[d].length}개 보기`)}
    c.append(sm);
    const blk=dayBlocks(by[d],sby[d]);
    if(blk.top){c.classList.add('hastop');c.append(blk.top)}
    if(blk.bot)c.append(blk.bot);
    cells.push(c);
  }
  $('cgrid').replaceChildren(...cells);
  markSel();
}
const calOpen=o=>{$('cal').classList.toggle('on',o);if(o){gatherMenu(false);renderCal();if(CM&&CM.matches)deckOpen();$('cclose').focus()}};
$('cbtn').onclick=()=>calOpen(true);
$('cclose').onclick=()=>calOpen(false);
const calGo=d=>{
  if(CM&&CM.matches&&DK.built){const c=dISO(Math.round(DK.pos)).split('-'),t=new Date(+c[0],+c[1]-1+d,1),dim=new Date(t.getFullYear(),t.getMonth()+1,0).getDate();deckTo(dN(t.getFullYear(),t.getMonth(),Math.min(+c[2],dim)));return}
  calM+=d;if(calM<0){calM=11;calY--}if(calM>11){calM=0;calY++}renderCal()};
$('cprev').onclick=()=>calGo(-1);$('cnext').onclick=()=>calGo(1);
// ───── 모바일 달력: 위쪽에 5일 달력(원통처럼 좌우로 좁아짐), 아래쪽에 월 달력
var CM=matchMedia('(max-width:600px)');
var DK={pos:0,tgt:0,raf:0,last:0,pd:null,els:[],W:0,D:null,built:false,base:null};
const dN=(y,m,d)=>Math.round(Date.UTC(y,m,d)/864e5);
const dISO=n=>{const t=new Date(n*864e5);return `${t.getUTCFullYear()}-${String(t.getUTCMonth()+1).padStart(2,'0')}-${String(t.getUTCDate()).padStart(2,'0')}`};
const dNow=()=>{const q=today().split('-');return dN(+q[0],+q[1]-1,+q[2])};
const DKX=[0,.335,.52,.72],DKS=[1,.71,.5,.3],DKO=[1,.95,.6,0];
const dLerp=(a,t)=>{const i=Math.min(2,Math.floor(t)),f=Math.min(1,t-i);return a[i]+(a[i+1]-a[i])*f};
function deckData(){
  const by={},lg={},sp={};
  BOOKS.forEach(b=>{
    if(!b.reading&&b.d)(by[b.d]??=[]).push(b);
    const f={};allLogs(b).forEach(l=>{if(l.d){(lg[l.d]??=[]).push(l);f[l.d]=Math.min(f[l.d]??Infinity,l.u||0)}});
    for(const dd in f)(sp[dd]??=[]).push({b,u:f[dd]});
  });
  for(const k in sp)sp[k].sort((x,y)=>x.u-y.u);
  for(const k in by)by[k].sort((a,b)=>a.t.localeCompare(b.t,'ko'));
  return {by,lg,sp};
}
function fillCard(el,n){
  const k=dISO(n),t=new Date(n*864e5),D=DK.D;
  el.dataset.n=n;el.dataset.k=k;el.className='dk'+(k===today()?' today':'');
  const h=document.createElement('div');h.className='dkh';
  const b=document.createElement('b');b.textContent=t.getUTCDate();const w=document.createElement('span');w.textContent='일월화수목금토'[t.getUTCDay()];h.append(b,w);
  el.replaceChildren(h);
  const l=D.by[k],rows=D.sp[k];
  el.classList.toggle('hasl',!!D.lg[k]);
  const blk=dayBlocks(l,rows);
  if(blk.top){el.classList.add('hastop');el.append(blk.top)}
  if(blk.bot){blk.bot.classList.add('dkc');el.append(blk.bot)}
}
function deckRender(){
  const W=DK.W,base=Math.round(DK.pos);
  DK.els.forEach((el,i)=>{
    const n=base+i-3;
    if(el.dataset.n!==String(n))fillCard(el,n);
    const t=n-DK.pos,a=Math.abs(t),sg=t<0?-1:1;
    if(a>=3){el.style.opacity=0;el.style.pointerEvents='none';return}
    el.style.opacity=dLerp(DKO,a).toFixed(3);el.style.pointerEvents='';
    el.style.transform=`translateX(${(sg*W*dLerp(DKX,a)).toFixed(1)}px) rotateY(${(-sg*Math.min(a,2)*20).toFixed(1)}deg) scale(${dLerp(DKS,a).toFixed(3)})`;
    el.style.zIndex=100-Math.round(a*10);
  });
  if(DK.base!==base){
    DK.base=base;const q=dISO(base).split('-'),t=new Date(base*864e5);
    $('ctitle').textContent=`${+q[0]}년 ${+q[1]}월`;
    $('cdlab').textContent=`${+q[1]}월 ${+q[2]}일 (${'일월화수목금토'[t.getUTCDay()]})`;
    $('cdback').hidden=base===dNow();
  }
}
function markSel(){
  const g=$('cgrid');g.querySelectorAll('.sel').forEach(x=>x.classList.remove('sel'));
  if(!DK||!DK.built||!CM||!CM.matches)return;
  const el=g.querySelector(`[data-dd="${dISO(Math.round(DK.pos))}"]`);if(el)el.classList.add('sel');
}
function deckSettle(){
  const q=dISO(Math.round(DK.pos)).split('-');
  if(+q[0]!==calY||+q[1]-1!==calM){calY=+q[0];calM=+q[1]-1;renderCal();if(DK.swipe){try{$('cgrid').animate([{transform:`translateX(${DK.swipe*30}px)`,opacity:.15},{transform:'none',opacity:1}],{duration:240,easing:'ease-out'})}catch{}}DK.swipe=0}else{markSel();DK.swipe=0}
}
function deckKick(){if(!DK.raf){DK.last=performance.now();DK.raf=requestAnimationFrame(deckFrame)}}
function deckFrame(now){
  DK.raf=0;if(DK.pd||!DK.built)return;
  const dt=Math.min(.05,(now-DK.last)/1000||.016);DK.last=now;
  DK.pos+=(DK.tgt-DK.pos)*(1-Math.exp(-dt/.09));
  if(Math.abs(DK.tgt-DK.pos)<.003){DK.pos=DK.tgt;deckRender();deckSettle();return}
  deckRender();DK.raf=requestAnimationFrame(deckFrame);
}
function deckTo(n){
  if(Math.abs(n-DK.pos)>4)DK.pos=n-Math.sign(n-DK.pos)*3;
  DK.tgt=n;deckKick();
}
function deckOpen(){
  const dk=$('cdeck');DK.W=dk.clientWidth||360;dk.style.setProperty('--dw',Math.round(DK.W*.38)+'px');
  DK.D=deckData();
  if(!DK.built){const tr=$('dtrack');for(let i=0;i<7;i++){const e=document.createElement('div');e.className='dk';tr.append(e)}DK.els=[...tr.children];DK.built=true;bindDeck()}
  DK.els.forEach(e=>{e.dataset.n=''});DK.base=null;
  DK.pos=DK.tgt=dNow();const q=today().split('-');calY=+q[0];calM=+q[1]-1;renderCal();deckRender();markSel();
}
function bindDeck(){
  const dk=$('cdeck'),spd=()=>DK.W*.3;
  dk.addEventListener('pointerdown',ev=>{
    if(ev.button>0)return;
    DK.pd={x:ev.clientX,p0:DK.pos,moved:false,id:ev.pointerId,s:[{t:performance.now(),x:ev.clientX}]};
    DK.tgt=DK.pos;
  });
  dk.addEventListener('pointermove',ev=>{
    const d=DK.pd;if(!d||ev.pointerId!==d.id)return;
    const dx=ev.clientX-d.x;
    if(!d.moved){if(Math.abs(dx)<6)return;d.moved=true;try{dk.setPointerCapture(d.id)}catch{}}
    DK.pos=d.p0-dx/spd();deckRender();
    d.s.push({t:performance.now(),x:ev.clientX});if(d.s.length>6)d.s.shift();
  });
  const up=ev=>{
    const d=DK.pd;if(!d||ev.pointerId!==d.id)return;DK.pd=null;
    if(ev.type==='pointercancel'){DK.tgt=Math.round(DK.pos);deckKick();return}
    if(!d.moved){
      if(ev.target.closest('.mc')){DK.tgt=DK.pos;return}
      const c=ev.target.closest('.dk');
      if(c&&c.dataset.n){const n=+c.dataset.n;if(n!==Math.round(DK.pos))deckTo(n);else if(c.classList.contains('hasl'))openDay(c.dataset.k)}
      return;
    }
    const a=d.s[0],b=d.s[d.s.length-1],dt=(b.t-a.t)/1000;
    let v=0;if(dt>0&&performance.now()-b.t<90)v=-(b.x-a.x)/dt/spd();   // 하루/초
    DK.tgt=Math.round(DK.pos+Math.max(-3,Math.min(3,v*.22)));deckKick();
  };
  dk.addEventListener('pointerup',up);dk.addEventListener('pointercancel',up);
  $('cdback').onclick=()=>deckTo(dNow());
  dk.addEventListener('keydown',ev=>{if(ev.key==='ArrowLeft'){deckTo(Math.round(DK.tgt)-1);ev.preventDefault()}else if(ev.key==='ArrowRight'){deckTo(Math.round(DK.tgt)+1);ev.preventDefault()}});
}
CM.addEventListener('change',()=>{if($('cal').classList.contains('on')){if(CM.matches)deckOpen();else markSel()}});

$('ctoday').onclick=()=>{if(CM&&CM.matches&&DK.built){deckTo(dNow());return}const d=new Date();calY=d.getFullYear();calM=d.getMonth();renderCal()};
document.addEventListener('keydown',e=>{
  if(!$('cal').classList.contains('on')||$('read').classList.contains('on')||$('form').classList.contains('on')||$('ask').classList.contains('on'))return;
  if(e.key==='Escape')calOpen(false);else if(e.key==='ArrowLeft')calGo(-1);else if(e.key==='ArrowRight')calGo(1);
});


// ───── 서버 동기화 (Supabase 이메일 로그인 + 내 기록만 접근)
const SB='https://vpmnvppmekonsycwzbtb.supabase.co',SB_KEY='sb_publishable_1H42M-7YVgjMRNS4Ahd6xQ_iA_-3w5b';
const SYNC_ON=!SB_KEY.startsWith('PUBLISHABLE');
let sess=store.get('sess'),syncing=false,lastPull=0;
const sbH=t=>({apikey:SB_KEY,Authorization:'Bearer '+(t||SB_KEY),'Content-Type':'application/json'});
async function sbAuth(path,body){
  const r=await fetch(SB+'/auth/v1/'+path,{method:'POST',headers:sbH(),body:JSON.stringify(body)});
  const j=await r.json().catch(()=>({}));
  if(!r.ok)throw Object.assign(new Error(j.msg||j.error_description||j.message||'error'),{status:r.status,j});
  return j;
}
const jwtSub=t=>{try{return JSON.parse(atob(t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).sub}catch{return null}};
function setSess(j){
  sess={access_token:j.access_token,refresh_token:j.refresh_token,expires_at:Math.floor(Date.now()/1000)+(j.expires_in||3600),email:j.user?.email||sess?.email,uid:j.user?.id||jwtSub(j.access_token)};
  store.set('sess',sess);
}
async function sbToken(){
  if(!sess)return null;
  if(sess.expires_at-60>Date.now()/1000)return sess.access_token;
  try{const j=await sbAuth('token?grant_type=refresh_token',{refresh_token:sess.refresh_token});setSess(j);return sess.access_token}
  catch(e){if(e.status>=400&&e.status<500){sess=null;store.set('sess',null);updSync()}return null}
}
async function sbRest(method,qs,body,prefer){
  const t=await sbToken();if(!t)throw new Error('nologin');
  const r=await fetch(SB+'/rest/v1/books'+qs,{method,headers:{...sbH(t),...(prefer?{Prefer:prefer}:{})},body:body?JSON.stringify(body):undefined});
  if(!r.ok)throw new Error('http'+r.status);
  return method==='GET'?r.json():null;
}
function updSync(state){
  $('bkbtn').classList.toggle('on',!!sess);
  $('acout').hidden=!!sess||!SYNC_ON;$('acin').hidden=!sess;if(!sess){$('acpw').hidden=true;$('acpwopen').hidden=false}
  if(!SYNC_ON){$('acct').hidden=true}
  if(sess){
    $('acinfo').textContent=sess.email||'로그인됨';
    const t=store.get('lastSync');
    $('acst').textContent=state==='busy'?'동기화 중…':state==='err'?'동기화하지 못했어요. 인터넷을 확인해 주세요':t?`마지막 동기화 ${new Date(t).toLocaleTimeString('ko-KR',{hour:'numeric',minute:'2-digit'})}`:'';
  }
}
async function syncPush(ids){
  if(!sess||remote)return;
  try{
    const uid=sess.uid||jwtSub(sess.access_token);
    const rows=ids.map(id=>id==='__order'?(custom.length?{user_id:uid,id,data:{order:custom},u:store.get('orderU')||0}:null):saved[id]?{user_id:uid,id,data:saved[id],u:saved[id].u||0}:null).filter(Boolean);
    if(rows.length)await sbRest('POST','?on_conflict=user_id,id',rows,'resolution=merge-duplicates,return=minimal');
    store.set('lastSync',Date.now());updSync();
  }catch{updSync('err')}
}
async function syncPull(force){
  if(!sess||remote||syncing)return;
  if(!force&&Date.now()-lastPull<5000)return;
  syncing=true;lastPull=Date.now();updSync('busy');
  try{
    const rows=await sbRest('GET','?select=id,data,u');
    const rm=new Map(rows.map(r=>[r.id,r])),ch={},up=[];
    for(const r of rows){
      if(r.id==='__order')continue;
      const cur=saved[r.id];
      if(r.data&&(!cur||(r.u||0)>(cur.u||0)))ch[r.id]={...r.data,u:r.u};
    }
    for(const [id,v] of Object.entries(saved)){const r=rm.get(id);if(!r||(v.u||0)>(r.u||0))up.push(id)}
    const ro=rm.get('__order'),lu=store.get('orderU')||0;
    let orderChanged=false;
    if(ro&&Array.isArray(ro.data?.order)&&(ro.u||0)>lu){custom=ro.data.order.filter(x=>typeof x==='string');store.set('order',custom);store.set('orderU',ro.u||0);orderChanged=true}
    else if(custom.length&&(!ro||lu>(ro.u||0)))up.push('__order');
    const n=Object.keys(ch).length;
    if(n){Object.assign(saved,ch);localStorage.setItem('books',JSON.stringify(saved))}
    syncing=false;
    if(up.length)await syncPush(up);
    store.set('lastSync',Date.now());
    if(n||orderChanged)refresh();
    updSync();
  }catch{syncing=false;updSync('err')}
}
const acMsg=t=>{$('acmsg').textContent=t||''};
let acSignup=false;
function setAcMode(su){
  acSignup=su;
  $('acttl').textContent=su?'가입하기':'로그인';
  $('acsend').textContent=su?'가입하기':'로그인';
  $('acmode').textContent=su?'이미 계정이 있어요':'처음이면 가입하기';
  $('acpass').autocomplete=su?'new-password':'current-password';
  acMsg('');
}
$('acmode').onclick=()=>setAcMode(!acSignup);
const mailOk=e=>/^\S+@\S+\.\S+$/.test(e);
const authErr=e=>{
  const m=(e.message||'').toLowerCase();
  if(e.status===429)return '잠시 뒤에 다시 시도해 주세요 (요청이 너무 많았어요)';
  if(/invalid login|invalid_credentials/.test(m)||e.j?.error_code==='invalid_credentials')return '이메일이나 비밀번호가 맞지 않아요';
  if(/not confirmed/.test(m))return '메일 인증이 아직이에요. 받은 메일의 확인 링크를 눌러 주세요';
  if(/already registered|already been registered/.test(m))return '이미 가입된 이메일이에요. 로그인해 주세요';
  if(/password/.test(m)&&/(short|least|characters|weak)/.test(m))return '비밀번호는 6자 이상으로 해 주세요';
  return '잘 안 됐어요. 잠시 뒤에 다시 시도해 주세요';
};
async function afterLogin(j,msg){
  setSess(j);updSync();$('acpass').value='';acMsg('');say(msg||'로그인했어요. 기록을 맞추는 중이에요');
  await syncPull(true);
}
$('acsend').onclick=async()=>{
  const email=$('acmail').value.trim(),pw=$('acpass').value;
  if(!mailOk(email)){acMsg('이메일 주소를 확인해 주세요');return}
  if(pw.length<6){acMsg('비밀번호는 6자 이상으로 해 주세요');return}
  $('acsend').disabled=true;acMsg(acSignup?'가입하는 중…':'로그인하는 중…');
  try{
    if(acSignup){
      const j=await sbAuth('signup?redirect_to='+encodeURIComponent(location.origin+location.pathname),{email,password:pw});
      if(j.access_token){await afterLogin(j,'가입했어요. 기록을 맞추는 중이에요')}
      else if(j.user&&Array.isArray(j.user.identities)&&!j.user.identities.length||j.identities&&!j.identities.length){acMsg('이미 가입된 이메일이에요. 로그인해 주세요')}
      else acMsg('확인 메일을 보냈어요. 메일의 링크를 누른 뒤 로그인해 주세요 (스팸함도 확인해 보세요)');
    }else{
      const j=await sbAuth('token?grant_type=password',{email,password:pw});
      await afterLogin(j);
    }
  }catch(e){acMsg(authErr(e))}
  finally{$('acsend').disabled=false}
};
$('acforgot').onclick=async()=>{
  const email=$('acmail').value.trim();
  if(!mailOk(email)){acMsg('위 칸에 이메일(아이디)을 먼저 적어 주세요');return}
  acMsg('메일을 보내는 중…');
  try{await sbAuth('recover?redirect_to='+encodeURIComponent(location.origin+location.pathname),{email});acMsg('재설정 메일을 보냈어요. 메일의 링크를 누르면 새 비밀번호를 정할 수 있어요 (스팸함도 확인해 보세요)')}
  catch(e){acMsg(authErr(e))}
};
$('aclink').onclick=async()=>{
  const email=$('acmail').value.trim();
  if(!mailOk(email)){acMsg('위 칸에 이메일을 먼저 적어 주세요');return}
  acMsg('링크를 보내는 중…');
  try{await sbAuth('otp?redirect_to='+encodeURIComponent(location.origin+location.pathname),{email,create_user:true});acMsg('메일로 로그인 링크를 보냈어요. 메일의 "Sign in"을 누르면 로그인돼요 (스팸함도 확인해 보세요)')}
  catch(e){acMsg(authErr(e))}
};
$('acmail').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('acpass').focus()};
$('acpass').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('acsend').click()};
// 비밀번호 설정·변경 (로그인된 상태)
function openPw(msg){$('acpw').hidden=false;$('acpwopen').hidden=true;$('acpwt').textContent=msg||'새 비밀번호를 정해 주세요 (6자 이상)';$('acpwmsg').textContent='';$('acnew').value='';$('acnew2').value='';setTimeout(()=>$('acnew').focus(),50)}
$('acpwopen').onclick=()=>openPw();
$('acnew').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('acnew2').focus()};
$('acnew2').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)$('acpwsave').click()};
$('acpwsave').onclick=async()=>{
  const a=$('acnew').value,b=$('acnew2').value,m=t=>{$('acpwmsg').textContent=t};
  if(a.length<6){m('비밀번호는 6자 이상으로 해 주세요');return}
  if(a!==b){m('두 칸이 서로 달라요');return}
  const t=await sbToken();if(!t){m('로그인이 풀렸어요. 다시 로그인해 주세요');return}
  $('acpwsave').disabled=true;m('저장하는 중…');
  try{
    const r=await fetch(SB+'/auth/v1/user',{method:'PUT',headers:sbH(t),body:JSON.stringify({password:a})});
    const j=await r.json().catch(()=>({}));
    if(!r.ok)throw Object.assign(new Error(j.msg||j.message||j.error_description||'error'),{status:r.status,j});
    $('acpw').hidden=true;$('acpwopen').hidden=false;say('비밀번호를 저장했어요. 이제 이메일과 비밀번호로 로그인할 수 있어요');
  }catch(e){m(/different from the old/i.test(e.message)?'지금 쓰는 비밀번호와 같아요. 다른 걸로 정해 주세요':authErr(e))}
  finally{$('acpwsave').disabled=false}
};
async function sbHashLogin(){
  const h=location.hash;if(!SYNC_ON||!/access_token=|error_description=/.test(h))return;
  const q=new URLSearchParams(h.replace(/^#/,''));
  history.replaceState(null,'',location.pathname+location.search);
  if(q.get('error_description')){say('로그인 링크가 만료됐거나 이미 사용됐어요. 다시 받아 주세요');return}
  try{
    const at=q.get('access_token');
    const r=await fetch(SB+'/auth/v1/user',{headers:sbH(at)});
    const u=r.ok?await r.json():{};
    setSess({access_token:at,refresh_token:q.get('refresh_token'),expires_in:+q.get('expires_in')||3600,user:u});
    updSync();
    if(q.get('type')==='recovery'){bkMenu(true);openPw('새 비밀번호를 정해 주세요 (6자 이상)');say('새 비밀번호를 정해 주세요')}
    else say('로그인했어요. 기록을 맞추는 중이에요');
    await syncPull(true);
  }catch{say('로그인하지 못했어요. 다시 시도해 주세요')}
}
$('acsync').onclick=()=>{syncPull(true);say('동기화하는 중이에요')};
$('aclogout').onclick=async()=>{
  if(!await ask('로그아웃할까요?','이 기기의 기록은 그대로 남아 있어요. 다시 로그인하면 서버와 합쳐져요.','로그아웃'))return;
  sess=null;store.set('sess',null);updSync();say('로그아웃했어요');
};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncPull()});
addEventListener('online',()=>syncPull(true));

// ───── 백업: 내보내기 / 가져오기
const bkMenu=o=>{$('bk').hidden=!o;$('bkbtn').setAttribute('aria-expanded',o);
  if(o){const t=store.get('lastBackup');$('bkinfo').textContent=t?`마지막 백업: ${new Date(t).toLocaleDateString('ko-KR',{month:'long',day:'numeric'})}`:'아직 백업한 적이 없어요'}};
$('bkbtn').onclick=()=>{gatherMenu(false);yearMenu(false);bkMenu($('bk').hidden)};
document.addEventListener('click',e=>{if(!e.target.closest('#bkbtn')&&!e.target.closest('#bk'))bkMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')bkMenu(false)});
$('bkout').onclick=async()=>{
  bkMenu(false);
  const live=Object.keys(saved).filter(k=>!saved[k].deleted).length;
  const data=JSON.stringify({app:'bookshelf',v:1,at:new Date().toISOString(),books:saved,order:custom});
  const name=`나의책장-백업-${today()}.json`,file=new File([data],name,{type:'application/json'});
  try{
    if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title:'나의 책장 백업'})}
    else{const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
    store.set('lastBackup',Date.now());say(`백업 파일을 만들었어요 (내가 쓴 책 ${live}권)`);
  }catch(err){if(err?.name!=='AbortError')say('백업 파일을 만들지 못했어요')}
};
$('bkin').onclick=()=>{bkMenu(false);$('bkfile').value='';$('bkfile').click()};
$('bkfile').onchange=async()=>{
  const f=$('bkfile').files[0];if(!f)return;
  if(f.size>30e6){say('파일이 너무 커요');return}
  let j;try{j=JSON.parse(await f.text())}catch{say('읽을 수 없는 파일이에요');return}
  if(!j||j.app!=='bookshelf'||typeof j.books!=='object'||!j.books){say('나의 책장 백업 파일이 아니에요');return}
  const ch={};
  for(const [id,v] of Object.entries(j.books)){
    if(!v||typeof v!=='object'||!(v.deleted||typeof v.t==='string'))continue;
    const cur=saved[id];
    if(!cur||(v.u||0)>(cur.u||0))ch[id]=v;
  }
  const n=Object.keys(ch).length;
  if(!n){say('가져올 새 기록이 없어요. 이미 같은 내용이에요');return}
  if(!await ask(`기록 ${n}개를 가져올까요?`,'지금 기록에 합쳐져요. 같은 책은 더 최근에 고친 쪽이 남아요.','가져오기'))return;
  try{
    if(remote){for(const [id,v] of Object.entries(ch))await remote.doc(id).set(v)}
    else localStorage.setItem('books',JSON.stringify({...saved,...ch}));
    Object.assign(saved,ch);
    if(Array.isArray(j.order)){custom=[...custom,...j.order.filter(x=>typeof x==='string'&&!custom.includes(x))];store.set('order',custom)}
    refresh();say(`${n}개를 가져왔어요`);syncPush([...Object.keys(ch),'__order']);
  }catch{say('가져오지 못했어요. 다시 시도해 주세요')}
};
$('funb').onclick=()=>{clearFilter();layout(true)};
$('kinds').onclick=e=>{if(e.target.dataset.g){kind=e.target.dataset.g;renderMonths()}};
$('prev').onclick=()=>showGroup(cur-1);
$('next').onclick=()=>showGroup(cur+1);
$('close').onclick=()=>$('stage').classList.remove('on');
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if($('form').classList.contains('on'))return;if($('read').classList.contains('on'))closeRead();else $('stage').classList.remove('on')});

// ───── 저장한 글은 허용한 태그와 속성만 남깁니다
const OK=new Set('P DIV BR H1 H2 H3 B STRONG I EM U S STRIKE UL OL LI BLOCKQUOTE DETAILS SUMMARY HR SPAN MARK A TABLE TBODY THEAD TR TH TD COLGROUP COL LABEL INPUT'.split(' '));
function clean(html){
  const src=new DOMParser().parseFromString(html||'','text/html').body;
  const walk=(from,to)=>from.childNodes.forEach(n=>{
    if(n.nodeType===3){to.append(n.textContent);return}
    if(n.nodeType!==1||['SCRIPT','STYLE'].includes(n.tagName))return;
    if(n.tagName==='FONT'){ // 이전 버전에서 쓴 글꼴·크기
      const e=document.createElement('span');
      if(n.face)e.style.fontFamily=n.face;
      const z={2:'13px',3:'16px',5:'24px'}[n.getAttribute('size')];if(z)e.style.fontSize=z;
      walk(n,e);to.append(e);return}
    if(!OK.has(n.tagName)){walk(n,to);return}
    const e=document.createElement(n.tagName);
    ['data-type','data-checked','data-look','colspan','rowspan'].forEach(k=>n.hasAttribute(k)&&e.setAttribute(k,n.getAttribute(k)));
    if(n.tagName==='A'){const h=n.getAttribute('href')||'';if(/^(https?:|mailto:)/i.test(h)){e.href=h;e.target='_blank';e.rel='noopener noreferrer'}}
    if(n.tagName==='INPUT'){e.type='checkbox';e.disabled=true;if(n.hasAttribute('checked'))e.setAttribute('checked','')}
    ['color','backgroundColor','textAlign','fontFamily','fontSize','fontWeight','fontStyle','textDecoration'].forEach(k=>{if(n.style[k])e.style[k]=n.style[k]});
    walk(n,e);to.append(e);
  });
  const out=document.createElement('div');walk(src,out);
  // 토글은 '제목 + 내용' 구조로 맞춤
  out.querySelectorAll('details').forEach(d=>{
    if(d.querySelector(':scope>div[data-type=detailsContent]'))return;
    const box=document.createElement('div');box.dataset.type='detailsContent';
    [...d.childNodes].forEach(c=>{if(c.nodeName!=='SUMMARY')box.append(c)});d.append(box);
  });
  return out.innerHTML;
}

let msgT;
function say(t){const m=$('msg');m.textContent=t;m.style.display='block';clearTimeout(msgT);msgT=setTimeout(()=>m.style.display='none',3500)}

// ───── 읽기 모드
let openId=null;
function openRead(id){
  const b=byId(id);if(!b)return;openId=id;
  const c=$('cv');c.style.setProperty('--bg',b.bg);c.style.setProperty('--fg',b.fg);{const sp=document.createElement('span');sp.textContent=b.t;c.replaceChildren(sp)}
  if(b.cover){const i=new Image();i.referrerPolicy='no-referrer';i.src=b.cover;i.alt=b.t;c.replaceChildren(i)}
  $('it').textContent=b.t;$('it').title=b.t;$('it').classList.remove('open');$('it').dataset.len=b.t.length>34?'xl':b.t.length>18?'l':'';
  $('ia').textContent=[b.a,b.genre].filter(Boolean).join(' · ');
  $('iline').textContent=b.line||'';$('iline').hidden=!b.line;
  if(b.rating){
    $('ir').replaceChildren(...[0,1,2,3,4].map(i=>{const x=document.createElement('span');x.className='st';x.textContent='★';x.style.setProperty('--f',Math.max(0,Math.min(1,b.rating-i))*100+'%');return x}),' '+b.rating.toFixed(1));
    $('ir').setAttribute('aria-label','평점 '+b.rating+'점');
  }else{$('ir').textContent='평점 없음';$('ir').removeAttribute('aria-label')}
  $('id').textContent=isWant(b)?'읽고 싶은 책':isStop(b)?`${b.s?fmt(b.s)+' 부터 · ':''}${b.sd?fmt(b.sd)+' ':''}중단`:b.reading?(b.s?`${fmt(b.s)} 부터 · ${dayCount(b.s)}일째`:'읽는 중'):(!b.d?(b.dm?`${b.dm.slice(0,4)}년 ${+b.dm.slice(5)}월에 읽음`:b.dy?`${b.dy}년에 읽음`:'읽은 날을 몰라요'):b.s?fmt(b.s)+' ~ '+fmt(b.d):fmt(b.d)+' 다 읽음')+(b.sample?' · 예시':'');
  progShow(b);
  renderReadTags(b);
  $('sharebtn').hidden=!(isFin(b)&&!b.sample);$('finish').hidden=!b.reading;$('stopbtn').hidden=!b.reading;$('resume').hidden=!isStop(b);$('startrd').hidden=!isWant(b);
  $('ir').hidden=!!(b.reading||isWant(b)||isStop(b))&&!b.rating;
  {const h=(b.stops||[]).map(x=>`${fmtDay(x.d)} 중단${x.r?' · '+x.r:''}`),rs=$('rstop');rs.textContent=h.join('\n');rs.hidden=!h.length}
  $('body').innerHTML=clean(b.note)||'<p>아직 적은 기록이 없어요.</p>';
  logAll=false;renderLogs();
  $('read').classList.add('on');$('read').firstElementChild.scrollTop=0;$('rclose').focus();
  foldBody();
}
// 본문이 길면 흐리게 접어두고 ··· 로 펼침
const FOLD_H=150;
function foldBody(){
  const bd=$('body'),bm=$('bmore');bd.classList.remove('fold');bm.hidden=true;bm.textContent='···';bm.setAttribute('aria-expanded','false');
  if(bd.scrollHeight>FOLD_H+50){bd.classList.add('fold');bm.hidden=false}
}
$('bmore').onclick=()=>{const bd=$('body'),f=bd.classList.toggle('fold');$('bmore').textContent=f?'···':'접기 ▴';$('bmore').setAttribute('aria-expanded',!f)};
$('it').onclick=()=>$('it').classList.toggle('open');
function closeRead(){$('read').classList.remove('on')}
$('rclose').onclick=closeRead;
$('read').onclick=e=>{if(e.target===$('read'))closeRead()};
$('edit').onclick=()=>openForm(openId);


// ───── 자주 쓴 순 정렬 + 접기
const whenOf=b=>b.d||b.s||'';
function freq(get){
  const real=BOOKS.filter(b=>!b.sample),src=real.length?real:BOOKS,m=new Map();
  src.forEach(b=>get(b).forEach(k=>{const o=m.get(k)||{n:0,w:''};o.n++;if(whenOf(b)>o.w)o.w=whenOf(b);m.set(k,o)}));
  return [...m].sort((a,b)=>b[1].n-a[1].n||b[1].w.localeCompare(a[1].w)||a[0].localeCompare(b[0],'ko')).map(x=>x[0]);
}
// 최근에 쓴 순 (책을 저장한 시각 기준)
function recent(get){
  const real=BOOKS.filter(b=>!b.sample),src=real.length?real:BOOKS,m=new Map();
  src.forEach(b=>{const t=b.u||cr(b)||0;get(b).forEach(k=>{if(!m.has(k)||m.get(k)<t)m.set(k,t)})});
  return [...m].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'ko')).map(x=>x[0]);
}
let fold=Object.assign({g:false,t:false},store.get('ffold')||{});
function applyFold(){
  $('chips').classList.toggle('wrap',fold.g);$('gfold').textContent=fold.g?'접기 ▴':'전체 ▾';$('gfold').setAttribute('aria-expanded',fold.g);
  $('tagsug').hidden=!fold.t;$('tfold').textContent=fold.t?'접기 ▴':'추천 ▾';$('tfold').setAttribute('aria-expanded',fold.t);
}
$('gfold').onclick=()=>{fold.g=!fold.g;store.set('ffold',fold);applyFold()};
$('tfold').onclick=()=>{fold.t=!fold.t;store.set('ffold',fold);applyFold()};
function syncGenre(){const v=$('fg').value.trim();$('chips').querySelectorAll('button').forEach(c=>c.setAttribute('aria-pressed',c.textContent===v))}
function renderGenre(){
  const base=['소설','에세이','인문','경제·경영','자기계발'],used=freq(b=>b.genre?[b.genre]:[]);
  $('chips').replaceChildren(...[...new Set([...used,...base])].map(g=>{
    const c=document.createElement('button');c.type='button';c.textContent=g;
    c.onclick=()=>{$('fg').value=$('fg').value.trim()===g?'':g;dirty=true;$('cancel').textContent='취소';syncGenre()};return c}));
  syncGenre();$('chips').scrollLeft=0;
}
$('fg').addEventListener('input',syncGenre);

// ───── 해시태그
const normTag=t=>t.replace(/^#+/,'').trim().slice(0,16);
function addTags(str){
  let ch=false;
  String(str).split(/[#,\s]+/).map(normTag).filter(Boolean).forEach(t=>{if(tags.length<12&&!tags.includes(t)){tags.push(t);ch=true}});
  if(ch){dirty=true;$('cancel').textContent='취소'}
  renderTags();
}
function renderTags(){
  $('tagsel').replaceChildren(...tags.map(t=>{
    const b=document.createElement('button');b.type='button';b.className='tg';b.textContent='#'+t+' ×';
    b.setAttribute('aria-label',t+' 태그 지우기');b.onclick=()=>{tags=tags.filter(x=>x!==t);dirty=true;renderTags()};return b}));
  const used=recent(b=>b.tags||[]).filter(t=>!tags.includes(t));
  $('tagsug').replaceChildren(...used.slice(0,40).map(t=>{
    const b=document.createElement('button');b.type='button';b.textContent='#'+t;b.onclick=()=>addTags(t);return b}));
}
const flushTag=()=>{const v=$('ftag').value;if(v.trim())addTags(v);$('ftag').value=''};
$('ftag').addEventListener('keyup',e=>{if(e.key==='Enter'&&!e.isComposing){flushTag()}});
$('ftag').addEventListener('keydown',e=>{
  if(e.isComposing)return;
  if(e.key===','){e.preventDefault();flushTag()}
  else if(e.key==='Backspace'&&!$('ftag').value&&tags.length){tags.pop();dirty=true;renderTags()}
});
$('ftag').addEventListener('input',e=>{if(!e.isComposing&&/[\s,]$/.test($('ftag').value))flushTag()});
$('ftag').addEventListener('blur',flushTag);
function renderReadTags(b){
  $('itags').replaceChildren(...(b.tags||[]).map(t=>{
    const x=document.createElement('button');x.type='button';x.textContent='#'+t;
    x.setAttribute('aria-label',t+' 태그가 달린 책 모아보기');x.onclick=()=>openTag(t);return x}));
}
function openTag(t){
  closeRead();kind='tag';renderMonths();
  const i=GROUPS.findIndex(g=>g.key===t);
  if(i>=0)showGroup(i);
}

// ───── 작성 / 수정
let tags=[];
let isReading=false,editing=null,rating=0,dirty=false,art={cover:null,spine:null},armed={};
const today=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)};
function stars(){
  $('stars').querySelectorAll('.st').forEach((x,i)=>x.style.setProperty('--f',Math.max(0,Math.min(1,rating-i))*100+'%'));
  $('stars').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.v===rating));
  $('score').textContent=rating?rating.toFixed(1):'';renderFsum();
}
for(let i=1;i<=5;i++){
  const w=document.createElement('span');w.className='star';
  const g=document.createElement('span');g.className='st';g.textContent='★';w.append(g);
  [[i-.5,'l'],[i,'r']].forEach(([v,c])=>{const b=document.createElement('button');b.type='button';b.className=c;b.dataset.v=v;b.setAttribute('aria-label',v+'점');b.onclick=()=>{rating=rating===v?0:v;dirty=true;stars()};w.append(b)});
  $('stars').append(w);
}
{const n=document.createElement('span');n.id='score';$('stars').append(n)}
const fc={};
{const box=$('fcov');
  fc.img=document.createElement('div');fc.img.className='fcv';
  fc.pic=new Image();fc.pic.referrerPolicy='no-referrer';fc.pic.alt='';fc.pic.hidden=true;
  fc.pic.onload=()=>{fc.pic.hidden=false;fc.img.classList.add('has')};
  fc.pic.onerror=()=>{fc.pic.hidden=true;fc.img.classList.remove('has')};
  fc.tx=document.createElement('span');fc.img.append(fc.pic,fc.tx);
  const side=document.createElement('div');side.className='fct';
  fc.h=document.createElement('h3');fc.p=document.createElement('p');fc.hint=document.createElement('p');
  fc.btn=document.createElement('button');fc.btn.type='button';fc.btn.textContent='표지 빼기';
  fc.btn.onclick=()=>{art.cover=null;art.spine=null;dirty=true;renderFormCover()};
  fc.sbtn=document.createElement('button');fc.sbtn.type='button';fc.sbtn.textContent='책 검색';fc.sbtn.setAttribute('aria-controls','api');
  fc.sbtn.onclick=()=>{const o=$('api').hidden;$('api').hidden=!o;fc.sbtn.setAttribute('aria-expanded',o);if(o)$('q').focus()};
  const fb=document.createElement('div');fb.className='fbt';fb.append(fc.sbtn,fc.btn);
  side.append(fc.h,fc.p,fc.hint,fb);box.append(fc.img,side)}
function renderFormCover(){
  const t=$('ft').value.trim(),a=$('fa').value.trim(),old=editing?byId(editing):null;
  fc.h.textContent=t||'책 제목';fc.h.style.opacity=t?1:.3;fc.p.textContent=a;fc.p.hidden=!a;
  fc.tx.textContent=t||'표지';
  if(old?.bg){fc.img.style.setProperty('--bg',old.bg);fc.img.style.setProperty('--fg',old.fg)}else{fc.img.style.removeProperty('--bg');fc.img.style.removeProperty('--fg')}
  if(art.cover){if(fc.pic.getAttribute('src')!==art.cover){fc.pic.hidden=true;fc.img.classList.remove('has');fc.pic.src=art.cover}}
  else{fc.pic.removeAttribute('src');fc.pic.hidden=true;fc.img.classList.remove('has')}
  renderFsum();fc.hint.hidden=true;fc.btn.hidden=!art.cover;fc.sbtn.setAttribute('aria-expanded',!$('api').hidden);
}
// ───── 연·월·일 입력칸: 연만 · 연+월 · 연+월+일
const YMD_HTML='<input class="y" inputmode="numeric" maxlength="4" placeholder="연" aria-label="연도"><span>년</span><input class="m" inputmode="numeric" maxlength="2" placeholder="월" aria-label="월"><span>월</span><input class="d" inputmode="numeric" maxlength="2" placeholder="일" aria-label="일"><span>일</span>';
document.querySelectorAll('.ymd').forEach(b=>{b.innerHTML=YMD_HTML;
  b.addEventListener('input',e=>{const i=e.target;if(!i.matches('input'))return;i.value=i.value.replace(/\D/g,'');
    if(i.classList.contains('y')&&i.value.length===4)b.querySelector('.m').focus();
    else if(i.classList.contains('m')&&i.value.length===2)b.querySelector('.d').focus()})});
const ymdIns=b=>[...b.querySelectorAll('input')];
function ymdPut(box,v){ymdIns(box).forEach((i,k)=>{i.value=v&&v[k]?String(+v[k]):''})}
function ymdDis(box,on){ymdIns(box).forEach(i=>{i.disabled=!!on})}
function ymdGet(box){
  const [y,m,d]=ymdIns(box).map(i=>i.value.trim()),cur=new Date().getFullYear();
  if(!y&&!m&&!d)return {k:'none'};
  if(!/^\d{4}$/.test(y)||+y<1900||+y>cur)return {k:'err',msg:`연도는 4자리로 적어주세요 (1900~${cur})`};
  if(!m){if(d)return {k:'err',msg:'월을 먼저 적어주세요'};return {k:'year',dy:y}}
  const mm=+m;if(mm<1||mm>12)return {k:'err',msg:'월은 1~12로 적어주세요'};
  const ms=y+'-'+String(mm).padStart(2,'0');
  if(!d)return {k:'month',dm:ms};
  const dd=+d,dim=new Date(+y,mm,0).getDate();if(dd<1||dd>dim)return {k:'err',msg:`${mm}월은 ${dim}일까지 있어요`};
  return {k:'full',d:ms+'-'+String(dd).padStart(2,'0')};
}
function syncFs(){const v=ymdGet($('fymd'));$('fs').disabled=fmode==='d'&&($('fnd').checked||v.k!=='full')}
function setND(on){$('fnd').checked=!!on;ymdDis($('fymd'),!!on);syncFs()}
$('fnd').onchange=()=>setND($('fnd').checked);
$('fymd').addEventListener('input',syncFs);
function openForm(id,asReading){
  const b=id?byId(id):null;editing=id||null;dirty=false;armed={};
  $('ftitle').textContent=b?'기록 수정':'새 책';
  $('ft').value=b?.t||'';$('fa').value=b?.a||'';$('fs').value=b?(b.s||''):today();{const dv=b&&isFin(b)?(b.d?b.d.split('-'):b.dm?[...b.dm.split('-'),'']:b.dy?[b.dy,'','']:null):null;ymdPut($('fymd'),dv||today().split('-'));setND(!!b&&isFin(b)&&!dv)}setSt(b?(isWant(b)?'w':isStop(b)?'s':b.reading?'r':'d'):asReading?'r':'d');$('fg').value=b?.genre||'';
  rating=b?.rating||0;stars();art={cover:b?.cover||null,spine:b?.spine||null,pages:b?.pages||null};
  $('q').value='';$('results').replaceChildren();$('api').hidden=!!b;$('fline').value=b?.line||'';
  const box=document.createElement('div');box.innerHTML=clean(b?.note);box.querySelectorAll('details').forEach(d=>d.setAttribute('open',''));
  ed?.destroy();$('editor').replaceChildren();ed=BookEditor($('editor'),()=>{dirty=true;$('cancel').textContent='취소';updWc()});
  ed.commands.setContent(box.innerHTML,{emitUpdate:false});ed.on('transaction',()=>{syncTools();qPickPos()});closePanel();syncTools();
  $('del').hidden=!b;$('del').textContent='이 책 삭제';$('cancel').textContent='취소';
  tags=[...(b?.tags||[])];$('ftag').value='';renderTags();
  renderGenre();applyFold();
  renderFormCover();renderFsum();setFside(!b);updWc();checkDraft();
  renderQs(b?.qs||[]);setNmode(qInitMode(b),true);
  $('form').classList.add('on');$('form').scrollTop=0;qGrowAll();qPickPos();
}
const closeForm=()=>{$('form').classList.remove('on');closePanel()};
$('add').onclick=openQuick;

$('form').addEventListener('input',e=>{if(e.target.id==='ft'||e.target.id==='fa')renderFormCover();
  if(e.target.id!=='q'&&!e.target.closest('#tools')){dirty=true;$('cancel').textContent='취소'}});
$('cancel').onclick=()=>{if(dirty&&!armed.cancel){armed.cancel=true;$('cancel').textContent='저장 안 하고 닫기';setTimeout(()=>{armed.cancel=false;$('cancel').textContent='취소'},3000);return}if(dirty)clearDraft();closeForm()};

async function find(){
  const q=$('q').value.trim();if(!q)return;
  $('results').textContent='찾는 중…';
  const r=await searchBooks(q);
  if(r===null){$('results').textContent='검색에 연결하지 못했어요. 아래에 직접 적어주세요.';return}
  if(!r.length){$('results').textContent='찾는 책이 없어요. 아래에 직접 적어주세요.';return}
  const btns=r.map(x=>{const n=document.createElement('button');n.textContent=`${x.t} — ${x.a||''}`;
    n.onclick=()=>{$('ft').value=x.t;$('fa').value=x.a||'';art={cover:x.cover,spine:x.spine,pages:x.pages};dirty=true;$('results').replaceChildren();$('api').hidden=true;renderFormCover()};return n});
  const cr=document.createElement('a');cr.href='https://www.yes24.com';cr.target='_blank';cr.rel='noopener';
  cr.textContent='도서 정보 제공 YES24';cr.style.cssText='display:block;margin-top:8px;font-size:11px;opacity:.55;color:inherit';
  $('results').replaceChildren(...btns,cr);
}
$('find').onclick=find;
$('q').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();find()}};

// ───── 글쓰기 도구
let ed=null,panel=null;
const chain=()=>ed.chain().focus();
function closePanel(){panel=null;$('panel').hidden=true}
function btn(label,fn,cls){const b=document.createElement('button');b.type='button';b.textContent=label;if(cls)b.className=cls;b.onclick=()=>{fn();closePanel()};return b}
const COLOR={color:['#d64545','#e08a1e','#2f8f5b','#2f6fd0','#8a4fbf','#8c8c8c'],mark:['#ffe98a','#c8f0b4','#bfe3ff','#ffd1dc','#e5d4ff']};
function openPanel(kind){
  if(panel===kind)return closePanel();
  panel=kind;const p=$('panel');p.replaceChildren();p.hidden=false;
  if(COLOR[kind]){
    COLOR[kind].forEach(c=>{const b=btn('',()=>{
      if(kind==='color')chain().setColor(c).run();
      else{chain().setHighlight({color:c}).run()}},'sw');b.style.background=c;b.setAttribute('aria-label',c);p.append(b)});
    p.append(btn('지우기',()=>kind==='color'?chain().unsetColor().run():chain().unsetHighlight().run()));
    if(kind==='mark'){ /* 형광펜 위 글자는 어둡게 */ }
  }else if(kind==='quote'){
    [['세로줄',null],['따옴표','center'],['테두리','frame']].forEach(([n,look])=>p.append(btn(n,()=>{
      if(!ed.isActive('blockquote'))chain().setBlockquote().run();
      chain().updateAttributes('blockquote',{look}).run()})));
    p.append(btn('인용 해제',()=>chain().unsetBlockquote().run()));
  }else if(kind==='rule'){
    [['실선',null],['점선','dotted'],['짧은 선','short'],['점 세 개','dots']].forEach(([n,look])=>
      p.append(btn(n,()=>chain().insertContent([{type:'horizontalRule',attrs:{look}},{type:'paragraph'}]).run())));
  }else if(kind==='link'){
    const i=document.createElement('input');i.placeholder='https:// 주소 (글자를 먼저 선택)';i.setAttribute('aria-label','링크 주소');i.value=ed.getAttributes('link').href||'';
    const apply=()=>{let h=i.value.trim();if(!h)return;if(!/^(https?:|mailto:)/i.test(h))h='https://'+h;
      if(ed.state.selection.empty&&!ed.isActive('link'))chain().insertContent({type:'text',text:h,marks:[{type:'link',attrs:{href:h}}]}).run();
      else chain().extendMarkRange('link').setLink({href:h}).run()};
    i.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();apply();closePanel()}};
    p.append(i,btn('넣기',apply),btn('해제',()=>chain().extendMarkRange('link').unsetLink().run()));i.focus();
  }
}
function addToggle(){
  if(ed.isActive('detailsSummary'))return say('토글 안쪽 내용 줄에서 눌러주세요');
  if(!chain().setDetails().run())return say('빈 줄에서 눌러주세요');
  // 새 토글은 펼친 상태로
  const {$from}=ed.state.selection;
  for(let d=$from.depth;d>0;d--)if($from.node(d).type.name==='details'){
    const pos=$from.before(d);
    const dom=ed.view.nodeDOM(pos);
    if(dom&&!dom.classList.contains('is-open'))dom.querySelector(':scope>button').click();
    break}
}
$('tools').addEventListener('mousedown',e=>{if(e.target.closest('button'))e.preventDefault()});
$('tools').addEventListener('click',e=>{
  const t=e.target.closest('button');if(!t)return;
  const {k,p,a,t:tb}=t.dataset;
  if(p==='aa'){$('tools').classList.toggle('aa');return}
  if(p)return openPanel(p);
  if(a)return chain().setTextAlign(a).run();
  if(tb)return chain()[tb]().run();
  if(!k)return;
  closePanel();
  ({h2:()=>chain().toggleHeading({level:2}).run(),h3:()=>chain().toggleHeading({level:3}).run(),bold:()=>chain().toggleBold().run(),italic:()=>chain().toggleItalic().run(),underline:()=>chain().toggleUnderline().run(),strike:()=>chain().toggleStrike().run(),
    bulletList:()=>chain().toggleBulletList().run(),orderedList:()=>chain().toggleOrderedList().run(),taskList:()=>chain().toggleTaskList().run(),
    details:addToggle,table:()=>chain().insertTable({rows:3,cols:3,withHeaderRow:true}).run(),
    exit:()=>{ed.commands.focus();ed.exitBlock()},undo:()=>chain().undo().run(),redo:()=>chain().redo().run()})[k]();
});
$('font').onchange=e=>e.target.value?chain().setFontFamily(e.target.value).run():chain().unsetFontFamily().run();
$('size').onchange=e=>e.target.value?chain().setFontSize(e.target.value).run():chain().unsetFontSize().run();
function syncTools(){
  if(!ed)return;
  $('tools').querySelectorAll('[data-k]').forEach(b=>{if(['bold','italic','underline','strike','bulletList','orderedList','taskList'].includes(b.dataset.k))b.setAttribute('aria-pressed',ed.isActive(b.dataset.k))});
  const st=ed.getAttributes('textStyle');
  $('font').value=st.fontFamily?.replaceAll('"','')||'';$('size').value=st.fontSize||'';
  [2,3].forEach(l=>$('tools').querySelector(`[data-k=h${l}]`).setAttribute('aria-pressed',ed.isActive('heading',{level:l})));
  $('tablebar').hidden=!ed.isActive('table');
}

// ───── 저장
let remote=null;   // 클라우드 저장소 (없으면 이 브라우저에 저장)
async function persist(id,value){
  value={...value,u:Date.now()};   // 마지막으로 고친 시각 (백업 가져올 때 더 최근 것을 남기려고)
  if(remote)await remote.doc(id).set(value);
  else localStorage.setItem('books',JSON.stringify({...saved,[id]:value}));
  saved[id]=value;
  syncPush([id]);
}
const doneYears=()=>BOOKS.filter(b=>b.d||b.dm||b.dy).map(b=>(b.d||b.dm||b.dy).slice(0,4));
const yearsList=()=>[...new Set([...doneYears(),today().slice(0,4)])].sort().reverse();
function refresh(){
  rebuild();
  if(!(year==='all'||(year==='none'?BOOKS.some(isUnd):yearsList().includes(year))))year=doneYears().sort().pop()||today().slice(0,4);
  syncBooks();renderMonths();layout();
  if($('cal').classList.contains('on'))renderCal();
  $('ylabel').textContent=`${yLab()} · ${inYear().length}권`;
  $('wn').textContent=BOOKS.filter(isWant).length+'권';
  $('ylabel').title=(BOOKS.some(b=>b.reading)?`읽는 중 ${BOOKS.filter(b=>b.reading).length}권`:'');
  if($('stage').classList.contains('on')){GROUPS.length?showGroup(Math.min(cur,GROUPS.length-1),false):$('stage').classList.remove('on')}
}
const dayCount=s=>s?Math.max(1,Math.round((new Date(today())-new Date(s))/864e5)+1):0;
let finishing=false;
$('finish').onclick=()=>openFin();
async function doFinish(extra){
  const b=byId(openId);if(!b||finishing)return;
  finishing=true;
  const {id,sample,...rest}=b;
  try{
    await persist(id,{...rest,...extra,reading:false,st:'',d:today()});
    $('fin').classList.remove('on');
    closeRead();year=today().slice(0,4);refresh();showBook(id);
    const e=els[id];
    vsShow(e,true);
    e.animate([{transform:'translateY(-60px) scale(1.06)',opacity:0},{transform:'translateY(-44px) scale(1.06)',opacity:1,offset:.35},{transform:'translateY(0)',offset:.85,easing:'ease-in'},{transform:'translateY(-4px)',offset:.92},{transform:'translateY(0)'}],{duration:750,easing:'ease-in-out'});
    say('완독! 기록에 올렸어요');openCele(id);
  }catch{say('저장하지 못했어요. 다시 눌러주세요')}
  finally{finishing=false}
};
let fmode='d';   // w 읽고 싶음 · r 읽는 중 · d 다 읽음 · s 중단
function setSt(m){
  fmode=m;isReading=m==='r';renderFsum();$('donebox').hidden=m!=='d';
  $('fs').parentElement.style.display=m==='w'?'none':'';
  $('status').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.m===m));
  syncFs();
}
const setStatus=r=>setSt(r?'r':'d');
$('status').onclick=e=>{const x=e.target.closest('button');if(x){setSt(x.dataset.m);dirty=true}};
function yearMenu(open){
  const m=$('years');m.hidden=!open;$('ybtn').setAttribute('aria-expanded',open);
  if(!open)return;
  const items=[['all',`전체 · ${BOOKS.filter(isFin).length}권`],...yearsList().map(y=>[y,`${y}년 · ${BOOKS.filter(x=>(x.d||x.dm||x.dy||'').startsWith(y)).length}권`])];
  const un=BOOKS.filter(isUnd).length;if(un)items.push(['none',`날짜 없음 · ${un}권`]);
  m.replaceChildren(...items.map(([y,t])=>{
    const b=document.createElement('button');b.textContent=t;
    b.setAttribute('aria-current',y===year);b.onclick=()=>{year=y;page=0;clearFilter();yearMenu(false);refresh()};return b}));
}
$('ybtn').onclick=()=>yearMenu($('years').hidden);
const gatherMenu=o=>{$('gather').hidden=!o;$('gbtn').setAttribute('aria-expanded',o)};
$('gbtn').onclick=()=>{yearMenu(false);gatherMenu($('gather').hidden)};
document.addEventListener('click',e=>{if(e.target.closest('#gbtn'))return;if(!e.target.closest('#gather')||e.target.closest('#months button'))gatherMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')gatherMenu(false)});
document.addEventListener('click',e=>{if(!e.target.closest('.yearbox'))yearMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')yearMenu(false)});
const COLORS=[['#8c2f28','#f4dfb8'],['#1f4e68','#e6f0f2'],['#d39a2c','#2e2208'],['#4d6b45','#f0ead2'],['#23283d','#e9c46a'],['#e8dcc0','#3d3226'],['#c7654b','#fff1e0'],['#5b3b66','#f1dcea']];
let busy=false;
$('save').onclick=async()=>{
  if(busy)return;
  flushTag();
  const t=$('ft').value.trim();if(!t){say('책 제목을 적어주세요');$('ft').focus();return}
  let dv={k:'none'};
  if(fmode==='d'&&!$('fnd').checked){dv=ymdGet($('fymd'));if(dv.k==='err'){say(dv.msg);return}if(dv.k==='none'){say('다 읽은 날을 적어주세요. 모르면 "날짜 모름"을 눌러주세요');return}}
  if(fmode==='r'&&!$('fs').value){say('시작한 날을 정해주세요');$('fs').focus();return}
  const done=dv.k==='full'?dv.d:'',dm=dv.k==='month'?dv.dm:'',dy=dv.k==='year'?dv.dy:'';
  const start=fmode==='w'||(fmode==='d'&&dv.k!=='full')?'':$('fs').value;
  if(done&&start&&start>done){say('시작한 날이 다 읽은 날보다 늦어요');$('fs').focus();return}
  const old=editing?byId(editing):null;
  const id=editing||'u'+Date.now().toString(36);
  const [bg,fg]=COLORS[Math.floor(Math.random()*COLORS.length)];
  const book={t,a:$('fa').value.trim(),s:start,d:done,dm,dy,c:old?(old.c||cr(old)||Date.now()):Date.now(),reading:isReading,st:fmode==='w'?'want':fmode==='s'?'stop':'',sd:old?.sd||'',stops:old?.stops||[],genre:$('fg').value.trim(),tags:[...tags],rating,note:clean(ed.getHTML()),
    w:old?.w||24+Math.floor(Math.random()*22),h:old?.h||162+Math.floor(Math.random()*32),bg:old?.bg||bg,fg:old?.fg||fg,cover:art.cover,spine:art.spine,pages:art.pages||null,line:$('fline').value.trim(),logs:old?.logs||[],qs:getQs()};
  busy=true;$('save').textContent='저장 중';
  try{await persist(id,book);dirty=false;clearDraft();closeForm();{const yk=done||dm||dy;if(yk)year=yk.slice(0,4);else if(fmode==='d')year='none'}refresh();showBook(id);openRead(id);say('저장했어요')}
  catch(err){say(err?.code==='invalid_argument'?'저장하지 못했어요. 글이 너무 길거나 쓰기 권한이 없어요':'저장하지 못했어요. 잠시 뒤 다시 눌러주세요')}
  finally{busy=false;$('save').textContent='저장'}
};
function ask(title,sub,yes){return new Promise(res=>{
  const m=$('ask');$('askt').textContent=title;$('asks').textContent=sub;$('askyes').textContent=yes;m.classList.add('on');$('askno').focus();
  const key=e=>{if(e.key==='Escape')done(false)};
  const done=v=>{m.classList.remove('on');m.onclick=null;document.removeEventListener('keydown',key,true);res(v)};
  document.addEventListener('keydown',key,true);
  $('askyes').onclick=()=>done(true);$('askno').onclick=()=>done(false);m.onclick=e=>{if(e.target===m)done(false)};
})}
$('del').onclick=async()=>{
  if(!await ask('삭제하시겠습니까?','삭제한 기록은 되돌릴 수 없어요.','삭제'))return;
  try{await persist(editing,{deleted:true});closeForm();closeRead();refresh();say('삭제했어요')}
  catch{say('삭제하지 못했어요. 다시 눌러주세요')}
};

// ───── 날짜별 기록 (책마다 날짜별로 쌓이는 짧은 글)
const WD=['일','월','화','수','목','금','토'];
const fmtDay=d=>{const[y,m,dd]=d.split('-').map(Number);return `${m}월 ${dd}일 (${WD[new Date(y,m-1,dd).getDay()]})`+(y!==new Date().getFullYear()?` · ${y}`:'')};
const newLog=(d,t,p)=>({id:'l'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),d,t,...(p>0?{p}:{}),u:Date.now()});
const logsOf=b=>(b.logs||[]).slice().sort((x,y)=>y.d.localeCompare(x.d)||(y.u||0)-(x.u||0));
let logAll=false,logOpen=true;
async function saveLogs(id,logs){
  const b=byId(id);if(!b)return false;
  const {id:_i,sample,...rest}=b;
  try{
    await persist(id,{...rest,logs});rebuild();
    if($('read').classList.contains('on')&&openId===id)renderLogs();
    if($('cal').classList.contains('on'))renderCal();
    return true;
  }catch{say('저장하지 못했어요. 다시 눌러주세요');return false}
}
function logRow(b,l){
  const r=document.createElement('div');r.className='le';
  const s=document.createElement('span');
  const pl=l.pc>0?l.pc+'%':l.p>0?l.p+'쪽':'';
  if(pl){const c=document.createElement('b');c.className='lp';c.textContent=pl;s.append(c)}s.append(l.t);
  const mk=(t,al,fn)=>{const x=document.createElement('button');x.type='button';x.textContent=t;x.setAttribute('aria-label',al);x.onclick=fn;return x};
  const edit=mk('수정','발자국 수정',()=>openFoot(b.id,l.id));
  const del=mk('삭제','발자국 삭제',async()=>{
    if(!await ask('이 발자국을 삭제할까요?','삭제한 발자국은 되돌릴 수 없어요.','삭제'))return;
    if(await saveLogs(b.id,(byId(b.id).logs||[]).filter(z=>z.id!==l.id)))refreshProg();
  });
  r.append(s,edit,del);return r;
}
function renderLogs(){
  const b=byId(openId);if(!b)return;
  const ls=logsOf(b);
  $('lcount').textContent=ls.length?`독서발자국👣 ${ls.length}`:'독서발자국👣';
  const show=logAll?ls:ls.slice(0,3),frag=document.createDocumentFragment();let last='',grp;
  show.forEach(l=>{
    if(l.d!==last){last=l.d;grp=document.createElement('div');grp.className='lg';const t=document.createElement('time');t.textContent=fmtDay(l.d);grp.append(t);frag.append(grp)}
    grp.append(logRow(b,l));
  });
  if(!ls.length){const p=document.createElement('p');p.className='lempty';p.textContent='아직 발자국이 없어요. 읽다가 떠오른 걸 남겨보세요.';frag.append(p)}
  $('llist').replaceChildren(frag);
  $('lmore').hidden=ls.length<=3;$('lmore').textContent=logAll?'접기':`더 보기 (${ls.length-3})`;
}
$('lfoot').onclick=()=>openFoot(openId);
$('lmore').onclick=()=>{logAll=!logAll;renderLogs()};

// ───── 오늘 기록: 메인 화면에서 바로 메모
let memoId=null,memoList=[],memoEdit=null,memoFixed=false,memoUnit='p';
const lastLog=b=>Math.max(0,...(b.logs||[]).map(l=>l.u||0));
function memoBooks(){
  $('mbooks').replaceChildren(...memoList.map(b=>{
    const x=document.createElement('button');x.type='button';x.textContent=b.t;x.title=b.t;x.setAttribute('aria-pressed',b.id===memoId);
    if(memoFixed)x.disabled=true;else x.onclick=()=>{memoId=b.id;memoBooks();memoPg();$('mtext').focus()};
    return x}));
}
function setMemoUnit(u,silent){
  memoUnit=u;$('mpu').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.u===u));
  $('mpage').max=u==='c'?100:9999;if(!silent)store.set('pu',u);memoPg();
}
$('mpu').onclick=e=>{const x=e.target.closest('button');if(x)setMemoUnit(x.dataset.u)};
function openMemo(){
  memoFixed=false;memoEdit=null;
  memoList=BOOKS.filter(b=>b.reading).sort((x,y)=>lastLog(y)-lastLog(x)||(y.s||'').localeCompare(x.s||''));
  memoId=memoList[0]?.id||null;
  $('mempty').hidden=memoList.length>0;$('mform').hidden=!memoList.length;$('myes').hidden=!memoList.length;
  $('mdate').value=today();$('mtext').value='';$('mpage').value='';setMemoUnit(store.get('pu')||'p',true);memoBooks();
  $('mtitle').textContent='오늘 기록';$('memo').classList.add('on');
  if(memoList.length)setTimeout(()=>$('mtext').focus(),60);
}
function openFoot(id,logId){
  const b=byId(id);if(!b)return;
  memoFixed=true;memoEdit=logId||null;memoList=[b];memoId=b.id;
  $('mempty').hidden=true;$('mform').hidden=false;$('myes').hidden=false;
  const l=logId?(b.logs||[]).find(z=>z.id===logId):null;
  $('mdate').value=l?l.d:today();$('mtext').value=l?l.t:'';
  setMemoUnit(l?(l.pc>0?'c':'p'):(store.get('pu')||'p'),true);
  $('mpage').value=l?(l.pc>0?l.pc:(l.p||'')):'';
  memoBooks();memoPg();
  $('mtitle').textContent=l?'발자국 수정':'발자국 남기기';$('memo').classList.add('on');
  setTimeout(()=>{const t=$('mtext');t.focus();t.setSelectionRange(t.value.length,t.value.length)},60);
}
const closeMemo=()=>$('memo').classList.remove('on');
$('tbtn').onclick=openMemo;
$('mno').onclick=closeMemo;
$('memo').onclick=e=>{if(e.target===$('memo')&&!$('mtext').value.trim())closeMemo()};
$('myes').onclick=async()=>{
  const t=$('mtext').value.trim(),n=Math.max(0,Math.floor(+$('mpage').value||0));
  if(!t&&!n){$('mtext').focus();return}
  const b=byId(memoId);if(!b)return;
  let f={};
  if(n>0){
    if(memoUnit==='c'){
      if(n>100){say('퍼센트는 100까지예요');$('mpage').focus();return}
      f={pc:n,...(b.pages?{p:Math.max(1,Math.round(b.pages*n/100))}:{})};
    }else{
      if(b.pages&&n>b.pages){say(`이 책은 ${b.pages}쪽까지예요`);$('mpage').focus();return}
      f={p:n};
    }
  }
  const d=$('mdate').value||today(),ls=b.logs||[];
  const next=memoEdit
    ?ls.map(z=>{if(z.id!==memoEdit)return z;const {p,pc,...rest}=z;return {...rest,d,t,...f,u:Date.now()}})
    :[...ls,{...newLog(d,t,0),...f}];
  $('myes').disabled=true;
  const ok=await saveLogs(memoId,next);
  $('myes').disabled=false;
  if(ok){
    closeMemo();refresh();if($('read').classList.contains('on')&&openId===memoId)refreshProg();
    say(memoEdit?'발자국을 고쳤어요':memoFixed?'발자국을 남겼어요':`「${b.t.length>14?b.t.slice(0,14)+'…':b.t}」에 기록했어요`);
  }
};
$('mtext').addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'&&!e.isComposing){e.preventDefault();$('myes').click()}});

// ───── 달력에서 그날의 기록 보기
function openDay(k){
  const rows=[];BOOKS.forEach(b=>allLogs(b).forEach(l=>{if(l.d===k)rows.push({b,l})}));
  if(!rows.length)return;
  $('dlt').textContent=fmtDay(k);
  const by=new Map();rows.sort((x,y)=>(x.l.u||0)-(y.l.u||0)).forEach(({b,l})=>{(by.get(b.id)||by.set(b.id,{b,ls:[]}).get(b.id)).ls.push(l)});
  $('dll').replaceChildren(...[...by.values()].map(({b,ls})=>{
    const g=document.createElement('div');g.className='dg';
    const h=document.createElement('button');h.type='button';h.className='dbk';h.onclick=()=>{closeDay();openRead(b.id)};
    const th=document.createElement('span');th.className='dth';th.style.setProperty('--bg',b.bg||'#456');th.style.setProperty('--fg',b.fg||'#fff');
    if(b.cover){const i=new Image();i.referrerPolicy='no-referrer';i.alt='';i.src=b.cover;th.append(i)}
    const tt=document.createElement('span');tt.textContent=b.t;h.append(th,tt);
    g.append(h,...ls.map(l=>{const p=document.createElement('p');p.textContent=(l.pc?l.pc+'% · ':l.p?l.p+'쪽 · ':'')+l.t;return p}));return g}));
  $('dlog').classList.add('on');$('dlx').focus();
}
const closeDay=()=>$('dlog').classList.remove('on');
$('dlx').onclick=closeDay;$('dlog').onclick=e=>{if(e.target===$('dlog'))closeDay()};
$('cgrid').addEventListener('click',e=>{
  if(e.target.closest('.mc'))return;
  if(CM&&CM.matches&&DK.built){const c=e.target.closest('.cd[data-dd]');if(c){const q=c.dataset.dd.split('-');deckTo(dN(+q[0],+q[1]-1,+q[2]))}return}
  const c=e.target.closest('.cd.hasl');if(c&&!e.target.closest('.mc'))openDay(c.dataset.k)});
$('cgrid').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.classList.contains('hasl'))openDay(e.target.dataset.k)});
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  if($('qpk').classList.contains('on')){e.stopPropagation();$('qpk').classList.remove('on')}
  else if($('shr').classList.contains('on')){e.stopPropagation();$('shr').classList.remove('on')}
  else if($('cele').classList.contains('on')){e.stopPropagation();$('cele').classList.remove('on')}
  else if($('dlog').classList.contains('on')){e.stopPropagation();closeDay()}
  else if($('qd').classList.contains('on')){e.stopPropagation();$('qd').classList.remove('on')}
  else if($('stp').classList.contains('on')){e.stopPropagation();$('stp').classList.remove('on')}
  else if($('fin').classList.contains('on')){e.stopPropagation();$('fin').classList.remove('on')}
  else if($('wl').classList.contains('on')){e.stopPropagation();$('wl').classList.remove('on')}
  else if($('qadd').classList.contains('on')){e.stopPropagation();$('qadd').classList.remove('on')}
  else if($('memo').classList.contains('on')){e.stopPropagation();closeMemo()}
},true);

// ───── 읽은 쪽수 / 진행률
function prog(b){
  const l=logsOf(b).find(x=>x.p>0||x.pc>0);if(!l)return{pg:0,pc:0,byPc:false};
  if(l.pc>0)return{pg:l.p||(b.pages?Math.round(b.pages*l.pc/100):0),pc:Math.min(100,l.pc),byPc:true};
  return{pg:l.p,pc:b.pages?Math.min(100,Math.round(l.p/b.pages*100)):0,byPc:false};
}
function curPage(b){return prog(b).pg}
function pct(b){return prog(b).pc}
function memoPg(){
  const b=byId(memoId),g=b?prog(b):{pg:0,pc:0};
  if(memoUnit==='c'){$('mpage').placeholder=g.pc?`마지막 ${g.pc}`:'';$('mpgs').textContent='%'}
  else{$('mpage').placeholder=g.pg?`마지막 ${g.pg}`:'';$('mpgs').textContent=b?.pages?`/ ${b.pages}쪽`:'쪽'}
}
function progShow(b){
  const g=prog(b),pr=$('rprog');pr.hidden=!((b.reading||isStop(b))&&(g.pg||g.pc));
  if(pr.hidden)return;
  pr.classList.toggle('nopct',!g.pc);pr.querySelector('i').style.width=g.pc+'%';
  pr.querySelector('span').textContent=g.byPc?(g.pg&&b.pages?`${g.pc}% · ${g.pg} / ${b.pages}쪽`:`${g.pc}%`):(b.pages?`${g.pg} / ${b.pages}쪽 · ${g.pc}%`:`${g.pg}쪽까지`);
}
function refreshProg(){const b=byId(openId);if(!b)return;progShow(b)}

// ───── 빠른 추가: 검색 → 탭 한 번으로 저장
let qbusy=false;
function openQuick(){$('qq').value='';$('qres').replaceChildren();$('qadd').classList.add('on');setTimeout(()=>$('qq').focus(),80)}
const closeQuick=()=>$('qadd').classList.remove('on');
$('qx').onclick=closeQuick;
$('qadd').onclick=e=>{if(e.target===$('qadd'))closeQuick()};
$('qman').onclick=()=>{closeQuick();openForm(null,true)};
async function qfind(){
  const q=$('qq').value.trim();if(!q)return;
  $('qres').textContent='찾는 중…';
  const r=await searchBooks(q);
  const note=t=>{const p=document.createElement('p');p.textContent=t;$('qres').replaceChildren(p)};
  if(r===null)return note('검색에 연결하지 못했어요. 아래 "직접 입력하기"로 적어주세요.');
  if(!r.length)return note('찾는 책이 없어요. 아래 "직접 입력하기"로 적어주세요.');
  const kf=x=>x.t+'|'+(x.a||'');
  const have=new Set(BOOKS.filter(b=>!b.sample&&!isWant(b)).map(kf)),wants=new Set(BOOKS.filter(isWant).map(kf));
  const rows=r.map(x=>{
    const w=document.createElement('div');w.className='qrow';
    const n=document.createElement('button');n.type='button';n.className='qr';
    const th=document.createElement('span');th.className='th';
    if(x.cover){const i=new Image();i.referrerPolicy='no-referrer';i.alt='';i.src=x.cover;th.append(i)}
    const tx=document.createElement('span');tx.className='tx';
    const b=document.createElement('b');b.textContent=x.t;const a=document.createElement('span');a.textContent=x.a||'';tx.append(b,a);
    n.append(th,tx);
    if(have.has(kf(x))){const m=document.createElement('em');m.textContent='책장에 있어요';n.append(m)}
    n.onclick=()=>openQd(x);w.append(n);
    if(!have.has(kf(x))){
      const h=document.createElement('button');h.type='button';h.className='qh';h.innerHTML=HEART;
      const set=on=>{h.setAttribute('aria-pressed',on);h.setAttribute('aria-label',on?'읽고 싶은 책에 담았어요':'읽고 싶은 책에 담기')};set(wants.has(kf(x)));
      h.onclick=async()=>{if(h.getAttribute('aria-pressed')==='true'){say('이미 읽고 싶은 책에 담았어요');return}if(await saveWant(x))set(true)};
      w.append(h)}
    return w});
  const cr=document.createElement('a');cr.href='https://www.yes24.com';cr.target='_blank';cr.rel='noopener';cr.textContent='도서 정보 제공 YES24';
  cr.style.cssText='display:block;margin:8px 2px 2px;font-size:11px;opacity:.55;color:inherit';
  $('qres').replaceChildren(...rows,cr);
}
$('qgo').onclick=qfind;
$('qq').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();qfind()}};
const HEART='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';
const newBook=(x,o)=>{const [bg,fg]=COLORS[Math.floor(Math.random()*COLORS.length)];
  return {t:x.t,a:x.a||'',s:'',d:'',dm:'',dy:'',reading:false,st:'',genre:'',tags:[],rating:0,note:'',w:24+Math.floor(Math.random()*22),h:162+Math.floor(Math.random()*32),bg,fg,cover:x.cover||null,spine:x.spine||null,pages:x.pages||null,line:'',logs:[],c:Date.now(),...o}};
async function saveWant(x){
  if(qbusy)return false;qbusy=true;
  try{await persist('u'+Date.now().toString(36),newBook(x,{st:'want'}));refresh();say('읽고 싶은 책에 담았어요');if($('wl').classList.contains('on'))renderWl();return true}
  catch{say('저장하지 못했어요. 다시 눌러주세요');return false}
  finally{qbusy=false}
}
// 검색 결과에서 책을 고르면: 읽는 중 / 읽은 책 + 날짜 (+ 읽은 책이면 별점·한줄평·태그)
let qx=null,qdm='r',qrate=0,qtags=[],qdbusy=false;
const qdPaint=mkStars($('qdstars'),()=>qrate,v=>{qrate=v});
function qdTags(){
  $('qdtsel').replaceChildren(...qtags.map(t=>{const b=document.createElement('button');b.type='button';b.className='tg';b.textContent='#'+t+' ×';b.setAttribute('aria-label',t+' 태그 지우기');b.onclick=()=>{qtags=qtags.filter(x=>x!==t);qdTags()};return b}));
  $('qdtsug').replaceChildren(...recent(b=>b.tags||[]).filter(t=>!qtags.includes(t)).slice(0,8).map(t=>{const b=document.createElement('button');b.type='button';b.textContent='#'+t;b.onclick=()=>{qtags.push(t);qdTags()};return b}));
}
const qdAdd=str=>{String(str).split(/[#,\s]+/).map(normTag).filter(Boolean).forEach(t=>{if(qtags.length<12&&!qtags.includes(t))qtags.push(t)});qdTags()};
const qdFlush=()=>{const v=$('qdtag').value;if(v.trim())qdAdd(v);$('qdtag').value=''};
$('qdtag').addEventListener('keyup',e=>{if(e.key==='Enter'&&!e.isComposing)qdFlush()});
$('qdtag').addEventListener('keydown',e=>{if(e.isComposing)return;if(e.key===','){e.preventDefault();qdFlush()}else if(e.key==='Backspace'&&!$('qdtag').value&&qtags.length){qtags.pop();qdTags()}});
$('qdtag').addEventListener('input',()=>{if(!$('qdtag').matches(':focus'))return;if(/[\s,]$/.test($('qdtag').value))qdFlush()});
$('qdtag').addEventListener('blur',qdFlush);
$('qdline').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('qdg').focus()}});
const qdGenres=()=>[...new Set([...recent(b=>b.genre?[b.genre]:[]),'소설','에세이','인문','경제·경영','자기계발'])];
function qdGList(){
  const v=$('qdg').value.trim().toLowerCase(),L=$('qdgl');
  const it=qdGenres().filter(g=>!v||g.toLowerCase().startsWith(v)).filter(g=>g.toLowerCase()!==v).slice(0,6);
  L.replaceChildren(...it.map(g=>{const li=document.createElement('li');li.setAttribute('role','option');li.textContent=g;
    li.onpointerdown=e=>{e.preventDefault();$('qdg').value=g;L.hidden=true;$('qdg').setAttribute('aria-expanded','false')};return li}));
  const on=it.length>0;L.hidden=!on;$('qdg').setAttribute('aria-expanded',on);
}
$('qdg').addEventListener('input',qdGList);$('qdg').addEventListener('focus',qdGList);
$('qdg').addEventListener('blur',()=>{$('qdgl').hidden=true;$('qdg').setAttribute('aria-expanded','false')});
$('qdg').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('qdgl').hidden=true;$('qdtag').focus()}});
function qdRender(){
  const d=qdm==='d';
  $('qdst').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===qdm));
  $('qdl').textContent=d?'다 읽은 날':'시작한 날';$('qdnd').hidden=!d;$('qdrev').hidden=!d;
  ymdDis($('qdymd'),d&&$('qdn').checked);
}
function openQd(x){
  qx=x;qdm='r';qrate=0;qtags=[];
  $('qdt').textContent=x.t;$('qda').textContent=x.a||'';
  const th=$('qdth');th.replaceChildren();if(x.cover){const i=new Image();i.referrerPolicy='no-referrer';i.alt='';i.src=x.cover;th.append(i)}
  ymdPut($('qdymd'),today().split('-'));$('qdn').checked=false;$('qdline').value='';$('qdg').value='';$('qdgl').hidden=true;$('qdtag').value='';
  qdPaint();qdTags();qdRender();$('qd').classList.add('on');
}
const closeQd=()=>$('qd').classList.remove('on');
$('qdx').onclick=closeQd;$('qdno').onclick=closeQd;$('qd').onclick=e=>{if(e.target===$('qd'))closeQd()};
$('qdst').onclick=e=>{const b=e.target.closest('button');if(b){qdm=b.dataset.m;qdRender()}};
$('qdn').onchange=qdRender;
$('qdyes').onclick=async()=>{
  if(qdbusy||!qx)return;
  const rd=qdm==='r';let dv={k:'none'};
  if(rd){dv=ymdGet($('qdymd'));if(dv.k!=='full'){say(dv.k==='err'?dv.msg:'시작한 날을 정해주세요 (연·월·일 모두)');return}}
  else if(!$('qdn').checked){dv=ymdGet($('qdymd'));if(dv.k==='err'){say(dv.msg);return}if(dv.k==='none'){say('다 읽은 날을 적어주세요. 모르면 "날짜 모름"을 눌러주세요');return}}
  qdFlush();qdbusy=true;
  const x=qx,ex=BOOKS.find(b=>isWant(b)&&b.t===x.t&&(b.a||'')===(x.a||''));
  let book=newBook(x,{s:rd?dv.d:'',d:!rd&&dv.k==='full'?dv.d:'',dm:!rd&&dv.k==='month'?dv.dm:'',dy:!rd&&dv.k==='year'?dv.dy:'',reading:rd,
    tags:rd?[]:[...qtags],rating:rd?0:qrate,line:rd?'':$('qdline').value.trim(),genre:rd?'':$('qdg').value.trim().slice(0,14)});
  let id='u'+Date.now().toString(36);
  if(ex){const {id:_i,sample:_s,...rest}=ex;id=ex.id;book={...rest,...book,w:rest.w,h:rest.h,bg:rest.bg,fg:rest.fg,c:rest.c||book.c,tags:book.tags.length?book.tags:(rest.tags||[]),rating:book.rating||rest.rating||0,line:book.line||rest.line||'',genre:book.genre||rest.genre||''}}
  try{
    await persist(id,book);closeQd();closeQuick();
    {const yk=book.d||book.dm||book.dy;if(yk)year=yk.slice(0,4);else if(!rd)year='none'}
    refresh();showBook(id);say(rd?'읽는 중으로 추가했어요':'책장에 꽂았어요');
    if($('wl').classList.contains('on'))renderWl();
  }catch{say('저장하지 못했어요. 다시 눌러주세요')}
  finally{qdbusy=false}
}


// ───── 중단 · 다시 읽기 · 읽기 시작 · 읽고 싶은 책
let stopping=false;
function openStop(){
  const b=byId(openId);if(!b)return;
  const pg=curPage(b);
  $('stps').textContent=pg?`지금까지 ${pg}쪽 읽었어요`+(b.pages?` (전체 ${b.pages}쪽)`:''):'';$('stps').hidden=!pg;
  $('stpr').value='';$('stp').classList.add('on');setTimeout(()=>$('stpr').focus(),80);
}
const closeStop=()=>$('stp').classList.remove('on');
$('stopbtn').onclick=openStop;$('stpx').onclick=closeStop;$('stpno').onclick=closeStop;
$('stp').onclick=e=>{if(e.target===$('stp'))closeStop()};
$('stpr').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('stpyes').click()}};
$('stpyes').onclick=async()=>{
  const b=byId(openId);if(!b||stopping)return;stopping=true;
  const r=$('stpr').value.trim(),{id,sample,...rest}=b;
  try{
    await persist(id,{...rest,reading:false,st:'stop',sd:today(),stops:[...(b.stops||[]),{d:today(),r}]});
    closeStop();refresh();openRead(id);say('읽기를 멈췄어요');
  }catch{say('저장하지 못했어요. 다시 눌러주세요')}
  finally{stopping=false}
};
async function moveState(patch,msg){
  const b=byId(openId);if(!b||stopping)return;stopping=true;
  const {id,sample,...rest}=b;
  try{await persist(id,{...rest,...patch});closeRead();refresh();showBook(id);say(msg)}
  catch{say('저장하지 못했어요. 다시 눌러주세요')}
  finally{stopping=false}
}
$('resume').onclick=()=>moveState({reading:true,st:'',sd:''},'다시 읽는 중으로 올렸어요');
$('startrd').onclick=()=>moveState({reading:true,st:'',s:today()},'읽기 시작! 읽는 중으로 올렸어요');
function renderWl(){
  const l=BOOKS.filter(isWant).sort((a,b)=>(b.u||0)-(a.u||0));
  if(!l.length){const p=document.createElement('p');p.className='none';p.textContent='아직 담은 책이 없어요. 읽고 싶은 책을 담아두세요.';$('wll').replaceChildren(p);return}
  $('wll').replaceChildren(...l.map(b=>{
    const n=document.createElement('button');n.type='button';n.className='qr';
    const th=document.createElement('span');th.className='th';
    if(b.cover){const i=new Image();i.referrerPolicy='no-referrer';i.alt='';i.src=b.cover;th.append(i)}
    const tx=document.createElement('span');tx.className='tx';
    const t=document.createElement('b');t.textContent=b.t;const a=document.createElement('span');a.textContent=b.a||'';tx.append(t,a);
    n.append(th,tx);n.onclick=()=>{closeWl();openRead(b.id)};return n}));
}
const closeWl=()=>$('wl').classList.remove('on');
function openWl(){gatherMenu(false);renderWl();$('wl').classList.add('on');$('wlx').focus()}
$('wbtn').onclick=openWl;$('wlx').onclick=closeWl;$('wl').onclick=e=>{if(e.target===$('wl'))closeWl()};
$('wladd').onclick=()=>{closeWl();openQuick('w')};

// ───── 완독 마무리: 별점 · 한줄평 · 태그
let frate=0,ftags=[];
function mkStars(box,get,set){
  const paint=()=>{box.querySelectorAll('.st').forEach((x,i)=>x.style.setProperty('--f',Math.max(0,Math.min(1,get()-i))*100+'%'));box.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.v===get()))};
  for(let i=1;i<=5;i++){
    const w=document.createElement('span');w.className='star';
    const g=document.createElement('span');g.className='st';g.textContent='★';w.append(g);
    [[i-.5,'l'],[i,'r']].forEach(([v,c])=>{const b=document.createElement('button');b.type='button';b.className=c;b.dataset.v=v;b.setAttribute('aria-label',v+'점');b.onclick=()=>{set(get()===v?0:v);paint()};w.append(b)});
    box.append(w)}
  paint();return paint;
}
const fpaint=mkStars($('fstars'),()=>frate,v=>{frate=v});
function renderFtags(){
  $('ftsel').replaceChildren(...ftags.map(t=>{const b=document.createElement('button');b.type='button';b.className='tg';b.textContent='#'+t+' ×';b.setAttribute('aria-label',t+' 태그 지우기');b.onclick=()=>{ftags=ftags.filter(x=>x!==t);renderFtags()};return b}));
  $('ftsug').replaceChildren(...freq(b=>b.tags||[]).filter(t=>!ftags.includes(t)).slice(0,8).map(t=>{const b=document.createElement('button');b.type='button';b.textContent='#'+t;b.onclick=()=>{ftags.push(t);renderFtags()};return b}));
}
function addFtag(str){String(str).split(/[#,\s]+/).map(normTag).filter(Boolean).forEach(t=>{if(ftags.length<12&&!ftags.includes(t))ftags.push(t)});renderFtags()}
const flushF=()=>{const v=$('ftag2').value;if(v.trim())addFtag(v);$('ftag2').value=''};
$('ftag2').addEventListener('keyup',e=>{if(e.key==='Enter'&&!e.isComposing)flushF()});
$('ftag2').addEventListener('keydown',e=>{if(e.isComposing)return;if(e.key===','){e.preventDefault();flushF()}else if(e.key==='Backspace'&&!$('ftag2').value&&ftags.length){ftags.pop();renderFtags()}});
$('ftag2').addEventListener('input',()=>{if(!$('ftag2').matches(':focus'))return;if(/[\s,]$/.test($('ftag2').value))flushF()});
$('ftag2').addEventListener('blur',flushF);
function openFin(){
  const b=byId(openId);if(!b)return;
  frate=b.rating||0;ftags=[...(b.tags||[])];$('fline2').value=b.line||'';$('ftag2').value='';$('fins').textContent=b.t;
  fpaint();renderFtags();$('fin').classList.add('on');
}
$('fno').onclick=()=>doFinish({});
$('fyes').onclick=()=>{flushF();doFinish({rating:frate,line:$('fline2').value.trim(),tags:[...ftags]})};
$('fin').onclick=e=>{if(e.target===$('fin'))$('fin').classList.remove('on')};
$('fline2').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('ftag2').focus()}});

// ───── 임시 저장: 쓰던 글이 날아가지 않게
const draftKey=()=>'draft:'+(editing||'new');
const ago=u=>{const m=Math.round((Date.now()-u)/60000);return m<1?'방금':m<60?m+'분 전':m<1440?Math.round(m/60)+'시간 전':Math.round(m/1440)+'일 전'};
function snapshot(){return{u:Date.now(),t:$('ft').value,a:$('fa').value,fs:$('fs').value,fymd:ymdIns($('fymd')).map(i=>i.value),nd:$('fnd').checked,r:isReading,m:fmode,g:$('fg').value,tags:[...tags],rating,line:$('fline').value,note:ed.getHTML(),art,qs:getQs(),nm:nmode}}
function saveDraft(){
  if(!$('form').classList.contains('on')||!dirty||!ed)return;
  const d=snapshot();
  if(!(d.t.trim()||d.a.trim()||d.line.trim()||d.tags.length||ed.state.doc.textContent.trim()||d.qs.length))return;
  try{localStorage.setItem(draftKey(),JSON.stringify(d))}catch{}
}
function clearDraft(){try{localStorage.removeItem(draftKey())}catch{}}
function checkDraft(){
  $('draftbar').hidden=true;
  const d=store.get(draftKey());if(!d||!d.u)return;
  const b=editing?byId(editing):null;
  if(b&&b.u&&d.u<=b.u){clearDraft();return}
  $('draftt').textContent=`저장 안 된 글이 있어요 · ${ago(d.u)}`;$('draftbar').hidden=false;
}
$('draftgo').onclick=()=>{
  const d=store.get(draftKey());if(!d)return;
  $('ft').value=d.t||'';$('fa').value=d.a||'';$('fs').value=d.fs||'';ymdPut($('fymd'),d.fymd||(d.fd?d.fd.split('-'):['','','']));setND(!!d.nd&&(d.m||(d.r?'r':'d'))==='d');setSt(d.m||(d.r?'r':'d'));$('fg').value=d.g||'';
  tags=[...(d.tags||[])];rating=d.rating||0;$('fline').value=d.line||'';art=d.art||art;
  const box=document.createElement('div');box.innerHTML=clean(d.note);box.querySelectorAll('details').forEach(x=>x.setAttribute('open',''));
  ed.commands.setContent(box.innerHTML,{emitUpdate:false});renderQs(d.qs||[]);setNmode(d.nm||'r',true);qGrowAll();
  stars();renderTags();syncGenre();renderFormCover();updWc();dirty=true;$('cancel').textContent='취소';$('draftbar').hidden=true;say('쓰던 글을 불러왔어요');
};
$('draftno').onclick=()=>{clearDraft();$('draftbar').hidden=true};
setInterval(saveDraft,2500);
addEventListener('pagehide',saveDraft);
document.addEventListener('visibilitychange',()=>{if(document.hidden)saveDraft()});

// ───── 글쓰기 칸: 정보 접기 · 글자수 · 저장 단축키 · 키보드 위 도구줄
function renderFsum(){$('fsumt').textContent=($('ft').value.trim()||'새 책')+' · '+({w:'읽고 싶음',r:'읽는 중',s:'중단',d:'다 읽음'}[fmode])+(rating?' · ★'+rating.toFixed(1):'')}
function setFside(open){$('fside').classList.toggle('closed',!open);$('fsum').setAttribute('aria-expanded',open);$('fsumo').textContent=open?'접기 ▴':'정보 수정 ▾'}
$('fsum').onclick=()=>setFside($('fside').classList.contains('closed'));
function updWc(){if(!ed)return;const n=ed.state.doc.textContent.length;$('wc').textContent=n?`${n.toLocaleString()}자`:''}
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'&&$('form').classList.contains('on')){e.preventDefault();$('save').click()}
});
{const vv=window.visualViewport;
 const upd=()=>{if(!vv)return;const kb=Math.max(0,Math.round(innerHeight-vv.height-vv.offsetTop));document.documentElement.style.setProperty('--kb',kb+'px');document.documentElement.classList.toggle('kbd',kb>80)};
 if(vv){vv.addEventListener('resize',upd);vv.addEventListener('scroll',upd)}upd()}

// 폰: 아래 메뉴 높이에 맞춰 떠 있는 버튼 위치를 잡아요
{const bar=$('bar'),mq=matchMedia('(max-width:760px)');
 const setBh=()=>{if(mq.matches)document.documentElement.style.setProperty('--bh',bar.offsetHeight+'px');else document.documentElement.style.removeProperty('--bh')};
 new ResizeObserver(setBh).observe(bar);mq.addEventListener('change',setBh);setBh()}
setColor(store.get('color2')||'white');
refresh();
setSort(sort);
updSync();
sbHashLogin().then(()=>{if(sess)syncPull(true)});

(async()=>{
  if(!window.claude?.use)return;
  $('add').disabled=true;   // 저장 위치가 정해질 때까지 잠깐 대기
  try{
    const [db,user]=await Promise.all([claude.use('db'),claude.use('user')]);
    const uid=db&&user?await user.id():null;
    if(!uid){say('지금은 이 브라우저에만 저장돼요');return}
    const col=db.collection('data/users/'+uid);
    const timer=setTimeout(()=>say('저장된 기록을 아직 불러오지 못했어요'),10000);
    col.onSnapshot(snap=>{
      clearTimeout(timer);remote=col;$('add').disabled=false;
      saved={};snap.docs.forEach(d=>saved[d.id]=d.data());
      refresh();
    },()=>{clearTimeout(timer);say('저장된 기록을 불러오지 못했어요')});
    return;
  }catch{say('지금은 이 브라우저에만 저장돼요')}
  finally{if(!remote)setTimeout(()=>$('add').disabled=false,1500)}
})();

// ───── PC: 화면은 고정, 책들이 관성으로 올라가는 스크롤 (손잡이마다 조금씩 늦게 따라오고 멈출 때 출렁임)
var VSQ=matchMedia('(pointer:fine) and (min-width:900px)');
var VS={on:false,pos:0,tgt:0,inert:0,raf:0,last:0,pd:null,sb:null,hide:0};
const vsSB=document.createElement('div');vsSB.id='vsb';vsSB.setAttribute('aria-hidden','true');vsSB.innerHTML='<i></i>';document.body.append(vsSB);
const vsThumb=vsSB.firstChild;
const vsMax=()=>Math.max(0,wall.offsetTop+wall.offsetHeight+20-innerHeight);
const vsClamp=v=>Math.min(vsMax(),Math.max(0,v));
function vsKick(){if(!VS.raf){VS.last=performance.now();VS.raf=requestAnimationFrame(vsFrame)}}
function vsSbDraw(){
  const mx=vsMax(),on=VS.on&&mx>0;vsSB.classList.toggle('has',on);if(!on)return;
  const tr=vsSB.clientHeight,th=Math.max(40,tr*innerHeight/(mx+innerHeight));
  vsThumb.style.height=th+'px';vsThumb.style.transform=`translateY(${(VS.pos/mx*(tr-th)).toFixed(1)}px)`;
}
function vsFrame(now){
  VS.raf=0;if(!VS.on)return;
  const dt=Math.min(.05,(now-VS.last)/1000||.016);VS.last=now;
  // 관성(손을 떼고 난 뒤)
  if(Math.abs(VS.inert)>20){VS.tgt=vsClamp(VS.tgt+VS.inert*dt);VS.inert*=Math.exp(-dt*2.6);if(VS.tgt<=0||VS.tgt>=vsMax())VS.inert=0}else VS.inert=0;
  const pd=VS.pd&&VS.pd.on;
  const prev=VS.pos;
  VS.pos+=(VS.tgt-VS.pos)*(1-Math.exp(-dt/(pd?.02:.14)));
  if(Math.abs(VS.tgt-VS.pos)<.05)VS.pos=VS.tgt;
  wall.style.translate=`0 ${(-VS.pos).toFixed(2)}px`;
  // 책마다 용수철로 따라오기: 늦게 따라오다가 살짝 넘치고 자리잡음
  let busy=VS.pos!==VS.tgt||VS.inert!==0||pd;
  const calm=!!(drag&&drag.on);
  const wt=wall.offsetTop,H=innerHeight;
  for(const id in els){
    const e=els[id],p=e._p;if(!p)continue;
    const y=wt+p.cy-VS.pos;
    if(calm||y<-420||y>H+420){if(e._s!==VS.pos||e._v){e._s=VS.pos;e._v=0}if(e._lag){e.style.translate='';e.style.rotate='';e._lag=0}continue}
    if(e._s===undefined){e._s=prev;e._v=0}
    let s=e._s,v=e._v;const k=345-105*Math.min(1,Math.max(0,y/H)),c=2*.825*Math.sqrt(k);
    const n=Math.max(1,Math.ceil(dt/.008)),h=dt/n;
    for(let i=0;i<n;i++){v+=(k*(VS.pos-s)-c*v)*h;s+=v*h}
    e._s=s;e._v=v;
    let d=VS.pos-s;const L=150;d=L*Math.tanh(d/L);   // 너무 멀리 처지지 않게
    if(Math.abs(d)<.03&&Math.abs(v)<.5){e._s=VS.pos;e._v=0;if(e._lag){e.style.translate='';e.style.rotate='';e._lag=0}}
    else{e.style.translate=`0 ${d.toFixed(2)}px`;e._lag=1;busy=true}
  }
  vsSbDraw();
  if(busy)VS.raf=requestAnimationFrame(vsFrame);
}
function vsResize(){
  if(!VS.on){return}
  VS.tgt=vsClamp(VS.tgt);VS.pos=vsClamp(VS.pos);wall.style.translate=`0 ${(-VS.pos).toFixed(2)}px`;vsSbDraw();vsKick();
}
function vsTo(y,smooth){
  if(!VS.on){scrollTo({top:y,behavior:smooth===false?'auto':'smooth'});return}
  VS.inert=0;VS.tgt=vsClamp(y);if(smooth===false)VS.pos=VS.tgt;vsKick();flashSB();
}
function vsBy(d){
  if(!VS.on){scrollBy(0,d);return}
  VS.inert=0;VS.tgt=vsClamp(VS.tgt+d);VS.pos=vsClamp(VS.pos+d);vsKick();
}
function vsShow(e,now){
  if(!e)return;
  if(!VS.on){e.scrollIntoView({block:'center',behavior:now?'auto':'smooth'});return}
  const y=wall.offsetTop+(e._p?e._p.cy:e.offsetTop)-innerHeight/2;
  vsTo(y,now?false:true);
}
let sbT=0;function flashSB(){vsSB.classList.add('show');clearTimeout(sbT);sbT=setTimeout(()=>vsSB.classList.remove('show'),900)}
const vsBlocked=t=>!!document.querySelector('.sheet.on,#stage.on')||(t&&t.closest&&t.closest('input,textarea,select,[role=menu],[role=listbox],#ymenu,#years'));
addEventListener('wheel',ev=>{
  if(!VS.on||ev.ctrlKey||vsBlocked(ev.target))return;
  ev.preventDefault();
  const dy=ev.deltaY*(ev.deltaMode===1?34:ev.deltaMode===2?innerHeight:1);
  VS.inert=0;VS.tgt=vsClamp(VS.tgt+dy);vsKick();flashSB();
},{passive:false});
addEventListener('keydown',ev=>{
  if(!VS.on||ev.altKey||ev.ctrlKey||ev.metaKey||vsBlocked(ev.target))return;
  const t=ev.target,btn=t&&t.closest&&t.closest('button,a,[contenteditable]');
  const H=innerHeight*.85;let d=null,to=null;
  switch(ev.key){
    case 'ArrowDown':d=100;break;case 'ArrowUp':d=-100;break;
    case 'PageDown':d=H;break;case 'PageUp':d=-H;break;
    case ' ':if(btn)return;d=ev.shiftKey?-H:H;break;
    case 'Home':to=0;break;case 'End':to=vsMax();break;
    default:return;
  }
  ev.preventDefault();
  if(to!==null)vsTo(to);else{VS.inert=0;VS.tgt=vsClamp(VS.tgt+d);vsKick();flashSB()}
});
// 마우스로 끌어서 올리고 내리기 (빈 곳이나 책 위에서; '내 맘대로' 정렬 중에는 책을 끌면 순서 바꾸기라 빈 곳만)
wall.addEventListener('pointerdown',ev=>{
  if(!VS.on||ev.button!==0||ev.pointerType!=='mouse'||vsBlocked(ev.target))return;
  if(sort==='custom'&&ev.target.closest('.cv'))return;
  VS.inert=0;VS.pd={y:ev.clientY,t0:VS.tgt,on:false,pid:ev.pointerId,s:[{t:performance.now(),y:ev.clientY}]};
});
addEventListener('pointermove',ev=>{
  const d=VS.pd;if(!d||ev.pointerId!==d.pid)return;
  if(!d.on){if(Math.abs(ev.clientY-d.y)<6)return;d.on=true;try{wall.setPointerCapture(d.pid)}catch{}document.body.classList.add('vsd')}
  VS.tgt=vsClamp(d.t0-(ev.clientY-d.y));
  d.s.push({t:performance.now(),y:ev.clientY});if(d.s.length>6)d.s.shift();
  vsKick();flashSB();
});
const vsPdEnd=ev=>{
  const d=VS.pd;if(!d||ev.pointerId!==d.pid)return;VS.pd=null;document.body.classList.remove('vsd');
  if(!d.on)return;
  noClick=Date.now()+300;
  try{wall.releasePointerCapture(d.pid)}catch{}
  const a=d.s[0],b=d.s[d.s.length-1],dt=(b.t-a.t)/1000;
  if(dt>0&&performance.now()-b.t<90)VS.inert=Math.max(-4500,Math.min(4500,-(b.y-a.y)/dt));
  vsKick();
};
addEventListener('pointerup',vsPdEnd);addEventListener('pointercancel',vsPdEnd);
// 오른쪽 스크롤 손잡이
vsSB.addEventListener('pointerdown',ev=>{
  if(!VS.on)return;ev.preventDefault();VS.inert=0;
  const mx=vsMax(),tr=vsSB.clientHeight,th=vsThumb.offsetHeight,r=vsSB.getBoundingClientRect();
  const onThumb=ev.target===vsThumb;
  const go=y=>{VS.tgt=vsClamp((y-r.top-th/2)/(tr-th)*mx);vsKick();flashSB()};
  if(!onThumb)go(ev.clientY);
  const off=onThumb?ev.clientY-(vsThumb.getBoundingClientRect().top+th/2):0;
  VS.sb={off};vsSB.setPointerCapture(ev.pointerId);
});
vsSB.addEventListener('pointermove',ev=>{
  if(!VS.sb)return;const mx=vsMax(),tr=vsSB.clientHeight,th=vsThumb.offsetHeight,r=vsSB.getBoundingClientRect();
  VS.tgt=vsClamp((ev.clientY-VS.sb.off-r.top-th/2)/(tr-th)*mx);vsKick();flashSB();
});
const vsSbEnd=()=>{VS.sb=null};vsSB.addEventListener('pointerup',vsSbEnd);vsSB.addEventListener('pointercancel',vsSbEnd);
// 탭으로 포커스가 화면 밖 책으로 가면 그 자리로
addEventListener('focusin',ev=>{
  if(!VS.on)return;const e=ev.target.closest&&ev.target.closest('#wall .cv');if(!e)return;
  const y=wall.offsetTop+e._p.cy-VS.pos;if(y<90||y>innerHeight-60)vsShow(e,false);
});
addEventListener('scroll',()=>{if(VS.on&&(scrollY||scrollX))scrollTo(0,0)});
addEventListener('resize',()=>{if(VS.on)vsResize()});
function vsApply(){
  const on=VSQ.matches&&!NOTILT;
  if(on===VS.on)return;
  if(on){
    VS.on=true;VS.pos=VS.tgt=scrollY;document.documentElement.classList.add('vs');scrollTo(0,0);
    vsResize();
  }else{
    const y=VS.pos;VS.on=false;document.documentElement.classList.remove('vs');wall.style.translate='';
    for(const id in els){const e=els[id];e.style.translate='';e.style.rotate='';e._lag=0;e._s=undefined}
    vsSB.classList.remove('has');scrollTo(0,y);
  }
}
VSQ.addEventListener('change',vsApply);
vsApply();
let lw=wall.clientWidth;
new ResizeObserver(()=>{if(wall.clientWidth!==lw){lw=wall.clientWidth;layout()}}).observe(wall);

// ───── 완독 공유 카드: 완독 축하 → 공유 버튼 → 카드 만들기(보여줄 정보를 직접 고름)
const SHR_ITEMS=[['title','제목'],['author','작가'],['rating','별점'],['line','한줄평'],['tags','해시태그'],['genre','장르'],['period','읽은 기간'],['days','걸린 기간'],['pages','총 페이지'],['avg','하루 평균 페이지'],['logs','기록 횟수'],['nth','올해 완독 순서'],['ytotal','올해 누적']];
const okDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||'');
function shrData(b){
  const o={title:b.t||null,author:b.a||null,rating:b.rating>0?b.rating:null,line:(b.line||'').trim()||null,tags:(b.tags&&b.tags.length)?b.tags:null,genre:b.genre||null};
  const dd=okDate(b.d)?b.d:null,ss=okDate(b.s)?b.s:null;
  const days=dd&&ss?Math.max(1,Math.round((new Date(dd)-new Date(ss))/864e5)+1):null;
  o.period=dd&&ss?(ss.slice(0,4)===dd.slice(0,4)?`${ss.replace(/-/g,'.')} – ${dd.slice(5).replace('-','.')}`:`${ss.replace(/-/g,'.')} – ${dd.replace(/-/g,'.')}`):null;
  o.days=days?`${days}일`:null;
  o.pages=b.pages?`${b.pages.toLocaleString()}쪽`:null;
  o.avg=days&&b.pages?`${Math.round(b.pages/days).toLocaleString()}쪽`:null;
  o.logs=(b.logs&&b.logs.length)?`${b.logs.length}번`:null;
  o.nth=null;o.ytotal=null;
  if(dd){
    const y=dd.slice(0,4),L=BOOKS.filter(x=>isFin(x)&&!x.sample&&okDate(x.d)&&x.d.slice(0,4)===y).sort((p,q)=>p.d.localeCompare(q.d)||(p.c||0)-(q.c||0)),i=L.findIndex(x=>x.id===b.id);
    if(i>=0){const pg=L.slice(0,i+1).reduce((a,x)=>a+(x.pages||0),0);o.nth=`${i+1}번째`;o.ytotal=`${i+1}권`+(pg?` · ${pg.toLocaleString()}쪽`:'')}
  }
  return o;
}
const SHR_F=(w,s)=>`${w} ${s}px "Pretendard Variable",Pretendard,-apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif`;
function wrapLines(ctx,text,maxW,maxLines){
  const lines=[];let cur='';
  for(const ch of [...String(text)]){
    if(ctx.measureText(cur+ch).width>maxW&&cur){lines.push(cur);cur=ch===' '?'':ch}else cur+=ch;
  }
  if(cur)lines.push(cur);
  if(lines.length>maxLines){lines.length=maxLines;let l=lines[maxLines-1];while(l&&ctx.measureText(l+'…').width>maxW)l=l.slice(0,-1);lines[maxLines-1]=l+'…'}
  return lines.map(s=>s.trimEnd());
}
function shrInfo(ctx,b,sel,cw){
  const D=shrData(b),ops=[];let h=0;
  const has=k=>sel.includes(k)&&D[k];
  const text=(str,font,color,lh,max,gap)=>{ctx.font=font;const lines=wrapLines(ctx,str,cw,max);if(!lines.length)return;h+=gap;ops.push({k:'t',lines,font,color,lh,y:h});h+=lines.length*lh};
  if(has('title'))text(D.title,SHR_F(700,18),'#111',23,3,0);
  if(has('author'))text(D.author,SHR_F(400,12.5),'#6b6b6b',17,2,h?3:0);
  if(has('rating'))text('★ '+D.rating.toFixed(1),SHR_F(700,14),'#111',19,1,h?9:0);
  if(has('line'))text('“'+D.line+'”',SHR_F(400,12.5),'#333',18,3,h?9:0);
  if(has('tags'))text(D.tags.map(t=>'#'+t).join('  '),SHR_F(400,12),'#8a8a8a',17,2,h?8:0);
  [['genre','장르'],['period','읽은 기간'],['days','걸린 기간'],['pages','총 페이지'],['avg','하루 평균'],['logs','기록'],['nth','올해 완독'],['ytotal','올해 누적']].filter(([k])=>has(k)).forEach(([k,l],i)=>{h+=i?2:(h?10:0);ops.push({k:'r',label:l,val:D[k],y:h});h+=20});
  return {ops,h};
}
function rrect(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
async function drawShr(cv,b,sel,cov,noCover){
  try{await document.fonts.load(SHR_F(800,60),'완독!')}catch{}
  const W=360,S=3,PX=24,X0=116,CW=W-X0-PX,TOP=28,GAP=14,BOT=34;
  const m=document.createElement('canvas').getContext('2d'),info=shrInfo(m,b,sel,CW);
  const Hc=Math.max(130,450-TOP-GAP-info.h-BOT),H=TOP+Hc+(info.h?GAP:0)+info.h+BOT;
  cv.width=W*S;cv.height=Math.round(H*S);cv.style.aspectRatio=`${W}/${H}`;
  const ctx=cv.getContext('2d');ctx.setTransform(S,0,0,S,0,0);
  ctx.fillStyle='#f5f3ef';ctx.fillRect(0,0,W,H);
  // 완독!
  ctx.fillStyle='#111';ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.font=SHR_F(800,60);
  ['완','독','!'].forEach((ch,i)=>ctx.fillText(ch,PX+32,TOP+52+i*66));
  // 표지
  const img=!noCover&&cov?cov.img:null;
  const ar=img?img.naturalHeight/img.naturalWidth:1.45;
  const cw2=Math.min(CW,Hc/ar),ch2=cw2*ar,cx=X0+(CW-cw2)/2;
  ctx.save();ctx.shadowColor='rgba(0,0,0,.30)';ctx.shadowBlur=18;ctx.shadowOffsetY=7;
  ctx.fillStyle=b.bg||'#456';rrect(ctx,cx,TOP,cw2,ch2,4);ctx.fill();ctx.restore();
  ctx.save();rrect(ctx,cx,TOP,cw2,ch2,4);ctx.clip();
  if(img)ctx.drawImage(img,cx,TOP,cw2,ch2);
  else{ctx.fillStyle=b.fg||'#fff';ctx.textAlign='center';ctx.font=SHR_F(700,17);
    const ls=wrapLines(ctx,b.t||'',cw2-28,5);ls.forEach((l,i)=>ctx.fillText(l,cx+cw2/2,TOP+ch2/2-(ls.length-1)*11+i*22))}
  ctx.restore();
  // 정보
  const y0=TOP+Hc+GAP;ctx.textAlign='left';
  info.ops.forEach(o=>{
    if(o.k==='t'){ctx.font=o.font;ctx.fillStyle=o.color;o.lines.forEach((l,i)=>ctx.fillText(l,X0,y0+o.y+i*o.lh+o.lh*.78))}
    else{ctx.font=SHR_F(400,11.5);ctx.fillStyle='#8a8a8a';ctx.textAlign='left';ctx.fillText(o.label,X0,y0+o.y+14);
      ctx.font=SHR_F(600,12.5);ctx.fillStyle='#111';ctx.textAlign='right';ctx.fillText(o.val,X0+CW,y0+o.y+14);ctx.textAlign='left'}
  });
  // 출처 (아주 흐리게, 왼쪽 아래)
  if(b.cover){ctx.font=SHR_F(400,9.5);ctx.fillStyle='rgba(0,0,0,.26)';ctx.textAlign='left';ctx.fillText('도서 정보 제공: 예스24',PX,H-16)}
}
const covCache=new Map();
const loadImg=(src,cors)=>new Promise(r=>{const i=new Image();if(cors)i.crossOrigin='anonymous';i.referrerPolicy='no-referrer';i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src});
async function loadCover(url){
  if(covCache.has(url))return covCache.get(url);
  let i=await loadImg(url,true),r=null;
  if(i)r={img:i,ok:true};
  else{
    i=await loadImg(`${BOOKS_API}?img=${encodeURIComponent(url)}`,true);
    if(i)r={img:i,ok:true};
    else{i=await loadImg(url,false);if(i)r={img:i,ok:false}}
  }
  covCache.set(url,r);return r;
}
let shrId=null,shrSel=['title','author'],shrCov=null,shrNo=false;
function shrChips(){
  const b=byId(shrId);if(!b)return;const D=shrData(b);
  $('shopts').replaceChildren(...SHR_ITEMS.map(([k,l])=>{
    const x=document.createElement('button');x.type='button';x.textContent=l;
    const on=D[k]!=null;x.disabled=!on;x.setAttribute('aria-pressed',on&&shrSel.includes(k));
    if(!on)x.title='이 책에는 아직 이 정보가 없어요';
    x.onclick=()=>{shrSel=shrSel.includes(k)?shrSel.filter(q=>q!==k):[...shrSel,k];store.set('shr',shrSel);shrChips();shrPaint()};
    return x}));
}
const shrPaint=()=>{const b=byId(shrId);if(b)return drawShr($('shcv'),b,shrSel,shrCov,shrNo)};
async function openShr(id){
  const b=byId(id);if(!b)return;shrId=id;shrNo=false;shrCov=null;
  const sv=store.get('shr');shrSel=Array.isArray(sv)?sv.filter(k=>SHR_ITEMS.some(x=>x[0]===k)):['title','author'];
  $('shmsg').textContent='';$('shnocv').hidden=true;
  shrChips();$('shr').classList.add('on');
  await shrPaint();
  if(b.cover){shrCov=await loadCover(b.cover);if(shrId===id)await shrPaint()}
}
const closeShr=()=>$('shr').classList.remove('on');
$('shrx').onclick=closeShr;
$('shr').onclick=e=>{if(e.target===$('shr'))closeShr()};
const shrBlob=()=>new Promise((res,rej)=>{try{$('shcv').toBlob(x=>x?res(x):rej(new Error('blob')),'image/png')}catch(e){rej(e)}});
const shrBlocked=()=>{$('shmsg').textContent='표지를 가져오는 방식 때문에 이미지 저장이 막혔어요. 표지 없이 저장하거나 화면을 캡처해 주세요.';$('shnocv').hidden=false};
$('shsave').onclick=async()=>{
  try{
    const blob=await shrBlob(),a=document.createElement('a'),url=URL.createObjectURL(blob);
    a.href=url;a.download='완독-'+((byId(shrId)?.t||'책').replace(/[^\w가-힣 ]/g,'').trim().slice(0,30)||'책')+'.png';
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);say('이미지로 저장했어요');
  }catch{shrBlocked()}
};
$('shnocv').onclick=async()=>{shrNo=true;$('shmsg').textContent='';$('shnocv').hidden=true;await shrPaint();$('shsave').click()};
$('shshare').onclick=async()=>{
  try{
    const blob=await shrBlob(),file=new File([blob],'완독.png',{type:'image/png'});
    if(navigator.canShare&&navigator.canShare({files:[file]}))await navigator.share({files:[file],title:'완독 기록'});
    else $('shsave').click();
  }catch(e){if(e&&e.name==='AbortError')return;shrBlocked()}
};
function openCele(id){const b=byId(id);if(!b)return;shrId=id;$('celes').textContent=b.t;$('cele').classList.add('on')}
$('celex').onclick=()=>$('cele').classList.remove('on');
$('cele').onclick=e=>{if(e.target===$('cele'))$('cele').classList.remove('on')};
$('celeshare').onclick=()=>{$('cele').classList.remove('on');openShr(shrId)};
$('sharebtn').onclick=()=>openShr(openId);

// ───── 모바일 월 달력: 좌우로 쓸면 달이 넘어가요
{const g=$('cgrid');let sw=null,swT=0;
 g.addEventListener('pointerdown',e=>{if(!(CM&&CM.matches&&DK.built)||e.button>0)return;sw={x:e.clientX,y:e.clientY,id:e.pointerId}});
 g.addEventListener('pointerup',e=>{
   const s=sw;sw=null;if(!s||e.pointerId!==s.id)return;
   const dx=e.clientX-s.x,dy=e.clientY-s.y;
   if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.6){swT=Date.now();DK.swipe=dx<0?1:-1;calGo(dx<0?1:-1)}
 });
 g.addEventListener('pointercancel',()=>{sw=null});
 g.addEventListener('click',e=>{if(Date.now()-swT<400){e.stopPropagation();e.preventDefault()}},true);
}


// ───── patch45: 필사 모드 (줄 노트) + 인용에 필사 가져오기
const Q_MAX=9999;
function allLogs(b){
  const qs=b.qs;if(!qs||!qs.length)return b.logs||[];
  return [...(b.logs||[]),...qs.filter(q=>q.d&&(q.t||'').trim()).map(q=>({id:q.id,d:q.d,u:q.u||0,t:'필사 “'+q.t+'”',...(q.p>0?{p:q.p}:{}),...(q.pc>0?{pc:q.pc}:{})}))];
}
let nmode='r';
const qDirty=()=>{dirty=true;$('cancel').textContent='취소'};
const qGrow=el=>{el.style.height='auto';el.style.height=el.scrollHeight+'px'};
function qGrowAll(){$('qnote').querySelectorAll('textarea').forEach(el=>{if(el.offsetParent)qGrow(el)})}
function qInitMode(b){
  const hasNote=!!(b&&clean(b.note).replace(/<[^>]*>/g,'').trim());
  if(b&&(b.qs||[]).length&&!hasNote)return 'q';
  if(b&&hasNote)return 'r';
  return store.get('nmode')||'r';
}
function setNmode(m,silent){
  nmode=m;
  $('form').classList.toggle('qmode',m==='q');
  $('nmode').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.nm===m));
  if(m==='q'){closePanel();qGrowAll()}
  if(!silent)store.set('nmode',m);
  qPickPos();
}
$('nmode').onclick=e=>{const x=e.target.closest('button');if(x){setNmode(x.dataset.nm);if(x.dataset.nm==='q'){const t=$('qnote').querySelector('.nq:last-of-type .qt')||$('qnote').querySelector('.qt');t&&t.focus()}}};
function qRow(q){
  const r=document.createElement('div');r.className='nq';r.dataset.id=q.id;r.dataset.d=q.d||today();r.dataset.u=q.u||Date.now();
  const tg=document.createElement('button');tg.type='button';tg.className='qtg';tg.textContent='▸';tg.setAttribute('aria-label','이 문장 설명');tg.setAttribute('aria-expanded','false');
  const t=document.createElement('textarea');t.className='qt';t.rows=1;t.maxLength=1000;t.placeholder='마음에 드는 문장';t.value=q.t||'';t.setAttribute('aria-label','필사 문장');
  const p=document.createElement('input');p.className='qp';p.type='text';p.inputMode='numeric';p.maxLength=5;p.placeholder='p';p.value=q.p>0?q.p+'p':q.pc>0?q.pc+'%':'';p.setAttribute('aria-label','쪽수');
  const x=document.createElement('button');x.type='button';x.className='qx';x.textContent='✕';x.setAttribute('aria-label','이 문장 지우기');
  const e=document.createElement('textarea');e.className='qe';e.rows=1;e.maxLength=2000;e.placeholder='이 문장이 좋은 이유';e.value=q.e||'';e.setAttribute('aria-label','이 문장이 좋은 이유');
  r.classList.toggle('has',!!(q.e||'').trim());
  r.append(tg,t,p,x,e);
  const touch=()=>{r.dataset.u=Date.now()};
  tg.onclick=()=>{const o=!r.classList.contains('open');r.classList.toggle('open',o);tg.setAttribute('aria-expanded',o);if(o){qGrow(e);e.focus()}};
  t.addEventListener('input',()=>{qGrow(t);touch()});
  e.addEventListener('input',()=>{qGrow(e);touch();r.classList.toggle('has',!!e.value.trim())});
  p.addEventListener('focus',()=>{p.value=p.value.replace(/p$/,'');p.select()});
  p.addEventListener('blur',()=>{
    const m=/^(\d+)(%?)$/.exec(p.value.trim());if(!m||!+m[1]){p.value='';return}
    let n=+m[1];
    if(m[2]){n=Math.min(n,100);const tp=art?.pages||(editing?byId(editing)?.pages:0);p.value=tp?Math.max(1,Math.round(tp*n/100))+'p':n+'%'}
    else p.value=Math.min(n,Q_MAX)+'p';
  });
  p.addEventListener('input',()=>{let v=p.value.replace(/[^\d%]/g,'');const pc=v.includes('%');v=v.replace(/%/g,'').slice(0,4);p.value=v+(pc?'%':'');touch()});
  t.addEventListener('keydown',ev=>{
    if(ev.isComposing)return;
    if(ev.key==='Enter'&&!ev.shiftKey){ev.preventDefault();qAdd(r,p.value);qDirty()}
    else if(ev.key==='Backspace'&&!t.value&&!e.value.trim()&&t.selectionStart===0){
      const prev=r.previousElementSibling;
      if(prev&&prev.classList.contains('nq')){ev.preventDefault();r.remove();const pt=prev.querySelector('.qt');pt.focus();pt.setSelectionRange(pt.value.length,pt.value.length);qDirty()}
    }
  });
  x.onclick=()=>{
    const rows=$('qnote').querySelectorAll('.nq');
    if(rows.length<=1){t.value='';e.value='';p.value='';r.classList.remove('open','has');qGrow(t);t.focus()}
    else{const nx=r.nextElementSibling&&r.nextElementSibling.classList.contains('nq')?r.nextElementSibling:r.previousElementSibling;r.remove();nx&&nx.querySelector&&nx.querySelector('.qt')?.focus()}
    qDirty();
  };
  return r;
}
$('qsort').onclick=()=>{
  const host=$('qnote'),rows=[...host.querySelectorAll('.nq')],add=host.querySelector('.qadd');
  const key=r=>{const v=qpv(r.querySelector('.qp').value);return v.p?[0,v.p]:v.pc?[1,v.pc]:[2,0]};
  const idx=new Map(rows.map((r,i)=>[r,i]));
  const sorted=rows.slice().sort((a,b)=>{const ka=key(a),kb=key(b);return ka[0]-kb[0]||ka[1]-kb[1]||idx.get(a)-idx.get(b)});
  if(sorted.every((r,i)=>r===rows[i]))return say('이미 p순이에요');
  sorted.forEach(r=>host.insertBefore(r,add));qDirty();say('p순으로 정렬했어요');
};
function qAdd(after,page){
  const mm=/^(\d+)(%?)/.exec(String(page||''));const pn=mm?+mm[1]:0;const r=qRow(newQ(mm&&mm[2]?{pc:pn}:{p:pn}));
  const host=$('qnote'),btn=host.querySelector('.qadd');
  if(after&&after.parentNode===host)after.after(r);else host.insertBefore(r,btn);
  qGrow(r.querySelector('.qt'));r.querySelector('.qt').focus();
  return r;
}
const newQ=(o={})=>({id:'q'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),t:'',p:0,e:'',d:today(),u:Date.now(),...o});
function renderQs(list){
  const host=$('qnote');
  const add=document.createElement('button');add.type='button';add.className='qadd';add.textContent='+ 문장 추가';
  add.onclick=()=>{const rows=host.querySelectorAll('.nq');const last=rows[rows.length-1];qAdd(last,last?last.querySelector('.qp').value:0);qDirty()};
  const rows=(list&&list.length?list:[newQ()]).map(qRow);
  host.replaceChildren(...rows,add);
  qGrowAll();
}
function qpv(v){const m=/^(\d+)(%?)/.exec(String(v||'').trim());const n=m?+m[1]:0;if(!n)return{p:0};return m[2]?{p:0,pc:Math.min(100,n)}:{p:Math.min(Q_MAX,n)}}
function getQs(){
  return [...$('qnote').querySelectorAll('.nq')].map(r=>({
    id:r.dataset.id,t:r.querySelector('.qt').value.trim(),
    ...qpv(r.querySelector('.qp').value),
    e:r.querySelector('.qe').value.trim(),d:r.dataset.d||today(),u:+r.dataset.u||Date.now()
  })).filter(q=>q.t||q.e);
}

// 인용 블록이 비어 있을 때 가운데에 '필사 가져오기' 버튼
let qpTarget=null;
function qPickPos(){
  const b=$('qpick');
  const off=()=>{b.hidden=true;qpTarget=null};
  if(!ed||nmode==='q'||!$('form').classList.contains('on'))return off();
  const {$from}=ed.state.selection;let node=null,pos=0;
  for(let d=$from.depth;d>0;d--)if($from.node(d).type.name==='blockquote'){node=$from.node(d);pos=$from.before(d);break}
  if(!node||node.textContent!==''||node.childCount!==1)return off();
  const dom=ed.view.nodeDOM(pos);if(!dom||!dom.getBoundingClientRect)return off();
  const host=b.offsetParent||b.parentElement,pr=host.getBoundingClientRect(),r=dom.getBoundingClientRect();
  b.style.left=(r.left-pr.left+r.width/2)+'px';b.style.top=(r.top-pr.top+r.height/2)+'px';
  qpTarget=pos;b.hidden=false;
}
$('qpick').addEventListener('mousedown',e=>e.preventDefault());
addEventListener('resize',()=>qPickPos());
let qpScope='b',qpPos=null;
$('qpick').onclick=()=>{qpPos=qpTarget;qpScope='b';$('qpq').value='';qpRender();$('qpk').classList.add('on');setTimeout(()=>$('qpq').focus(),60)};
function qpItems(){
  const title=$('ft').value.trim()||'이 책';
  const items=getQs().filter(q=>q.t).map(q=>({...q,bt:title,mine:true}));
  if(qpScope==='a')BOOKS.forEach(b=>{if(b.id===editing||b.sample)return;(b.qs||[]).forEach(q=>{if((q.t||'').trim())items.push({...q,bt:b.t})})});
  return items;
}
function qpRender(){
  $('qpscope').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.s===qpScope));
  const k=$('qpq').value.trim().toLowerCase();
  const list=qpItems().filter(q=>!k||q.t.toLowerCase().includes(k)||(q.bt||'').toLowerCase().includes(k));
  if(!list.length){
    const d=document.createElement('div');d.className='qpe';
    d.textContent=k?'찾는 문장이 없어요':qpScope==='b'?'이 책에 필사한 문장이 아직 없어요':'필사한 문장이 아직 없어요';
    if(!k&&qpScope==='b'){const g=document.createElement('button');g.type='button';g.className='btn';g.textContent='필사하러 가기';g.onclick=()=>{$('qpk').classList.remove('on');setNmode('q');const t=$('qnote').querySelector('.qt');t&&t.focus()};d.append(document.createElement('br'),g)}
    $('qpl').replaceChildren(d);return;
  }
  $('qpl').replaceChildren(...list.map(q=>{
    const x=document.createElement('button');x.type='button';x.className='qpi';x.textContent=q.t;
    const meta=[qpScope==='a'?q.bt:'',q.p>0?q.p+'p':q.pc>0?q.pc+'%':''].filter(Boolean).join(' · ');
    if(meta){const s=document.createElement('small');s.textContent=meta;x.append(s)}
    x.onclick=()=>qpPick(q);return x;
  }));
}
$('qpq').oninput=qpRender;
$('qpscope').onclick=e=>{const x=e.target.closest('button');if(x){qpScope=x.dataset.s;qpRender()}};
$('qpx').onclick=()=>$('qpk').classList.remove('on');
$('qpk').onclick=e=>{if(e.target===$('qpk'))$('qpk').classList.remove('on')};
function qpPick(q){
  $('qpk').classList.remove('on');
  const one=(q.t||'').replace(/\s*\n+\s*/g,' ').trim();
  const content=[{type:'text',text:one}];
  if(q.p>0||q.pc>0)content.push({type:'text',text:'  '+(q.p>0?'p.'+q.p:q.pc+'%'),marks:[{type:'textStyle',attrs:{fontSize:'13px',color:'#8c8c8c'}}]});
  const n=qpPos!=null?ed.state.doc.nodeAt(qpPos):null;
  if(n&&n.type.name==='blockquote'&&n.textContent===''&&n.childCount===1)ed.chain().focus().insertContentAt(qpPos+2,content).run();
  else ed.chain().focus().insertContent({type:'blockquote',content:[{type:'paragraph',content}]}).run();
  qDirty();say('필사를 가져왔어요');
}

// 읽기 화면: 필사 목록
let rqOpen=true;
function renderQsRead(b){
  const qs=(b.qs||[]).filter(q=>q.t||q.e).slice().sort((x,y)=>(x.p>0?x.p:1e9)-(y.p>0?y.p:1e9)||(x.u||0)-(y.u||0));
  $('rqs').hidden=!qs.length;if(!qs.length)return;
  $('rqcount').textContent=`필사 ${qs.length}`;
  $('rqfold').textContent=rqOpen?'접기 ▴':'펼치기 ▾';$('rqfold').setAttribute('aria-expanded',rqOpen);
  $('rqlist').hidden=!rqOpen;
  $('rqlist').replaceChildren(...qs.map(q=>{
    const w=document.createElement('div');w.className='rq';
    const bt=document.createElement('button');bt.type='button';bt.className='rqt';
    const tg=document.createElement('span');tg.className='rqa';tg.textContent=q.e?'▸':'';
    const tx=document.createElement('span');tx.className='tx';tx.textContent=q.t;
    bt.append(tg,tx);
    if(q.p>0){const pp=document.createElement('span');pp.className='pp';pp.textContent=q.p+'p';bt.append(pp)}
    w.append(bt);
    if(q.e){
      const e=document.createElement('div');e.className='rqe';e.textContent=q.e;e.hidden=true;w.append(e);
      bt.setAttribute('aria-expanded','false');
      bt.onclick=()=>{const o=e.hidden;e.hidden=!o;w.classList.toggle('open',o);bt.setAttribute('aria-expanded',o)};
    }else bt.tabIndex=-1;
    return w;
  }));
}
$('rqfold').onclick=()=>{rqOpen=!rqOpen;const b=byId(openId);if(b)renderQsRead(b)};

if('serviceWorker' in navigator&&/^https?:/.test(location.protocol))addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
