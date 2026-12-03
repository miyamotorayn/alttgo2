const $=s=>document.querySelector(s);
/* Настройки: spawnMs — как часто появляется новый футболист (мс), maxAlts — сколько максимум одновременно */
const CFG={maxAlts:3,spawnMs:30000,firstSpawn:1,altH:1.75,eyeH:1.5,minDist:2,maxDist:4.5,lifeMs:240000,animSpeed:.25};
/* altH — рост футболиста в метрах; eyeH — высота телефона над полом (режим датчиков); minDist/maxDist — расстояние спавна в метрах; animSpeed — скорость анимации (меньше = спокойнее стоят) */

const BALLS=[{n:'Обычный',c:'#e53935',m:1},{n:'Серебряный',c:'#90a4ae',m:1.5},{n:'Золотой',c:'#fdd835',m:2.2}];
/* Игроки: n — имя, r — редкость, base — базовый шанс поимки, xp — награда, w — вес появления (сумма 100),
   num — номер на спине, s/g — цвета формы (карта/кольцо), tint — цвет формы на модели, model — .glb (замени на своего футболиста) */
const ALTS=[
 {n:'Лионель Месси',r:'Обычный',base:.55,xp:30,w:60,num:10,s:'#75aadb',g:'#ffffff',skin:'#f0c8a0',hair:'#6b4a2b',style:'short',beard:1,shirt:'#75aadb',stripe:'#ffffff',shorts:'#15151f',socks:'#ffffff',boots:'#111'},
 {n:'Килиан Мбаппе',r:'Редкий',base:.35,xp:60,w:30,num:7,s:'#1e3a8a',g:'#ff4f4f',skin:'#8a5a3c',hair:'#0d0d0d',style:'crop',beard:0,shirt:'#1e3a8a',stripe:null,shorts:'#ffffff',socks:'#d32f2f',boots:'#ffd54f'},
 {n:'Криштиану Роналду',r:'Легендарный',base:.18,xp:120,w:10,num:7,s:'#d32f2f',g:'#ffd54f',skin:'#e0b08a',hair:'#1a1208',style:'quiff',beard:0,shirt:'#c62828',stripe:null,shorts:'#1b5e20',socks:'#c62828',boots:'#111'}];
const DODGE=[.35,.5,.65]; /* шанс увернуться в сложном режиме по типам игроков */
let S={lvl:1,xp:0,balls:[999,999,999],caught:[0,0,0],sel:0,hard:0};
try{const j=JSON.parse(localStorage.getItem('footgo'));if(j&&j.balls&&j.caught)S=j}catch(e){}
S.hard=S.hard?1:0;
const save=()=>{try{localStorage.setItem('footgo',JSON.stringify(S))}catch(e){}};
const need=l=>50+(l-1)*25, chance=(t,b)=>Math.min(.95,ALTS[t].base*BALLS[b].m);
// ---------- 3D ----------
const mt=(c,o)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.7},o||{}));
const mk=(g,c,x,y,z,o)=>{const m=new THREE.Mesh(g,mt(c,o));m.position.set(x,y,z);return m};
const SK='#ffe0cf',SP=THREE.SphereGeometry,CY=THREE.CylinderGeometry,BX=THREE.BoxGeometry,TR=THREE.TorusGeometry;
const clock=new THREE.Clock();
const loadAll=()=>Promise.resolve();
function shirtTex(a){const k=document.createElement('canvas');k.width=256;k.height=64;const g=k.getContext('2d');g.fillStyle=a.shirt;g.fillRect(0,0,256,64);
 if(a.stripe){g.fillStyle=a.stripe;for(let i=0;i<256;i+=32)g.fillRect(i,0,16,64)}const t=new THREE.CanvasTexture(k);return t}
