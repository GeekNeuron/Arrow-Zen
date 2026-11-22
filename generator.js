// Arrow Zen: level generator, line of sight and solvability. Derived from robmat/arrows_game (GPL-3.0).
const K={LIVES:3,FLASH_MS:3000,PULSE:250,PULSE_MIN:.2,REM:{High:300,Medium:600,Low:900},FRAME:16,ENTRY:450,STAGGER:50,MAXSTAG:1500,
MINS:.2,MAXS:6,DEFS:.94,TOL:1.3,TAPOFF:.1,STRAIGHT:.9,STROKE:.19,CORNER:.3,ARROW:.23,TIP:.15,MIN_CELL:10,ARROWSTROKE:.3,MOVE:1.2,TAIL1:.2,GUIDE_A:.4,GUIDE_MS:500,NODECAP:500,FIRST:100,MAXFILL:35,COLOR_T:128,SHAPE_MIN:8,SHAPE_ALWAYS:60,SHAPE_BASE:.5,GEN_UNLOCK:20,GEN_MIN:20,GEN_MAX:100,FILL_MS:8000};
let rnd=Math.random;
function setSeed(s){if(s==null){rnd=Math.random;return}let a=s>>>0;rnd=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const DIRS=[{dx:0,dy:-1,a:270},{dx:0,dy:1,a:90},{dx:-1,dy:0,a:180},{dx:1,dy:0,a:0}];
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=rnd()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
// ---- difficulty tiers: every level belongs to a sliding window of TWO adjacent tiers, picked pseudo-randomly (but always the same for a given level)
const DIFF_WIN=[1,16,36,61,91,131,181,251];
const TIER_CFG=[{s:[6,9],n:[4,9],lives:3},{s:[8,12],n:[10,20],lives:3},{s:[12,16],n:[20,40],lives:2},{s:[16,22],n:[40,75],lives:2},{s:[22,28],n:[75,120],lives:1},{s:[26,34],n:[120,180],lives:1},{s:[32,38],n:[170,235],lives:1},{s:[36,40],n:[290,440],lives:1}]; // s = board size range, n = target arrow count range
function h01(n,salt=0){let a=(Math.imul(n+1,2654435761)^Math.imul(salt+7,40503))>>>0;a=Math.imul(a^(a>>>15),2246822519)>>>0;a=Math.imul(a^(a>>>13),3266489917)>>>0;return((a^(a>>>16))>>>0)/4294967296}
function levelTier(n){n=Math.max(1,n|0);let k=0;while(k<DIFF_WIN.length-1&&n>=DIFF_WIN[k+1])k++;if(k>=DIFF_WIN.length-1)return DIFF_WIN.length-1;if(n===1)return 0;
 const prog=(n-DIFF_WIN[k])/(DIFF_WIN[k+1]-DIFF_WIN[k]);return h01(n)<.25+.55*prog?k+1:k}
function levelConfig(n,fw,fh){const t=levelTier(n),c=TIER_CFG[t],last=t>=DIFF_WIN.length-1,cl=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
 const a=DIFF_WIN[Math.max(0,t-1)],b=DIFF_WIN[Math.min(DIFF_WIN.length-1,t+1)],f=last?cl((n-DIFF_WIN[t])/1000,0,1):cl((n-a)/(b-a),0,1);
 const sz=cl(Math.round(c.s[0]+(c.s[1]-c.s[0])*f+(h01(n,3)-.5)*2),c.s[0],c.s[1]),dh=h01(n,5)<.35?-1:h01(n,5)>.7?1:0,w=fw||Math.min(40,sz),h=fh||Math.min(40,cl(sz+dh,c.s[0]-1,c.s[1]));
 const target=(c.n[0]+(c.n[1]-c.n[0])*f)*(.88+.24*h01(n,6));
 return{w,h,maxLen:cl(Math.round((1.04-.0125*Math.max(0,(w+h)/2-22))*w*h/target),3,60),lives:c.lives,tier:t}}
// ===== Tidy generator =====
// 1) tile the board with neat, mostly straight paths (every playable cell is used)
// 2) choose which end of every path is the head (always in line with the body) so that paths block each other:
//    few free exits, few simultaneous choices, many rounds. Every result is verified solvable.
// Deterministic: only the seeded rnd() and + - * / are used, so a seed gives the same board on every device.
function dexp(x){if(x<-30)return 0;let k=0;while(x<-.5){x/=2;k++}let t=1+x*(1+x/2*(1+x/3*(1+x/4*(1+x/5*(1+x/6)))));while(k--)t*=t;return t}
function tidyTile(w,h,walls,o){
  const N=w*h,own=new Int16Array(N),paths=[];let nid=0,remaining=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(walls&&walls[x][y])own[y*w+x]=-1;else remaining++}
  const inside=(x,y)=>x>=0&&y>=0&&x<w&&y<h,idx=(x,y)=>y*w+x;
  const edeg=(x,y)=>{let c=0;for(const d of DIRS){const nx=x+d.dx,ny=y+d.dy;if(inside(nx,ny)&&!own[idx(nx,ny)])c++}return c};
  const pick=a=>a[rnd()*a.length|0];
  while(remaining>0){
    let bd=9;const cells=[];
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(own[idx(x,y)])continue;const d=edeg(x,y);if(d===0)continue;cells.push([x,y,d]);if(d<bd)bd=d}
    const best=cells.filter(c=>c[2]<=bd+o.slack);
    if(!best.length){for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(!own[idx(x,y)]){paths.push([[x,y]]);own[idx(x,y)]=++nid;remaining--}break}
    const st=pick(best),L=o.minLen+(rnd()*(o.maxLen-o.minLen+1)|0),path=[[st[0],st[1]]];own[idx(st[0],st[1])]=++nid;remaining--;let prev=null;
    while(path.length<L){const t=path[path.length-1];
      const opts=DIRS.filter(d=>{const x=t[0]+d.dx,y=t[1]+d.dy;return inside(x,y)&&!own[idx(x,y)]});if(!opts.length)break;
      let d;if(prev&&opts.includes(prev)&&rnd()<o.straight)d=prev;else{
        const sc=opts.map(q=>({q,s:edeg(t[0]+q.dx,t[1]+q.dy)+rnd()*o.noise})).sort((a,b)=>a.s-b.s);d=sc[0].q}
      const nx=t[0]+d.dx,ny=t[1]+d.dy;path.push([nx,ny]);own[idx(nx,ny)]=nid;remaining--;prev=d}
    paths.push(path)}
  // a leftover single cell joins a neighbouring path (extend its end, or cut the neighbour in two); otherwise it stays a 1-cell arrow
  const byId=new Map();paths.forEach((p,i)=>byId.set(i+1,p));
  const ownerOf=(x,y)=>{const v=own[idx(x,y)];return v>0?byId.get(v):null};
  const shuf=()=>{const a=DIRS.slice();for(let i=3;i>0;i--){const j=rnd()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
  for(const p of paths.slice()){if(p.length!==1)continue;const c=p[0];let done=false;
    for(const d of shuf()){const nx=c[0]+d.dx,ny=c[1]+d.dy;if(!inside(nx,ny))continue;const q=ownerOf(nx,ny);if(!q||q===p||q.length<2)continue;
      const k=q.findIndex(t=>t[0]===nx&&t[1]===ny);
      if(k===0){q.unshift(c);own[idx(c[0],c[1])]=own[idx(nx,ny)];done=true;break}
      if(k===q.length-1){q.push(c);own[idx(c[0],c[1])]=own[idx(nx,ny)];done=true;break}
      const tail=q.slice(k+1);if(k>=1&&tail.length>=2){const keepId=own[idx(nx,ny)];q.length=k+1;q.push(c);own[idx(c[0],c[1])]=keepId;
        const nid2=++nid;byId.set(nid2,tail);tail.forEach(t=>own[idx(t[0],t[1])]=nid2);paths.push(tail);done=true;break}}
    if(done)p.length=0}
  return paths.filter(p=>p.length>0)}
// cut paths that could never get a head (both ends aim into their own body) and paths that could leave through BOTH ends
function tidyRepair(w,h,paths,chord){
  for(let round=0;round<6;round++){
    const owner=new Int16Array(w*h).fill(-1);paths.forEach((p,i)=>p.forEach(c=>owner[c[1]*w+c[0]]=i));
    const out=[];let changed=false;
    paths.forEach((p,i)=>{if(p.length<2){out.push(p);return}let ok=0,clean=0;
      for(const e of[0,1]){const head=e===0?p[0]:p[p.length-1],nb=e===0?p[1]:p[p.length-2],dx=head[0]-nb[0],dy=head[1]-nb[1];let x=head[0]+dx,y=head[1]+dy,self=false,hit=false;
        while(x>=0&&y>=0&&x<w&&y<h){const ow=owner[y*w+x];if(ow===i)self=true;if(ow>=0)hit=true;x+=dx;y+=dy}if(!self)ok++;if(!hit)clean++}
      if((ok===0||(clean===2&&chord))&&p.length>=4){const m=Math.max(2,Math.min(p.length-2,(p.length>>1)+((rnd()*3|0)-1)));out.push(p.slice(0,m),p.slice(m));changed=true}else out.push(p)});
    paths=out;if(!changed)break}
  return paths}
function tidyOrient(w,h,paths,o){
  const n=paths.length,owner=new Int16Array(w*h).fill(-1);paths.forEach((p,i)=>p.forEach(c=>owner[c[1]*w+c[0]]=i));
  const mk=(i,head,dx,dy,e)=>{let x=head[0]+dx,y=head[1]+dy,self=false,len=0;const cr=new Set();
    while(x>=0&&y>=0&&x<w&&y<h){const ow=owner[y*w+x];if(ow===i)self=true;else if(ow>=0)cr.add(ow);len++;x+=dx;y+=dy}
    return{i,e,dx,dy,len,cr:[...cr],ok:!self,dir:DIRS.find(d=>d.dx===dx&&d.dy===dy)}};
  const opts=paths.map((p,i)=>p.length===1?DIRS.map((d,k)=>mk(i,p[0],d.dx,d.dy,k)):[0,1].map(e=>{const head=e===0?p[0]:p[p.length-1],nb=e===0?p[1]:p[p.length-2];return mk(i,head,head[0]-nb[0],head[1]-nb[1],e)}));
  // cheap feasibility test first: can every path leave if each may use whichever end suits it? Paths that never can are cut by the caller.
  {const rem0=new Uint8Array(n);let cnt0=0,prog=true;
   while(prog){prog=false;for(let i=0;i<n;i++){if(rem0[i])continue;const L=opts[i];let can=false;
     for(let k=0;k<L.length&&!can;k++){const op=L[k];if(!op.ok)continue;const cr=op.cr;let all=true;for(let j=0;j<cr.length;j++)if(!rem0[cr[j]]){all=false;break}if(all)can=true}
     if(can){rem0[i]=1;cnt0++;prog=true}}}
   if(cnt0<n){const st=[];for(let i=0;i<n;i++)if(!rem0[i])st.push(i);return{stuck:st}}}
  const pref=op=>(op.ok?0:-99)+Math.min(op.cr.length,o.crossCap)*o.wCross+Math.min(op.len,9)*o.wRay+rnd()*o.noise-(op.cr.length===0?o.zeroPenalty:0);
  const pick=new Array(n);
  for(let i=0;i<n;i++){let bi=-1,bs=-1e9;opts[i].forEach((op,k)=>{if(!op.ok)return;const s=pref(op);if(s>bs){bs=s;bi=k}});if(bi<0)return{stuck:[i]};pick[i]=bi}
  // peel in rounds (Kahn): which snakes can leave first, second, ...
  const E=opts.reduce((a,q)=>a+Math.max(...q.map(x=>x.cr.length)),0)+n,head=new Int32Array(n),nxt=new Int32Array(E+n*4),to=new Int32Array(E+n*4),pend=new Int32Array(n),removed=new Uint8Array(n),queue=new Int32Array(n);
  let work=0;
  const evalPick=pk=>{head.fill(-1);removed.fill(0);let ec=0;
    for(let i=0;i<n;i++){const cr=opts[i][pk[i]].cr,L=cr.length;pend[i]=L;for(let k=0;k<L;k++){const c=cr[k];to[ec]=i;nxt[ec]=head[c];head[c]=ec++}}
    let qh=0,qt=0;for(let i=0;i<n;i++)if(!pend[i])queue[qt++]=i;
    const first=qt;let waves=0,maxW=0;
    while(qh<qt){waves++;const end=qt;if(end-qh>maxW)maxW=end-qh;
      for(;qh<end;qh++){const i=queue[qh];removed[i]=1;for(let e=head[i];e>=0;e=nxt[e]){const j=to[e];if(--pend[j]===0)queue[qt++]=j}}}
    work+=n+ec;const stuck=n-qt;
    return{stuck,first,cost:stuck*o.wStuck+(first||3)*o.wFree+Math.max(0,maxW-o.maxChoice)*o.wChoice-waves*o.wDepth}};
  const altOf=(i,cur)=>{const L=opts[i];if(L.length===2)return L[1-cur].ok?1-cur:-1;const c=[];for(let k=0;k<L.length;k++)if(k!==cur&&L[k].ok)c.push(k);return c.length?c[rnd()*c.length|0]:-1};
  const flips=Math.max(o.flips,n*4);let last=null,ev=null;
  for(let it=0;it<flips;it++){ev=evalPick(pick);if(!ev.stuck)break;
    const stuckL=[];for(let i=0;i<n;i++)if(!removed[i])stuckL.push(i);last=stuckL;
    const good=stuckL.filter(i=>opts[i].some((q,k)=>k!==pick[i]&&q.ok&&q.cr.every(c=>removed[c])));
    const pool=good.length?good:stuckL.filter(i=>altOf(i,pick[i])>=0);if(!pool.length)return{stuck:stuckL};
    const u=pool[rnd()*pool.length|0];
    if(good.length){const ks=[];opts[u].forEach((q,k)=>{if(k!==pick[u]&&q.ok&&q.cr.every(c=>removed[c]))ks.push(k)});pick[u]=ks[rnd()*ks.length|0]}else pick[u]=altOf(u,pick[u])}
  if(ev.stuck)return{stuck:last||[]};
  // anneal: fewer free exits, fewer simultaneous choices, more rounds (work-limited so the result never depends on device speed)
  let cur=ev,bestPk=pick.slice(),bestCost=cur.cost;const budget=Math.min(o.climb||n*25,4500);
  for(let k=0;k<budget&&work<o.workMax;k++){const T=2.5*(1-k/budget)+.05,i=rnd()*n|0,a=altOf(i,pick[i]);if(a<0)continue;const old=pick[i];pick[i]=a;
    const nx=evalPick(pick),dc=nx.cost-cur.cost;
    if(dc<=0||rnd()<dexp(-dc/T)){cur=nx;if(!nx.stuck&&nx.cost<bestCost){bestCost=nx.cost;bestPk=pick.slice()}}else pick[i]=old}
  const snakes=paths.map((p,i)=>{const op=opts[i][bestPk[i]],body=p.length===1?[{x:p[0][0],y:p[0][1]}]:(op.e===0?p.map(c=>({x:c[0],y:c[1]})):p.slice().reverse().map(c=>({x:c[0],y:c[1]})));return{id:i+1,body,dir:op.dir}});
  return{snakes,cost:bestCost}}
function tidyKnobs(t){return{zeroPenalty:t<=1?40:t===2?50:60,wCross:t<=1?3:t===2?3.3:3.5,crossCap:t<=1?4:t===2?5:6,maxChoice:t<=3?(t<=1?3:2):(t>=6?3:2)}}
function generateTidy(w,h,maxLen,walls,progress,tier){
  const kn=tidyKnobs(tier==null?3:tier);let cells=0;for(let x=0;x<w;x++)for(let y=0;y<h;y++)if(!(walls&&walls[x][y]))cells++;
  if(cells<2)return null;
  const o=Object.assign({minLen:Math.max(2,Math.round(maxLen*.6)),maxLen:Math.max(3,maxLen),straight:.82,slack:1,noise:1.4,wRay:.45,flips:80,wFree:10,wChoice:3,wDepth:.3,wStuck:6,cutChords:true,workMax:2.5e7},kn);
  const orientNoise=o.noise;const tilings=cells<=500?4:cells<=1100?2:1,tries=cells<=500?3:cells<=1100?2:1;
  let best=null;
  for(let t=0;t<tilings||(!best&&t<tilings*6);t++){
    let paths=tidyTile(w,h,walls,o);if(paths.length<2)continue;paths=tidyRepair(w,h,paths,o.cutChords);
    for(let k=0;k<tries;k++){let L=null,P=paths;
      for(let fix=0;fix<12&&!L;fix++){const r=tidyOrient(w,h,P,Object.assign({},o,{noise:2}));
        if(r&&r.snakes){L=r;break}if(!r||!r.stuck||!r.stuck.length)break;
        const ss=new Set(r.stuck),P2=[];let cut=0;P.forEach((q,i)=>{if(ss.has(i)&&q.length>=4){const m=q.length>>1;P2.push(q.slice(0,m),q.slice(m));cut++}else P2.push(q)});if(!cut)break;P=P2}
      if(L&&(!best||L.cost<best.cost))best=L}
    if(progress)progress(Math.min(.95,(t+1)/tilings))}
  if(!best)return null;
  const lvl={w,h,snakes:best.snakes,walls:walls||null};
  return isResolvable(lvl)?lvl:null}

// New levels: neat full boards with interlocked snakes. If the tidy generator cannot finish, fall back to the classic one.
function generate(w,h,maxLen,walls,fill,onProg,tier){
  let l=null;try{l=generateTidy(w,h,maxLen,walls,onProg,tier)}catch(e){l=null}
  return l||generateClassic(w,h,maxLen,walls,false,onProg)}
function generateClassic(w,h,maxLen,walls,fill,onProg){
 const given=walls||null;walls=walls||Array.from({length:w},()=>new Array(h).fill(false));
 const occ=Array.from({length:w},()=>new Array(h).fill(false)),snakes=[],front=new Map();let ids=0,filled=0,valid=0;
 walls.forEach(c=>c.forEach(v=>{if(!v)valid++}));
 const inside=(x,y)=>x>=0&&y>=0&&x<w&&y<h, free=(x,y)=>inside(x,y)&&!occ[x][y]&&!walls[x][y];
 const clear=(x,y,d)=>{let cx=x+d.dx,cy=y+d.dy;while(inside(cx,cy)){if(occ[cx][cy])return false;cx+=d.dx;cy+=d.dy}return true};
 const nextTo=(x,y,body)=>{for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){if(!dx&&!dy)continue;const nx=x+dx,ny=y+dy;
  if(inside(nx,ny)&&occ[nx][ny])return true;
  for(let i=0;i<body.length-1;i++)if(body[i].x===nx&&body[i].y===ny)return true}return false};
 function build(head,dir,useCrit){
  const forb=new Set();let cx=head.x+dir.dx,cy=head.y+dir.dy;while(inside(cx,cy)){forb.add(cx+','+cy);cx+=dir.dx;cy+=dir.dy}
  const body=[head],bset=new Set([head.x+','+head.y]);let nodes=0;
  const can=(x,y)=>inside(x,y)&&!forb.has(x+','+y)&&!bset.has(x+','+y)&&!walls[x][y]&&!occ[x][y]&&(!useCrit||nextTo(x,y,body));
  function rec(prev){
   if(body.length>=maxLen||++nodes>K.NODECAP)return body.slice();
   const t=body[body.length-1],poss=shuffle(DIRS.slice()).filter(d=>can(t.x+d.dx,t.y+d.dy));
   if(!poss.length)return body.slice();
   const ord=prev&&poss.includes(prev)&&rnd()<K.STRAIGHT?[prev,...poss.filter(d=>d!==prev)]:poss;
   let best=body.slice();
   for(const d of ord){const p={x:t.x+d.dx,y:t.y+d.dy},k=p.x+','+p.y;body.push(p);bset.add(k);
    const c=rec(d);body.pop();bset.delete(k);if(c.length>=maxLen)return c;if(c.length>best.length)best=c}
   return best}
  return{id:++ids,body:rec(null),dir}}
 const prog=()=>onProg&&onProg(valid?Math.min(1,filled/valid):1);
 function add(s,noFront){snakes.push(s);filled+=s.body.length;s.body.forEach(p=>{occ[p.x][p.y]=true;DIRS.forEach((_,i)=>front.delete(p.x+','+p.y+','+i))});
  if(!noFront)s.body.forEach(seg=>DIRS.forEach(d=>{const nx=seg.x+d.dx,ny=seg.y+d.dy;if(free(nx,ny))DIRS.forEach((hd,i)=>{if(clear(nx,ny,hd))front.set(nx+','+ny+','+i,{x:nx,y:ny,dir:hd})})}));prog()}
 function next(){let best=null;
  for(const c of shuffle([...front.values()])){if(!free(c.x,c.y)||!clear(c.x,c.y,c.dir))continue;
   const s=build({x:c.x,y:c.y},c.dir,true);if(s.body.length>=maxLen)return s;if(!best||s.body.length>best.body.length)best=s}
  return best}
 function buildLast(deadline){
  let best=null;
  for(let x=0;x<w;x++)for(let y=0;y<h;y++){if(occ[x][y]||walls[x][y]||!nextTo(x,y,[]))continue;
   for(const d of DIRS){if(Date.now()>deadline)return best;
    const s=build({x,y},d,true);if(!isResolvable({w,h,snakes:snakes.concat(s)}))continue;
    if(s.body.length>=maxLen)return s;if(!best||s.body.length>best.body.length)best=s}}
  return best}
 let hd,att=0;do{if(att++>K.FIRST)return{w,h,snakes,walls:given};hd={x:rnd()*w|0,y:rnd()*h|0}}while(walls[hd.x][hd.y]);
 let s=build(hd,DIRS[rnd()*4|0],false);
 while(s){add(s);s=next()}
 if(fill){const dl=Date.now()+K.FILL_MS;s=buildLast(dl);while(s){add(s,true);s=buildLast(dl)}}
 return{w,h,snakes,walls:given}}
