// convert /vercel/shots/*.png -> montage jpgs  (node shots.js name1,name2 out.jpg scale)
const {chromium}=require('playwright'); const fs=require('fs');
(async()=>{ const names=process.argv[2].split(','), out=process.argv[3], sc=+process.argv[4]||0.5, crop=+process.argv[5]||1800;
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:100,height:100}});
 const imgs=names.map(n=>'data:image/png;base64,'+fs.readFileSync('/vercel/shots/'+n+'.png').toString('base64'));
 await p.setContent(`<body style="margin:0;background:#444;display:flex;gap:6px;align-items:flex-start">${imgs.map(s=>`<div style="width:${780*sc}px;max-height:${crop*sc}px;overflow:hidden"><img src="${s}" style="width:${780*sc}px"></div>`).join('')}</body>`);
 await p.waitForTimeout(300); const el=await p.$('body'); const bb=await el.boundingBox();
 await p.setViewportSize({width:Math.ceil(names.length*(780*sc+6)),height:Math.ceil(crop*sc)});
 await p.screenshot({path:out,type:'jpeg',quality:55,fullPage:true}); await b.close(); })();