function makeAlt(t){const a=ALTS[t],G=new THREE.Group(),B=new THREE.Group();G.add(B);
 const add=(p,g,c,x,y,z,o)=>{const m=mk(g,c,x,y,z,o);p.add(m);return m};
 for(const sx of [-1,1]){ // ноги: бутса, гетра, шорты
  add(G,new BX(.1,.07,.26),a.boots,sx*.09,.035,.04);
  add(G,new CY(.045,.04,.4,12),a.socks,sx*.09,.28,0);
  add(G,new CY(.075,.065,.3,12),a.shorts,sx*.09,.62,0)}
 add(B,new CY(.17,.15,.2,16),a.shorts,0,.86,0).scale.z=.7; // пояс шорт
 const tor=add(B,new CY(.19,.16,.5,20),'#ffffff',0,1.15,0);tor.scale.z=.62;tor.material.map=shirtTex(a);
 add(B,new CY(.045,.05,.08,10),a.skin,0,1.42,0);
 add(B,new SP(.11,20,16),a.skin,0,1.53,0).scale.set(.92,1.08,1);
 for(const sx of [-1,1])add(B,new SP(.014,8,6),'#1b1b1b',sx*.04,1.55,.1);
 add(B,new SP(.12,20,12,0,6.283,0,1.45),a.hair,0,1.56,-.01).scale.set(.95,.95,1.0);
 if(a.style=='quiff'){const q=add(B,new BX(.17,.07,.2),a.hair,0,1.66,.01);q.rotation.x=-.25}
 if(a.beard){const bd=add(B,new SP(.085,14,10,0,6.283,1.3,1.8),a.hair,0,1.5,.045);bd.scale.set(1.15,1,1)}
 const arms=[];for(const sx of [-1,1]){const P=new THREE.Group();P.position.set(sx*.23,1.37,0);B.add(P);
  add(P,new CY(.05,.045,.2,10),a.shirt,0,-.09,0);add(P,new CY(.04,.035,.3,10),a.skin,0,-.33,0);add(P,new SP(.045,10,8),a.skin,0,-.5,0);arms.push(P)}
 const nk=document.createElement('canvas');nk.width=nk.height=128;const ng=nk.getContext('2d');ng.font='bold 96px system-ui';ng.textAlign='center';ng.textBaseline='middle';ng.lineWidth=8;ng.strokeStyle='#000';ng.fillStyle='#fff';ng.strokeText(a.num,64,68);ng.fillText(a.num,64,68);
 const nm=new THREE.Mesh(new THREE.PlaneGeometry(.26,.26),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(nk),transparent:true,side:2}));nm.position.set(0,1.18,-.108);nm.rotation.y=Math.PI;B.add(nm);
 const bl=new THREE.Mesh(new SP(.11,20,14),new THREE.MeshStandardMaterial({map:ballTex('#ffffff'),roughness:.5}));bl.position.set(.28,.11,.22);G.add(bl);
 const k=CFG.altH/1.75;G.scale.setScalar(k);
 const gl=new THREE.Mesh(new THREE.RingGeometry(.35,.43,32),new THREE.MeshBasicMaterial({color:a.g,transparent:true,opacity:.8,side:2}));gl.rotation.x=-Math.PI/2;gl.position.y=.02;G.add(gl);
 let tt=Math.random()*6;const mx=G.userData.mx={fl:0,update(dt){tt+=dt;const w=Math.sin(tt*5)*.18;B.position.y=Math.abs(Math.sin(tt*3.5))*.05;
  if(mx.fl){arms[0].rotation.z=-(1.3+Math.sin(tt*20)*.5);arms[1].rotation.z=1.3+Math.sin(tt*20+1.6)*.5}
  else{arms[0].rotation.z=-(2.7+w);arms[1].rotation.z=2.7-w}bl.rotation.x=tt*2}};
 mx.update(0);return G}
function ballTex(c){const k=document.createElement('canvas');k.width=k.height=256;const g=k.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,256,256);
 g.fillStyle='#161616';const P=(x,y,r)=>{g.beginPath();for(let i=0;i<5;i++){const a=i*1.2566-1.5708;g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}g.fill()};
 for(let y=0;y<4;y++)for(let x=0;x<6;x++)P(x*48+(y%2?24:0)+10,y*70+30,22);
 g.fillStyle=c;g.fillRect(0,118,256,20);const t=new THREE.CanvasTexture(k);return t}
