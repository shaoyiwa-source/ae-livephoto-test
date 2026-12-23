// usage: node t1.js  (in /vercel/pw), serves /vercel/test.html on 8080
const {chromium}=require('playwright'); const fs=require('fs'); const http=require('http');
const html=fs.readFileSync('/vercel/test.html');
http.createServer((q,s)=>{ if(q.url==='/'||q.url.startsWith('/?')){ s.writeHead(200,{'content-type':'text/html; charset=utf-8'}); s.end(html);} else { s.writeHead(404); s.end(); } }).listen(8080);
const OUT='/vercel/shots'; fs.mkdirSync(OUT,{recursive:true});
const DB={}, FILES={}; let n=0;
const LOG=[];
(async()=>{
 const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:process.env.LANG2||'zh-TW'});
 await ctx.route('**/rest/v1/rpc/shoot_brief_*',async r=>{ const fn=r.request().url().split('/').pop(); const body=JSON.parse(r.request().postData()||'{}'); let res;
   if(fn==='shoot_brief_new'){ const id='t'+(++n).toString().padStart(9,'0'); DB[id]={key:body.p_key}; res={ok:true,id}; }
   else if(fn==='shoot_brief_save'){ const x=DB[body.p_id]; if(!x||x.key!==body.p_key) res={ok:false,err:'auth'}; else { x.data=body.p_data; x.tpl=body.p_tpl; x.sent=body.p_send; res={ok:true,id:body.p_id}; } }
   else if(fn==='shoot_brief_get'){ const x=DB[body.p_id]; res=x&&x.key===body.p_key?{ok:true,id:body.p_id,data:x.data,tpl:x.tpl,status:'sent'}:{ok:false,err:'auth'}; }
   LOG.push(fn); await r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(res)}); });
 await ctx.route('**/storage/v1/object/**',async r=>{ const u=r.request().url(); const m=u.match(/object\/(?:public\/)?shoot\/(.+)$/);
   if(r.request().method()==='POST'){ FILES[m[1]]=r.request().postDataBuffer(); LOG.push('up '+m[1]); return r.fulfill({status:200,contentType:'application/json',body:'{"Key":"x"}'}); }
   if(m&&FILES[m[1]]) return r.fulfill({status:200,contentType:/png$/.test(m[1])?'image/png':'image/jpeg',body:FILES[m[1]]});
   return r.continue(); });
 const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push('PAGEERR '+e.message)); p.on('console',m=>{ if(m.type()==='error') errs.push('CON '+m.text().slice(0,160)); });
 // make test images
 const ip=await ctx.newPage(); const imgs=[];
 for(let i=0;i<5;i++){ await ip.setContent(`<div style="width:900px;height:700px;background:linear-gradient(${i*70}deg,hsl(${i*60},60%,40%),hsl(${i*60+40},70%,70%));font:bold 120px sans-serif;color:#fff;display:grid;place-items:center">Dish ${i+1}</div>`); const f=`/vercel/img${i}.jpg`; await ip.screenshot({path:f,type:'jpeg',clip:{x:0,y:0,width:900,height:700}}); imgs.push(f); }
 await ip.close();
 const shot=async(name,full)=>{ await p.waitForTimeout(350); await p.screenshot({path:`${OUT}/${name}.png`,fullPage:!!full}); };
 await p.goto('http://localhost:8080/?brief'); await p.waitForSelector('#lbBrief .bfType'); await shot('s0');
 await p.click('[data-type=menu]'); await shot('s0b'); await p.click('#bfNext');
 await p.click('#bfNext'); await shot('s1err');
 await p.fill('[data-b="brand.name"]','小禾咖啡'); await p.fill('[data-b="brand.tagline"]','台南巷弄裡的手沖咖啡和季節甜點'); await p.fill('[data-b="brand.about"]','2019 年從一台手沖壺開始。我們只用小農豆，甜點每天現做。');
 await p.setInputFiles('#bfLogoIn',imgs[4]); await p.waitForTimeout(500); await shot('s1',true); await p.click('#bfNext');
 await p.click('[data-v="溫暖手作"]'); await p.click('[data-v="清新自然"]'); await p.click('[data-skin=sand]'); await p.click('[data-color="#2f5d50"]');
 await p.fill('[data-b="look.refs.0.url"]','https://www.example.com'); await p.fill('[data-b="look.refs.0.why"]','照片很大、訂位很簡單');
 await shot('s2',true); await p.click('#bfNext');
 await p.click('[data-pastebtn=items]'); await p.fill('[data-pastebox=items] textarea','分類\t品名\t價格\t說明\n咖啡\t經典拿鐵\tNT$150\t小農豆、燕麥奶可換\n咖啡\t耶加雪菲手沖\tNT$180\t花香、柑橘\n甜點\t檸檬塔\tNT$120\t每天限量 12 個');
 await p.click('[data-pastego=items]'); await p.waitForTimeout(300);
 const ph=await p.$$('[data-iph]'); await ph[0].setInputFiles(imgs[0]); await p.waitForTimeout(300); const ph2=await p.$$('[data-iph]'); await ph2[2].setInputFiles(imgs[1]);
 await p.fill('[data-b="extra.hours"]','週二至週日 11:00–21:00，週一公休'); await p.click('[data-multi="extra.booking"] [data-v="線上訂位"]'); await p.click('[data-multi="extra.booking"] [data-v="LINE"]');
 await shot('s3',true); await p.click('#bfNext');
 await p.setInputFiles('#bfPhIn',[imgs[2],imgs[3]]); await p.waitForTimeout(800); await shot('s4',true); await p.click('#bfNext');
 await p.click('#bfNext'); await shot('s5err');
 await p.fill('[data-b="contact.person"]','王小禾'); await p.fill('[data-b="contact.email"]','lbtest-brief@example.com'); await p.fill('[data-b="contact.phone"]','06-1234567'); await p.fill('[data-b="contact.ig"]','@hoecafe'); await p.fill('[data-b="contact.handle"]','HoeCafe!');
 await p.check('input[value=ecpay]'); await p.check('input[value=design]'); await shot('s5',true); await p.click('#bfNext');
 await shot('s6',true); await p.click('#bfNext'); await p.waitForSelector('#bfBuild',{timeout:15000}); await shot('s7');
 const id=Object.keys(DB)[0]; fs.writeFileSync(OUT+'/tpl.txt',DB[id].tpl); fs.writeFileSync(OUT+'/data.json',JSON.stringify(DB[id].data,null,1));
 await p.click('#bfBuild'); await p.waitForTimeout(1500); await shot('b0');
 const ok=await p.waitForSelector('#lbBriefBanner',{timeout:240000}).then(()=>1).catch(()=>0);
 await shot('b1'); await p.waitForTimeout(1500);
 const vals=await p.evaluate(()=>{ const o={}; try{o.tA=typeof ABOUT; o.ext=JSON.stringify(ABOUT.ext||null).slice(0,600); o.th=ABOUT.th;}catch(e){o.eA=e.message}
   try{o.tS=typeof S; o.works=S.works.map(w=>[w.title,w.price,w.sec,w.med].join('|'));}catch(e){o.eS=e.message}
   for(const id of ['fTitle','fArtist','aTag','aBio','aIg','aMail','aColor','aTpl']){ const e=document.getElementById(id); o[id]=e&&e.value; }
   try{o.logo=!!(document.getElementById('aLogo').files||[]).length; o.logoPv=(document.getElementById('aLogoPv')||{}).outerHTML.slice(0,200);}catch(e){}
   const g=document.getElementById('vGallery'); o.gal=g&&g.innerText.replace(/\s+/g,' ').slice(0,1200); o.ov=!!document.getElementById('lbBuildOv'); return o; });
 await shot('b2',true);
 console.log(JSON.stringify({ok,vals,LOG:LOG.slice(0,40),errs:errs.slice(0,20)},null,1));
 await b.close(); process.exit(0);
})().catch(e=>{ console.log('FATAL',e.message, JSON.stringify(LOG)); process.exit(1); });
