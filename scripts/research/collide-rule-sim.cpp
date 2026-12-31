#include <bits/stdc++.h>
using namespace std; typedef array<signed char,25> G; // 0 empty,1 stone,2 thing, 10+4*num+dir enemy
int NE,NH=3,NR=2; int dx[4]={0,1,0,-1},dy[4]={-1,0,1,0};
int lost(G g,int*dead=0){int L=0,K=0;for(int n=0;n<NE;n++){int p=-1,d=0;for(int i=0;i<25;i++)if(g[i]>=10&&(g[i]-10)/4==n){p=i;d=(g[i]-10)%4;}
 if(p<0)continue;int x=p%5+dx[d],y=p/5+dy[d];while(x>=0&&x<5&&y>=0&&y<5){int c=y*5+x;if(g[c]){if(g[c]==2){L++;g[c]=0;}else if(g[c]>=10){if((g[c]-10)/4>n)K++;g[c]=0;}break;}x+=dx[d];y+=dy[d];}}
 if(dead)*dead=K;return L;}
struct A{int t,a,b;};
bool ap(G&g,A m){ if(m.t==0){int x=m.a%5+dx[m.b],y=m.a/5+dy[m.b];if(!g[m.a]||x<0||y<0||x>4||y>4||g[y*5+x])return 0;g[y*5+x]=g[m.a];g[m.a]=0;return 1;}
 if(m.t==1){if(g[m.a]<10)return 0;int v=g[m.a]-10;g[m.a]=10+v/4*4+(v%4+(m.b?1:3))%4;return 1;}
 if(m.t==2){if(!g[m.a]||!g[m.b]||g[m.a]==g[m.b])return 0;swap(g[m.a],g[m.b]);return 1;}
 if(m.t==3){if(g[m.a])return 0;g[m.a]=1;return 1;}
 int p=-1,q=-1;for(int i=0;i<25;i++)if(g[i]>=10){if((g[i]-10)/4==m.a)p=i;if((g[i]-10)/4==m.b)q=i;}
 int dp=(g[p]-10)%4,dq=(g[q]-10)%4;g[p]=10+m.b*4+dp;g[q]=10+m.a*4+dq;return 1;}
vector<A> all(){vector<A>v;for(int i=0;i<25;i++){for(int d=0;d<4;d++)v.push_back({0,i,d});v.push_back({1,i,0});v.push_back({1,i,1});if(i%5<4)v.push_back({2,i,i+1});if(i<20)v.push_back({2,i,i+5});v.push_back({3,i,0});}
 for(int i=0;i<NE;i++)for(int j=i+1;j<NE;j++)v.push_back({4,i,j});return v;}
int main(int c,char**v){NE=atoi(v[1]);int K=atoi(v[2]),want=atoi(v[3]);mt19937 r(7);auto M=all();long tried=0,boards=0,solv=0,no1=0;
 vector<double>sets,ordr,rnd,kills,plans,near;map<int,int>toolwin;int fixedOnly=0,multi=0;
 while(boards<want){tried++;G g{};vector<int>p(25);iota(p.begin(),p.end(),0);shuffle(p.begin(),p.end(),r);int k=0;for(int e=0;e<NE;e++)g[p[k++]]=10+4*e+r()%4;for(int i=0;i<NH;i++)g[p[k++]]=2;for(int i=0;i<NR;i++)g[p[k++]]=1;
  if(lost(g)<NH)continue; // untouched: everything lost
  boards++;bool one=0;for(auto&m:M){G h=g;if(ap(h,m)&&!lost(h)){one=1;break;}}
  set<int>S;set<G>fin;long tot=0,win=0,sym=0,nr=0;double kk=0;map<set<int>,int>dummy;
  set<array<int,3>> planset; 
  function<void(G,int,int,vector<int>)>go=[&](G h,int d,int mask,vector<int>seq){if(d==K){tot++;int D;int L=lost(h,&D);if(L==1)nr++;if(L)return;win++;S.insert(mask);fin.insert(h);kk+=D;
    bool ok=1;sort(seq.begin(),seq.end());do{G q=g;for(int i:seq)if(!ap(q,M[i])){ok=0;break;}if(!ok||lost(q)){ok=0;break;}}while(next_permutation(seq.begin(),seq.end()));sym+=ok;return;}
    for(int i=0;i<(int)M.size();i++)if(!(mask>>M[i].t&1)){G q=h;if(ap(q,M[i])){auto s=seq;s.push_back(i);go(q,d+1,mask|1<<M[i].t,s);}}};
  go(g,0,0,{});if(win)solv++;if(one)continue;no1++;if(!win)continue;
  sets.push_back(S.size());ordr.push_back(double(sym)/win);rnd.push_back(double(win)/tot);kills.push_back(kk/win);plans.push_back(fin.size());near.push_back(double(nr)/tot);if(S.size()>=2&&double(sym)/win>=.5)multi++;for(int s:S)toolwin[s]++;}
 auto q=[&](vector<double>a,const char*n){sort(a.begin(),a.end());double s=0;for(double x:a)s+=x;printf("%s mean %.4f p10 %.4f med %.4f p90 %.4f\n",n,s/a.size(),a[a.size()/10],a[a.size()/2],a[a.size()*9/10]);};
 printf("NE%d K%d boards %ld from %ld; solvable %ld; no single-tool win %ld; of those solvable %zu; >=2 sets & >=half order-free %d\n",NE,K,boards,tried,solv,no1,sets.size(),multi);
 q(sets,"winning tool sets");q(ordr,"order-free share");q(rnd,"random win");q(kills,"enemy-kills-enemy");q(plans,"distinct winning end boards");q(near,"lose exactly one");for(auto&t:toolwin)printf("set %d:%d ",t.first,t.second);puts("");}