function makeBall(c){const G=new THREE.Group(),r=.2;
 const top=new THREE.Mesh(new SP(r,32,20),new THREE.MeshStandardMaterial({map:ballTex(c),roughness:.45}));G.add(top);G.userData.top=top;G.userData.c=c;return G}
function lights(sc){sc.add(new THREE.AmbientLight(0xffffff,.85));const d=new THREE.DirectionalLight(0xffffff,.9);d.position.set(2,4,5);sc.add(d)}
const r2=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
function snap(o,dist,w,h,cy){r2.setSize(w,h);const sc=new THREE.Scene(),c=new THREE.PerspectiveCamera(35,w/h,.1,50);lights(sc);sc.add(o);c.position.set(0,cy||0,dist);o.rotation.y=-.35;if(o.userData.mx)o.userData.mx.update(.5);r2.render(sc,c);return r2.domElement.toDataURL()}
let altImg=[];const ballImg=BALLS.map(b=>snap(makeBall(b.c),1.2,68,68));
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(60,innerWidth/innerHeight,.05,100),rd=new THREE.WebGLRenderer({alpha:true,antialias:true});
rd.setPixelRatio(Math.min(devicePixelRatio,2));rd.setSize(innerWidth,innerHeight);$('#world').appendChild(rd.domElement);lights(scene);
addEventListener('resize',()=>{cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();rd.setSize(innerWidth,innerHeight)});
const ball=makeBall(BALLS[S.sel].c);scene.add(cam);cam.position.set(0,CFG.eyeH,0);cam.add(ball);rd.xr.enabled=true;rd.xr.setReferenceSpaceType('local-floor');let shk=0;
function at(o,sx,sy,d){cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();const v=new THREE.Vector3(sx/innerWidth*2-1,-sy/innerHeight*2+1,.5).applyMatrix4(cam.projectionMatrixInverse).normalize();o.position.copy(v.multiplyScalar(d/-v.z))}
function placeBall(x,y,s){at(ball,x,y,5);ball.scale.setScalar(s)}
function setBall(){if(ball.userData.c!==BALLS[S.sel].c){ball.userData.top.material.map=ballTex(BALLS[S.sel].c);ball.userData.c=BALLS[S.sel].c}}
// ---------- state ----------
let sp=0,pitch=0,heading=0,sensorH=0,off=0,gotAbs=false,hasSensor=false,px=0,py=0,lat0=null,lon0=null,geo=false;
let alts=[],busy=false,lastSpawn=0,toastT;
const W=()=>innerWidth,H=()=>innerHeight;
function toast(t,ms=1600){const e=$('#toast');e.innerHTML=t;e.style.opacity=1;clearTimeout(toastT);toastT=setTimeout(()=>e.style.opacity=0,ms)}
function fx(t,x,y){const e=document.createElement('div');e.className='fx';e.textContent=t;e.style.left=x+'px';e.style.top=y+'px';document.body.appendChild(e);setTimeout(()=>e.remove(),900)}
const relDg=()=>{const n=performance.now();alts.forEach(a=>{if(a.dg&&!a.dg.ret)a.dg.ret=Math.max(n,a.dg.t0+a.dg.dur)+500})};
function hud(){$('#lv').textContent='⭐ Ур. '+S.lvl;$('#nx').textContent='🎁 награда на ур. '+((Math.floor(S.lvl/5)+1)*5);
 $('#xp').style.width=(S.xp/need(S.lvl)*100)+'%';
 $('#sel').innerHTML=BALLS.map((b,i)=>`<button class="${i==S.sel?'on':''}" data-b="${i}"><img src="${ballImg[i]}" width="34" height="34"><span>${b.n}<small>×${S.balls[i]} · шанс ×${b.m}</small></span></button>`).join('');
 document.querySelectorAll('[data-d]').forEach(b=>b.classList.toggle('on',+b.dataset.d==S.hard));$('#bDif').textContent=S.hard?'🔥':'😎';
 setBall();save()}
