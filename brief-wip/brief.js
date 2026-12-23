/* patch 479：客人需求表單（/?brief）＋把表單資料直接帶進建站流程（/?brief=ID&k=KEY&build=1） */
(function(){
"use strict";
const Q=new URLSearchParams(location.search);
if(!Q.has("brief")) return;
const BID=(Q.get("brief")||"").toLowerCase().replace(/[^a-z0-9]/g,""), BKEY=Q.get("k")||"";
const SBU=(typeof SB!=="undefined"&&SB)||"https://dmpakormfqazmjferaqs.supabase.co";
const AK=(typeof KEY!=="undefined"&&KEY)||"";
const H={apikey:AK,Authorization:"Bearer "+AK};
let EN=false; try{ EN=(Q.get("lang")||localStorage.getItem("ae_lang")||"").slice(0,2)==="en"; }catch(e){}
const T=(z,e)=>EN?e:z;
const P=a=>Array.isArray(a)?(EN?a[1]:a[0]):a;
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const LINE="https://line.me/R/ti/p/@aeuniversecreation";

async function rpc(fn,body){ const r=await fetch(`${SBU}/rest/v1/rpc/${fn}`,{method:"POST",headers:{...H,"Content-Type":"application/json"},body:JSON.stringify(body)}); if(!r.ok) throw new Error("rpc "+r.status); return r.json(); }
const pub=p=>`${SBU}/storage/v1/object/public/shoot/${p}`;

/* ---------- 八類網站 ---------- */
const IC={
 art:'<path d="M4 5h16v14H4z"/><path d="M4 15l4-4 4 4 3-3 5 5"/><circle cx="15.5" cy="9" r="1.5"/>',
 menu:'<path d="M7 3v8a2 2 0 0 0 4 0V3M9 11v10"/><path d="M17 3c-2 2-2 6 0 8v10"/>',
 shop:'<path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
 book:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/><path d="M9 15l2 2 4-4"/>',
 course:'<path d="M3 9l9-4 9 4-9 4z"/><path d="M7 11v5c3 2 7 2 10 0v-5"/>',
 stay:'<path d="M3 18V8M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11" r="1.6"/>',
 venue:'<path d="M3 10l9-6 9 6"/><path d="M5 10v9M9 10v9M15 10v9M19 10v9M3 20h18"/>',
 corp:'<rect x="4" y="3" width="10" height="18"/><path d="M14 9h6v12h-6M7 7h4M7 11h4M7 15h4"/>'
};
const SEC_ALL={hero:["首頁大圖","Hero banner"],about:["關於我們","About"],list:["主要清單","Main list"],offers:["服務／方案","Services / plans"],gallery:["照片集","Photo gallery"],news:["最新消息","News"],reviews:["顧客評價","Reviews"],faq:["常見問題","FAQ"],map:["地圖與交通","Map & directions"],contact:["聯絡我們","Contact"],action:["預約／購買按鈕","Book / buy button"]};
const TYPES={
 art:{n:["作品展示","Portfolio"],d:["藝術家、攝影、刺青、設計","Artists, photographers, tattoo, design"],tpl:"art",use:"art",
  lists:[{k:"items",n:["作品清單","Works"],one:["作品","Work"],photo:true,cols:[["name",["作品名稱","Title"],1],["cat",["系列","Series"]],["year",["年份","Year"]],["medium",["媒材","Medium"]],["size",["尺寸","Size"]],["price",["售價","Price"]],["status",["狀態","Status"],0,"sel",[["可收藏","Available"],["已售出","Sold"],["非賣品","Not for sale"]]],["desc",["作品說明","Description"],0,"ta"]]}],
  extra:[["services",["服務或方案","Services you offer"],"ta",["例：委託創作 NT$8,000 起、圖像授權、繪畫課","e.g. Commissions from US$250, licensing, classes"]],["history",["經歷","Exhibitions & awards"],"ta",["一行一筆：2025｜台北個展《光》","One per line: 2025 | Solo show \"Light\", Taipei"]]],
  sec:["hero","list","about","offers","faq","contact"]},
 menu:{n:["菜單訂位＋點菜","Restaurant & menu"],d:["餐廳、咖啡店、甜點、酒吧","Restaurants, cafés, bakeries, bars"],tpl:"cafe",use:"biz",
  lists:[{k:"items",n:["菜單","Menu"],one:["餐點","Dish"],photo:true,cols:[["cat",["分類","Category"]],["name",["品名","Dish"],1],["price",["價格","Price"]],["desc",["說明（食材、份量、辣度）","Description"],0,"ta"]]}],
  extra:[["hours",["營業時間","Opening hours"],"ta",["例：週二至週日 11:00–21:00，週一公休","e.g. Tue–Sun 11:00–21:00, closed Mon"]],["booking",["訂位方式","How guests book"],"multi",[["線上訂位","Online booking"],["電話","Phone"],["LINE","LINE"],["不用訂位","No booking"]]],["seats",["座位數／每個時段可訂幾組","Seats / tables per time slot"],"text"],["order",["點餐方式","Ordering"],"multi",[["內用掃碼點餐","Order at the table"],["線上外帶","Online takeaway"],["外送","Delivery"],["只要看菜單","Menu only"]]],["rules",["訂位須知","Booking rules"],"ta",["例：訂金、低消、用餐時間","e.g. deposit, minimum spend, time limit"]]],
  sec:["hero","list","about","gallery","reviews","map","contact","action"]},
 shop:{n:["商品購物","Online shop"],d:["品牌商品、手作、選物","Brands, handmade, curated goods"],tpl:"shop",use:"biz",
  lists:[{k:"items",n:["商品清單","Products"],one:["商品","Product"],photo:true,cols:[["cat",["分類","Category"]],["name",["商品名稱","Product"],1],["price",["價格","Price"]],["spec",["規格／選項","Options"]],["stock",["庫存","Stock"]],["desc",["說明","Description"],0,"ta"]]}],
  extra:[["ship",["運送方式","Shipping"],"multi",[["宅配","Home delivery"],["超商取貨","Convenience store pickup"],["自取","Pickup"],["海外寄送","International"]]],["shipfee",["運費規則","Shipping fees"],"text",["例：滿 NT$1,000 免運","e.g. Free shipping over $50"]],["returns",["退換貨規則","Returns"],"ta"]],
  sec:["hero","list","about","reviews","faq","contact","action"]},
 book:{n:["預約服務","Bookings"],d:["美甲、美髮、按摩、攝影、諮詢","Salons, spas, photo shoots, consulting"],tpl:"nail",use:"biz",
  lists:[{k:"items",n:["服務項目","Services"],one:["服務","Service"],photo:true,cols:[["cat",["分類","Category"]],["name",["服務名稱","Service"],1],["dur",["時長","Duration"]],["price",["價格","Price"]],["desc",["說明","Description"],0,"ta"]]}],
  extra:[["days",["可預約的日子","Open days"],"multi",[["週一","Mon"],["週二","Tue"],["週三","Wed"],["週四","Thu"],["週五","Fri"],["週六","Sat"],["週日","Sun"]]],["time",["可預約時間","Booking hours"],"text",["例：10:00–20:00","e.g. 10:00–20:00"]],["staff",["服務人員","Staff"],"ta",["一行一位，可不填","One per line (optional)"]],["cancel",["改期／取消規則","Reschedule / cancel policy"],"ta"]],
  sec:["hero","list","about","gallery","reviews","faq","contact","action"]},
 course:{n:["課程報名","Classes"],d:["才藝班、工作坊、線上課","Workshops, lessons, online courses"],tpl:"shop",use:"biz",
  lists:[{k:"items",n:["課程","Classes"],one:["課程","Class"],photo:true,cols:[["cat",["分類","Category"]],["name",["課程名稱","Class"],1],["date",["日期／時間","Date / time"]],["count",["堂數","Sessions"]],["seats",["名額","Seats"]],["price",["價格","Price"]],["place",["地點／線上","Location / online"]],["desc",["說明","Description"],0,"ta"]]}],
  extra:[["teacher",["講師介紹","About the teacher"],"ta"],["notice",["報名須知","Before you sign up"],"ta",["例：退費規則、需自備的東西","e.g. refunds, what to bring"]]],
  sec:["hero","list","about","reviews","faq","contact","action"]},
 stay:{n:["訂房旅宿","Stays & lodging"],d:["民宿、旅館、露營區","B&Bs, hotels, campsites"],tpl:"nail",use:"biz",
  lists:[{k:"items",n:["房型","Rooms"],one:["房型","Room"],photo:true,cols:[["name",["房型名稱","Room"],1],["guests",["可住人數","Guests"]],["bed",["床型","Beds"]],["wk",["平日價","Weekday price"]],["we",["假日價","Weekend price"]],["amen",["設備","Amenities"]],["desc",["說明","Description"],0,"ta"]]}],
  extra:[["inout",["入住／退房時間","Check-in / check-out"],"text",["例：15:00 入住、11:00 退房","e.g. In 15:00, out 11:00"]],["rooms",["總共幾間房","Number of rooms"],"text"],["policy",["訂房與取消規則","Booking & cancellation"],"ta",["例：訂金 30%、7 天前可全額退","e.g. 30% deposit, full refund 7 days ahead"]],["traffic",["交通與停車","Getting here & parking"],"ta"],["around",["附近景點","Nearby"],"ta"]],
  sec:["hero","list","about","gallery","reviews","map","faq","contact","action"]},
 venue:{n:["場館導覽＋票券","Venues & tickets"],d:["展覽館、博物館、園區、活動","Museums, galleries, parks, events"],tpl:"book",use:"biz",
  lists:[{k:"items",n:["票種","Tickets"],one:["票種","Ticket"],photo:false,cols:[["name",["票種名稱","Ticket"],1],["price",["價格","Price"]],["who",["適用對象","Who it's for"]],["desc",["說明","Description"],0,"ta"]]},
         {k:"areas",n:["展區／導覽重點","Areas & highlights"],one:["展區","Area"],photo:true,cols:[["name",["名稱","Name"],1],["desc",["說明","Description"],0,"ta"]]}],
  extra:[["hours",["開放時間","Opening hours"],"ta"],["tour",["導覽場次","Guided tours"],"text",["例：每天 11:00、15:00","e.g. Daily 11:00 & 15:00"]],["traffic",["交通與停車","Getting here & parking"],"ta"],["notice",["參觀須知","Visitor info"],"ta"]],
  sec:["hero","list","about","gallery","news","map","faq","contact","action"]},
 corp:{n:["企業形象","Company profile"],d:["公司、工作室、事務所、工廠","Companies, studios, firms, factories"],tpl:"shop",use:"biz",
  lists:[{k:"items",n:["服務／產品","Services / products"],one:["項目","Item"],photo:true,cols:[["cat",["分類","Category"]],["name",["名稱","Name"],1],["desc",["說明","Description"],0,"ta"]]}],
  extra:[["history",["公司沿革","Milestones"],"ta",["一行一筆：2018｜成立","One per line: 2018 | Founded"]],["clients",["客戶或合作夥伴","Clients & partners"],"ta"],["team",["團隊介紹","Team"],"ta"],["inquiry",["希望客人怎麼詢價","How clients reach you"],"multi",[["表單留言","Contact form"],["電話","Phone"],["Email","Email"],["LINE","LINE"]]]],
  sec:["hero","about","list","news","faq","map","contact"]}
};
const ORDER=["art","menu","shop","book","course","stay","venue","corp"];
const FEELS=[["沉穩高級","Elegant"],["溫暖手作","Warm & handmade"],["清新自然","Fresh & natural"],["活潑繽紛","Bright & playful"],["極簡留白","Minimal"],["科技俐落","Sleek & modern"],["日系和風","Japanese calm"],["奢華金屬","Luxurious"],["夢幻藝術","Dreamy & artistic"],["復古懷舊","Vintage"]];
const SKINS=[["obsidian",["黑曜石","Obsidian"],["深色、金色聚光","Dark with gold light"],"linear-gradient(135deg,#0d0c0a,#2a2215 60%,#c9a24a)"],["sand",["金映沙","Golden Sand"],["暖紙色、柔和","Warm paper tones"],"linear-gradient(135deg,#efe3c8,#d8c095 60%,#9c7a3c)"],["crystal",["晨光水晶","Morning Crystal"],["明亮白、清透","Bright and airy"],"linear-gradient(135deg,#ffffff,#e9eef6 55%,#b7c7dc)"],["auto",["幫我推薦","Recommend for me"],["看完資料再配","We'll pick for you"],"conic-gradient(from 200deg,#c9a24a,#efe3c8,#b7c7dc,#2a2215,#c9a24a)"]];
const COLORS=["#c9a24a","#1f2a44","#8a2c2c","#2f5d50","#d97a5b","#6b4c9a","#e8b4b8","#222222"];
const PAYS=[["ecpay",["綠界 ECPay","ECPay"]],["newebpay",["藍新 NewebPay","NewebPay"]],["other",["其他（請寫在下面）","Other (tell us below)"]],["none",["暫時不需要線上付款","No online payment for now"]],["unsure",["還不確定，幫我建議","Not sure, please advise"]]];
const PLANS=[["basic",["基本版","Basic"],["選好版型，放上自己的 logo、顏色、照片","Pick a layout, add your logo, colors and photos"]],["design",["專屬設計","Signature design"],["另外配色、字型組合、會動的開場","Custom colors, font pairing and an animated opening"]],["custom",["全客製","Fully custom"],["照你的需求從頭做","Built from scratch around your needs"]],["unsure",["還不確定","Not sure yet"],["看完初稿再決定","Decide after seeing the first draft"]]];

/* ---------- 狀態 ---------- */
const LS="lb_brief_v1";
let D=null, ID=BID||"", K=BKEY||"";
const blank=()=>({v:1,type:"",brand:{name:"",tagline:"",about:"",en:"",since:"",place:"",logo:""},look:{feel:[],skin:"auto",color:"",colorNone:false,refs:[{url:"",why:""},{url:"",why:""},{url:"",why:""}],sec:[]},lists:{},extra:{},photos:[],contact:{person:"",email:"",phone:"",line:"",ig:"",fb:"",address:"",web:"",handle:""},pay:{want:"",other:""},plan:"",note:"",lang:EN?"en":"zh"});
function loadLocal(){ try{ const o=JSON.parse(localStorage.getItem(LS)||"null"); if(o&&o.d&&(!BID||o.id===BID)) return o; }catch(e){} return null; }
let saveT=0;
function saveLocal(){ clearTimeout(saveT); saveT=setTimeout(()=>{ try{ localStorage.setItem(LS,JSON.stringify({id:ID,k:K,step:STEP,d:D})); }catch(e){} const s=$("#bfSaved"); if(s) s.textContent=T("已自動存在這支手機，隨時可以回來接著填","Saved on this device. You can come back any time."); },300); }

/* ---------- 照片上傳 ---------- */
const UP={}; /* key -> {file,url,state,path} */
let upSeq=0;
function rid(n){ const a=new Uint8Array(n); crypto.getRandomValues(a); return [...a].map(x=>"abcdefghijkmnpqrstuvwxyz23456789"[x%32]).join(""); }
async function ensureBrief(){
  if(ID&&K) return true;
  const k=rid(24); const r=await rpc("shoot_brief_new",{p_key:k});
  if(!r||!r.ok) throw new Error("new "+(r&&r.err));
  ID=r.id; K=k; saveLocal(); return true; }
function shrink(file,max,type){ return new Promise(res=>{ const u=URL.createObjectURL(file), im=new Image();
  im.onload=()=>{ let w=im.naturalWidth,h=im.naturalHeight,s=Math.min(1,max/Math.max(w,h)); const c=document.createElement("canvas"); c.width=Math.round(w*s); c.height=Math.round(h*s);
    const g=c.getContext("2d"); if(type==="image/jpeg"){ g.fillStyle="#fff"; g.fillRect(0,0,c.width,c.height); } g.drawImage(im,0,0,c.width,c.height); URL.revokeObjectURL(u);
    c.toBlob(b=>res(b||file),type,type==="image/jpeg"?.86:undefined); };
  im.onerror=()=>{ URL.revokeObjectURL(u); res(null); }; im.src=u; }); }
async function upload(key,kind){
  const u=UP[key]; if(!u||u.state==="ok") return u&&u.path;
  u.state="up"; paintUp(key);
  try{
    await ensureBrief();
    const png=kind==="logo"&&/png|svg|gif|webp/i.test(u.file.type);
    const b=await shrink(u.file,kind==="logo"?1200:2200,png?"image/png":"image/jpeg");
    if(!b) throw new Error("img");
    const path=`b-${ID}/${key}.${png?"png":"jpg"}`;
    const r=await fetch(`${SBU}/storage/v1/object/shoot/${path}`,{method:"POST",headers:{...H,"Content-Type":png?"image/png":"image/jpeg","x-upsert":"false"},body:b});
    if(!r.ok&&r.status!==409) throw new Error("up "+r.status);
    u.state="ok"; u.path=path; paintUp(key); return path;
  }catch(e){ u.state="bad"; paintUp(key); return null; } }
function addFile(file,kind){
  if(!file||!/^image\//.test(file.type||"")&&!/\.(heic|heif|jpe?g|png|webp)$/i.test(file.name||"")) return null;
  const key=(kind==="logo"?"logo":"p")+Date.now().toString(36)+(upSeq++).toString(36);
  UP[key]={file,url:URL.createObjectURL(file),state:"wait",path:""};
  upload(key,kind); return key; }
function phUrl(ref){ if(!ref) return ""; if(UP[ref]) return UP[ref].url; if(/^b-/.test(ref)) return pub(ref); return ""; }
function refPath(ref){ if(!ref) return ""; if(UP[ref]) return UP[ref].path||""; return ref; }
function paintUp(key){ document.querySelectorAll(`[data-up="${key}"] .bfSt`).forEach(el=>{ const s=UP[key].state; el.className="bfSt"+(s==="ok"?" ok":s==="bad"?" bad":""); el.textContent=s==="ok"?"✓":s==="bad"?T("重傳","Retry"):T("上傳中","Uploading"); }); }
async function flushUploads(){ const keys=Object.keys(UP).filter(k=>UP[k].state!=="ok"); for(const k of keys) await upload(k,k.startsWith("logo")?"logo":"photo"); return Object.keys(UP).every(k=>UP[k].state==="ok"); }
function finalRefs(){ /* 把暫時的照片編號換成雲端路徑 */
  const m=r=>refPath(r)||"";
  D.brand.logo=m(D.brand.logo); D.photos=D.photos.map(m).filter(Boolean);
  Object.values(D.lists).forEach(arr=>arr.forEach(it=>{ if(it.photo) it.photo=m(it.photo); })); }

/* ---------- 試算表匯入 ---------- */
function parseCSV(t){ const rows=[]; let row=[],f="",q=false; t=String(t).replace(/^\ufeff/,"");
  const d=(t.split("\n")[0].split("\t").length>t.split("\n")[0].split(",").length)?"\t":",";
  for(let i=0;i<t.length;i++){ const c=t[i];
    if(q){ if(c==='"'){ if(t[i+1]==='"'){ f+='"'; i++; } else q=false; } else f+=c; }
    else if(c==='"') q=true; else if(c===d){ row.push(f); f=""; } else if(c==="\n"||c==="\r"){ if(c==="\r"&&t[i+1]==="\n") i++; row.push(f); rows.push(row); row=[]; f=""; } else f+=c; }
  if(f||row.length){ row.push(f); rows.push(row); } return rows.filter(r=>r.some(x=>String(x).trim())); }
let XLSXP=null;
function loadXLSX(){ if(window.XLSX) return Promise.resolve(window.XLSX); if(XLSXP) return XLSXP;
  XLSXP=new Promise((res,rej)=>{ const s=document.createElement("script"); s.src="https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js"; s.onload=()=>res(window.XLSX); s.onerror=()=>{ XLSXP=null; rej(new Error("xlsx")); }; document.head.appendChild(s); }); return XLSXP; }
const ALIAS={name:/^(名稱|品名|商品名稱|作品名稱|課程名稱|房型|房型名稱|票種|服務|服務名稱|項目|title|name|item|product|dish|room|ticket|service|class)/i,cat:/^(分類|類別|系列|category|series|type)/i,price:/^(價格|售價|價錢|金額|定價|price|cost)/i,desc:/^(說明|描述|介紹|備註|內容|description|desc|details|note)/i,year:/^(年份|年|year)/i,medium:/^(媒材|材質|medium|material)/i,size:/^(尺寸|大小|size)/i,status:/^(狀態|status)/i,spec:/^(規格|選項|款式|options?|variants?)/i,stock:/^(庫存|數量|stock|qty)/i,dur:/^(時長|時間長度|分鐘|duration)/i,date:/^(日期|時間|開課|date|time)/i,count:/^(堂數|sessions?)/i,seats:/^(名額|人數上限|seats)/i,place:/^(地點|上課地點|location|place)/i,guests:/^(可住人數|人數|guests|capacity)/i,bed:/^(床型|beds?)/i,wk:/^(平日|平日價|weekday)/i,we:/^(假日|假日價|weekend)/i,amen:/^(設備|設施|amenit)/i,who:/^(適用對象|對象|who)/i};
function rowsToItems(rows,L){
  if(!rows.length) return [];
  const head=rows[0].map(h=>String(h||"").trim()); const map={};
  head.forEach((h,i)=>{ for(const c of L.cols){ if(map[c[0]]!=null) continue; const lab=P(c[1]).split("（")[0]; if(h===lab||h===c[1][0].split("（")[0]||h===c[1][1]||(ALIAS[c[0]]&&ALIAS[c[0]].test(h))){ map[c[0]]=i; break; } } });
  let body=rows.slice(1);
  if(map.name==null){ /* 沒有標題列：第一欄當名稱、看起來像價格的當價格 */ body=rows; map.name=0; const pi=rows[0].findIndex((v,i)=>i>0&&/^\s*(NT\$|US\$|\$|¥|€)?\s*[\d,]+(\.\d+)?\s*(元|起)?\s*$/.test(v)); if(pi>0) map.price=pi; }
  return body.map(r=>{ const it={}; for(const c of L.cols){ const i=map[c[0]]; if(i!=null) it[c[0]]=String(r[i]==null?"":r[i]).trim(); } return it; }).filter(it=>it.name); }
function templateCSV(L){ const head=L.cols.map(c=>P(c[1]).split("（")[0]); const ex=L.cols.map(c=>c[0]==="name"?T("範例名稱","Example"):c[0]==="price"?"NT$350":""); return "\ufeff"+[head,ex].map(r=>r.map(v=>/[",\n]/.test(v)?`"${v.replace(/"/g,'""')}"`:v).join(",")).join("\n")+"\n"; }

/* ---------- 版面 ---------- */
let STEP=0;
const STEPS=[["你要做哪一種網站？","What kind of website?"],["品牌基本資料","About your brand"],["想要的樣子","Look & feel"],["網站內容","Content"],["照片","Photos"],["聯絡與付款","Contact & payment"],["最後確認","Review"]];
function svg(p){ return `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`; }
function field(lbl,inner,opt){ opt=opt||{}; return `<label class="bfF${opt.cls?" "+opt.cls:""}" ${opt.id?`id="${opt.id}"`:""}><span>${lbl}${opt.req?`<em>*</em>`:""}${opt.small?`<small>${opt.small}</small>`:""}</span>${inner}${opt.err?`<p class="bfErr hide">${opt.err}</p>`:""}</label>`; }
const inp=(path,ph,type,max)=>`<input type="${type||"text"}" data-b="${path}" ${ph?`placeholder="${esc(ph)}"`:""} maxlength="${max||200}" value="${esc(get(path))}" ${type==="email"?'autocomplete="email" inputmode="email"':type==="tel"?'autocomplete="tel" inputmode="tel"':""}>`;
const ta=(path,ph,max)=>`<textarea data-b="${path}" ${ph?`placeholder="${esc(ph)}"`:""} maxlength="${max||2000}">${esc(get(path))}</textarea>`;
function get(path){ return path.split(".").reduce((o,k)=>o==null?"":o[k],D)??""; }
function set(path,v){ const ks=path.split("."); let o=D; ks.slice(0,-1).forEach(k=>{ if(o[k]==null||typeof o[k]!=="object") o[k]={}; o=o[k]; }); o[ks[ks.length-1]]=v; saveLocal(); }
function human(){ return `<div class="bfHuman">${svg('<path d="M4 5h16v11H8l-4 4z"/><path d="M8 10h8M8 13h5"/>')}<div>${T("說不清楚的地方沒關係，有真人窗口。資料也可以另外用","Not sure how to put something? A real person can help. You can also send it to us on")} <a href="${LINE}" target="_blank" rel="noopener">LINE</a> ${T("傳給我們，或先跳過，之後再補。","or skip it and add it later.")}</div></div>`; }

function vType(){ return `<p class="bfKick">LightBegin Brief</p><h1>${T("網站需求表","Website brief")}</h1><p class="bfLead">${T("照著填，大約 10 分鐘。填完我們就直接用這份資料做網站初稿，不用再來回整理。","Takes about 10 minutes. We build your first draft straight from it — no back-and-forth.")}</p>
  <h2>${T("你要做哪一種網站？","What kind of website?")}</h2><p class="bfHelp">${T("選最接近的就好，之後還能改。","Pick the closest one. You can change it later.")}</p>
  <div class="bfTypes" role="radiogroup">${ORDER.map(k=>`<button type="button" class="bfType" data-type="${k}" aria-pressed="${D.type===k}">${svg(IC[k])}<b>${P(TYPES[k].n)}</b><small>${P(TYPES[k].d)}</small></button>`).join("")}</div>
  <p class="bfErr hide" id="bfTypeErr">${T("請先選一種","Please choose one")}</p>`; }
function vBrand(){ return `<h1>${T("品牌基本資料","About your brand")}</h1><p class="bfLead">${T("這些會放在網站最顯眼的地方。","These appear at the top of your site.")}</p>
  ${field(T("店名／品牌名稱","Business / brand name"),inp("brand.name",T("例：小禾咖啡","e.g. Hoe Café"),"text",40),{req:1,id:"bfNameF",err:T("請填店名或品牌名稱","Please enter a name")})}
  ${field(T("一句話介紹","One-line intro"),inp("brand.tagline",T("例：台南巷弄裡的手沖咖啡和季節甜點","e.g. Pour-over coffee and seasonal cakes in Tainan"),"text",60),{small:T("60 字內","60 characters")})}
  ${field(T("品牌故事／關於我們","Your story"),ta("brand.about",T("怎麼開始的、在意什麼、跟別人不一樣的地方","How you started, what you care about, what makes you different"),600))}
  <details class="bfMore"${D.brand.en||D.brand.since||D.brand.place?" open":""}><summary>${T("更多（英文名稱、成立年份、所在地）","More (English name, year founded, location)")}</summary>
   ${field(T("英文名稱","English name"),inp("brand.en","","text",40))}
   <div class="bfGrid2">${field(T("成立年份","Year founded"),inp("brand.since","2019","text",12))}${field(T("所在地","Location"),inp("brand.place",T("台南市中西區","Tainan, Taiwan"),"text",40))}</div></details>
  <h2>Logo</h2><p class="bfHelp">${T("有就放，沒有我們先用文字做。PNG 去背最好。","Optional. A transparent PNG works best.")}</p>
  <div class="bfUp"><div class="bfLogo" id="bfLogoPv" style="${D.brand.logo?`background-image:url('${phUrl(D.brand.logo)}')`:""}"></div>
   <label class="bfUpBtn">${svg('<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>')}<span>${D.brand.logo?T("換一張","Replace"):T("上傳 logo","Upload logo")}</span><input type="file" accept="image/*" id="bfLogoIn"></label>
   ${D.brand.logo?`<button type="button" class="bfBtn small" id="bfLogoX">${T("拿掉","Remove")}</button>`:""}</div>`; }
function vLook(){ const t=TYPES[D.type]; if(!D.look.sec.length&&t) D.look.sec=t.sec.slice();
  return `<h1>${T("想要的樣子","Look & feel")}</h1><p class="bfLead">${T("用選的就好，不用會描述設計。","Just pick — no design words needed.")}</p>
  <h2>${T("想要的感覺","The feeling you want")}</h2><p class="bfHelp">${T("最多選 3 個","Pick up to 3")}</p>
  <div class="bfChips" data-multi="look.feel" data-max="3">${FEELS.map(f=>`<button type="button" class="bfChip" data-v="${esc(f[0])}" aria-pressed="${D.look.feel.includes(f[0])}">${P(f)}</button>`).join("")}</div>
  <h2>${T("網站風格","Style")}</h2>
  <div class="bfSkins">${SKINS.map(s=>`<button type="button" class="bfSkin" data-skin="${s[0]}" aria-pressed="${D.look.skin===s[0]}"><i style="background:${s[3]}"></i><span>${P(s[1])}<small>${P(s[2])}</small></span></button>`).join("")}</div>
  <h2>${T("品牌色","Brand color")}</h2><p class="bfHelp">${T("有固定的顏色就選，沒有就交給我們。","Choose your color, or leave it to us.")}</p>
  <div class="bfSw">${COLORS.map(c=>`<button type="button" data-color="${c}" style="background:${c}" aria-label="${c}" aria-pressed="${D.look.color===c}"></button>`).join("")}
   <label><input type="color" id="bfColor" value="${/^#[0-9a-f]{6}$/i.test(D.look.color)?D.look.color:"#c9a24a"}">${T("自己選","Custom")}</label>
   <button type="button" class="bfChip" id="bfColorNone" aria-pressed="${!!D.look.colorNone}" style="width:auto;height:auto">${T("還沒有，幫我配","Pick for me")}</button></div>
  <h2>${T("喜歡的參考網站","Websites you like")}</h2><p class="bfHelp">${T("貼網址，寫一句喜歡哪裡（版面、顏色、功能都可以）。我們會做出同樣好用、但屬於你的版本。","Paste a link and say what you like. We'll build something just as good — but yours.")}</p>
  <div class="bfRefs">${D.look.refs.map((r,i)=>`<div>${inp(`look.refs.${i}.url`,"https://","url",300)}${inp(`look.refs.${i}.why`,T("喜歡哪裡？例：照片很大、訂位很簡單","What do you like? e.g. big photos, easy booking"),"text",200)}</div>`).join("")}</div>
  <h2>${T("網站要有哪些段落","Sections you want")}</h2><p class="bfHelp">${T("我們已經依你的網站類型先勾好，可以自己加減。","We've pre-ticked the usual ones for your type.")}</p>
  <div class="bfChecks">${Object.keys(SEC_ALL).map(k=>`<label class="bfCk"><input type="checkbox" data-sec="${k}" ${D.look.sec.includes(k)?"checked":""}>${k==="list"&&t?P(t.lists[0].n):P(SEC_ALL[k])}</label>`).join("")}</div>`; }
function itemHtml(L,it,i){ return `<div class="bfItem" data-list="${L.k}" data-i="${i}"><div class="bfItemH"><b>${P(L.one)} ${i+1}</b><button type="button" data-del="${L.k}:${i}">${T("刪除","Delete")}</button></div>
   ${L.photo?`<div class="bfItemPh">${it.photo?`<div class="bfPh" data-up="${esc(it.photo)}" style="background-image:url('${phUrl(it.photo)}')">${UP[it.photo]?`<span class="bfSt"></span>`:""}</div>`:""}<label class="bfUpBtn">${svg('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="12" cy="12" r="3.2"/>')}<span>${it.photo?T("換照片","Change photo"):T("加照片","Add photo")}</span><input type="file" accept="image/*" data-iph="${L.k}:${i}"></label></div>`:""}
   <div class="bfGrid2">${L.cols.slice().sort((a,b)=>(b[0]==="name")-(a[0]==="name")).map(c=>{ const p=`lists.${L.k}.${i}.${c[0]}`, lab=P(c[1]); const wide=c[3]==="ta"||c[0]==="name";
     const el=c[3]==="ta"?ta(p,"",600):c[3]==="sel"?`<select data-b="${p}"><option value="">—</option>${c[4].map(o=>`<option value="${esc(o[0])}" ${get(p)===o[0]?"selected":""}>${P(o)}</option>`).join("")}</select>`:inp(p,"","text",c[0]==="name"?60:120);
     return field(lab,el,{cls:wide?"bfWide":"",req:c[2]}); }).join("")}</div></div>`; }
function vContent(){ const t=TYPES[D.type]; if(!t) return "";
  return `<h1>${P(t.n)}</h1><p class="bfLead">${T("一項一項填，或直接上傳現成的表格（Excel、Google 試算表下載的 CSV 都可以）。","Fill in item by item, or upload a spreadsheet you already have (Excel or CSV).")}</p>
  ${t.lists.map(L=>{ const arr=D.lists[L.k]||(D.lists[L.k]=[]); return `<h2>${P(L.n)} <small style="font:13px system-ui;color:var(--mu)">${arr.length?`${arr.length} ${T("項","items")}`:""}</small></h2>
   <div class="bfImport"><p>${T("有現成清單？上傳表格或貼上，自動排進下面。","Have a list already? Upload or paste it and we'll fill the items in.")}</p>
    <div class="bfRow"><label class="bfUpBtn">${svg('<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>')}<span>${T("上傳表格","Upload spreadsheet")}</span><input type="file" accept=".csv,.tsv,.txt,.xlsx,.xls,text/csv" data-sheet="${L.k}"></label><button type="button" class="bfBtn small" data-tplcsv="${L.k}">${T("下載空白表格","Download template")}</button><button type="button" class="bfBtn small" data-pastebtn="${L.k}">${T("從 Excel 貼上","Paste from Excel")}</button></div>
    <div class="hide" data-pastebox="${L.k}"><textarea placeholder="${esc(T("從 Excel 或 Google 試算表複製整塊（含標題列）貼在這裡","Copy the cells (with the header row) and paste here"))}"></textarea><div class="bfRow"><button type="button" class="bfBtn small gold" data-pastego="${L.k}">${T("排進清單","Add to list")}</button></div></div>
    <p class="bfMsg" data-sheetmsg="${L.k}" aria-live="polite"></p></div>
   <div class="bfList">${arr.map((it,i)=>itemHtml(L,it,i)).join("")}</div>
   <div class="bfRow"><button type="button" class="bfBtn" data-add="${L.k}">＋ ${T("新增一項","Add")} ${P(L.one)}</button></div>`; }).join("")}
  <h2>${T("其他資訊","Other details")}</h2>
  ${t.extra.map(x=>{ const p=`extra.${x[0]}`; const lab=P(x[1]);
    if(x[2]==="multi"){ const cur=get(p)||[]; return `<div class="bfF"><span>${lab}</span><div class="bfChips" data-multi="${p}">${x[3].map(o=>`<button type="button" class="bfChip" data-v="${esc(o[0])}" aria-pressed="${cur.includes&&cur.includes(o[0])}">${P(o)}</button>`).join("")}</div></div>`; }
    const ph=x[3]?P(x[3]):""; return field(lab,x[2]==="ta"?ta(p,ph,1500):inp(p,ph,"text",200)); }).join("")}`; }
function vPhotos(){ const t=TYPES[D.type]||{};
  const tip={art:T("作品之外，也可以放工作室、創作過程、個人照。","Besides your works: studio, process, portrait."),menu:T("門面、店內座位、招牌餐點、廚房或吧台。","Storefront, seating, signature dishes, the bar."),shop:T("品牌形象照、使用情境、工作室。","Lifestyle shots, products in use, your workshop."),book:T("店內環境、服務過程、作品前後對照。","Your space, the service, before & after."),course:T("上課情況、學員作品、教室。","Classes in action, student work, the room."),stay:T("外觀、公共空間、早餐、周邊風景。","Exterior, common areas, breakfast, views."),venue:T("外觀、展區、活動照片。","Building, galleries, events."),corp:T("公司外觀、團隊、工作現場、產品。","Office, team, work in progress, products.")}[D.type]||"";
  return `<h1>${T("照片","Photos")}</h1><p class="bfLead">${T("網站好不好看，八成看照片。手機拍的就可以，我們會幫你修亮、裁好。","Photos make the site. Phone photos are fine — we'll brighten and crop them.")}</p>
  <p class="bfHelp">${tip} ${T("清單裡每一項的照片已經在上一步放了，這裡放其他的。最多 40 張。","Item photos go in the previous step; add the rest here. Up to 40.")}</p>
  <label class="bfUpBtn">${svg('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="12" cy="12" r="3.2"/>')}<span>${T("從相簿選照片（可一次選多張）","Choose photos (you can pick several)")}</span><input type="file" accept="image/*" multiple id="bfPhIn"></label>
  <div class="bfPhotos" id="bfPhGrid">${D.photos.map((p,i)=>`<div class="bfPh" data-up="${esc(p)}" style="background-image:url('${phUrl(p)}')">${UP[p]?`<span class="bfSt"></span>`:""}<button type="button" data-phdel="${i}" aria-label="${T("刪除","Delete")}">×</button></div>`).join("")}</div>`; }
function vContact(){ const t=TYPES[D.type]||{}; const hasHours=t.extra&&t.extra.some(x=>x[0]==="hours");
  return `<h1>${T("聯絡與付款","Contact & payment")}</h1><p class="bfLead">${T("上面兩項是給我們聯絡你的；其他會放在網站上，有填才出現。","The first two are for us to reach you. The rest appear on your site only if filled.")}</p>
  ${field(T("聯絡人","Your name"),inp("contact.person",T("怎麼稱呼你","Your name"),"text",40),{req:1,id:"bfPersonF",err:T("請填聯絡人","Please enter your name")})}
  ${field("Email",inp("contact.email","you@example.com","email",120),{req:1,id:"bfMailF",err:T("請填正確的 Email","Please enter a valid email")})}
  <div class="bfGrid2">${field(T("電話","Phone"),inp("contact.phone","","tel",30))}${field("LINE",inp("contact.line",T("ID 或連結","ID or link"),"text",120))}${field("Instagram",inp("contact.ig","@","text",80))}${field("Facebook",inp("contact.fb","https://","url",200))}</div>
  ${field(T("地址","Address"),inp("contact.address","","text",120))}
  ${hasHours?"":field(T("營業／服務時間","Hours"),inp("contact.hours","","text",120))}
  ${field(T("現有網站或商店","Current website or shop"),inp("contact.web","https://","url",200))}
  ${field(T("想要的網址名稱","Your web address"),`<input type="text" data-b="contact.handle" placeholder="hoecafe" maxlength="30" value="${esc(get("contact.handle"))}" autocapitalize="none" autocorrect="off">`,{small:T("英文小寫，會變成 lightbegin.com/@名稱；有自己的網域也可以寫","Lowercase letters; becomes lightbegin.com/@name. Own domain is fine too")})}
  <h2>${T("線上付款","Online payment")}</h2><p class="bfHelp">${T("金流帳號由你自己申請（我們給圖文手冊），核准後我們幫你接上網站。","You apply for the payment account yourself (we give you a step-by-step guide). Once approved, we connect it to your site.")}</p>
  <div class="bfChecks bfCol1">${PAYS.map(p=>`<label class="bfCk"><input type="radio" name="bfPay" data-radio="pay.want" value="${p[0]}" ${D.pay.want===p[0]?"checked":""}>${P(p[1])}</label>`).join("")}</div>
  <div class="${D.pay.want==="other"?"":"hide"}" id="bfPayO" style="margin-top:10px">${inp("pay.other",T("例：LINE Pay、PayPal、Stripe","e.g. PayPal, Stripe"),"text",120)}</div>
  <h2>${T("想要哪一種方案","Which plan interests you")}</h2>
  <div class="bfChecks bfCol1">${PLANS.map(p=>`<label class="bfCk"><input type="radio" name="bfPlan" data-radio="plan" value="${p[0]}" ${D.plan===p[0]?"checked":""}><span>${P(p[1])}<br><small style="color:var(--mu)">${P(p[2])}</small></span></label>`).join("")}</div>
  <h2>${T("其他想說的","Anything else")}</h2>${ta("note",T("例：希望過年前上線、想要有會員功能","e.g. need it live before New Year, want member login"),1500)}`; }
function revRow(k,v,req,raw){ return `<dt>${k}</dt><dd>${v?(raw?v:esc(v)):req?`<span class="bfMiss">${T("必填，還沒填","Required")}</span>`:`<span style="color:var(--mu)">${T("沒填，之後可以補","Not yet")}</span>`}</dd>`; }
function vReview(){ const t=TYPES[D.type]||{}; const c=D.contact;
  const cnt=Object.values(D.lists).reduce((a,b)=>a+b.length,0), phs=Object.values(D.lists).reduce((a,b)=>a+b.filter(x=>x.photo).length,0)+D.photos.length;
  const pay=(PAYS.find(p=>p[0]===D.pay.want)||[0,""])[1], plan=(PLANS.find(p=>p[0]===D.plan)||[0,""])[1];
  return `<h1>${T("最後確認","Review")}</h1><p class="bfLead">${T("看一下有沒有漏的，送出後我們直接開始做。","Check everything, then send. We'll start right away.")}</p>
  <div class="bfRev"><h3>${T("網站類型","Type")}<button type="button" data-go="0">${T("修改","Edit")}</button></h3><dl>${revRow(T("類型","Type"),t.n?P(t.n):"",1)}</dl></div>
  <div class="bfRev"><h3>${T("品牌","Brand")}<button type="button" data-go="1">${T("修改","Edit")}</button></h3><dl>${revRow(T("名稱","Name"),D.brand.name,1)}${revRow(T("一句話","Intro"),D.brand.tagline)}${revRow("Logo",D.brand.logo?T("已上傳","Uploaded"):"")}</dl></div>
  <div class="bfRev"><h3>${T("樣子","Look")}<button type="button" data-go="2">${T("修改","Edit")}</button></h3><dl>${revRow(T("感覺","Feel"),D.look.feel.map(f=>P(FEELS.find(x=>x[0]===f)||f)).join("、"))}${revRow(T("風格","Style"),P((SKINS.find(s=>s[0]===D.look.skin)||[0,""])[1]))}${revRow(T("品牌色","Color"),D.look.colorNone?T("幫我配","Pick for me"):D.look.color?`<i style="display:inline-block;width:14px;height:14px;border-radius:50%;vertical-align:-2px;background:${esc(D.look.color)};margin-right:6px"></i>${esc(D.look.color)}`:"",0,1)}${revRow(T("參考網站","References"),D.look.refs.filter(r=>r.url).map(r=>r.url).join("\n"))}</dl></div>
  <div class="bfRev"><h3>${T("內容","Content")}<button type="button" data-go="3">${T("修改","Edit")}</button></h3><dl>${(t.lists||[]).map(L=>revRow(P(L.n),(D.lists[L.k]||[]).length?`${(D.lists[L.k]||[]).length} ${T("項","items")}`:"")).join("")}</dl></div>
  <div class="bfRev"><h3>${T("照片","Photos")}<button type="button" data-go="4">${T("修改","Edit")}</button></h3><dl>${revRow(T("張數","Count"),phs?String(phs):"")}</dl></div>
  <div class="bfRev"><h3>${T("聯絡與付款","Contact & payment")}<button type="button" data-go="5">${T("修改","Edit")}</button></h3><dl>${revRow(T("聯絡人","Name"),c.person,1)}${revRow("Email",c.email,1)}${revRow(T("付款","Payment"),pay?P(pay):"")}${revRow(T("方案","Plan"),plan?P(plan):"")}</dl></div>
  <p class="bfErr hide" id="bfSendErr"></p>`; }
function vDone(){ const link=`${location.origin}/?brief=${ID}&k=${encodeURIComponent(K)}`;
  return `<div class="bfDone"><div class="bfRing">${svg('<path d="M5 12l5 5 9-10"/>')}</div><p class="bfKick">Received</p><h1>${T("收到了，謝謝你！","Got it — thank you!")}</h1>
  <p class="bfLead">${T(`我們已經拿到 ${esc(D.brand.name)} 的資料，接著照這份資料做網站初稿。`,`We have everything for ${esc(D.brand.name)} and will build your first draft from it.`)}</p>
  <button type="button" class="bfBtn gold" id="bfBuild">${T("馬上看網站初稿","See my draft now")}</button>
  <button type="button" class="bfBtn" id="bfCopy">${T("複製補資料連結","Copy link to edit later")}</button>
  <ol class="bfNext"><li>${T("按上面的按鈕，馬上就能看到用你的資料排好的網站，可以自己再調整。","Tap the button above to see your site laid out with your content. You can tweak it yourself.")}</li><li>${T("我們也會看過一次，有需要再跟你確認。","We'll also look it over and contact you if anything is unclear.")}</li><li>${T("想補資料，用「補資料連結」回到這份表單就好。","To add more later, open the edit link.")}</li></ol>
  <input type="hidden" id="bfLink" value="${esc(link)}">${human()}</div>`; }

function render(){
  const root=$("#lbBrief .bfMain"); const views=[vType,vBrand,vLook,vContent,vPhotos,vContact,vReview];
  const done=STEP>=views.length;
  root.innerHTML=(done?vDone():views[STEP]())+(done||STEP===0?"":human());
  $("#bfStepN").textContent=done?"":T(`第 ${STEP+1}／${views.length} 步`,`Step ${STEP+1} of ${views.length}`);
  $("#lbBrief .bfBar i").style.width=done?"100%":`${Math.round((STEP+1)/views.length*100)}%`;
  const foot=$("#bfFoot"); foot.classList.toggle("hide",done);
  $("#bfBack").classList.toggle("hide",STEP===0);
  $("#bfNext").textContent=STEP===views.length-1?T("送出需求","Send brief"):STEP===0?T("開始填寫","Start"):T("下一步","Next");
  Object.keys(UP).forEach(paintUp);
  window.scrollTo(0,0); }

function toast(m){ const t=$("#bfToast"); t.textContent=m; t.classList.add("on"); clearTimeout(toast.t); toast.t=setTimeout(()=>t.classList.remove("on"),2200); }
function bad(id,on){ const f=document.getElementById(id); if(!f) return; f.classList.toggle("bfBad",on); const e=f.querySelector(".bfErr"); if(e) e.classList.toggle("hide",!on); }
function check(){
  if(STEP===0&&!D.type){ $("#bfTypeErr").classList.remove("hide"); return false; }
  if(STEP===1){ const ok=!!D.brand.name.trim(); bad("bfNameF",!ok); if(!ok){ $("#bfNameF input").focus(); return false; } }
  if(STEP===5){ const p=!!D.contact.person.trim(), m=/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(D.contact.email.trim()); bad("bfPersonF",!p); bad("bfMailF",!m); if(!p||!m){ (p?$("#bfMailF input"):$("#bfPersonF input")).focus(); return false; } }
  return true; }

/* ---------- 轉成網站設定檔（跟編輯頁的「文案檔」同一種格式，直接匯入） ---------- */
const TPLN={art:"藝術家",photo:"攝影・設計",shop:"商品型錄",nail:"美甲・美業",book:"書店",cafe:"咖啡・甜點"};
function toTpl(d){ const t=TYPES[d.type]||TYPES.art, L=(s,n)=>String(s||"").replace(/\r/g,"").trim().slice(0,n), one=(s,n)=>L(s,n||400).replace(/\n+/g," "), url=s=>/^https?:\/\//.test(String(s||"").trim())?String(s).trim().slice(0,300):"";
  const ex=d.extra||{}, c=d.contact||{}, o=["【萌盛光綻 網站設定檔】","# 由網站需求表自動產生",""];
  const hall={obsidian:"暗廳",sand:"畫室",crystal:"白牆"}[d.look&&d.look.skin]||"暗廳";
  o.push("【網站】",`展覽名稱：${one(d.brand.name,40)}`,`藝術家／品牌名稱：${one(d.brand.name,40)}`,`一句話介紹：${one(d.brand.tagline,60)}`,`展廳：${hall}`,`網站範本：${TPLN[t.tpl]}`,"版面：單頁","");
  o.push("【關於】","關於我：",L(d.brand.about,600),"創作理念：","",`英文名稱：${one(d.brand.en,40)}`,`成立年份：${one(d.brand.since,12)}`,`所在地／工作室：${one(d.brand.place,40)}`,"");
  const works=[], services=[];
  const xv=(k,v)=>v?`${k}：${v}`:"";
  t.lists.forEach(Ls=>(d.lists[Ls.k]||[]).forEach(it=>{
    const meta=[it.medium,it.spec,it.dur,it.date,it.count&&`${it.count}${/[堂次]/.test(it.count)?"":"堂"}`,it.place,it.guests&&`${it.guests}${/人/.test(it.guests)?"":"人"}`,it.bed,it.amen,it.who,it.stock&&`庫存 ${it.stock}`,it.seats&&`名額 ${it.seats}`].filter(Boolean).join(" · ");
    const price=it.wk||it.we?[it.wk&&`平日 ${it.wk}`,it.we&&`假日 ${it.we}`].filter(Boolean).join("／"):it.price||"";
    if(Ls.photo&&it.photo) works.push({file:String(it.photo).split("/").pop().replace(/\.[^.]+$/,""),title:it.name,sec:it.cat||(t.lists.length>1?P(Ls.n):""),year:it.year,med:meta,size:it.size,desc:it.desc,price,st:it.status});
    else services.push({name:it.name,desc:[meta,it.desc].filter(Boolean).join("。"),price}); }));
  (d.photos||[]).forEach(p=>works.push({file:String(p).split("/").pop().replace(/\.[^.]+$/,""),title:"",sec:d.type==="art"?"":"環境與日常"}));
  if(ex.services) String(ex.services).split(/\n+/).map(s=>s.trim()).filter(Boolean).forEach(s=>{ const m=s.match(/^(.+?)[\s：:]+((NT\$|US\$|\$)[\d,]+.*)$/); services.push(m?{name:m[1],price:m[2]}:{name:s}); });
  o.push("【服務】"); services.slice(0,100).forEach(v=>o.push("---",`名稱：${one(v.name,40)}`,`說明：${one(v.desc,300)}`,`價格：${one(v.price,40)}`,"連結：")); o.push("");
  o.push("【經歷】"); String(ex.history||"").split(/\n+/).map(s=>one(s,120)).filter(Boolean).slice(0,200).forEach(s=>o.push(s)); o.push("");
  o.push("【常見問題】",""); 
  const blocks=[]; t.extra.forEach(x=>{ if(x[0]==="services"||x[0]==="history"||x[0]==="hours") return; let v=ex[x[0]]; if(Array.isArray(v)) v=v.join("、"); if(v&&String(v).trim()) blocks.push({title:x[1][0],body:String(v)}); });
  if(d.pay&&(d.pay.want==="ecpay"||d.pay.want==="newebpay"||d.pay.want==="other")) blocks.push({title:"付款方式",body:d.pay.want==="ecpay"?"信用卡／ATM（綠界）":d.pay.want==="newebpay"?"信用卡／ATM（藍新）":(d.pay.other||"線上付款")});
  o.push("【自訂區塊】"); blocks.slice(0,100).forEach(v=>o.push("---",`標題：${one(v.title,30)}`,"內容：",L(v.body,800))); o.push("");
  o.push("【聯絡】",`Instagram：${one(String(c.ig||"").replace(/^@/,"").replace(/^https?:\/\/(www\.)?instagram\.com\//i,"").replace(/[/?].*$/,""))}`,`Facebook：${url(c.fb)}`,"YouTube：",`Email：${one(c.email)}`,`LINE：${one(c.line)}`,`電話：${one(c.phone)}`,`地址：${one(c.address)}`,`營業時間：${one(ex.hours||ex.time||c.hours)}`,`網站／商店：${url(c.web)}`,"");
  o.push("【作品】"); works.slice(0,500).forEach(w=>o.push("---",`檔名：${w.file}`,`作品名稱：${one(w.title,30)}`,`系列：${one(w.sec,16)}`,`年份：${one(w.year,12)}`,`媒材：${one(w.med,60)}`,`尺寸：${one(w.size,40)}`,"作品說明：",L(w.desc,300),`售價：${one(w.price,40)}`,"購買連結：","桌布價格：","桌布連結：",`狀態：${one(w.st,8)}`));
  return o.join("\n")+"\n"; }

async function send(){
  const btn=$("#bfNext"), err=$("#bfSendErr"); btn.disabled=true; btn.textContent=T("正在送出…","Sending…"); err.classList.add("hide");
  try{
    await ensureBrief();
    const ok=await flushUploads();
    if(!ok){ err.textContent=T("有幾張照片沒傳上去，請檢查網路後再按一次（標紅色的就是）。","Some photos didn't upload. Check your connection and try again (red ones)."); err.classList.remove("hide"); btn.disabled=false; btn.textContent=T("再送一次","Try again"); return; }
    finalRefs(); D.sentAt=new Date().toISOString();
    const r=await rpc("shoot_brief_save",{p_id:ID,p_key:K,p_data:D,p_tpl:toTpl(D),p_send:true});
    if(!r||!r.ok) throw new Error(r&&r.err);
    saveLocal(); STEP=STEPS.length; render();
  }catch(e){ err.innerHTML=T(`送出失敗，請再按一次。一直不行的話，也可以直接用 <a href="${LINE}" target="_blank" rel="noopener" style="color:var(--g)">LINE</a> 找我們。`,`Couldn't send. Please try again, or message us on <a href="${LINE}" target="_blank" rel="noopener" style="color:var(--g)">LINE</a>.`); err.classList.remove("hide"); btn.disabled=false; btn.textContent=T("再送一次","Try again"); } }

/* ---------- 事件 ---------- */
function bind(root){
  root.addEventListener("input",e=>{ const el=e.target; if(el.dataset.b){ let v=el.value; if(el.dataset.b==="contact.handle"){ v=v.toLowerCase().replace(/[^a-z0-9-]/g,""); el.value=v; } set(el.dataset.b,v); if(el.closest(".bfBad")) el.closest(".bfBad").classList.remove("bfBad"); }
    if(el.id==="bfColor"){ D.look.color=el.value; D.look.colorNone=false; saveLocal(); root.querySelectorAll("[data-color]").forEach(b=>b.setAttribute("aria-pressed","false")); const n=$("#bfColorNone"); if(n) n.setAttribute("aria-pressed","false"); } });
  root.addEventListener("change",async e=>{ const el=e.target;
    if(el.dataset.radio){ set(el.dataset.radio,el.value); if(el.dataset.radio==="pay.want") $("#bfPayO").classList.toggle("hide",el.value!=="other"); }
    if(el.dataset.sec){ const s=new Set(D.look.sec); el.checked?s.add(el.dataset.sec):s.delete(el.dataset.sec); D.look.sec=Object.keys(SEC_ALL).filter(k=>s.has(k)); saveLocal(); }
    if(el.id==="bfLogoIn"&&el.files[0]){ const k=addFile(el.files[0],"logo"); if(k){ D.brand.logo=k; saveLocal(); render(); } else toast(T("請選圖片檔","Please choose an image")); }
    if(el.id==="bfPhIn"){ const fs=[...el.files]; let n=0; for(const f of fs){ if(D.photos.length>=40){ toast(T("最多 40 張","40 photos max")); break; } const k=addFile(f,"photo"); if(k){ D.photos.push(k); n++; } } saveLocal(); render(); if(n) toast(T(`放進 ${n} 張`,`${n} added`)); }
    if(el.dataset.iph&&el.files[0]){ const [lk,i]=el.dataset.iph.split(":"); const k=addFile(el.files[0],"photo"); if(k){ D.lists[lk][+i].photo=k; saveLocal(); render(); } }
    if(el.dataset.sheet&&el.files[0]){ const lk=el.dataset.sheet, f=el.files[0], msg=root.querySelector(`[data-sheetmsg="${lk}"]`); el.value="";
      try{ let rows; if(/\.xlsx?$/i.test(f.name)){ msg.textContent=T("正在讀取表格…","Reading…"); const X=await loadXLSX(); const wb=X.read(await f.arrayBuffer(),{type:"array"}); rows=X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:false,defval:""}); } else rows=parseCSV(await f.text());
        addRows(lk,rows); }catch(err){ msg.textContent=T("讀不出這個檔案。可以存成 CSV 再試，或用「從 Excel 貼上」。","Couldn't read that file. Try saving as CSV, or paste instead."); } } });
  root.addEventListener("click",e=>{ const b=e.target.closest("button"); if(!b) return;
    if(b.dataset.type){ D.type=b.dataset.type; D.look.sec=TYPES[D.type].sec.slice(); saveLocal(); root.querySelectorAll("[data-type]").forEach(x=>x.setAttribute("aria-pressed",x===b?"true":"false")); $("#bfTypeErr").classList.add("hide"); return; }
    const mw=b.closest("[data-multi]"); if(mw&&b.dataset.v!=null){ const p=mw.dataset.multi, max=+mw.dataset.max||99; let cur=(get(p)||[]).slice(); const v=b.dataset.v;
      if(cur.includes(v)) cur=cur.filter(x=>x!==v); else { if(cur.length>=max){ toast(T(`最多選 ${max} 個`,`Up to ${max}`)); return; } cur.push(v); } set(p,cur); b.setAttribute("aria-pressed",cur.includes(v)?"true":"false"); return; }
    if(b.dataset.skin){ D.look.skin=b.dataset.skin; saveLocal(); root.querySelectorAll("[data-skin]").forEach(x=>x.setAttribute("aria-pressed",x===b?"true":"false")); return; }
    if(b.dataset.color){ D.look.color=b.dataset.color; D.look.colorNone=false; saveLocal(); root.querySelectorAll("[data-color]").forEach(x=>x.setAttribute("aria-pressed",x===b?"true":"false")); $("#bfColorNone").setAttribute("aria-pressed","false"); return; }
    if(b.id==="bfColorNone"){ D.look.colorNone=!D.look.colorNone; if(D.look.colorNone) D.look.color=""; saveLocal(); b.setAttribute("aria-pressed",String(D.look.colorNone)); root.querySelectorAll("[data-color]").forEach(x=>x.setAttribute("aria-pressed","false")); return; }
    if(b.id==="bfLogoX"){ D.brand.logo=""; saveLocal(); render(); return; }
    if(b.dataset.add){ const lk=b.dataset.add; (D.lists[lk]=D.lists[lk]||[]).push({}); saveLocal(); render(); const its=root.querySelectorAll(`[data-list="${lk}"]`); const last=its[its.length-1]; if(last){ last.scrollIntoView({block:"center"}); const f=last.querySelector("input[type=text]"); f&&f.focus({preventScroll:true}); } return; }
    if(b.dataset.del){ const [lk,i]=b.dataset.del.split(":"); const it=D.lists[lk][+i]; const has=Object.values(it).some(v=>v); if(has&&!confirm(T("刪除這一項？","Delete this item?"))) return; D.lists[lk].splice(+i,1); saveLocal(); render(); return; }
    if(b.dataset.phdel!=null){ D.photos.splice(+b.dataset.phdel,1); saveLocal(); render(); return; }
    if(b.dataset.tplcsv){ const t=TYPES[D.type], L=t.lists.find(x=>x.k===b.dataset.tplcsv); const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([templateCSV(L)],{type:"text/csv;charset=utf-8"})); a.download=`LightBegin_${P(L.n)}.csv`; a.click(); return; }
    if(b.dataset.pastebtn){ root.querySelector(`[data-pastebox="${b.dataset.pastebtn}"]`).classList.toggle("hide"); return; }
    if(b.dataset.pastego){ const lk=b.dataset.pastego, box=root.querySelector(`[data-pastebox="${lk}"] textarea`); addRows(lk,parseCSV(box.value)); return; }
    if(b.dataset.go!=null){ STEP=+b.dataset.go; saveLocal(); render(); return; }
    if(b.id==="bfCopy"){ const v=$("#bfLink").value; (navigator.clipboard?navigator.clipboard.writeText(v):Promise.reject()).then(()=>toast(T("已複製，存在記事本或傳給自己","Copied — save it somewhere safe"))).catch(()=>prompt(T("複製這個連結","Copy this link"),v)); return; }
    if(b.id==="bfBuild"){ location.href=`/?brief=${ID}&k=${encodeURIComponent(K)}&build=1`; return; } });
  function addRows(lk,rows){ const t=TYPES[D.type], L=t.lists.find(x=>x.k===lk); const its=rowsToItems(rows,L); const msg=root.querySelector(`[data-sheetmsg="${lk}"]`);
    if(!its.length){ msg.textContent=T("沒有讀到資料。第一列要是標題（例：品名、價格），下面一列一項。","No rows found. The first row should be headers (e.g. Name, Price), one item per row."); return; }
    const arr=D.lists[lk]=(D.lists[lk]||[]).filter(x=>Object.values(x).some(v=>v)); its.slice(0,300).forEach(x=>arr.push(x)); saveLocal(); render();
    const m=document.querySelector(`[data-sheetmsg="${lk}"]`); if(m) m.textContent=T(`排進 ${Math.min(its.length,300)} 項，照片可以之後一項一項加。`,`Added ${Math.min(its.length,300)} items. You can add photos to each one.`); }
}

/* ---------- 表單頁 ---------- */
async function startForm(){
  document.documentElement.classList.add("lbBriefOn");
  try{ document.title=T("網站需求表｜萌盛光綻 LightBegin","Website brief | LightBegin"); }catch(e){}
  const w=document.createElement("div"); w.id="lbBrief"; w.setAttribute("lang",EN?"en":"zh-Hant");
  w.innerHTML=`<header class="bfTop"><div class="bfTopIn"><a class="bfBrand" href="/"><b>${EN?"LightBegin":"萌盛光綻"}</b><i>${EN?"Website brief":"LightBegin"}</i></a><span class="bfStepN" id="bfStepN"></span><button type="button" class="bfLang" id="bfLang">${EN?"中文":"EN"}</button></div><div class="bfBar"><i></i></div></header>
   <main class="bfMain"></main><div class="bfFoot" id="bfFoot"><div class="bfFootIn"><button type="button" class="bfBtn" id="bfBack">${T("上一步","Back")}</button><button type="button" class="bfBtn gold" id="bfNext"></button></div><p class="bfSaved" id="bfSaved"></p></div><div class="bfToast" id="bfToast"></div>`;
  document.body.appendChild(w);
  const st=document.createElement("style"); st.textContent=CSS; document.head.appendChild(st);
  const L0=loadLocal();
  if(BID&&BKEY){ try{ const r=await rpc("shoot_brief_get",{p_id:BID,p_key:BKEY}); if(r&&r.ok&&r.data&&r.data.type){ D=Object.assign(blank(),r.data); ID=BID; K=BKEY; STEP=1; } }catch(e){} }
  if(!D&&L0){ D=Object.assign(blank(),L0.d); ID=L0.id||""; K=L0.k||""; STEP=Math.min(L0.step||0,STEPS.length-1); }
  if(!D) D=blank();
  ["brand","look","contact","pay"].forEach(k=>{ D[k]=Object.assign(blank()[k],D[k]||{}); });
  if(!Array.isArray(D.look.refs)||D.look.refs.length<3) D.look.refs=(D.look.refs||[]).concat([{url:"",why:""},{url:"",why:""},{url:"",why:""}]).slice(0,3);
  bind(w.querySelector(".bfMain"));
  $("#bfBack").onclick=()=>{ if(STEP>0){ STEP--; saveLocal(); render(); } };
  $("#bfNext").onclick=()=>{ if(!check()) return; if(STEP===STEPS.length-1) return send(); STEP++; saveLocal(); render(); };
  $("#bfLang").onclick=()=>{ try{ localStorage.setItem("ae_lang",EN?"zh":"en"); }catch(e){} const u=new URL(location.href); u.searchParams.set("lang",EN?"zh":"en"); location.href=u.toString(); };
  window.addEventListener("beforeunload",()=>{ try{ localStorage.setItem(LS,JSON.stringify({id:ID,k:K,step:STEP,d:D})); }catch(e){} });
  render();
  if(Object.keys(UP).length===0&&STEP>0) $("#bfSaved").textContent=T("上次填到一半的資料已經幫你接回來了","We restored what you filled in last time");
}

/* ---------- 帶進建站流程 ---------- */
const wait=(f,ms,iv)=>new Promise(res=>{ const t0=Date.now(); (function tick(){ let v=false; try{ v=f(); }catch(e){} if(v) return res(true); if(Date.now()-t0>(ms||30000)) return res(false); setTimeout(tick,iv||250); })(); });
async function startBuild(){
  const st=document.createElement("style"); st.textContent=CSS; document.head.appendChild(st);
  const ov=document.createElement("div"); ov.id="lbBuildOv"; ov.innerHTML=`<div><i></i><b>${T("正在把你的資料放進網站","Building your draft")}</b><span id="lbBuildS">${T("讀取需求表…","Reading your brief…")}</span></div>`;
  const put=()=>{ if(!document.body) return setTimeout(put,30); document.body.appendChild(ov); }; put();
  const say=m=>{ const s=document.getElementById("lbBuildS"); if(s) s.textContent=m; };
  const fail=m=>{ ov.innerHTML=`<div><b>${T("沒辦法自動帶入","We couldn't load it automatically")}</b><span>${m}</span><br><button type="button" onclick="location.href='/?brief=${BID}&k=${encodeURIComponent(BKEY)}'">${T("回到需求表","Back to the brief")}</button></div>`; };
  let r; try{ r=await rpc("shoot_brief_get",{p_id:BID,p_key:BKEY}); }catch(e){}
  if(!r||!r.ok||!r.data){ return fail(T("找不到這份需求表，或連結不完整。","This brief wasn't found, or the link is incomplete.")); }
  const d=r.data, t=TYPES[d.type]||TYPES.art;
  try{ localStorage.setItem("hk_use",t.use); }catch(e){}
  const refs=[]; t.lists.forEach(L=>{ if(L.photo) (d.lists[L.k]||[]).forEach(it=>{ if(it.photo) refs.push(it.photo); }); }); (d.photos||[]).forEach(p=>refs.push(p));
  if(!refs.length) return fail(T("需求表裡還沒有照片。網站要用照片排版，請回到需求表加幾張照片。","There are no photos yet. Please add a few photos to the brief."));
  await wait(()=>typeof enterShoot==="function"&&typeof addShots==="function"&&typeof finishShots==="function"&&typeof tplApply==="function"&&document.getElementById("vShoot"),20000);
  try{ typeof useDraw==="function"&&useDraw(); }catch(e){}
  const files=[]; let k=0;
  for(const p of refs.slice(0,typeof SHMAX==="number"?SHMAX:60)){ k++; say(T(`下載照片 ${k}／${refs.length}`,`Loading photos ${k} / ${refs.length}`));
    try{ const b=await (await fetch(pub(p))).blob(); files.push(new File([b],String(p).split("/").pop(),{type:b.type||"image/jpeg"})); }catch(e){} }
  if(!files.length) return fail(T("照片下載失敗，請重新整理再試一次。","Couldn't load the photos. Please refresh and try again."));
  say(T("整理照片…","Preparing photos…"));
  enterShoot(); addShots(files);
  await wait(()=>typeof ADDING==="undefined"||!ADDING,60000);
  await new Promise(r2=>setTimeout(r2,400));
  ov.style.display="none";
  finishShots();
  const ok=await wait(()=>{ const g=document.getElementById("vGallery"); return g&&!g.classList.contains("hidden")&&g.offsetParent!==null&&document.getElementById("fTitle"); },240000,400);
  if(!ok){ ov.style.display=""; return fail(T("照片處理太久了，請重新整理再試一次。","Processing took too long. Please refresh and try again.")); }
  await new Promise(r2=>setTimeout(r2,600));
  try{ if(typeof ABOUT==="object"&&ABOUT){ ABOUT.ext=ABOUT.ext||{}; ABOUT.ext.tpl=t.tpl; typeof aboutSave==="function"&&aboutSave(); } }catch(e){}
  let res=null; try{ res=tplApply(r.tpl||toTpl(d)); }catch(e){}
  try{ if(typeof ABOUT==="object"&&ABOUT){ ABOUT.ext=ABOUT.ext||{}; ABOUT.ext.tpl=t.tpl; ABOUT.ext.brief=BID; typeof aboutSave==="function"&&aboutSave(); typeof aboutFill==="function"&&aboutFill(); } }catch(e){}
  try{ const sel=document.getElementById("aTpl"); if(sel&&sel.value!==t.tpl&&[...sel.options].some(o=>o.value===t.tpl)){ sel.value=t.tpl; sel.dispatchEvent(new Event("change",{bubbles:true})); } }catch(e){}
  try{ const c=d.look&&d.look.color, el=document.getElementById("aColor"); if(c&&el){ el.value=c; el.dispatchEvent(new Event("input",{bubbles:true})); el.dispatchEvent(new Event("change",{bubbles:true})); } }catch(e){}
  try{ if(d.brand&&d.brand.logo){ const el=document.getElementById("aLogo"); if(el&&window.DataTransfer){ const b=await (await fetch(pub(d.brand.logo))).blob(); const dt=new DataTransfer(); dt.items.add(new File([b],"logo."+(/png/.test(b.type)?"png":"jpg"),{type:b.type})); el.files=dt.files; el.dispatchEvent(new Event("change",{bubbles:true})); } } }catch(e){}
  ov.remove();
  const bn=document.createElement("div"); bn.id="lbBriefBanner"; bn.innerHTML=`<b>${T("已帶入你的需求表","Your brief is in")}</b>　${T(`網站名稱、介紹、${res&&res.total?`${res.nw} 項內容`:"清單"}和照片都排好了，往下看網站預覽，想改哪裡直接改。`,`Name, intro, ${res&&res.total?`${res.nw} items`:"items"} and photos are in place. Scroll to preview and edit anything.`)}<button type="button" aria-label="close">×</button>`;
  bn.querySelector("button").onclick=()=>bn.remove(); document.body.appendChild(bn); setTimeout(()=>bn.remove(),14000);
}

const CSS=`__CSS__`;
if(BID&&BKEY&&Q.get("build")==="1"){ if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",startBuild); else startBuild(); }
else { const go=()=>startForm(); if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",go); else go(); }
window.LBBrief={toTpl,TYPES};
})();