class LineOfSight{constructor(l,ign=new Set()){this.l=l;this.o=new Uint8Array(l.w*l.h);
  l.snakes.filter(s=>!ign.has(s.id)).forEach(s=>s.body.forEach(p=>{if(this.in(p.x,p.y))this.o[p.y*l.w+p.x]=1}))}
 in(x,y){return x>=0&&y>=0&&x<this.l.w&&y<this.l.h}
 blocked(s){let x=s.body[0].x+s.dir.dx,y=s.body[0].y+s.dir.dy;while(this.in(x,y)){if(this.o[y*this.l.w+x])return true;x+=s.dir.dx;y+=s.dir.dy}return false}}
function cleanLoS(l,s,grid){let x=s.body[0].x+s.dir.dx,y=s.body[0].y+s.dir.dy;
 while(x>=0&&y>=0&&x<l.w&&y<l.h){const v=grid[x][y];if(v&&v!==s.id)return false;x+=s.dir.dx;y+=s.dir.dy}return true}
function grid(l){const g=Array.from({length:l.w},()=>new Array(l.h).fill(0));l.snakes.forEach(s=>s.body.forEach(p=>g[p.x][p.y]=s.id));return g}
function findRemovable(l){const g=grid(l);const s=l.snakes.find(s=>cleanLoS(l,s,g));return s?s.id:null}
function isResolvable(l){const g=grid(l),rem=new Set(l.snakes);let guard=l.snakes.length+10;
 while(rem.size&&guard--){const s=[...rem].find(s=>cleanLoS(l,s,g));if(!s)return false;s.body.forEach(p=>g[p.x][p.y]=0);rem.delete(s)}return !rem.size}