function addXp(n){S.xp+=n;while(S.xp>=need(S.lvl)){S.xp-=need(S.lvl);S.lvl++;
 if(S.lvl%5==0){[10,4,2].forEach((v,i)=>S.balls[i]+=v);toast(`🎉 Уровень ${S.lvl}!<br>Награда: 10 обычных, 4 серебряных, 2 золотых`,3000)}else toast('🎉 Уровень '+S.lvl+'!')}hud()}
function restBall(){shk=0;ball.rotation.set(0,0,0);placeBall(W()/2,H()-143,1)}

// ---------- spawn ----------
function spawn(){const r=Math.random()*100;let t=0,acc=0;for(let i=0;i<3;i++){acc+=ALTS[i].w;if(r<acc){t=i;break}}
 const ang=Math.random()*6.283,d=CFG.minDist+Math.random()*(CFG.maxDist-CFG.minDist),x=px+Math.sin(ang)*d,y=py+Math.cos(ang)*d;
 const el=makeAlt(t);scene.add(el);el.position.set(x,0,-y);const face=Math.atan2(cam.position.x-x,cam.position.z+y);el.rotation.y=face;
 alts.push({t,x,y,el,face,born:performance.now(),ph:Math.random()*6,busy:false,vis:false,sx:0,sy:0,w:0,h:0})}
function rem(a){scene.remove(a.el);alts=alts.filter(o=>o!==a)}
const wrap=a=>((a+540)%360)-180;
const _v=new THREE.Vector3(),_w=new THREE.Vector3(),_q=new THREE.Quaternion(),qE=new THREE.Euler(),q1=new THREE.Quaternion(-Math.SQRT1_2,0,0,Math.SQRT1_2),q0=new THREE.Quaternion(),zee=new THREE.Vector3(0,0,1);
let dev=null,firstQ=true;
function camPose(){if(rd.xr.isPresenting)return;const r=Math.PI/180;
 if(dev){qE.set(dev.b*r,dev.a*r,-dev.g*r,'YXZ');_q.setFromEuler(qE).multiply(q1).multiply(q0.setFromAxisAngle(zee,-(screen.orientation?screen.orientation.angle:0)*r));
  if(firstQ){cam.quaternion.copy(_q);firstQ=false}else cam.quaternion.slerp(_q,.4)}else cam.rotation.set(0,off*r,0)}
