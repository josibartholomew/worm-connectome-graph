/* C. elegans connectome simulator: logic, rendering and controls.
 * Needs data.js to be loaded first (it defines D). No build step, no dependencies. */
const N=D.n,ix=Object.fromEntries(N.map((x,i)=>[x,i]));
const $=id=>document.getElementById(id),cv=$('c'),g=cv.getContext('2d');
const P=N.map((_,i)=>{const a=i/N.length*2*Math.PI;return[450+370*Math.cos(a),450+370*Math.sin(a)]});
N.forEach(x=>$('n').append(new Option(x)));
const wc=$('w'),wg=wc.getContext('2d'),WW=900,WH=340,ZC=-2;
const xs=D.p.map(q=>q[0]),ys=D.p.map(q=>q[1]),xmin=Math.min(...xs),xmax=Math.max(...xs),xm=(xmin+xmax)/2,yc=(Math.min(...ys)+Math.max(...ys))/2;
const P3=(x,y,z)=>[x-xm,y-yc,z],M=D.p.map(q=>P3(...q));
const TY=['Sensory','Interneuron','Motor','Pharyngeal'],TC=['--sens','--inter','--mot','--phar'];
const T=N.map(n=>/^(I[1-6][LR]?|M[1-5][LR]?|MC[LR]|MI|NSM[LR])$/.test(n)?3:/^(AS|DA|DB|DD|VA|VB|VC|VD)\d/.test(n)||/^(HSN|PDA|PDB|DVB|AVL|RM|SIA|SIB|SAA|SAB|SMB|SMD)/.test(n)?2:/^(ADE|ADF|ADL|AFD|ALM|ALN|AQR|ASE|ASG|ASH|ASI|ASJ|ASK|AUA|AVM|AWA|AWB|AWC|BAG|CEP|FLP|IL1|IL2|OLL|OLQ|PDE|PHA|PHB|PHC|PLM|PLN|PQR|PVD|PVM|SDQ|UR[ABXY])/.test(n)?0:1);
$('key').innerHTML='<b>Cell type</b><br>'+TY.map((t,k)=>`<span><i style="background:var(${TC[k]})"></i>${t} (${T.filter(x=>x==k).length})</span>`).join('')+'<br><small>Reached neurons get a pink outline and glow. Categories follow the standard White et al. / WormAtlas conventions; some cells play more than one role.</small>';
const WP=M.map(()=>[0,0]);let hov=-1,last=null,yaw=0,pitch=0,tgt=-1,pick=null,zoom=1,panX=0,panY=0,spin=false;
/* ---- anatomy (x runs nose to tail; anchors are [x, radius]) ---- */
const lin=(A,x)=>{if(x<=A[0][0])return A[0][1];for(let i=1;i<A.length;i++)if(x<=A[i][0]){const f=(x-A[i-1][0])/(A[i][0]-A[i-1][0]);return A[i-1][1]+(A[i][1]-A[i-1][1])*f}return A[A.length-1][1]};
const cos=(A,x)=>{if(x<=A[0][0])return A[0][1];for(let i=1;i<A.length;i++)if(x<=A[i][0]){const f=(x-A[i-1][0])/(A[i][0]-A[i-1][0]);return A[i-1][1]+(A[i][1]-A[i-1][1])*(1-Math.cos(Math.PI*f))/2}return A[A.length-1][1]};
const RA=[[-318,0],[-316,6],[-311,12],[-302,18],[-288,22],[-270,24],[-240,22],[-200,23],[-150,26],[-50,28],[100,28],[180,28],[250,24],[300,19],[350,14],[385,11],[402,7],[412,3.5],[417,.5]];
const PA=[[-314,0],[-311,3],[-300,5],[-285,5.5],[-278,7],[-268,9],[-258,7],[-254,4],[-240,3.5],[-232,4],[-226,9],[-216,12],[-205,10],[-198,0]];
const cordPts=N.map((n,i)=>/^(AS|DA|DB|DD|VA|VB|VC|VD)\d/.test(n)?D.p[i]:null).filter(Boolean).sort((a,b)=>a[0]-b[0]);
const CA=[];for(let i=0;i<cordPts.length;i+=3){const g=cordPts.slice(i,i+3);CA.push([g.reduce((t,p)=>t+p[0],0)/g.length,g.reduce((t,p)=>t+p[1],0)/g.length])}
const R=x=>cos(RA,x),cordY=x=>lin(CA,x);
const cenY=x=>{const b=cordY(x)+(x<-240?22:R(x))-3,f=Math.min(1,Math.max(0,(x-340)/60));return b+(5-b)*f*f*(3-2*f)};
const tube=(rf,x0,x1,n,na)=>{const out=[];for(let i=0;i<n;i++){const x=x0+(x1-x0)*i/(n-1),r=rf(x),c=cenY(x),row=[];for(let j=0;j<na;j++){const a=j/na*2*Math.PI;row.push(P3(x,c+r*Math.cos(a),ZC+r*Math.sin(a)))}out.push(row)}return out};
const NA=24,body=tube(R,-318,417,100,NA),phar=tube(x=>cos(PA,x),-314,-198,44,14),
gut=tube(x=>.36*R(x)*Math.min(1,(x+200)/14)*Math.min(1,(340-x)/30),-200,340,60,14);
const line3=(f,x0,x1,n)=>Array.from({length:n},(_,i)=>{const x=x0+(x1-x0)*i/(n-1);return f(x)});
const vcord=line3(x=>P3(x,cordY(x),ZC),-252,380,160),dcord=line3(x=>P3(x,cenY(x)+R(x)-1.5,ZC),-252,372,120),
nring=Array.from({length:40},(_,j)=>{const a=j/40*2*Math.PI;return P3(-250,cenY(-250)+16*Math.cos(a),ZC+16*Math.sin(a))});
/* each neuron's nearest point on the ventral nerve cord: synapse paths run along it */
const att=M.map(p=>{let b=0,bd=1e9;vcord.forEach((c,k)=>{const q=(c[0]-p[0])**2+(c[1]-p[1])**2+(c[2]-p[2])**2;if(q<bd){bd=q;b=k}});return b});
function proj(p){p=[p[0],-p[1],-p[2]];const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),
x1=p[0]*cy+p[2]*sy,z1=-p[0]*sy+p[2]*cy,y1=p[1]*cp-z1*sp,z2=p[1]*sp+z1*cp,k=900/(900+z2)*1.04;return[WW/2+panX+x1*k*zoom,WH/2+panY+y1*k*zoom,z2,k]}
function hull(P){P=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),H=[];
for(const p of P){while(H.length>1&&cr(H[H.length-2],H[H.length-1],p)<=0)H.pop();H.push(p)}const L=H.length+1;
for(let i=P.length-2;i>=0;i--){const p=P[i];while(H.length>=L&&cr(H[H.length-2],H[H.length-1],p)<=0)H.pop();H.push(p)}H.pop();return H}
function silhouette(RP){const path=new Path2D();for(let i=0;i<RP.length-1;i++){const h=hull(RP[i].concat(RP[i+1]).map(p=>[p[0],p[1]]));if(h.length<3)continue;h.forEach((p,j)=>j?path.lineTo(p[0],p[1]):path.moveTo(p[0],p[1]));path.closePath()}return path}
function worm(d,step,route,gone){const css=getComputedStyle(document.documentElement),col=n=>css.getPropertyValue(n).trim();
wg.clearRect(0,0,WW,WH);const zs=Math.sqrt(zoom);wg.lineJoin='round';wg.lineCap='round';
const RP=body.map(r=>r.map(proj)),sh=silhouette(RP);
/* cuticle */
wg.globalAlpha=1;wg.fillStyle=col('--panel');wg.fill(sh,'nonzero');
const gr=wg.createLinearGradient(0,WH*.15,0,WH*.85);gr.addColorStop(0,col('--panel'));gr.addColorStop(1,col('--line'));
wg.globalAlpha=.4;wg.fillStyle=gr;wg.fill(sh,'nonzero');
wg.strokeStyle=col('--line');wg.lineWidth=1;wg.globalAlpha=.4;
for(let i=4;i<RP.length-3;i+=5){wg.beginPath();RP[i].forEach((p,j)=>j?wg.lineTo(p[0],p[1]):wg.moveTo(p[0],p[1]));wg.closePath();wg.stroke()}
wg.globalAlpha=.35;for(let j=0;j<NA;j+=NA/6){wg.beginPath();RP.forEach((r,i)=>i?wg.lineTo(r[j][0],r[j][1]):wg.moveTo(r[j][0],r[j][1]));wg.stroke()}
wg.globalAlpha=.9;wg.lineWidth=2;wg.stroke(sh);
/* organs */
const organ=(T,fill,edge)=>{const p=silhouette(T.map(r=>r.map(proj)));wg.globalAlpha=1;wg.fillStyle=fill;wg.fill(p,'nonzero');wg.strokeStyle=edge;wg.lineWidth=1.2;wg.stroke(p)};
organ(gut,'rgba(150,160,80,.30)','rgba(120,130,50,.55)');
organ(phar,'rgba(232,168,92,.55)','rgba(190,120,40,.8)');
const trace=(pts,c,w,al)=>{wg.beginPath();pts.forEach((p,i)=>{const q=proj(p);i?wg.lineTo(q[0],q[1]):wg.moveTo(q[0],q[1])});wg.strokeStyle=c;wg.lineWidth=w;wg.globalAlpha=al;wg.stroke()};
trace(dcord,col('--ink'),1.6,.35);trace(vcord,col('--ink'),2.6,.5);
nring.push(nring[0]);trace(nring,col('--ink'),2.4,.7);wg.globalAlpha=1;
const Q=M.map(proj);Q.forEach((q,i)=>{WP[i][0]=q[0];WP[i][1]=q[1]});
/* synapses run from each neuron to the ventral nerve cord, along it, then out to the target */
const CPp=vcord.map(proj),A=graph(gone);
const edge=(u,v)=>{const au=att[u],av=att[v],j=((u*31+v*17)%5-2)*.7;wg.moveTo(Q[u][0],Q[u][1]+j);
if(Math.abs(au-av)<6){const cc=cenY((M[u][0]+M[v][0])/2+xm)-yc,c=proj([(M[u][0]+M[v][0])/2,(M[u][1]+M[v][1])/2*.4+cc*.6,(M[u][2]+M[v][2])/2*.4+ZC*.6]);wg.quadraticCurveTo(c[0],c[1]+j,Q[v][0],Q[v][1]+j)}
else{const s=au<av?1:-1;for(let k=au;k!=av+s;k+=s)wg.lineTo(CPp[k][0],CPp[k][1]+j);wg.lineTo(Q[v][0],Q[v][1]+j)}};
wg.beginPath();A.forEach((l,u)=>{if(d[u]==step-1)l.forEach(v=>{if(d[v]==step&&u!=v)edge(u,v)})});wg.strokeStyle=col('--hot');wg.lineWidth=1;wg.globalAlpha=.28;wg.stroke();
if(route&&route.length>1){wg.beginPath();route.slice(1).forEach((v,i)=>edge(route[i],v));wg.strokeStyle=col('--ink');wg.lineWidth=3.2;wg.globalAlpha=1;wg.stroke()}
wg.globalAlpha=1;
const order=N.map((_,i)=>i).sort((a,b)=>Q[b][2]-Q[a][2]);
order.forEach(i=>{const q=Q[i],on=d[i]>=0&&d[i]<=step,x=gone.has(i),r=(on?5:3.2)*q[3]*zs,fade=Math.max(.35,Math.min(1,.55+(q[3]-1)*2.2));
wg.globalAlpha=fade;
if(on&&!x){wg.globalAlpha=fade*.4;wg.fillStyle=col('--hot');wg.beginPath();wg.arc(q[0],q[1],r*1.9,0,7);wg.fill();wg.globalAlpha=fade}
const gd=wg.createRadialGradient(q[0]-r*.35,q[1]-r*.35,r*.1,q[0],q[1],r),base=x?col('--ink'):col(TC[T[i]]);
gd.addColorStop(0,'#fff');gd.addColorStop(.35,base);gd.addColorStop(1,base);wg.fillStyle=gd;wg.beginPath();wg.arc(q[0],q[1],r,0,7);wg.fill();if(on&&!x){wg.strokeStyle=col('--hot');wg.lineWidth=2;wg.stroke()}});
wg.globalAlpha=1;
if(tgt>=0){wg.strokeStyle=col('--ink');wg.lineWidth=2;wg.setLineDash([4,3]);wg.beginPath();wg.arc(Q[tgt][0],Q[tgt][1],9*Q[tgt][3]*zs,0,7);wg.stroke();wg.setLineDash([])}
if(hov>=0){wg.strokeStyle=col('--ink');wg.lineWidth=2;wg.beginPath();wg.arc(Q[hov][0],Q[hov][1],9*Q[hov][3]*zs,0,7);wg.stroke()}
wg.fillStyle=col('--ink');wg.font='bold 15px system-ui';wg.textAlign='center';
N.forEach((n,i)=>{if(d[i]==0||i==tgt||route&&route.includes(i)){wg.fillText(n,Q[i][0],Q[i][1]-12-(route&&route.indexOf(i)%2)*14)}});
const he=proj(P3(-318,cenY(-318),ZC)),te=proj(P3(417,cenY(417),ZC));
wg.font='15px system-ui';wg.fillText('◀ Head',he[0],24);wg.fillText('Tail ▶',te[0],24);
wg.globalAlpha=.75;wg.font='13px system-ui';
wg.textAlign='right';let lx=WW-12;[['Nerve cord / ring',col('--ink')],['Intestine','rgba(150,160,80,.8)'],['Pharynx','rgba(232,168,92,.9)']].forEach(([t,c])=>{wg.fillStyle=col('--ink');wg.fillText(t,lx,WH-12);lx-=wg.measureText(t).width+6;wg.fillStyle=c;wg.fillRect(lx-10,WH-22,10,10);lx-=24});wg.globalAlpha=1}
let timer;
const graph=(gone)=>{const m=+$('m').value,A=N.map(()=>[]);for(const[a,b,w]of D.e)if(w>=m&&!gone.has(a)&&!gone.has(b))A[a].push(b);return A};
function bfs(A,s){const d=Array(N.length).fill(-1),p=[...d];d[s]=0;const q=[s];for(const u of q)for(const v of A[u])if(d[v]<0){d[v]=d[u]+1;p[v]=u;q.push(v)}return{d,p}}
const path=(r,t)=>{if(r.d[t]<0)return null;const o=[];for(let v=t;v>=0;v=r.p[v])o.unshift(v);return o};
function walks(A,s,t,k){let x=N.map((_,i)=>+(i==s));while(k--){const y=N.map(()=>0);x.forEach((c,u)=>{if(c)for(const v of A[u])y[v]+=c});x=y}return x[t]}
function draw(d,step,route,gone){const css=getComputedStyle(document.documentElement),col=n=>css.getPropertyValue(n);
last=[d,step,route,gone];g.clearRect(0,0,900,900);
const line=(a,b)=>{g.beginPath();g.moveTo(...P[a]);g.quadraticCurveTo(450,450,...P[b]);g.stroke()};
const A=graph(gone);g.strokeStyle=col('--hot');g.lineWidth=1;g.globalAlpha=.2;
A.forEach((l,u)=>{if(d[u]==step-1)l.forEach(v=>{if(d[v]==step)line(u,v)})});
g.globalAlpha=1;g.lineWidth=4;g.strokeStyle=col('--ink');route&&route.slice(1).forEach((v,i)=>line(route[i],v));
N.forEach((n,i)=>{const on=d[i]>=0&&d[i]<=step;g.fillStyle=gone.has(i)?col('--ink'):col(TC[T[i]]);g.beginPath();g.arc(...P[i],on?6:4,0,7);g.fill();if(on&&!gone.has(i)){g.strokeStyle=col('--hot');g.lineWidth=2.5;g.stroke()}
if(gone.has(i)||route&&route.includes(i)||d[i]==0||i==tgt){g.fillStyle=col('--ink');g.font='bold 18px system-ui';g.textAlign='center';g.fillText(gone.has(i)?'✕ '+n:n,450+(P[i][0]-450)*1.12,450+(P[i][1]-450)*1.12)}});
if(tgt>=0){g.strokeStyle=col('--ink');g.lineWidth=2;g.setLineDash([4,3]);g.beginPath();g.arc(...P[tgt],11,0,7);g.stroke();g.setLineDash([])}
if(hov>=0){g.strokeStyle=col('--ink');g.lineWidth=3;g.beginPath();g.arc(...P[hov],11,0,7);g.stroke()}
g.fillStyle=col('--ink');g.font='22px Georgia';g.textAlign='center';g.fillText('Step '+step,450,30);worm(d,step,route,gone)}
const U=id=>$(id).value.trim().toUpperCase();
const syncPick=()=>document.querySelectorAll('button.pk').forEach(b=>b.classList.toggle('on',b.dataset.m==pick));
const HINT={s:'Click a neuron on either view to set the START.',t:'Click a neuron on either view to set the TARGET.',r:'Click neurons to remove them (click again to restore). Press the button again when done.'};
function preview(){clearInterval(timer);const s=ix[U('s')],t=ix[U('t')],gone=new Set(U('r').split(/[\s,]+/).map(x=>ix[x]).filter(x=>x!=null));
tgt=t==null?-1:t;const d=Array(N.length).fill(-1);if(s!=null&&!gone.has(s))d[s]=0;draw(d,0,null,gone);
$('out').textContent=(s==null?'Start: (not set)':'Start: '+N[s])+'\n'+(t==null?'Target: (not set)':'Target: '+N[t])+'\nRemoved: '+(gone.size?[...gone].map(i=>N[i]).join(', '):'none')+'\n\n'+(pick?HINT[pick]:'Press Send signal to run.')}
function choose(i){if(!pick){$('out').textContent='Press Pick on map next to Start, Target or Remove first, then click a neuron.';return}
if(pick=='r'){if(i==ix[U('s')]||i==ix[U('t')]){$('out').textContent='That neuron is your start or target. Change that first.';return}
const l=U('r').split(/[\s,]+/).filter(Boolean),k=l.indexOf(N[i]);k>=0?l.splice(k,1):l.push(N[i]);$('r').value=l.join(' ')}
else{$(pick).value=N[i];pick=null;syncPick()}preview()}
document.querySelectorAll('button.pk').forEach(b=>b.onclick=()=>{pick=pick==b.dataset.m?null:b.dataset.m;syncPick();preview()});
function run(){clearInterval(timer);
const up=id=>$(id).value.trim().toUpperCase(),s=ix[up('s')],t=ix[up('t')];tgt=t==null?-1:t;pick=null;syncPick();
const gone=new Set(up('r').split(/[\s,]+/).map(x=>ix[x]).filter(x=>x!=null));
if(s==null||t==null){$('out').textContent='Neuron not found. Pick a name from the list, such as AVAL.';return}
if(gone.has(s)||gone.has(t)){$('out').textContent='Start or target is removed. Restore it or pick another.';return}
const A=graph(gone),r=bfs(A,s),base=bfs(graph(new Set),s),k=+$('k').value,route=path(r,t),b=path(base,t);
const show=p=>p?p.map(i=>N[i]).join(' → ')+' ('+(p.length-1)+' steps)':'no path';
const count=x=>x.d.filter(v=>v>=0&&v<=k).length,fit=route&&route.length-1<=k,note=route&&!fit?`
That path is longer than your walk length, so the signal stops at step ${k} before reaching ${N[t]}.`:'';
$('out').textContent=`Shortest path: ${show(route)}
Cell types: ${route?route.map(i=>TY[T[i]].toLowerCase()).join(' → '):'n/a'}
Walks of length ${k}: ${walks(A,s,t,k)}
Neurons reached within ${k} steps: ${count(r)} of ${N.length}`+note+(gone.size?`

Before removal
Shortest path: ${show(b)}
Walks of length ${k}: ${walks(graph(new Set),s,t,k)}
Neurons reached within ${k} steps: ${count(base)}`:'');
const max=Math.min(k,Math.max(...r.d)),shown=fit?route:null;let step=0;draw(r.d,0,null,gone);
timer=setInterval(()=>{step++;if(step>max){clearInterval(timer);draw(r.d,max,shown,gone)}else draw(r.d,step,null,gone)},700)}
const near=(c,pts,e,r)=>{const b=c.getBoundingClientRect(),x=(e.clientX-b.left)*c.width/b.width,y=(e.clientY-b.top)*c.height/b.height;let best=-1,d=1e9;pts.forEach((p,i)=>{const q=Math.hypot(p[0]-x,p[1]-y);if(q<d){d=q;best=i}});return d<r?best:-1};
[[cv,P,30]].forEach(([c,pts,r])=>{
c.onclick=e=>{const i=near(c,pts,e,r);if(i>=0)choose(i)};
c.onmousemove=e=>{const i=near(c,pts,e,r),tip=$('tip');c.style.cursor=i>=0?'pointer':'default';if(i!=hov){hov=i;last&&draw(...last)}
tip.style.display=i>=0?'block':'none';if(i>=0){tip.textContent=N[i]+' · '+TY[T[i]].toLowerCase();tip.style.left=e.clientX+14+'px';tip.style.top=e.clientY+14+'px'}};
c.onmouseleave=()=>{$('tip').style.display='none';if(hov>=0){hov=-1;last&&draw(...last)}}});
let moved=0,pinch=0;const ptrs=new Map(),clampP=v=>Math.max(-1.5,Math.min(1.5,v));
const cc=e=>{const b=wc.getBoundingClientRect();return[(e.clientX-b.left)*WW/b.width,(e.clientY-b.top)*WH/b.height]};
const redraw=()=>last&&worm(...last);
function zoomAt(f,m){const z=Math.max(.6,Math.min(8,zoom*f)),r=z/zoom;panX=(m[0]-WW/2)-((m[0]-WW/2)-panX)*r;panY=(m[1]-WH/2)-((m[1]-WH/2)-panY)*r;zoom=z;redraw()}
const setView=(y,p)=>{yaw=y;pitch=p;zoom=1;panX=panY=0;redraw()};
wc.onwheel=e=>{e.preventDefault();zoomAt(Math.exp(-e.deltaY*.0015),cc(e))};
wc.oncontextmenu=e=>e.preventDefault();
wc.onpointerdown=e=>{ptrs.set(e.pointerId,[e.clientX,e.clientY]);if(ptrs.size==1){moved=0;pinch=0}else pinch=1;wc.setPointerCapture(e.pointerId);wc.style.cursor='grabbing'};
wc.onpointermove=e=>{const tip=$('tip');
if(ptrs.has(e.pointerId)){const o=ptrs.get(e.pointerId),n=[e.clientX,e.clientY],b=wc.getBoundingClientRect();tip.style.display='none';
if(ptrs.size==2){const ot=[...ptrs.entries()].find(([k])=>k!=e.pointerId)[1],d0=Math.hypot(o[0]-ot[0],o[1]-ot[1]),d1=Math.hypot(n[0]-ot[0],n[1]-ot[1]);ptrs.set(e.pointerId,n);
panX+=(n[0]-o[0])/2*WW/b.width;panY+=(n[1]-o[1])/2*WH/b.height;if(d0>0)zoomAt(d1/d0,cc({clientX:(n[0]+ot[0])/2,clientY:(n[1]+ot[1])/2}));else redraw();return}
const dx=n[0]-o[0],dy=n[1]-o[1];ptrs.set(e.pointerId,n);moved+=Math.abs(dx)+Math.abs(dy);
if(e.shiftKey||e.buttons&2){panX+=dx*WW/b.width;panY+=dy*WH/b.height}else{yaw+=dx*.01;pitch=clampP(pitch+dy*.01)}
redraw();return}
const i=near(wc,WP,e,12);wc.style.cursor=i>=0?'pointer':'grab';if(i!=hov){hov=i;last&&draw(...last)}
tip.style.display=i>=0?'block':'none';if(i>=0){tip.textContent=N[i]+' · '+TY[T[i]].toLowerCase();tip.style.left=e.clientX+14+'px';tip.style.top=e.clientY+14+'px'}};
wc.onpointerup=e=>{const was=ptrs.delete(e.pointerId);wc.style.cursor='grab';if(was&&!pinch&&moved<5&&e.button==0){const i=near(wc,WP,e,12);if(i>=0)choose(i)}if(!ptrs.size)pinch=0};
wc.onpointercancel=e=>{ptrs.delete(e.pointerId);if(!ptrs.size)pinch=0};
wc.onpointerleave=()=>{$('tip').style.display='none';if(hov>=0){hov=-1;last&&draw(...last)}};
wc.ondblclick=()=>setView(0,0);
$('zin').onclick=()=>zoomAt(1.4,[WW/2,WH/2]);$('zout').onclick=()=>zoomAt(1/1.4,[WW/2,WH/2]);
$('rv').onclick=()=>setView(0,0);$('sv').onclick=()=>setView(0,0);$('tv').onclick=()=>setView(0,1.5);
$('sp').onclick=()=>{spin=!spin;$('sp').classList.toggle('on',spin);(function t(){if(spin){yaw+=.01;redraw();requestAnimationFrame(t)}})()};
$('go').onclick=run;['s','t','k','m','r'].forEach(i=>$(i).onchange=preview);
$('clr').onclick=()=>{$('r').value='';preview()};
preview();
