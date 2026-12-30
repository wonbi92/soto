// rule: lanes(3) heads -> slots; same colour stacks (needs no new slot) and, if 'fire', burns nearest patch+cover
const rng=s=>()=>((s=Math.imul(s^s>>>15,1|s)+0x6D2B79F5|0),((s^s>>>14)>>>0)/4294967296);
const nb=(c,W,H)=>{const x=c%W,y=c/W|0,o=[];if(x)o.push(c-1);if(x<W-1)o.push(c+1);if(y)o.push(c-W);if(y<H-1)o.push(c+W);return o};
function deal(seed,W,H,C,patch,unit){const r=rng(seed*7919+13);const g=Array(W*H).fill(-1);
 // rings: every ring is split in 'patch' arcs, neighbouring arcs/rings differ in colour
 let prev=[];const R=Math.min(W,H)/2|0;for(let k=0;k<R;k++){const cs=[];for(let i=0;i<patch;i++){let c;do c=r()*C|0;while(prev.includes(c)&&C>patch+1&&r()<.9||cs.includes(c)&&C>1);cs.push(c)}
  for(let c=0;c<W*H;c++){const x=c%W,y=c/W|0;if(Math.min(x,y,W-1-x,H-1-y)==k){const ang=(Math.atan2(y-H/2+.5,x-W/2+.5)/Math.PI+1)/2;g[c]=cs[Math.min(patch-1,ang*patch|0)]}}prev=cs}
 const us=[];for(let k=0;k<C;k++){let t=g.filter(v=>v==k).length;while(t>0){const n=Math.min(t,unit-2+(r()*5|0));us.push([k,n]);t-=n}}
 for(let i=us.length-1;i>0;i--){const j=r()*(i+1)|0;[us[i],us[j]]=[us[j],us[i]]}
 const lanes=[[],[],[]];us.forEach((u,i)=>lanes[i%3].push(u));return{g,lanes,pos:[0,0,0],slots:[],burnt:0,fires:0,taps:0}}
function open(g,W,H){const vis=new Uint8Array(W*H),o=new Set(),q=[];for(let c=0;c<W*H;c++){const x=c%W,y=c/W|0;if(!x||!y||x==W-1||y==H-1){vis[c]=1;q.push(c)}}
 while(q.length){const c=q.pop();if(g[c]>=0){o.add(c);continue}for(const k of nb(c,W,H))if(!vis[k]){vis[k]=1;q.push(k)}}return o}
function burn(s,col,W,H){const g=s.g,d=Array(W*H).fill(1e9),p=Array(W*H).fill(-1),done=new Uint8Array(W*H);
 for(let c=0;c<W*H;c++){const x=c%W,y=c/W|0;if(!x||!y||x==W-1||y==H-1)d[c]=g[c]>=0?1:0}
 for(;;){let b=-1;for(let c=0;c<W*H;c++)if(!done[c]&&(b<0||d[c]<d[b]))b=c;if(b<0)return;done[b]=1;
  if(g[b]==col){const set=new Set();for(let c=p[b];c>=0;c=p[c])if(g[c]>=0)set.add(c);const q=[b];while(q.length){const c=q.pop();if(set.has(c)||g[c]!=col)continue;set.add(c);q.push(...nb(c,W,H))}
   for(const c of set)g[c]=-1;s.burnt+=set.size;s.fires++;return}
  for(const k of nb(b,W,H)){const n=d[b]+(g[k]>=0?1:0);if(n<d[k]){d[k]=n;p[k]=b}}}}
function tap(s0,l,W,H,S,mode){const s={...s0,g:[...s0.g],pos:[...s0.pos],slots:s0.slots.map(x=>[...x]),burnt:s0.burnt,chain:0};const u=s.lanes[l][s.pos[l]];if(!u||s.slots.length>=S)return null;
 s.pos[l]++;s.taps++;s.slots.push([u[0],u[1],0]); // third: 1 = was waiting, 2 = burning
 for(let ch=true;ch;){ch=false;const o=open(s.g,W,H);for(const x of s.slots){const hit=[...o].filter(c=>s.g[c]==x[0]).slice(0,x[1]);if(!hit.length)continue;ch=true;
   if(mode=='ignite'&&x[2]==1){x[2]=2;s.fires++;s.chain++}
   for(const c of hit){s.g[c]=-1;x[1]--}
   if(x[2]==2)for(const c of hit)for(const k of nb(c,W,H))if(s.g[k]>=0&&s.g[k]!=x[0]){s.g[k]=-1;s.burnt++}
   break}
  s.slots=s.slots.filter(x=>x[1]>0&&s.g.includes(x[0]))}
 for(const x of s.slots)x[2]=1;s.best=Math.max(s0.best||0,s.chain);return s}
const won=s=>!s.g.some(v=>v>=0);
const moves=(s,...a)=>[0,1,2].map(l=>tap(s,l,...a)).filter(Boolean);
const left=s=>s.g.filter(v=>v>=0).length;
const val=(x,a,d)=>{if(won(x))return 1e4;const m=moves(x,...a);if(!m.length)return -1e4;return d?Math.max(...m.map(y=>val(y,a,d-1))):x.burnt+x.fires*3-left(x)*.3};
function play(s,how,r,a){while(!won(s)){const m=moves(s,...a);if(!m.length)return{w:0,s};
  if(how=='rand')s=m[r()*m.length|0];else if(how=='bold')s=m.map(x=>[x,val(x,a,2)]).sort((p,q)=>q[1]-p[1])[0][0];else s=m.sort((x,y)=>x.slots.length-y.slots.length||left(x)-left(y))[0]}return{w:1,s}}
function solve(s,a,b={n:4000}){if(won(s))return 1;if(b.n--<0)return -1;const seen=b.seen??=new Set();const k=s.pos+'';// state is not only pos, keep slots+cells
 const key=k+s.slots+s.g.join('');if(seen.has(key))return 0;seen.add(key);let u=0;for(const m of moves(s,...a).sort((x,y)=>x.slots.length-y.slots.length||left(x)-left(y))){const v=solve(m,a,b);if(v==1)return 1;if(v<0)u=-1}return u}
const N=200,W=12,H=12;const p=n=>(100*n/N).toFixed(0).padStart(4)+'%';
for(const P of [1,2,3])for(const mode of ['plain','ignite'])for(const S of [3,4,5])for(const C of [4,5,6]){const a=[W,H,S,mode];let o='',sv=0;
 const G=[];for(const how of ['rand','greedy','bold']){let w=0,f=0,t=0,b=0,z=0,ch=0;for(let i=1;i<=N;i++){const r=rng(i);const x=play(deal(i,W,H,C,P,9),how,r,a);G[i]||=x.w;if(x.w){w++;f+=x.s.fires;t+=x.s.taps;b+=x.s.burnt;z+=x.s.fires==0;ch+=x.s.best>1}}
  o+=` | ${how}${p(w)} taps ${(t/w).toFixed(0)} fires ${(f/w).toFixed(1)} burnt ${(b/w).toFixed(0)} none ${(100*z/w).toFixed(0)}% chain2+ ${(100*ch/w).toFixed(0)}%`}
 for(let i=1;i<=N;i++)sv+=G[i]||solve(deal(i,W,H,C,P,9),a)==1;
 console.log('arcs',P,mode,'S',S,'C',C,'solv',p(sv),o)}