function frame(now){
 camPose();cam.updateMatrixWorld(true);
 if(rd.xr.isPresenting){px=cam.position.x;py=-cam.position.z}
 cam.getWorldDirection(_v);const hd=Math.atan2(_v.x,-_v.z)*180/Math.PI,Wd=innerWidth,Ht=innerHeight;
 if(now-lastSpawn>CFG.spawnMs&&alts.length<CFG.maxAlts){spawn();lastSpawn=now}
 const dt=Math.min(clock.getDelta(),.1);let best=null,bd=1e9;
 for(const a of [...alts]){
  if(now-a.born>CFG.lifeMs){rem(a);continue}
  if(a.el.userData.mx)a.el.userData.mx.update(dt);
  if(a.busy)continue;
  let ox=0,oy=0,lean=0,fl=0;
  if(a.dg){const g=a.dg,p=Math.max(0,Math.min(1,(now-g.t0)/g.dur)),e=1-Math.pow(1-p,3);let rf=1;
   if(g.ret){const q=Math.max(0,Math.min(1,(now-g.ret)/600));rf=1-q*q*(3-2*q);if(q>=1)a.dg=null}
   ox=g.dir*g.amp*e*rf;oy=Math.sin(p*Math.PI)*(g.fail?.2:.45);lean=-g.dir*(g.fail?.18:.3)*e*rf;fl=(p>0&&rf>.4)?1:0}
  {const vx=a.x-cam.position.x,vz=-a.y-cam.position.z,L=Math.hypot(vx,vz)||1;a.el.position.set(a.x+(-vz/L)*ox,oy,-a.y+(vx/L)*ox);a.el.rotation.z=lean;if(a.el.userData.mx)a.el.userData.mx.fl=fl}
  a.el.visible=true;a.el.rotation.y=a.face+Math.sin(now/900+a.ph)*.2;
  const gx=a.el.position.x,gz=a.el.position.z;
  const front=_w.set(gx,CFG.altH/2,gz).applyMatrix4(cam.matrixWorldInverse).z<-.3;
  const p=n=>{_v.set(gx,n,gz).project(cam);return [(_v.x+1)/2*Wd,(1-_v.y)/2*Ht]};
  const top=p(CFG.altH),bot=p(0);
  a.sx=(top[0]+bot[0])/2;a.sy=(top[1]+bot[1])/2;a.h=Math.abs(bot[1]-top[1]);a.w=a.h*.45;
  a.vis=front&&a.sx>-a.w&&a.sx<Wd+a.w&&a.sy>-a.h&&a.sy<Ht+a.h;
  if(a.vis){const d=Math.hypot(a.sx-Wd/2,a.sy-Ht/2);if(d<bd){bd=d;best=a}}}
 if(shk)ball.rotation.z=Math.sin(now/80)*.5;rd.render(scene,cam);
 const c=$('#chip');if(best&&!busy){c.style.display='block';c.innerHTML=`${ALTS[best.t].n} · ${ALTS[best.t].r} · шанс <b>${Math.round(chance(best.t,S.sel)*100)}%</b>${S.hard?' · уворот '+Math.round(DODGE[best.t]*100)+'%':''}`}else c.style.display='none';
 if($('#mMap').classList.contains('on'))drawMap(hd)}

// ---------- throw ----------
let ptr=null;
addEventListener('pointerdown',e=>{if(e.target.closest('button,.modal'))return;ptr={x:e.clientX,y:e.clientY,t:performance.now(),throw:e.clientY>H()*.6,lx:e.clientX}});
addEventListener('pointermove',e=>{if(!ptr||ptr.throw||hasSensor)return;off-=(e.clientX-ptr.lx)*.15;ptr.lx=e.clientX});
addEventListener('pointerup',e=>{if(!ptr)return;const p=ptr;ptr=null;if(!p.throw)return;
 const dx=e.clientX-p.x,dy=e.clientY-p.y;if(dy<-50&&!busy)doThrow(dx,dy,performance.now()-p.t)});
function doThrow(dx,dy,dt){
 const b=S.sel;if(S.balls[b]<=0){toast('Нет мячов этого типа!');return}
 busy=true;S.balls[b]--;hud();
 const sp=Math.min(1.6,Math.max(.6,-dy/dt*1.2));
 const sx=W()/2,sy=H()-143,ex=Math.max(20,Math.min(W()-20,sx+dx*1.4)),ey=Math.max(H()*.12,sy+dy*2.2*sp);
 const t0=performance.now(),D=650;
 const near=(a,k)=>a.vis&&!a.busy&&Math.abs(ex-a.sx)<a.w*.6+12+(k||0)*a.h*.35&&Math.abs(ey-a.sy)<a.h*.55+12+(k||0)*a.h*.35;
 let tg=null;
 if(S.hard){tg=alts.find(a=>near(a));
  if(tg&&!tg.dg){const ok=Math.random()<DODGE[tg.t];let dir=ex>=tg.sx?-1:1;const pxs=.55/CFG.altH*tg.h;if(tg.sx+dir*pxs<60||tg.sx+dir*pxs>W()-60)dir=-dir;
   tg.dg={t0:t0+260,dur:380,dir,amp:ok?.55:.12,fail:!ok,ret:0};fx('❗',tg.sx,tg.sy-tg.h*.6)}}
 (function fly(n){const t=Math.min(1,(n-t0)/D);const x=sx+(ex-sx)*t,y=sy+(ey-sy)*t-90*4*t*(1-t),s=1-.45*t;
  placeBall(x,y,s);ball.rotation.x-=.25;
  if(t<1)return requestAnimationFrame(fly);
  const hit=alts.find(a=>near(a,a.dg&&a.dg.fail?1:0)&&!(a.dg&&!a.dg.fail));
  if(!hit){if(tg&&tg.dg&&!tg.dg.fail){toast('Увернулся! 💨');fx('💨',tg.sx,tg.sy)}else toast('Мимо! 😅');relDg();setTimeout(()=>{restBall();busy=false},700);return}
  catchSeq(hit,b,ex,ey)})(t0)}
