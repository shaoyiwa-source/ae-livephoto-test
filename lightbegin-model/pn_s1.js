/* 紙張偵測小模型（純 JS，不用外部套件）。PN.load(url) 後 PN.quad(canvas) → [[x,y]×4] 原圖座標（TL TR BR BL）或 null */
window.PN=(function(){
  const LAYERS=[{"n": "e0.0", "o": 8, "i": 3, "s": 2, "k": 3}, {"n": "e0.1", "o": 8, "i": 8, "s": 1, "k": 3}, {"n": "e1.0", "o": 16, "i": 8, "s": 2, "k": 3}, {"n": "e1.1", "o": 16, "i": 16, "s": 1, "k": 3}, {"n": "e2.0", "o": 24, "i": 16, "s": 2, "k": 3}, {"n": "e2.1", "o": 24, "i": 24, "s": 1, "k": 3}, {"n": "e3.0", "o": 32, "i": 24, "s": 2, "k": 3}, {"n": "e3.1", "o": 32, "i": 32, "s": 1, "k": 3}, {"n": "e4.0", "o": 48, "i": 32, "s": 2, "k": 3}, {"n": "e4.1", "o": 48, "i": 48, "s": 1, "k": 3}, {"n": "e4.2", "o": 48, "i": 48, "s": 1, "k": 3}, {"n": "d3", "o": 32, "i": 80, "s": 1, "k": 3}, {"n": "d2", "o": 24, "i": 56, "s": 1, "k": 3}, {"n": "d1", "o": 16, "i": 40, "s": 1, "k": 3}, {"n": "d0", "o": 8, "i": 24, "s": 1, "k": 3}, {"n": "out", "o": 1, "i": 8, "s": 1, "k": 1}];
  let W=null, loading=null;
  function f16(buf){ const u=new Uint16Array(buf), o=new Float32Array(u.length);
    for(let i=0;i<u.length;i++){ const h=u[i], s=(h&0x8000)?-1:1, e=(h>>10)&31, f=h&1023; o[i]= e===0? s*f*5.960464477539063e-8 : e===31? (f?NaN:s*Infinity) : s*Math.pow(2,e-15)*(1+f/1024); } return o; }
  async function load(url){ if(W) return; if(!loading) loading=(async()=>{ const r=await fetch(url); if(!r.ok) throw new Error("model "+r.status); const buf=await r.arrayBuffer();
      const hd=new Uint32Array(buf,0,2), n8=hd[0], n16=hd[1], q=new Int8Array(buf,8,n8), off16=8+n8+((8+n8)%2), h=f16(buf.slice(off16,off16+n16*2)); let p8=0,p16=0, w={};
      for(const L of LAYERS){ const k=L.k||3, per=L.i*k*k, n=L.o*per, ww=new Float32Array(n), sc=h.subarray(p16,p16+L.o), b=h.slice(p16+L.o,p16+2*L.o);
        for(let o=0;o<L.o;o++){ const s=sc[o]; for(let t=0;t<per;t++) ww[o*per+t]=q[p8+o*per+t]*s; }
        w[L.n]={w:ww,b,L}; p8+=n; p16+=2*L.o; } W=w; })(); await loading; }
  /* 3x3 卷積（pad 1）＋ReLU；x: [C,H,W] */
  function conv(x,C,H,Wd,l,relu){ const {w,b,L}=l, s=L.s, k=L.k||3, Ho=s===2?(H+1)>>1:H, Wo=s===2?(Wd+1)>>1:Wd, O=L.o, y=new Float32Array(O*Ho*Wo), HW=Ho*Wo;
    for(let o=0;o<O;o++){ const bo=b[o], yo=o*HW; for(let i=0;i<HW;i++) y[yo+i]=bo; }
    if(k===1){ for(let o=0;o<O;o++){ const yo=o*HW; for(let c=0;c<C;c++){ const wv=w[o*C+c], xc=c*H*Wd; for(let i=0;i<HW;i++) y[yo+i]+=wv*x[xc+i]; } } }
    else for(let c=0;c<C;c++){ const xc=c*H*Wd;
      for(let ky=0;ky<3;ky++) for(let kx=0;kx<3;kx++){
        for(let o=0;o<O;o++){ const wv=w[((o*C+c)*3+ky)*3+kx]; if(wv===0) continue; const yo=o*HW;
          for(let oy=0;oy<Ho;oy++){ const iy=oy*s+ky-1; if(iy<0||iy>=H) continue; const xr=xc+iy*Wd, yr=yo+oy*Wo;
            let ox0=0; if(kx-1<0) ox0=1; let ox1=Wo; while(ox1>0&&(ox1-1)*s+kx-1>=Wd) ox1--;
            if(s===1){ const d=xr+kx-1; for(let ox=ox0;ox<ox1;ox++) y[yr+ox]+=wv*x[d+ox]; }
            else{ const d=xr+kx-1; for(let ox=ox0;ox<ox1;ox++) y[yr+ox]+=wv*x[d+2*ox]; } } } } }
    if(relu) for(let i=0;i<y.length;i++) if(y[i]<0) y[i]=0;
    return [y,O,Ho,Wo]; }
  function up(x,C,H,Wd,Ht,Wt){ const y=new Float32Array(C*Ht*Wt), sy=H/Ht, sx=Wd/Wt;
    for(let oy=0;oy<Ht;oy++){ let fy=(oy+.5)*sy-.5; if(fy<0) fy=0; const y0=Math.floor(fy), y1=Math.min(H-1,y0+1), ay=fy-y0;
      for(let ox=0;ox<Wt;ox++){ let fx=(ox+.5)*sx-.5; if(fx<0) fx=0; const x0=Math.floor(fx), x1=Math.min(Wd-1,x0+1), ax=fx-x0;
        for(let c=0;c<C;c++){ const b=c*H*Wd; y[(c*Ht+oy)*Wt+ox]=(x[b+y0*Wd+x0]*(1-ax)+x[b+y0*Wd+x1]*ax)*(1-ay)+(x[b+y1*Wd+x0]*(1-ax)+x[b+y1*Wd+x1]*ax)*ay; } } }
    return y; }
  const cat=(a,b)=>{ const y=new Float32Array(a.length+b.length); y.set(a,0); y.set(b,a.length); return y; };
  function run(canvas){ const S=256, t=document.createElement("canvas"); t.width=S; t.height=S; const g=t.getContext("2d",{willReadFrequently:true}); g.imageSmoothingQuality="high"; g.drawImage(canvas,0,0,S,S);
    const d=g.getImageData(0,0,S,S).data, x=new Float32Array(3*S*S), M=[.485,.456,.406], SD=[.229,.224,.225];
    for(let i=0;i<S*S;i++) for(let c=0;c<3;c++) x[c*S*S+i]=(d[i*4+c]/255-M[c])/SD[c];
    let a=[x,3,S,S]; const st={};
    const seq=(nm,n)=>{ for(let j=0;j<n;j++) a=conv(a[0],a[1],a[2],a[3],W[nm+"."+j],true); st[nm]=a; };
    seq("e0",2); seq("e1",2); seq("e2",2); seq("e3",2); seq("e4",3);
    const dec=(nm,skip)=>{ const s=st[skip], u=up(a[0],a[1],a[2],a[3],s[2],s[3]); a=conv(cat(u,s[0]),a[1]+s[1],s[2],s[3],W[nm],true); };
    dec("d3","e3"); dec("d2","e2"); dec("d1","e1"); dec("d0","e0");
    a=conv(a[0],a[1],a[2],a[3],W.out,false);
    const P=new Float32Array(a[2]*a[3]); for(let i=0;i<P.length;i++) P[i]=1/(1+Math.exp(-a[0][i]));
    return {P,H:a[2],W:a[3]}; }
  /* 第二種擬法：邊界點用機率圖梯度分成上下左右四組，各組 RANSAC 擬一條線（貼畫面邊的點不算；整邊都貼畫面邊就用畫面邊） */
  function quadLines(P,H,Wd,pts){ let cx=0,cy=0; pts.forEach(p=>{cx+=p[0];cy+=p[1];}); cx/=pts.length; cy/=pts.length;
    const G={T:[],B:[],L:[],R:[]}; let xmin=1e9,xmax=-1e9,ymin=1e9,ymax=-1e9;
    for(const p of pts){ const x=Math.min(Wd-2,Math.max(1,Math.floor(p[0]))), y=Math.min(H-2,Math.max(1,Math.floor(p[1])));
      const gx=P[y*Wd+x+1]-P[y*Wd+x-1], gy=P[(y+1)*Wd+x]-P[(y-1)*Wd+x]; xmin=Math.min(xmin,p[0]); xmax=Math.max(xmax,p[0]); ymin=Math.min(ymin,p[1]); ymax=Math.max(ymax,p[1]);
      const bd=p[0]<1.6||p[1]<1.6||p[0]>Wd-1.6||p[1]>H-1.6; const k=Math.abs(gy)>=Math.abs(gx)?(p[1]<cy?"T":"B"):(p[0]<cx?"L":"R"); G[k].push([p[0],p[1],bd]); }
    const S=Math.max(xmax-xmin,ymax-ymin); let seed=11; const rnd=()=>{ seed=(seed*16807)%2147483647; return seed/2147483647; }; const Ls={};
    for(const k of ["T","B","L","R"]){ const all=G[k], q=all.filter(p=>!p[2]), span=(k==="T"||k==="B")?(xmax-xmin):(ymax-ymin);
      if(q.length<.15*span){ Ls[k]= k==="T"?[[0,0],[1,0]] : k==="B"?[[0,H],[1,0]] : k==="L"?[[0,0],[0,1]] : [[Wd,0],[0,1]]; continue; }
      let best=null,bc=0; for(let it=0;it<150;it++){ const a=q[Math.floor(rnd()*q.length)], b=q[Math.floor(rnd()*q.length)], dx=b[0]-a[0], dy=b[1]-a[1], L=Math.hypot(dx,dy); if(L<S*.1) continue;
        const nx=-dy/L, ny=dx/L; let n=0; const inl=[]; for(const p of q){ if(Math.abs((p[0]-a[0])*nx+(p[1]-a[1])*ny)<1.2){ n++; inl.push(p); } } if(n>bc){ bc=n; best=inl; } }
      if(!best) return null; let mx=0,my=0; best.forEach(p=>{mx+=p[0];my+=p[1];}); mx/=bc; my/=bc; let sxx=0,syy=0,sxy=0; best.forEach(p=>{ const dx=p[0]-mx, dy=p[1]-my; sxx+=dx*dx; syy+=dy*dy; sxy+=dx*dy; });
      const th=.5*Math.atan2(2*sxy,sxx-syy); Ls[k]=[[mx,my],[Math.cos(th),Math.sin(th)]]; }
    const X=(l1,l2)=>{ const [p1,d1]=l1,[p2,d2]=l2, det=d1[0]*(-d2[1])-d1[1]*(-d2[0]); if(Math.abs(det)<1e-6) return null; const rx=p2[0]-p1[0], ry=p2[1]-p1[1], t=(rx*(-d2[1])-ry*(-d2[0]))/det; return [p1[0]+d1[0]*t,p1[1]+d1[1]*t]; };
    const c=[X(Ls.T,Ls.L),X(Ls.T,Ls.R),X(Ls.B,Ls.R),X(Ls.B,Ls.L)]; if(c.some(v=>!v||v[0]<-.15*Wd||v[0]>1.15*Wd||v[1]<-.15*H||v[1]>1.15*H)) return null; return c; }
  function polyIoU(P,H,Wd,c){ let I=0,U=0; const inside=(x,y)=>{ let s=0; for(let i=0;i<4;i++){ const a=c[i], b=c[(i+1)%4]; const v=(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]); s+= v>0?1:v<0?-1:0; } return Math.abs(s)===4; };
    for(let y=0;y<H;y++) for(let x=0;x<Wd;x++){ const m=P[y*Wd+x]>.5, q=inside(x+.5,y+.5); if(m&&q) I++; if(m||q) U++; } return U?I/U:0; }
  /* 機率圖 → 四邊形 */
  function quadOf(P,H,Wd){ const m=new Uint8Array(H*Wd); for(let i=0;i<m.length;i++) m[i]=P[i]>.5?1:0;
    const lab=new Int32Array(H*Wd).fill(-1); let best=-1,bestN=0; const q=new Int32Array(H*Wd);
    for(let s=0;s<m.length;s++){ if(!m[s]||lab[s]>=0) continue; let h=0,t=0; q[t++]=s; lab[s]=s; let n=0;
      while(h<t){ const p=q[h++]; n++; const y=(p/Wd)|0, x=p-y*Wd; const nb=[x>0?p-1:-1,x<Wd-1?p+1:-1,y>0?p-Wd:-1,y<H-1?p+Wd:-1]; for(const r of nb){ if(r>=0&&m[r]&&lab[r]<0){ lab[r]=s; q[t++]=r; } } }
      if(n>bestN){ bestN=n; best=s; } }
    if(best<0||bestN<.12*H*Wd) return null;
    const pts=[]; for(let y=0;y<H;y++) for(let x=0;x<Wd;x++){ const p=y*Wd+x; if(lab[p]!==best) continue;
      if(x===0||y===0||x===Wd-1||y===H-1||lab[p-1]!==best||lab[p+1]!==best||lab[p-Wd]!==best||lab[p+Wd]!==best) pts.push([x+.5,y+.5]); }
    /* 凸包 → 簡化 → 挑面積最大的 4 個頂點（缺角、凹口都被凸包補起來）→ 每條邊用附近輪廓點重新擬直線 */
    const P2=pts.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]), cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
    const lo=[],hi=[]; for(const p of P2){ while(lo.length>=2&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0) lo.pop(); lo.push(p); }
    for(let k=P2.length-1;k>=0;k--){ const p=P2[k]; while(hi.length>=2&&cr(hi[hi.length-2],hi[hi.length-1],p)<=0) hi.pop(); hi.push(p); }
    let hv=lo.slice(0,-1).concat(hi.slice(0,-1)); if(hv.length<4) return null;
    const per=hv.reduce((s,p,k)=>s+Math.hypot(p[0]-hv[(k+1)%hv.length][0],p[1]-hv[(k+1)%hv.length][1]),0);
    for(let e=.002; hv.length>14&&e<.06; e+=.002){ /* 去掉對形狀影響最小的頂點 */
      let ch=true; while(ch&&hv.length>4){ ch=false; for(let k=0;k<hv.length;k++){ const a=hv[(k+hv.length-1)%hv.length], b=hv[k], c2=hv[(k+1)%hv.length];
        const d=Math.abs(cr(a,c2,b))/(Math.hypot(c2[0]-a[0],c2[1]-a[1])||1); if(d<e*per){ hv.splice(k,1); ch=true; break; } } } }
    const n=hv.length, ar=(A,B,C,D)=>Math.abs(cr(A,B,C)+cr(A,C,D))/2; let bA=-1, c=null;
    for(let a=0;a<n;a++) for(let b=a+1;b<n;b++) for(let d=b+1;d<n;d++) for(let e=d+1;e<n;e++){ const v=ar(hv[a],hv[b],hv[d],hv[e]); if(v>bA){ bA=v; c=[hv[a],hv[b],hv[d],hv[e]]; } }
    { const s=c.map(p=>p[0]+p[1]), df=c.map(p=>p[0]-p[1]), ix=f=>c[f]; const am=(arr,mx)=>arr.indexOf(mx?Math.max(...arr):Math.min(...arr));
      c=[ix(am(s,0)),ix(am(df,1)),ix(am(s,1)),ix(am(df,0))]; }
    const L=[];
    for(let i=0;i<4;i++){ const a=c[i], b=c[(i+1)%4], vx=b[0]-a[0], vy=b[1]-a[1], len=Math.hypot(vx,vy)||1, ux=vx/len, uy=vy/len;
      const sel=pts.filter(p=>{ const t=(p[0]-a[0])*ux+(p[1]-a[1])*uy, dd=-(p[0]-a[0])*uy+(p[1]-a[1])*ux; const bd=p[0]<1.5||p[1]<1.5||p[0]>Wd-1.5||p[1]>H-1.5; return t>.1*len&&t<.9*len&&Math.abs(dd)<Math.max(2,.03*len)&&!bd; });
      if(sel.length<8){ L.push([a,[ux,uy]]); continue; }
      let mx=0,my=0; sel.forEach(p=>{mx+=p[0];my+=p[1];}); mx/=sel.length; my/=sel.length; let sxx=0,syy=0,sxy=0; sel.forEach(p=>{ const dx=p[0]-mx, dy=p[1]-my; sxx+=dx*dx; syy+=dy*dy; sxy+=dx*dy; });
      const th=.5*Math.atan2(2*sxy,sxx-syy); L.push([[mx,my],[Math.cos(th),Math.sin(th)]]); }
    const nc=[]; for(let i=0;i<4;i++){ const [p1,d1]=L[(i+3)%4], [p2,d2]=L[i], det=d1[0]*(-d2[1])-d1[1]*(-d2[0]); if(Math.abs(det)<1e-6){ nc.push(c[i]); continue; }
      const rx=p2[0]-p1[0], ry=p2[1]-p1[1], t=(rx*(-d2[1])-ry*(-d2[0]))/det; nc.push([p1[0]+d1[0]*t,p1[1]+d1[1]*t]); }
    c=nc;
    { const c2=quadLines(P,H,Wd,pts), i1=polyIoU(P,H,Wd,c), i2=c2?polyIoU(P,H,Wd,c2):0; if(c2&&i2>=i1-.03){ c=c2; PN.conf=i2; } else PN.conf=i1; }
    return c.map(p=>[p[0]/Wd,p[1]/H]); }
  /* 全解析度貼邊微調（修小角度歪斜）：沿每邊取 48 點，在法線 ±2% 找最強亮度變化，RANSAC 擬線，偏離 >3° 不採用 */
  function refine(canvas,q){ const S0=1400, sc=Math.min(1,S0/Math.max(canvas.width,canvas.height)), W=Math.round(canvas.width*sc), H=Math.round(canvas.height*sc);
    const t=document.createElement("canvas"); t.width=W; t.height=H; const g=t.getContext("2d",{willReadFrequently:true}); g.filter="blur(1.2px)"; g.drawImage(canvas,0,0,W,H);
    const d=g.getImageData(0,0,W,H).data, G=new Float32Array(W*H); for(let i=0;i<W*H;i++) G[i]=.299*d[i*4]+.587*d[i*4+1]+.114*d[i*4+2];
    const smp=(x,y)=>{ const x0=Math.floor(x), y0=Math.floor(y), ax=x-x0, ay=y-y0, p=y0*W+x0; return (G[p]*(1-ax)+G[p+1]*ax)*(1-ay)+(G[p+W]*(1-ax)+G[p+W+1]*ax)*ay; };
    const Q=q.map(p=>[p[0]*sc,p[1]*sc]), S=Math.max(W,H), cx=(Q[0][0]+Q[1][0]+Q[2][0]+Q[3][0])/4, cy=(Q[0][1]+Q[1][1]+Q[2][1]+Q[3][1])/4, R=Math.round(.02*S), L=[];
    let seed=7; const rnd=()=>{ seed=(seed*16807)%2147483647; return seed/2147483647; };
    for(let i=0;i<4;i++){ const a=Q[i], b=Q[(i+1)%4], vx=b[0]-a[0], vy=b[1]-a[1], len=Math.hypot(vx,vy)||1, ux=vx/len, uy=vy/len; let nx=-uy, ny=ux; if((cx-a[0])*nx+(cy-a[1])*ny<0){ nx=-nx; ny=-ny; }
      const pts=[];
      for(let k=0;k<48;k++){ const tt=.08+.84*k/47, px=a[0]+vx*tt, py=a[1]+vy*tt, prof=[]; let okc=0;
        for(let o=-R;o<=R;o++){ const x=px+nx*o, y=py+ny*o, ok=x>=1&&y>=1&&x<W-2&&y<H-2; prof.push(ok?smp(x,y):NaN); if(ok) okc++; }
        if(okc<prof.length*.6) continue; let bk=-1,bv=0;
        for(let j=1;j<prof.length-1;j++){ const gv=Math.abs(prof[j+1]-prof[j-1])/2; if(!(gv>=0)) continue; const o=j-R, w=gv*Math.exp(-Math.pow(o/(R*.7),2)); if(w>bv){ bv=w; bk=j; } }
        if(bk<0||bv<2) continue; const o=bk-R; pts.push([px+nx*o,py+ny*o]); }
      if(pts.length<48*.4){ L.push([a,[ux,uy]]); continue; }
      let best=null, bc=0; const tol=Math.max(1.5,S*.0015);
      for(let it=0;it<80;it++){ const p1=pts[Math.floor(rnd()*pts.length)], p2=pts[Math.floor(rnd()*pts.length)], dx=p2[0]-p1[0], dy=p2[1]-p1[1], ln=Math.hypot(dx,dy); if(ln<len*.2) continue;
        const mx=-dy/ln, my=dx/ln; const inl=pts.filter(p=>Math.abs((p[0]-p1[0])*mx+(p[1]-p1[1])*my)<tol); if(inl.length>bc){ bc=inl.length; best=inl; } }
      if(!best||bc<pts.length*.5){ L.push([a,[ux,uy]]); continue; }
      let mx=0,my=0; best.forEach(p=>{mx+=p[0];my+=p[1];}); mx/=bc; my/=bc; let sxx=0,syy=0,sxy=0; best.forEach(p=>{ const dx=p[0]-mx, dy=p[1]-my; sxx+=dx*dx; syy+=dy*dy; sxy+=dx*dy; });
      const th=.5*Math.atan2(2*sxy,sxx-syy); let dx=Math.cos(th), dy=Math.sin(th); if(dx*ux+dy*uy<0){ dx=-dx; dy=-dy; }
      if(Math.acos(Math.min(1,Math.abs(dx*ux+dy*uy)))*180/Math.PI>3){ L.push([a,[ux,uy]]); continue; }
      L.push([[mx,my],[dx,dy]]); }
    const out=[]; for(let i=0;i<4;i++){ const [p1,d1]=L[(i+3)%4], [p2,d2]=L[i], det=d1[0]*(-d2[1])-d1[1]*(-d2[0]); if(Math.abs(det)<1e-6){ out.push(Q[i]); continue; }
      const rx=p2[0]-p1[0], ry=p2[1]-p1[1], tt=(rx*(-d2[1])-ry*(-d2[0]))/det; out.push([p1[0]+d1[0]*tt,p1[1]+d1[1]*tt]); }
    if(out.some(p=>!isFinite(p[0])||!isFinite(p[1]))) return q;
    return out.map(p=>[p[0]/sc,p[1]/sc]); }
  async function quad(canvas,url){ await load(url); const r=run(canvas); const q=quadOf(r.P,r.H,r.W); PN.last=r; if(!q) return null; return refine(canvas,q.map(p=>[p[0]*canvas.width,p[1]*canvas.height])); }
  return {load,quad,run,quadOf,refine};
})();
