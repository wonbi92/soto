// @ts-nocheck
// 한 번 쓰고 버리는 조사용 계산이에요. 보고서 "지킴이 구조 확장과 뱀서 접목"의 표를 만든 스크립트예요.
import { active, fight, nameOf, SLOTS, YEARS, type Keeper, type Run } from '../../sketches/keeper/core/index';
import { TOOLS, NIGHT, TOUCH } from '../../sketches/keeper/core/specs';
import { change, choices, dice, owned, randomBoard } from '../../sketches/keeper/scripts/search';
// N equal small ones, one every `gap` tenths; total health H. Arrow: nearest only, overkill lost. Salt: 4 grains on the 4 nearest (round robin). Fan: all. Element: on those hit, same total. spread=true: lightning also jumps to the 2 next (full), a burning one that dies passes what is left of its fire on.
interface U { hp:number; d:number; slow:number; stop:number; in:number; fire:{t:number;n:number;by:number}[] }
export function horde(run: Run, H: number, N: number, gap: number, spread: boolean) {
  const crew = active(run).filter(a=>a.thing.tool); const far=run.foe.far*2;
  const unit=20; const M=N===1?1:N===2?1+Math.max(1,Math.round(H/2/unit)):Math.max(1,Math.round(H/unit));
  const us:U[]=Array.from({length:M},(_,i)=>({hp:N===1?Math.round(H):N===2&&i===M-1?Math.round(H/2):unit,d:far,slow:0,stop:0,in:M>1?30*i/(M-1):0,fire:[]}));H=us.reduce((a,u)=>a+u.hp,0);
  const harm=new Map<number,number>(crew.map(a=>[a.thing.id,0])); const kites=crew.filter(a=>a.thing.tool==='kite').map(a=>({a,left:a.n}));
  let t=0, home=false; const end=NIGHT+(M>1?30:0);
  const hurt=(u:U,by:number,n:number)=>{const k=Math.min(n,u.hp);u.hp-=k;harm.set(by,harm.get(by)!+k);
    if(u.hp<=0&&spread&&u.fire.length){const v=live()[0]; if(v) v.fire.push(...u.fire.filter(f=>f.t>t)); u.fire=[];}};
  const live=()=>us.filter(u=>u.hp>0&&u.in<t).sort((a,b)=>a.d-b.d);
  const act=(a:any)=>{const l=live(); if(!l.length) return; const by=a.thing.id, spec=(TOOLS as any)[a.thing.tool];
    let hit:U[]=[];
    if(a.thing.tool==='fan'){for(const u of l)u.d=Math.min(far,u.d+a.n*2);hit=l;}
    else if(a.thing.tool==='salt')hit=Array.from({length:4},(_,i)=>l[i%l.length]!);
    else hit=[l[0]!];
    if(a.thing.el==='bolt'&&a.extra)for(const u of spread?l.slice(0,3):[l[0]!])hurt(u,by,a.extra);
    for(let i=0;i<spec.hits;i++)if(hit[i]!.hp>0)hurt(hit[i]!,by,a.n);
    const un=[...new Set(hit)].filter(u=>u.hp>0);
    if(a.thing.el==='fire'&&a.extra){const k=Math.min(un.length,4);for(const u of un.slice(0,4))for(let i=1;i<=3;i++)u.fire.push({t:t+4*i,n:a.extra/3/k,by});}
    if(a.thing.el==='water'&&a.extra)for(const u of a.thing.tool==='fan'?un:un.slice(0,4)){if(a.ice)u.stop+=a.extra;else u.slow+=a.extra*2;}
  };
  while(!home&&t<end&&us.some(u=>u.hp>0)){t++;
    for(const u of live()){const f=u.fire.filter(x=>x.t===t);for(const x of f)if(u.hp>0)hurt(u,x.by,x.n);}
    for(const a of crew)if(a.every&&t%a.every===0)act(a);
    const door=live().filter(u=>u.d<=0&&!u.stop);
    for(const u of live()){if(u.stop>0)u.stop--;else if(u.d>0){if(u.slow>0){u.slow--;u.d--;}else u.d-=2;}}
    if(door.length){const k=kites.find(k=>k.left>0);if(!k)home=true;else{k.left--;if((k.a.n-k.left)%TOUCH===0&&k.a.thing.el)act(k.a);}}
  }
  const left=us.reduce((s,u)=>s+Math.max(0,u.hp),0);
  return {won:left<=0.5,left:left/H,t,harm};
}
type Shape={name:string;N:number;gap:number;spread:boolean};
const SH:Shape[]=[{name:'single',N:1,gap:0,spread:false},{name:'small',N:3,gap:0,spread:false},{name:'small+captain',N:2,gap:0,spread:false}];
const sc=(r:ReturnType<typeof horde>)=>r.won?1:-r.left;
function best(all:Run,s:Shape,seed:number){ // raise health until no win is found
  const d=dice(seed);let X=all.foe.hp*0.25,top:Run|null=null,topX=0,start:Run|null=null,fail=0;
  while(fail<4){let run=start??randomBoard(all,d),b=sc(horde(run,X,s.N,s.gap,s.spread)),heat=0.06;
    for(let i=0;i<2500&&b<=0;i++,heat*=0.998){let n:Run|null=run;for(let k=1+d(3);k>0&&n;k--)n=change(n,d);if(!n||!Object.keys(n.at).length)continue;const v=sc(horde(n,X,s.N,s.gap,s.spread));if(v>=b||d(1000)/1000<Math.exp((v-b)/heat))[run,b]=[n,v];}
    if(b>0){top=run;topX=X;X*=1.15;start=run;fail=0;}else{fail++;start=fail%2?null:top;}}
  return {run:top!,X:topX};
}
const agg:any={};
for(const k of [undefined,'dog','magpie','tiger'] as (Keeper|undefined)[])for(const [y,n] of [[1,5],[2,5]] as const){
  const all=choices(y,n);const use=all.filter((_,i)=>i%Math.ceil(all.length/6)===0).slice(0,6);
  for(const p of use){const o=owned(y,p,k);o.foe={name:'x',hp:o.foe.hp,far:50} as any;
    const res=SH.map(s=>best(o,s,7));
    res.forEach((r,i)=>{const s=SH[i]!;const h=horde(r.run,r.X,s.N,s.gap,s.spread).harm;const on=r.run.things.filter(t=>t.tool&&r.run.at[t.id]!==undefined);const tot=[...h.values()].reduce((a,b)=>a+b,0);
      const by:any={};for(const t of on)by[t.tool!]=(by[t.tool!]??0)+(h.get(t.id)??0)/tot;
      const team=active(r.run),hero=[...h].sort((a,b)=>b[1]-a[1])[0]![0],ha=team.find(a=>a.thing.id===hero)!;
      const A=agg[`${k??'plain'}|${s.name}`]??={n:0,arrow:0,salt:0,fan:0,ab:0,own:0,cross:[0,0,0],hero:{}};
      A.n++;for(const t of ['arrow','salt','fan'])A[t]+=by[t]??0; if(ha.thing.tool==='arrow'&&ha.bells.length)A.ab++;
      const key=`${ha.thing.el??'-'} ${ha.thing.tool}`;A.hero[key]=(A.hero[key]??0)+1;
      // how much health of each other shape this table can beat, against that shape's own best
      SH.forEach((q,j)=>{let x=res[j]!.X;while(x>1&&!horde(r.run,x,q.N,q.gap,q.spread).won)x/=1.1;A.cross[j]+=x/res[j]!.X;});
      if(y===2&&p===use[0])console.log(k??'plain',s.name,Math.round(r.X),on.map(t=>`${r.run.at[t.id]! +1}${nameOf(t)}`).join(' '));
    });}}
// sanity: single equals the real fight
{let same=0,tot=0;const d=dice(3);const o=owned(2,[0,0,0,0,0,0]);o.foe={name:'x',hp:600,far:50} as any;o.things=o.things.filter(t=>t.tool!=='kite');for(let i=0;i<400;i++){const r=randomBoard(o,d);tot++;if(fight(r,false).won===horde(r,800,1,0,false).won)same++;}console.log('sanity',same,tot);}
for(const [k,a] of Object.entries<any>(agg)){const f=(x:number)=>(100*x/a.n).toFixed(0);console.log(k,'n',a.n,'arrow',f(a.arrow),'salt',f(a.salt),'fan',f(a.fan),'hero=arrow+bell',f(a.ab),'| can beat (single,horde,spread)',a.cross.map(f).join('/'),JSON.stringify(a.hero));}