function catchSeq(a,b,x,y){
 a.busy=true;a.el.visible=false;
 placeBall(a.sx,a.sy,1.1);ball.rotation.set(0,0,0);shk=1;
 setTimeout(()=>{shk=0;ball.rotation.set(0,0,0);relDg();
  if(Math.random()<chance(a.t,b)){S.caught[a.t]++;rem(a);const xp=Math.round(ALTS[a.t].xp*(S.hard?1.5:1));toast(`✨ Пойман: ${ALTS[a.t].n}!<br>+${xp} XP${S.hard?' (сложный ×1.5)':''}`,2200);addXp(xp)}
  else if(Math.random()<.3){rem(a);toast('💨 Футболист убежал!')}
  else{a.busy=false;toast('Вырвался! Попробуй ещё')}
  setTimeout(()=>{restBall();busy=false},800)},1900)}

// ---------- panels ----------
document.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;
 if(t.dataset.b!=null){S.sel=+t.dataset.b;hud()}
 if(t.dataset.d!=null){S.hard=+t.dataset.d;hud()}
 if(t.dataset.x!=null)t.closest('.modal').classList.remove('on')});
$('#bInv').onclick=()=>{$('#invB').innerHTML=BALLS.map((b,i)=>`<div class="row"><img src="${ballImg[i]}" width="40" height="40"><div><b>${b.n} мяч</b><br><small>×${S.balls[i]} шт. · множитель шанса ×${b.m}</small></div></div>`).join('');
 $('#invA').innerHTML=ALTS.map((a,i)=>`<div class="card ${S.caught[i]?'':'no'}"><img src="${altImg[i]}"><br><b>${a.n}</b><br>${a.r} · ×${S.caught[i]}<br>шанс ${Math.round(a.base*100)}%</div>`).join('');
 $('#mInv').classList.add('on')};
$('#bDif').onclick=()=>{S.hard^=1;hud();toast(S.hard?'🔥 Сложный режим: футболисты уворачиваются!<br>XP ×1.5':'😎 Лёгкий режим: стоят на месте')};
$('#bMap').onclick=()=>$('#mMap').classList.add('on');
function drawMap(hd){const c=$('#map'),g=c.getContext('2d'),R=CFG.maxDist+2,k=170/R;g.clearRect(0,0,340,340);
 g.fillStyle='#14102a';g.fillRect(0,0,340,340);g.strokeStyle='#8a3ffc55';g.lineWidth=1;
 for(let r=2;r<=R;r+=2){g.beginPath();g.arc(170,170,r*k,0,6.283);g.stroke()}
 g.beginPath();for(let i=-170;i<=170;i+=34){g.moveTo(170+i,0);g.lineTo(170+i,340);g.moveTo(0,170+i);g.lineTo(340,170+i)}g.strokeStyle='#ffffff10';g.stroke();
 g.save();g.translate(170,170);g.rotate(hd*Math.PI/180);g.fillStyle='#00e5ff22';g.beginPath();g.moveTo(0,0);g.arc(0,0,170,-Math.PI/2-.7,-Math.PI/2+.7);g.fill();g.restore();
 g.fillStyle='#fff';g.font='bold 11px system-ui';g.fillText('С',165,14);
 for(const a of alts){const X=170+(a.x-px)*k,Y=170-(a.y-py)*k;g.beginPath();g.arc(X,Y,9,0,6.283);g.fillStyle=ALTS[a.t].s;g.fill();g.strokeStyle=ALTS[a.t].g;g.lineWidth=2.5;g.stroke();g.fillStyle='#000';g.font='bold 10px system-ui';g.fillText(a.t+1,X-3,Y+4)}
 g.fillStyle='#fff';g.beginPath();g.arc(170,170,7,0,6.283);g.fill();g.fillStyle='#ff4fa3';g.beginPath();g.arc(170,170,4,0,6.283);g.fill();
 $('#mapInfo').innerHTML=`📍 ${rd.xr.isPresenting?'AR-трекинг комнаты (ARCore)':'режим датчиков: перемещение не отслеживается'} · рядом футболистов: ${alts.length}<br><small>Цифра = тип (1 Месси, 2 Мбаппе, 3 Роналду). Кольца каждые 2 м, верх карты — куда смотришь.</small>`}