const SHAPES=["mi_bed","mi_bathtub","mi_blender","mi_book","mi_bookmark","mi_brightness_2","mi_brightness_3","mi_brightness_4","mi_brightness_7","mi_bug_report","mi_castle","mi_chair_alt","mi_cloud","mi_coffee","mi_cookie","mi_desk","mi_egg","mi_egg_alt","mi_extension","mi_factory","mi_favorite","mi_fence","mi_fire_truck","mi_flash_on","mi_fort","mi_garage","mi_grade","mi_headphones","mi_hexagon","mi_home","mi_hourglass_full","mi_hot_tub","mi_icecream","mi_iron","mi_key","mi_king_bed","mi_landscape","mi_language","mi_laptop","mi_lightbulb","mi_local_drink","mi_local_fire_department","mi_local_gas_station","mi_local_hospital","mi_local_laundry_service","mi_local_library","mi_local_mall","mi_local_movies","mi_local_pharmacy","mi_local_pizza","mi_local_police","mi_local_shipping","mi_local_taxi","mi_luggage","mi_medical_services","mi_microwave","mi_museum","mi_music_note","mi_nature","mi_notifications","mi_opacity","mi_palette","mi_park","mi_pedal_bike","mi_pentagon","mi_piano","mi_psychology","mi_radio","mi_rice_bowl","mi_savings","mi_science","mi_shopping_bag","mi_shopping_basket","mi_shower","mi_single_bed","mi_smart_toy","mi_snowmobile","mi_soap","mi_speaker","mi_sports_esports","mi_sports_football","mi_stadium","mi_store","mi_table_restaurant","mi_thumb_up","mi_thunderstorm","mi_timer","mi_toys","mi_traffic","mi_tram","mi_two_wheeler","mi_umbrella","mi_volcano","mi_wallet","mi_warehouse","mi_water_drop","mi_whatshot","mi_woman","mi_man","mi_boy","mi_girl","mi_cabin","mi_cottage","mi_bungalow","mi_apartment","mi_business","mi_airport_shuttle","mi_directions_boat","mi_directions_bus_filled","mi_directions_car_filled","mi_directions_railway_filled","mi_directions_subway_filled","mi_directions_walk","mi_electric_rickshaw","mi_emoji_events","mi_emoji_objects","mi_emoji_food_beverage","mi_emoji_emotions","mi_festival","mi_free_breakfast","mi_ice_skating","mi_pest_control","mi_pest_control_rodent","mi_cruelty_free","mi_set_meal","mi_breakfast_dining","mi_delivery_dining","mi_backpack","mi_auto_stories","mi_camera_alt","e_1f400","e_1f401","e_1f402","e_1f403","e_1f404","e_1f405","e_1f406","e_1f407","e_1f408","e_1f409","e_1f40a","e_1f40b","e_1f40c","e_1f40d","e_1f40e","e_1f40f","e_1f410","e_1f411","e_1f412","e_1f413","e_1f414","e_1f415","e_1f417","e_1f418","e_1f419","e_1f41a","e_1f41b","e_1f41c","e_1f41d","e_1f41e","e_1f41f","e_1f420","e_1f421","e_1f422","e_1f423","e_1f424","e_1f425","e_1f426","e_1f427","e_1f428","e_1f429","e_1f42a","e_1f42b","e_1f42c","e_1f42d","e_1f42e","e_1f42f","e_1f430","e_1f431","e_1f432","e_1f433","e_1f434","e_1f439","e_1f43a","e_1f43f","e_1f980","e_1f981","e_1f982","e_1f983","e_1f984","e_1f985","e_1f986","e_1f987","e_1f988","e_1f989","e_1f98a","e_1f98b","e_1f98c","e_1f98d","e_1f98e","e_1f98f","e_1f990","e_1f991","e_1f992","e_1f993","e_1f994","e_1f995","e_1f996","e_1f997","e_1f998","e_1f999","e_1f99a","e_1f99b","e_1f99c","e_1f99d","e_1f99e","e_1f9a1","e_1f9a2","e_1f9a3","e_1f9a4","e_1f9a5","e_1f9a6","e_1f9a7","e_1f9a8","e_1f9a9","e_1f9aa","e_1f9ab","e_1f9ac","e_1f9ad","e_1f9ae","e_1f9c0","e_1f9c1","e_1f9c2","e_1f9c3","e_1f9c4","e_1f9c5","e_1f9c7","e_1f9c8","e_1f9c9","e_1f9ca","e_1f9cb","e_1f331","e_1f332","e_1f333","e_1f334","e_1f335","e_1f336","e_1f337","e_1f338","e_1f339","e_1f33a","e_1f33b","e_1f33c","e_1f33d","e_1f33e","e_1f33f","e_1f340","e_1f341","e_1f344","e_1f346","e_1f347","e_1f348","e_1f349","e_1f34b","e_1f34c","e_1f34d","e_1f34e","e_1f350","e_1f352","e_1f354","e_1f355","e_1f356","e_1f357","e_1f35c","e_1f35d","e_1f35f","e_1f360","e_1f362","e_1f363","e_1f364","e_1f365","e_1f366","e_1f367","e_1f368","e_1f36b","e_1f36c","e_1f36d","e_1f36f","e_1f370","e_1f371","e_1f372","e_1f375","e_1f37c","e_1f37f","e_1f380","e_1f382","e_1f384","e_1f388","e_1f392","e_1f393","e_1f399","e_1f3a5","e_1f3a7","e_1f3a8","e_1f3a9","e_1f3ac","e_1f3ae","e_1f3b2","e_1f3b3","e_1f3b7","e_1f3ba","e_1f3bb","e_1f3bc","e_1f3be","e_1f3bf","e_1f3c1","e_1f3c2","e_1f3c4","e_1f3c5","e_1f3c6","e_1f3c7","e_1f3c8","e_1f3ca","e_1f3cc","e_1f3cd","e_1f3ce","e_1f3d3","e_1f3d4","e_1f3d5","e_1f3d7","e_1f3d8","e_1f3d9","e_1f3da","e_1f3db","e_1f3dd","e_1f3df","e_1f3e1","e_1f3e2","e_1f3e4","e_1f3e5","e_1f3ea","e_1f3eb","e_1f3ef","e_1f3f0","e_1f3f7","e_1f44b","e_1f44d","e_1f44e","e_1f44f","e_1f451","e_1f453","e_1f455","e_1f457","e_1f45b","e_1f460","e_1f464","e_1f465","e_1f466","e_1f467","e_1f46a","e_1f46b","e_1f46f","e_1f476","e_1f478","e_1f47b","e_1f47c","e_1f47e","e_1f481","e_1f483","e_1f484","e_1f48a","e_1f48d","e_1f48e","e_1f490","e_1f493","e_1f4a1","e_1f4a7","e_1f4aa","e_1f4b0","e_1f4cc","e_1f4ce","e_1f4d0","e_1f4da","e_1f4fa","e_1f508","e_1f50c","e_1f50d","e_1f511","e_1f514","e_1f516","e_1f525","e_1f529","e_1f52c","e_1f54a","e_1f56f","e_1f577","e_1f578","e_1f579","e_1f5a5","e_1f5de","e_1f5fa","e_1f5fb","e_1f5fd","e_1f680","e_1f681","e_1f682","e_1f684","e_1f686","e_1f68a","e_1f68c","e_1f695","e_1f697","e_1f69a","e_1f69c","e_1f6a2","e_1f6a3","e_1f6a4","e_1f6b2","e_1f6c1","e_2601","e_2602","e_2603","e_2604","e_2615","e_2618","e_2640","e_2642","e_265f","e_2660","e_2668","e_2692","e_2693","e_2696","e_2699","e_26c5","e_26c8","e_26f2","e_26f5","e_26f7","e_26f8","e_26f9","e_26fd","e_2708","e_270c","e_270f","e_2712","e_2744","e_1f30b","e_1f31f","e_1f32d","e_1f32e","e_1f32f","e_1f9e0","e_1f9e2","e_1f9e3","e_1f9e5","e_1f9e9","e_1f9ea","e_1f9ed","e_1f9f3","e_1f9f6","e_1f9f8","e_1f9fa","e_1f9fc","e_1fa73","e_1fa81","e_1fa83","e_1fa85","e_1fa86","e_1fa87","e_1fa90","e_1fa91","e_1faa2","e_1fab0","e_1fab1","e_1fab2","e_1fab3","e_1fab4","e_1fab5","e_1fab6","e_1fab8","e_1faba","e_1fabc","e_1fabd","e_1fabf","e_1fac0","e_1fac1","e_1face","e_1facf","e_1fad0","e_1fad1","e_1fad2","e_1fad4","e_1fad5","e_1fad6","e_1fad7","e_1fad8","e_1fada","e_1fadb","e_1fae7"];
function shouldApplyShape(c,r){const s=Math.max(c.w,c.h);const p=s<K.SHAPE_MIN?0:s>=K.SHAPE_ALWAYS?1:K.SHAPE_BASE+(1-K.SHAPE_BASE)*((s-K.SHAPE_MIN)/(K.SHAPE_ALWAYS-K.SHAPE_MIN));return r<p}
if(typeof module!=='undefined')module.exports={K,DIFF_WIN,TIER_CFG,levelTier,setSeed,generate,generateClassic,generateTidy,levelConfig,LineOfSight,isResolvable,findRemovable,shouldApplyShape,SHAPES};
