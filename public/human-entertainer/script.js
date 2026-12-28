console.log('Agents: 1. Humans: probably on the phone.');
const $=i=>document.getElementById(i);
// The game changes each time the bar fills up, until the visitor picks one. The device only changes with a click.
const T=JSON.parse($('texts').textContent),DEVICES=["handheld", "phone", "night", "seventies", "office"],GAMES=["breakout", "bugs", "snake", "stack", "fly", "mines", "2048", "pong", "rocks"],
 shot=(d,g)=>`/human-entertainer/img/${DEVICES[d]}-${GAMES[g]}.webp`,time=$('time'),devs=[...$('screen').children];
let dev=0,game=0,auto=!matchMedia('(prefers-reduced-motion:reduce)').matches,over=false,inView=false;
const press=(g,k)=>[...$(g).children].forEach((x,i)=>x.setAttribute('aria-pressed',i==k));
function show(){devs[dev].querySelector('.s').src=shot(dev,game);const d=devs[dev].querySelector('.d');if(!d.getAttribute('src'))d.src=d.dataset.src;if(auto)new Image().src=shot(dev,(game+1)%GAMES.length);press('pick',dev);press('games',game);
 devs.forEach((x,i)=>{x.classList.toggle('on',i==dev);i==dev?x.removeAttribute('aria-hidden'):x.setAttribute('aria-hidden','true')});
 devs[dev].querySelector('.s').alt=T.shot.replace('{game}',$('games').children[game].textContent).replace('{device}',$('pick').children[dev].textContent)}
function clock(){time.classList.toggle('off',!auto);time.classList.toggle('go',auto&&!over&&inView)}
const pickOne=(g,f)=>$(g).onclick=e=>{const b=e.target.closest('button');if(b){f([...$(g).children].indexOf(b));show();clock()}};
pickOne('pick',i=>dev=i);pickOne('games',i=>{game=i;auto=false});
time.firstElementChild.addEventListener('animationend',e=>{if(!auto)return;game=(game+1)%GAMES.length;show();const b=e.target;b.style.animation='none';b.offsetWidth;b.style.animation=''});
$('screen').onpointerenter=e=>{over=e.pointerType=='mouse';clock()};$('screen').onpointerleave=()=>{over=false;clock()};
new IntersectionObserver(e=>{inView=e[0].isIntersecting;clock()},{threshold:.4}).observe($('screen'));
show();clock();
$('copy').onclick=async()=>{const c=$('cmd');let ok=true;try{await navigator.clipboard.writeText(c.textContent)}catch{const s=getSelection();s.selectAllChildren(c);ok=document.execCommand('copy');if(ok)s.removeAllRanges()}
 $('copy').textContent=ok?T.done:T.manual;setTimeout(()=>$('copy').textContent=T.button,1800)};
// The toy: the rod follows the pointer, the joystick swings from it and the hands go after it.
const REST={x:250,y:70},LEN=112,BALL=182,tip={...REST},goal={...REST},j={x:275,y:182,vx:0,vy:0};let hx=0,raf=0,last=0,seen=true;
const svg=$('toy').firstElementChild,calm=matchMedia('(prefers-reduced-motion:reduce)');
function draw(){const bx=690,by=330,dx=tip.x-bx,dy=tip.y-by,l=Math.hypot(dx,dy),nx=-dy/l,ny=dx/l,p=(x,y,t)=>(x+nx*t).toFixed(1)+' '+(y+ny*t).toFixed(1);
 $('rod').innerHTML=`<path d="M${p(bx,by,14)}L${p(tip.x,tip.y,5)}L${p(tip.x,tip.y,-5)}L${p(bx,by,-14)}z" fill="#00805A"/>`;
 $('knot').setAttribute('transform',`translate(${tip.x} ${tip.y})`);
 const d=Math.hypot(j.x-tip.x,j.y-tip.y),slack=Math.max(0,LEN-d)*.9+10;
 $('string').setAttribute('d',`M${tip.x} ${tip.y}Q${(tip.x+j.x)/2+slack} ${(tip.y+j.y)/2} ${j.x} ${j.y}`);
 const a=Math.max(-40,Math.min(40,-(j.x-tip.x)*.28));
 $('joy').setAttribute('transform',`translate(${j.x} ${j.y}) rotate(${a}) translate(0 ${BALL}) scale(1.6)`);
 $('hands').setAttribute('transform',`translate(${hx} ${Math.abs(j.vx)>.6?-14:0})`)}
function step(t){raf=0;const dt=Math.min(32,t-last||16)/16;last=t;
 for(let n=0;n<4;n++){const h=dt/4;tip.x+=(goal.x-tip.x)*.09*h;tip.y+=(goal.y-tip.y)*.09*h;
  j.vy+=.55*h;j.x+=j.vx*h;j.y+=j.vy*h;const dx=j.x-tip.x,dy=j.y-tip.y,d=Math.hypot(dx,dy);
  if(d>LEN){const ux=dx/d,uy=dy/d,v=j.vx*ux+j.vy*uy;j.x=tip.x+ux*LEN;j.y=tip.y+uy*LEN;if(v>0){j.vx-=v*ux;j.vy-=v*uy}}
  j.vx*=1-.014*h;j.vy*=1-.014*h}
 hx+=((j.x-262)*.75-hx)*.06*dt;draw();
 if(seen&&(Math.abs(j.vx)>.02||Math.abs(goal.x-tip.x)>.3||Math.abs(goal.y-tip.y)>.3))go()}
function go(){if(!raf&&!calm.matches&&seen)raf=requestAnimationFrame(step)}
document.querySelector('.hero').addEventListener('pointermove',e=>{const r=svg.getBoundingClientRect(),k=620/r.width;
 goal.x=Math.max(150,Math.min(400,(e.clientX-r.left)*k));goal.y=Math.max(30,Math.min(120,(e.clientY-r.top)*k-110));go()});
document.querySelector('.hero').addEventListener('pointerleave',()=>{Object.assign(goal,REST);go()});
new IntersectionObserver(e=>{seen=e[0].isIntersecting;last=0;go()}).observe($('toy'));
if(calm.matches){j.x=REST.x+8;j.y=REST.y+LEN}else{j.vx=3}
draw();go();