// ---------- start ----------
function orient(e){if(e.alpha==null)return;dev={a:e.alpha,b:e.beta,g:e.gamma};hasSensor=true}
lg('game.js выполняется, грузим модель…');
const readyP=loadAll().then(()=>{altImg=[0,1,2].map(i=>snap(makeAlt(i),3.1,160,250,.85));lg('превью готовы')});
readyP.catch(e=>showErr('Не загрузились 3D-модели: '+(e&&e.message||e)+'\nПроверь, что папки assets/ и libs/ загружены в репозиторий, и обнови страницу (Ctrl+F5).'));
$('#go').onclick=async()=>{const b=$('#go');b.disabled=true;lg('кнопка нажата');
 try{if(window.DeviceOrientationEvent&&DeviceOrientationEvent.requestPermission)DeviceOrientationEvent.requestPermission().catch(()=>{})}catch(e){}
 addEventListener('deviceorientation',orient,true);
 const noCam=()=>lg('камера недоступна')||setTimeout(()=>toast('Камера недоступна — игра без видео'),300);
 try{navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false}).then(s=>{lg('камера ок');const v=$('#cam');v.srcObject=s;v.play().catch(()=>{})}).catch(noCam)}catch(e){noCam()}
 try{navigator.geolocation.watchPosition(p=>{geo=true},()=>{},{enableHighAccuracy:true})}catch(e){}
 b.textContent='⏳ Загрузка моделей…';
 try{await readyP}catch(e){b.disabled=false;b.textContent='▶ Начать';return}
 lg('старт игры');try{begin()}catch(e){showErr('Ошибка старта: '+e.message+'\n'+(e.stack||'').split('\n').slice(0,3).join('\n'));b.disabled=false;b.textContent='▶ Начать'}};
lg('кнопка готова');
hud();

function begin(){$('#start').remove();hud();restBall();addEventListener('resize',restBall);
 for(let i=0;i<CFG.firstSpawn;i++)spawn();lastSpawn=performance.now();rd.setAnimationLoop(frame);
 setInterval(()=>{if(S.balls[0]+S.balls[1]+S.balls[2]<5){S.balls[0]++;hud()}},45000)}
if(navigator.xr)navigator.xr.isSessionSupported('immersive-ar').then(ok=>{if(ok)$('#goxr').hidden=false}).catch(()=>{});
$('#goxr').onclick=async()=>{ try{const s=await navigator.xr.requestSession('immersive-ar',{requiredFeatures:['local-floor'],optionalFeatures:['dom-overlay'],domOverlay:{root:document.body}});
  await rd.xr.setSession(s);$('#cam').style.display='none';s.addEventListener('end',()=>location.reload());begin()}
 catch(e){console.error(e);toast('AR-режим недоступен на этом устройстве')}};
