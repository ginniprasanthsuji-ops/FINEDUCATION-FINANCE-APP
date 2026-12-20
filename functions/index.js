'use strict';
const {onRequest}=require('firebase-functions/v2/https');
const {onSchedule}=require('firebase-functions/v2/scheduler');
const {defineSecret}=require('firebase-functions/params');
const {initializeApp}=require('firebase-admin/app');
const {getFirestore,FieldValue}=require('firebase-admin/firestore');
const {getAuth}=require('firebase-admin/auth');
const {configuredAdminUid,isConfiguredAdmin,roleOf,canAccessAssignedRecord}=require('./admin-auth');
const {customerRequestView}=require('./customer-request-view');
const {formatTicketId}=require('./ticket-id');
const express=require('express'),cors=require('cors'),crypto=require('node:crypto');
initializeApp();
const db=getFirestore(),DATA_GOV_IN_API_KEY=defineSecret('DATA_GOV_IN_API_KEY'),REGION='asia-south1';
const ADMIN_UID=configuredAdminUid();
const ORIGINS=new Set(['https://ginniprasanthsuji-ops.github.io','https://fineducationinstitute.online','https://www.fineducationinstitute.online','http://localhost:5000','http://127.0.0.1:5500']);
const app=express();
app.use(cors({origin(origin,cb){if(!origin||ORIGINS.has(origin))return cb(null,true);return cb(new Error('Origin not allowed'));},methods:['GET','POST','PATCH','OPTIONS'],allowedHeaders:['Content-Type','Authorization']}));
app.use(express.json({limit:'128kb'}));
async function jsonFetch(url,options={}){const r=await fetch(url,{...options,headers:{'User-Agent':'FINEDUCATION-FINANCE/1.0',...(options.headers||{})},signal:AbortSignal.timeout(15000)});if(!r.ok)throw new Error('Provider HTTP '+r.status);return r.json();}
function safeKey(v){return String(v||'').trim().toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,80);}
function indiaMinute(d=new Date()){const p=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(d),g=t=>p.find(x=>x.type===t)?.value;return Number(g('hour'))*60+Number(g('minute'));}
function isMarketWindow(d=new Date()){const p=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Kolkata',weekday:'short'}).formatToParts(d),day=({Sun:0,Mon:1,Tue:2,Wed:3,Thu:4,Fri:5,Sat:6})[p.find(x=>x.type==='weekday')?.value],mins=indiaMinute(d);return day>=1&&day<=5&&mins>=555&&mins<=931;}
async function saveLastGood(ref,data,source){await ref.set({...data,source,updatedAt:FieldValue.serverTimestamp(),updatedAtIso:new Date().toISOString(),stale:false},{merge:true});}
async function markStale(ref,error){const snap=await ref.get();if(snap.exists)await ref.set({stale:true,lastError:String(error.message||error).slice(0,240),checkedAt:FieldValue.serverTimestamp()},{merge:true});else await ref.set({stale:true,unavailable:true,lastError:String(error.message||error).slice(0,240),checkedAt:FieldValue.serverTimestamp()},{merge:true});}
async function updateTicker(){
 const ref=db.doc('publicData/marketTicker');
 const symbols=[{key:'nifty50',symbol:'%5ENSEI',label:'NIFTY 50'},{key:'sensex',symbol:'%5EBSESN',label:'SENSEX'}],existing=(await ref.get()).data()||{},indices={...(existing.indices||{})};let any=false;
 for(const item of symbols){try{
  const p=await jsonFetch('https://query1.finance.yahoo.com/v8/finance/chart/'+item.symbol+'?range=5d&interval=15m'),r=p.chart?.result?.[0],closes=r?.indicators?.quote?.[0]?.close||[],times=r?.timestamp||[],cutoff=Math.floor(Date.now()/1000)-(isMarketWindow()?900:0);let selected=-1;
  for(let i=0;i<Math.min(closes.length,times.length);i++)if(times[i]<=cutoff&&Number.isFinite(closes[i]))selected=i;
  const last=selected>=0?closes[selected]:Number(r?.meta?.chartPreviousClose||r?.meta?.previousClose),previous=Number(r?.meta?.chartPreviousClose||r?.meta?.previousClose);
  if(!Number.isFinite(last)||!Number.isFinite(previous)||previous<=0)throw new Error('No usable delayed quote');
  const change=last-previous;indices[item.key]={label:item.label,value:last,change,changePercent:change/previous*100,previousClose:previous,quoteTime:selected>=0?new Date(times[selected]*1000).toISOString():new Date().toISOString()};any=true;
 }catch(e){console.warn('Ticker refresh failed',item.label,e.message);}}
 if(any)await saveLastGood(ref,{indices,delayedMinutes:15,lastProviderCheck:new Date().toISOString()},'Yahoo Finance chart endpoint');
 else if(Object.keys(indices).length)await markStale(ref,new Error('Latest index refresh failed; showing last saved quote'));
}
async function updateMetals(){
 const ref=db.doc('publicData/metals');try{
  const [gold,silver,fx]=await Promise.all([jsonFetch('https://api.gold-api.com/price/XAU'),jsonFetch('https://api.gold-api.com/price/XAG'),jsonFetch('https://api.frankfurter.dev/v1/latest?base=USD&symbols=INR')]);
  const usdInr=Number(fx.rates?.INR),factor=10/31.1034768,g=Number(gold.price),s=Number(silver.price);
  if(!(usdInr>0&&g>0&&s>0))throw new Error('Metal or FX response incomplete');
  await saveLastGood(ref,{currency:'INR',usdInr,gold:{usdPerTroyOunce:g,inrPer10g:g*usdInr*factor},silver:{usdPerTroyOunce:s,inrPer10g:s*usdInr*factor},approximate:true,unit:'INR per 10 grams',providerUpdatedAt:gold.updatedAt||null},'Gold API + Frankfurter');
 }catch(e){await markStale(ref,e);}
}
async function updateMandi(){
 const key=DATA_GOV_IN_API_KEY.value();if(!key)throw new Error('DATA_GOV_IN_API_KEY is not configured');
 const base='https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070';let offset=0,totalSaved=0,pages=0;
 while(pages<20){
  const p=await jsonFetch(base+'?api-key='+encodeURIComponent(key)+'&format=json&limit=1000&offset='+offset),records=p.records||[];if(!records.length)break;
  let batch=db.batch(),writes=0;const commit=async()=>{if(writes){await batch.commit();batch=db.batch();writes=0;}};
  for(const row of records){
   const state=row.state||'',district=row.district||'',market=row.market||'',commodity=row.commodity||'',date=row.arrival_date||'',dateParts=String(date).trim().match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/),arrivalDateSort=dateParts?dateParts[3]+'-'+dateParts[2].padStart(2,'0')+'-'+dateParts[1].padStart(2,'0'):/^\d{4}-\d{2}-\d{2}$/.test(String(date).trim())?String(date).trim():String(date).trim();
   const id=crypto.createHash('sha1').update([state,district,market,commodity,row.variety||'',date].join('|')).digest('hex');
   batch.set(db.collection('mandiRates').doc(id),{state,district,market,commodity,variety:row.variety||'',arrivalDate:date,arrivalDateSort,minPrice:Number(row.min_price),maxPrice:Number(row.max_price),modalPrice:Number(row.modal_price),source:'data.gov.in Agmarknet',fetchedAt:FieldValue.serverTimestamp()});writes++;
   for(const lookup of [{type:'state',value:state},{type:'district',state,value:district},{type:'market',state,district,value:market},{type:'commodity',state,district,market,value:commodity}]){
    const lookupId=crypto.createHash('sha1').update(JSON.stringify(lookup)).digest('hex');batch.set(db.collection('mandiLookups').doc(lookupId),lookup);writes++;if(writes>=450)await commit();
   }
   if(writes>=450)await commit();
  }
  await commit();totalSaved+=records.length;pages++;offset+=records.length;if(records.length<1000||(p.total&&offset>=Number(p.total)))break;
 }
 await saveLastGood(db.doc('publicData/mandiStatus'),{totalSaved,pages,refreshedAt:new Date().toISOString()},'data.gov.in Agmarknet');
}


const FNO_INDEX_SYMBOLS=new Set(['NIFTY','BANKNIFTY','FINNIFTY','MIDCPNIFTY','NIFTYNXT50','NIFTYFPI150','NIFTY50','NIFTYBANK','NIFTYFINSERVICE','NIFTYMIDSELECT','NIFTYINDIAFPI150']);
const FNO_SECTORS={
 HDFCBANK:'Banking & Finance',ICICIBANK:'Banking & Finance',SBIN:'Banking & Finance',AXISBANK:'Banking & Finance',KOTAKBANK:'Banking & Finance',INDUSINDBK:'Banking & Finance',BANKBARODA:'Banking & Finance',PNB:'Banking & Finance',FEDERALBNK:'Banking & Finance',IDFCFIRSTB:'Banking & Finance',CANBK:'Banking & Finance',UNIONBANK:'Banking & Finance',AUBANK:'Banking & Finance',BAJFINANCE:'Banking & Finance',BAJAJFINSV:'Banking & Finance',SHRIRAMFIN:'Banking & Finance',CHOLAFIN:'Banking & Finance',MUTHOOTFIN:'Banking & Finance',SBILIFE:'Banking & Finance',HDFCLIFE:'Banking & Finance',ICICIPRULI:'Banking & Finance',ICICIGI:'Banking & Finance',RECLTD:'Banking & Finance',PFC:'Banking & Finance',LICHSGFIN:'Banking & Finance',
 TCS:'IT & Technology',INFY:'IT & Technology',WIPRO:'IT & Technology',HCLTECH:'IT & Technology',TECHM:'IT & Technology',LTIM:'IT & Technology',MPHASIS:'IT & Technology',PERSISTENT:'IT & Technology',COFORGE:'IT & Technology',OFSS:'IT & Technology',LTTS:'IT & Technology',
 MARUTI:'Auto & EV',TATAMOTORS:'Auto & EV','M&M':'Auto & EV',HEROMOTOCO:'Auto & EV','BAJAJ-AUTO':'Auto & EV',EICHERMOT:'Auto & EV',TVSMOTOR:'Auto & EV',ASHOKLEY:'Auto & EV',BOSCHLTD:'Auto & EV',MOTHERSON:'Auto & EV',BALKRISIND:'Auto & EV',TIINDIA:'Auto & EV',
 SUNPHARMA:'Pharma & Healthcare',DRREDDY:'Pharma & Healthcare',CIPLA:'Pharma & Healthcare',DIVISLAB:'Pharma & Healthcare',APOLLOHOSP:'Pharma & Healthcare',MAXHEALTH:'Pharma & Healthcare',LUPIN:'Pharma & Healthcare',AUROPHARMA:'Pharma & Healthcare',TORNTPHARM:'Pharma & Healthcare',ZYDUSLIFE:'Pharma & Healthcare',ALKEM:'Pharma & Healthcare',BIOCON:'Pharma & Healthcare',
 TATASTEEL:'Metals & Mining',JSWSTEEL:'Metals & Mining',HINDALCO:'Metals & Mining',VEDL:'Metals & Mining',COALINDIA:'Metals & Mining',NMDC:'Metals & Mining',SAIL:'Metals & Mining',JINDALSTEL:'Metals & Mining',NATIONALUM:'Metals & Mining',HINDZINC:'Metals & Mining',
 RELIANCE:'Oil & Gas',ONGC:'Oil & Gas',IOC:'Oil & Gas',BPCL:'Oil & Gas',HINDPETRO:'Oil & Gas',GAIL:'Oil & Gas',PETRONET:'Oil & Gas',OIL:'Oil & Gas',IGL:'Oil & Gas',MGL:'Oil & Gas',
 ITC:'FMCG & Consumer',HINDUNILVR:'FMCG & Consumer',NESTLEIND:'FMCG & Consumer',BRITANNIA:'FMCG & Consumer',TATACONSUM:'FMCG & Consumer',DABUR:'FMCG & Consumer',GODREJCP:'FMCG & Consumer',MARICO:'FMCG & Consumer',COLPAL:'FMCG & Consumer',UNITDSPR:'FMCG & Consumer',TRENT:'FMCG & Consumer',TITAN:'FMCG & Consumer',
 LT:'Infra & Capital Goods',ULTRACEMCO:'Cement & Infra',GRASIM:'Cement & Infra',SHREECEM:'Cement & Infra',AMBUJACEM:'Cement & Infra',ACC:'Cement & Infra',DALBHARAT:'Cement & Infra',ADANIPORTS:'Infra & Capital Goods',SIEMENS:'Infra & Capital Goods',ABB:'Infra & Capital Goods',BEL:'Defence & Engineering',HAL:'Defence & Engineering',BHEL:'Power & Capital Goods',CUMMINSIND:'Capital Goods',POLYCAB:'Capital Goods',
 POWERGRID:'Power & Energy',NTPC:'Power & Energy',TATAPOWER:'Power & Energy',ADANIPOWER:'Power & Energy',NHPC:'Power & Energy',TORNTPOWER:'Power & Energy',JSWENERGY:'Power & Energy',CESC:'Power & Energy',
 DLF:'Realty',GODREJPROP:'Realty',OBEROIRLTY:'Realty',PRESTIGE:'Realty',PHOENIXLTD:'Realty',LODHA:'Realty',
 PIDILITIND:'Chemicals',SRF:'Chemicals',UPL:'Chemicals',DEEPAKNTR:'Chemicals',AARTIIND:'Chemicals',NAVINFLUOR:'Chemicals',ATUL:'Chemicals',PIIND:'Chemicals'
};
function parseCsvRow(line){const out=[];let value='',quoted=false;for(let i=0;i<line.length;i++){const c=line[i];if(c==='"'&&line[i+1]==='"'&&quoted){value+='"';i++;}else if(c==='"')quoted=!quoted;else if(c===','&&!quoted){out.push(value.trim());value='';}else value+=c;}out.push(value.trim());return out;}
async function updateFnoUniverse(){
 const url='https://nsearchives.nseindia.com/content/fo/fo_mktlots.csv';
 const response=await fetch(url,{headers:{'User-Agent':'Mozilla/5.0 FINEDUCATION-MarketWatch/1.0','Accept':'text/csv,*/*','Referer':'https://www.nseindia.com/'} ,signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw new Error('NSE permitted-lot CSV HTTP '+response.status);
 const csv=await response.text(),lines=csv.split(/\r?\n/).filter(Boolean);if(lines.length<3)throw new Error('NSE F&O lot-size file is empty or malformed');
 const headerIndex=lines.findIndex(line=>/SYMBOL/i.test(line)&&/UNDERLYING/i.test(line));
 if(headerIndex<0)throw new Error('NSE F&O file header could not be identified');
 const stocks=[],seen=new Set();
 for(const line of lines.slice(headerIndex+1)){
  const cols=parseCsvRow(line),name=String(cols[0]||'').trim(),symbol=String(cols[1]||'').toUpperCase().replace(/[^A-Z0-9&_-]/g,'');
  if(!symbol||FNO_INDEX_SYMBOLS.has(symbol)||seen.has(symbol)||!/[A-Z]/.test(symbol))continue;
  if(!name||/^(underlying|total|note)/i.test(name))continue;
  const lotValues=cols.slice(2).map(x=>Number(String(x).replace(/,/g,''))).filter(x=>Number.isInteger(x)&&x>0);
  if(!lotValues.length)continue;
  seen.add(symbol);stocks.push({symbol,name,sector:FNO_SECTORS[symbol]||'Other / Sector review',lotSize:lotValues[0],exchange:'NSE',instrumentType:'Equity F&O'});
 }
 if(stocks.length<100)throw new Error('NSE F&O universe returned too few stock rows: '+stocks.length);
 stocks.sort((a,b)=>a.sector.localeCompare(b.sector)||a.symbol.localeCompare(b.symbol));
 const now=new Date().toISOString(),ref=db.doc('publicData/fnoUniverse');
 await saveLastGood(ref,{stocks,stockCount:stocks.length,sectorCount:new Set(stocks.map(x=>x.sector)).size,sourceUrl:url,updatedAt:FieldValue.serverTimestamp(),updatedAtIso:now},'NSE permitted lot-size CSV');
 return {stockCount:stocks.length,sectorCount:new Set(stocks.map(x=>x.sector)).size,updatedAt:now};
}


async function updateFnoQuotes(){
 const universeSnap=await db.doc('publicData/fnoUniverse').get();
 if(!universeSnap.exists)throw new Error('F&O universe has not been synced');
 const universe=universeSnap.data()||{},stocks=Array.isArray(universe.stocks)?universe.stocks:[];
 if(stocks.length<100)throw new Error('F&O universe is incomplete');
 const results=[],failures=[];let cursor=0;
 async function worker(){while(cursor<stocks.length){const item=stocks[cursor++];try{
  const ticker=encodeURIComponent(item.symbol+'.NS');
  const p=await jsonFetch('https://query1.finance.yahoo.com/v8/finance/chart/'+ticker+'?range=5d&interval=15m');
  const r=p.chart?.result?.[0],q=r?.indicators?.quote?.[0],closes=q?.close||[],times=r?.timestamp||[];
  const valid=[];for(let i=0;i<Math.min(closes.length,times.length);i++)if(Number.isFinite(Number(closes[i])))valid.push({price:Number(closes[i]),time:Number(times[i])});
  if(!valid.length)throw new Error('No quote candles');
  const latest=valid[valid.length-1],previous=Number(r.meta?.chartPreviousClose||r.meta?.previousClose);
  if(!(previous>0))throw new Error('Previous close unavailable');
  const change=latest.price-previous;
  results.push({...item,price:latest.price,previousClose:previous,change,changePercent:change/previous*100,quoteTime:new Date(latest.time*1000).toISOString()});
 }catch(e){failures.push({symbol:item.symbol,error:String(e.message||e).slice(0,100)});}}}
 await Promise.all(Array.from({length:6},()=>worker()));
 if(results.length<Math.min(100,Math.ceil(stocks.length*.65)))throw new Error('Insufficient successful quotes: '+results.length+'/'+stocks.length);
 const sorted=[...results].sort((a,b)=>b.changePercent-a.changePercent),now=new Date().toISOString();
 const data={stocks:results,stockCount:results.length,universeCount:stocks.length,topGainers:sorted.slice(0,20),topLosers:[...sorted].reverse().slice(0,20),fnoTopGainers:sorted.slice(0,20),fnoTopLosers:[...sorted].reverse().slice(0,20),failures:failures.slice(0,30),failedCount:failures.length,updatedAt:now,delayedMinutes:15,provider:'Yahoo Finance chart endpoint (unofficial; delayed)',stale:false};
 await saveLastGood(db.doc('publicData/fnoMarketSnapshot'),data,data.provider);
 return {quoted:results.length,universe:stocks.length,failed:failures.length,updatedAt:now};
}

const CUSTOMER_REQUEST_TYPES=new Set(['income_tax_filing','sip_doubt','sip_enquiry','sip_new_registration','sip_date_change','sip_pause','sip_resume','sip_top_up','kyc_support','loan_enquiry','insurance_enquiry','credit_card_enquiry','general_service','complaint']);
const REQUEST_STATUSES=new Set(['New','Under Review','Assigned','Waiting for Customer','In Progress','Resolved','Closed']);
async function verifiedUser(req){const h=String(req.headers.authorization||'').trim();if(!/^Bearer\s+/i.test(h))throw new Error('AUTH_REQUIRED');return getAuth().verifyIdToken(h.replace(/^Bearer\s+/i,''));}
function cleanText(v,max=500){return typeof v==='string'?v.trim().slice(0,max):'';}
async function allocateCustomerTicketId(){
 const year=Number(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Kolkata',year:'numeric'}).format(new Date()));
 const ref=db.collection('_sequences').doc('customer-tickets-'+year);
 const sequence=await db.runTransaction(async tx=>{const snap=await tx.get(ref);const value=Number(snap.exists?snap.data().value:0)+1;tx.set(ref,{value,updatedAt:FieldValue.serverTimestamp()},{merge:true});return value;});
 return formatTicketId(year,sequence);
}
app.get('/customer/profile',async(req,res)=>{
 try{const user=await verifiedUser(req),snap=await db.collection('customerProfiles').doc(user.uid).get();if(!snap.exists)return res.json({profile:null});const d=snap.data()||{};return res.json({profile:{fullName:d.fullName||'',email:d.email||'',city:d.city||'',state:d.state||''}});}
 catch(e){if(e.message==='AUTH_REQUIRED')return res.status(401).json({error:'Customer login required.'});console.error('Customer profile read failed',e);return res.status(500).json({error:'Unable to load customer profile.'});}
});
app.post('/customer/profile',async(req,res)=>{
 try{
  const user=await verifiedUser(req),body=req.body||{},fullName=cleanText(body.fullName,100),email=cleanText(body.email,160),city=cleanText(body.city,80),state=cleanText(body.state,80);
  if(!fullName)return res.status(400).json({error:'Full name is required.'});
  if(email&&!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email))return res.status(400).json({error:'Enter a valid email address.'});
  if(Boolean(city)!==Boolean(state))return res.status(400).json({error:'City and state must be supplied together.'});
  const ref=db.collection('customerProfiles').doc(user.uid),existing=await ref.get(),now=new Date().toISOString();
  const data={uid:user.uid,phone:cleanText(user.phone_number,20),fullName,updatedAt:FieldValue.serverTimestamp(),updatedAtIso:now};
  if(Object.prototype.hasOwnProperty.call(body,'email'))data.email=email;
  if(Object.prototype.hasOwnProperty.call(body,'city'))data.city=city;
  if(Object.prototype.hasOwnProperty.call(body,'state'))data.state=state;
  if(!existing.exists)data.createdAt=FieldValue.serverTimestamp();
  await ref.set(data,{merge:true});return res.json({ok:true,profile:{fullName,email,city,state}});
 }catch(e){if(e.message==='AUTH_REQUIRED')return res.status(401).json({error:'Customer login required.'});console.error('Customer profile save failed',e);return res.status(500).json({error:'Unable to save customer profile.'});}
});
app.get('/customer/financial-dashboard',async(req,res)=>{
 try{
  const user=await verifiedUser(req);
  const [holdingsSnap,researchSnap,vaultSnap,requestsSnap]=await Promise.all([
   db.collection('customerInvestmentRecords').where('customerUid','==',user.uid).limit(100).get(),
   db.collection('publishedFinancialResearch').where('published','==',true).orderBy('publishedAt','desc').limit(50).get(),
   db.collection('customerVault').where('customerUid','==',user.uid).orderBy('createdAt','desc').limit(100).get(),
   db.collection('customerServiceRequests').where('customerUid','==',user.uid).orderBy('createdAt','desc').limit(50).get()
  ]);
  const holdings=holdingsSnap.docs.map(d=>{const x=d.data();return {id:d.id,category:cleanText(x.category,40),name:cleanText(x.name,120),folioLast4:cleanText(x.folioLast4,4),units:cleanText(x.units,40),asOf:cleanText(x.asOf,40),status:cleanText(x.status,40)};});
  const research=researchSnap.docs.map(d=>{const x=d.data();return {id:d.id,assetType:cleanText(x.assetType,20),name:cleanText(x.name,120),symbol:cleanText(x.symbol,30),summary:cleanText(x.summary,1200),riskNote:cleanText(x.riskNote,500),publishedAtIso:cleanText(x.publishedAtIso,40)};});
  const vault=vaultSnap.docs.map(d=>{const x=d.data();return {id:d.id,title:cleanText(x.title,120),documentType:cleanText(x.documentType,50),fileName:cleanText(x.fileName,180),uploadedAtIso:cleanText(x.uploadedAtIso,40),downloadUrl:cleanText(x.downloadUrl,1000)};});
  const complaints=requestsSnap.docs.map(d=>{const x=d.data();return {ticketId:cleanText(x.ticketId,30),subject:cleanText(x.subject,120),type:cleanText(x.type,60),status:cleanText(x.status,40),updatedAtIso:cleanText(x.updatedAtIso,40),createdAtIso:cleanText(x.createdAtIso,40)};});
  return res.json({holdings,research,vault,complaints});
 }catch(e){if(e.message==='AUTH_REQUIRED')return res.status(401).json({error:'Customer login required.'});console.error('Customer financial dashboard failed',e);return res.status(500).json({error:'Unable to load financial dashboard.'});}
});
app.post('/public/customer-requests',async(req,res)=>{
 try{
  const body=req.body||{},type=cleanText(body.type,60),subject=cleanText(body.subject,120),description=cleanText(body.description,2000),customerName=cleanText(body.customerName,100),customerPhone=cleanText(body.customerPhone,10),signatureDataUrl=typeof body.signatureDataUrl==='string'?body.signatureDataUrl:'';
  const details=body.details&&typeof body.details==='object'&&!Array.isArray(body.details)?body.details:{};
  if(!CUSTOMER_REQUEST_TYPES.has(type))return res.status(400).json({error:'Select a valid service request type.'});
  if(!subject||!description||!customerName)return res.status(400).json({error:'Name, subject and request details are required.'});
  if(!/^[6-9][0-9]{9}$/.test(customerPhone))return res.status(400).json({error:'Enter a valid 10-digit Indian mobile number.'});
  if(body.consent!==true)return res.status(400).json({error:'Please provide consent before submitting.'});
  if(!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(signatureDataUrl)||signatureDataUrl.length>80000)return res.status(400).json({error:'A valid drawn signature is required.'});
  const ip=String(req.headers['x-forwarded-for']||req.ip||'unknown').split(',')[0].trim();
  const ipHash=crypto.createHash('sha256').update(ip+'|FINEDUCATION-GUEST-REQUESTS').digest('hex');
  const day=new Date().toISOString().slice(0,10),rateRef=db.collection('_publicRequestLimits').doc(ipHash+'-'+day);
  const allowed=await db.runTransaction(async tx=>{const snap=await tx.get(rateRef),count=Number(snap.exists?snap.data().count:0);if(count>=5)return false;tx.set(rateRef,{count:count+1,updatedAt:FieldValue.serverTimestamp()},{merge:true});return true;});
  if(!allowed)return res.status(429).json({error:'Daily request limit reached. Please contact FINEDUCATION through WhatsApp.'});
  const safeDetails={};for(const key of ['category','financialYear','preferredContactTime']){const value=details[key];if(typeof value==='string')safeDetails[key]=value.slice(0,100);}
  const ref=db.collection('customerServiceRequests').doc(),now=new Date().toISOString(),ticketId=await allocateCustomerTicketId();
  await ref.set({requestId:ref.id,ticketId,customerUid:null,guestSubmission:true,customerName,customerPhone,customerEmail:'',type,subject,description,details:safeDetails,signatureDataUrl,status:'New',createdAt:FieldValue.serverTimestamp(),createdAtIso:now,updatedAt:FieldValue.serverTimestamp(),updatedAtIso:now,consentAt:FieldValue.serverTimestamp()});
  return res.status(201).json({ok:true,requestId:ref.id,ticketId,status:'New',message:'Your guest request has been received.'});
 }catch(e){console.error('Public customer request create failed',e);return res.status(500).json({error:'Unable to submit your request right now.'});}
});
app.post('/customer/requests',async(req,res)=>{
 try{
  const user=await verifiedUser(req),body=req.body||{},type=cleanText(body.type,60),details=body.details&&typeof body.details==='object'&&!Array.isArray(body.details)?body.details:{};
  if(!CUSTOMER_REQUEST_TYPES.has(type))return res.status(400).json({error:'Select a valid service request type.'});
  const subject=cleanText(body.subject,120),description=cleanText(body.description,2000),customerName=cleanText(body.customerName,100);
  if(!subject||!description)return res.status(400).json({error:'Enter a subject and request details.'});
  const safeDetails={};
  for(const key of ['sipAmount','sipDate','newSipDate','schemeName','folioLast4','panLast4','financialYear','loanType','insuranceType','preferredContactTime']){
   const value=details[key];if(typeof value==='string'||typeof value==='number')safeDetails[key]=String(value).slice(0,100);
  }
  const ref=db.collection('customerServiceRequests').doc(),now=new Date().toISOString(),ticketId=await allocateCustomerTicketId();
  const data={requestId:ref.id,ticketId,customerUid:user.uid,customerName,customerPhone:cleanText(user.phone_number,20),customerEmail:cleanText(user.email,160),type,subject,description,details:safeDetails,status:'New',createdAt:FieldValue.serverTimestamp(),createdAtIso:now,updatedAt:FieldValue.serverTimestamp(),updatedAtIso:now};
  await ref.set(data);
  return res.status(201).json({ok:true,requestId:ref.id,ticketId,status:'New',message:'Your request has been received.'});
 }catch(e){if(e.message==='AUTH_REQUIRED')return res.status(401).json({error:'Customer login required.'});console.error('Customer request create failed',e);return res.status(401).json({error:'Unable to verify your login or submit the request.'});}
});
app.get('/customer/requests',async(req,res)=>{
 try{
  const user=await verifiedUser(req),snap=await db.collection('customerServiceRequests').where('customerUid','==',user.uid).orderBy('createdAt','desc').limit(50).get();
  const requests=snap.docs.map(d=>customerRequestView(d.id,d.data()));
  return res.json({requests});
 }catch(e){if(e.message==='AUTH_REQUIRED')return res.status(401).json({error:'Customer login required.'});console.error('Customer request list failed',e);return res.status(500).json({error:'Unable to load your requests right now.'});}
});
app.get('/admin/customer-requests',async(req,res)=>{
 try{
  const user=await verifiedUser(req),role=roleOf(user,{ADMIN_UID});
  if(role==='customer'||role==='anonymous')return res.status(403).json({error:'Not authorized.'});
  const status=cleanText(req.query.status,40);
  let query=db.collection('customerServiceRequests');
  if(role!=='admin')query=query.where('assignedTo','==',user.uid);
  const snap=await query.orderBy('createdAt','desc').limit(100).get();
  const requests=snap.docs.map(d=>({requestId:d.id,...d.data()})).filter(x=>!status||x.status===status);
  return res.json({requests,count:requests.length});
 }catch(e){return res.status(401).json({error:'Staff sign-in required.'});}
});
app.patch('/admin/customer-requests/:id',async(req,res)=>{
 try{
  const user=await verifiedUser(req);
  const role=roleOf(user,{ADMIN_UID});
  if(role==='customer'||role==='anonymous')return res.status(403).json({error:'Not authorized.'});
  const id=cleanText(req.params.id,128),body=req.body||{},status=cleanText(body.status,40);
  const hasAssignment=Object.prototype.hasOwnProperty.call(body,'assignedTo');
  const assignedTo=cleanText(body.assignedTo,128);
  const adminNote=cleanText(body.adminNote,1000),now=new Date().toISOString();
  if(!id)return res.status(400).json({error:'Invalid request ID.'});
  if(status&&!REQUEST_STATUSES.has(status))return res.status(400).json({error:'Select a valid request status.'});
  if(hasAssignment&&body.assignedTo!==null&&typeof body.assignedTo!=='string')return res.status(400).json({error:'Invalid staff assignment.'});
  if(hasAssignment&&body.assignedTo!==null&&!assignedTo)return res.status(400).json({error:'Invalid staff assignment.'});
  if(!status&&!hasAssignment&&!adminNote)return res.status(400).json({error:'No valid update was supplied.'});
  const ref=db.collection('customerServiceRequests').doc(id),snap=await ref.get();
  if(!snap.exists)return res.status(404).json({error:'Request not found.'});
  const previous=snap.data();
  if(!canAccessAssignedRecord(user,previous,{ADMIN_UID}))return res.status(403).json({error:'This request is not assigned to your account.'});
  if(role!=='admin'&&hasAssignment)return res.status(403).json({error:'Only Admin can change staff assignments.'});
  if(role==='admin'&&hasAssignment&&body.assignedTo!==null){
   let target;
   try{target=await getAuth().getUser(assignedTo);}catch(e){return res.status(400).json({error:'Assigned staff UID was not found.'});}
   const targetRole=roleOf({uid:target.uid,...(target.customClaims||{})},{ADMIN_UID});
   if(targetRole!=='staff'&&targetRole!=='rm')return res.status(400).json({error:'Requests can only be assigned to an active Staff or RM account.'});
  }
  const nextStatus=status||previous.status;
  const patch={updatedAt:FieldValue.serverTimestamp(),updatedAtIso:now,updatedBy:user.uid};
  if(status)patch.status=status;
  if(hasAssignment)patch.assignedTo=body.assignedTo===null?'':assignedTo;
  const batch=db.batch();
  batch.update(ref,patch);
  if(status&&status!==previous.status){
   const event=ref.collection('statusHistory').doc();
   batch.set(event,{from:previous.status||null,to:status,actorUid:user.uid,createdAt:FieldValue.serverTimestamp(),createdAtIso:now});
  }
  if(adminNote){
   const note=ref.collection('internalNotes').doc();
   batch.set(note,{note:adminNote,authorUid:user.uid,createdAt:FieldValue.serverTimestamp(),createdAtIso:now});
  }
  await batch.commit();
  return res.json({ok:true,requestId:id,status:nextStatus,assignmentUpdated:hasAssignment,noteAdded:Boolean(adminNote)});
 }catch(e){if(e.message==='AUTH_REQUIRED')return res.status(401).json({error:'Admin sign-in required.'});console.error('Admin request update failed',e);return res.status(500).json({error:'Unable to update this request right now.'});}
});

app.get('/admin/customer-requests/:id/activity',async(req,res)=>{
 try{
  const user=await verifiedUser(req),role=roleOf(user,{ADMIN_UID});
  if(role==='customer'||role==='anonymous')return res.status(403).json({error:'Not authorized.'});
  const id=cleanText(req.params.id,128);
  if(!id)return res.status(400).json({error:'Invalid request ID.'});
  const ref=db.collection('customerServiceRequests').doc(id),snap=await ref.get();
  if(!snap.exists)return res.status(404).json({error:'Request not found.'});
  if(!canAccessAssignedRecord(user,snap.data(),{ADMIN_UID}))return res.status(403).json({error:'This request is not assigned to your account.'});
  const [notes,history]=await Promise.all([
   ref.collection('internalNotes').orderBy('createdAt','desc').limit(100).get(),
   ref.collection('statusHistory').orderBy('createdAt','desc').limit(100).get()
  ]);
  return res.json({requestId:id,internalNotes:notes.docs.map(d=>({id:d.id,...d.data()})),statusHistory:history.docs.map(d=>({id:d.id,...d.data()}))});
 }catch(e){if(e.message==='AUTH_REQUIRED')return res.status(401).json({error:'Admin sign-in required.'});console.error('Admin request activity failed',e);return res.status(500).json({error:'Unable to load request activity right now.'});}
});

// Only the configured Admin may grant non-admin staff roles.
app.post('/admin/users/:uid/role',async(req,res)=>{
 try{
  const actor=await verifiedUser(req);
  if(!isConfiguredAdmin(actor.uid,{ADMIN_UID}))return res.status(403).json({error:'Only the configured Admin can manage staff roles.'});
  const uid=cleanText(req.params.uid,128),role=cleanText(req.body&&req.body.role,20);
  if(!uid||uid===actor.uid)return res.status(400).json({error:'Select a valid user.'});
  if(!['customer','staff','rm'].includes(role))return res.status(400).json({error:'Role must be customer, staff or rm.'});
  const target=await getAuth().getUser(uid);
  const claims={...(target.customClaims||{})};
  delete claims.role;
  if(role!=='customer')claims.role=role;
  await getAuth().setCustomUserClaims(uid,claims);
  await db.collection('securityEvents').add({type:'USER_ROLE_UPDATED',actorUid:actor.uid,targetUid:uid,role,createdAt:FieldValue.serverTimestamp()});
  return res.json({ok:true,uid,role,reauthenticationRequired:true});
 }catch(e){
  if(e.message==='AUTH_REQUIRED')return res.status(401).json({error:'Admin sign-in required.'});
  console.error('Role update failed',e);
  return res.status(500).json({error:'Unable to update this user role.'});
 }
});

app.post('/admin/market/fno/sync',async(req,res)=>{try{const user=await verifiedUser(req);if(roleOf(user,{ADMIN_UID})!=='admin')return res.status(403).json({error:'Admin access required.'});const result=await updateFnoUniverse();return res.json({ok:true,message:'NSE F&O universe synced successfully.',...result});}catch(e){if(e.message==='AUTH_REQUIRED')return res.status(401).json({error:'Admin sign-in required.'});console.error('Admin F&O universe sync failed',e);return res.status(502).json({error:'Unable to sync the NSE F&O universe right now.'});}});
app.get('/health',(req,res)=>res.status(200).json({status:'ok',time:new Date().toISOString(),service:'fineducation-finance-api',region:REGION}));
app.get('/market/fno',async(req,res)=>{try{const [universeSnap,quoteSnap]=await Promise.all([db.doc('publicData/fnoUniverse').get(),db.doc('publicData/fnoMarketSnapshot').get()]);if(!universeSnap.exists)return res.status(503).json({error:'NSE F&O universe is not yet synced.'});const u=universeSnap.data()||{},q=quoteSnap.exists?quoteSnap.data()||{}:{};const stocks=Array.isArray(q.stocks)?q.stocks:(u.stocks||[]).map(x=>({...x,price:null,changePercent:null}));res.set('Cache-Control','public, max-age=60, stale-while-revalidate=180').json({stocks,stockCount:stocks.length,universeCount:u.stockCount||0,sectorCount:u.sectorCount||0,topGainers:q.topGainers||[],topLosers:q.topLosers||[],fnoTopGainers:q.fnoTopGainers||[],fnoTopLosers:q.fnoTopLosers||[],updatedAt:q.updatedAt||u.updatedAtIso||null,provider:q.provider||'NSE universe only; quote feed not yet available',quoteFeedAvailable:Boolean(q.stocks?.some(x=>x.price!==null&&x.price!==undefined)),failedCount:q.failedCount||0,stale:Boolean(q.stale),message:quoteSnap.exists?'':'F&O list is ready; market quotes are waiting for the first successful refresh.'});}catch(e){console.error('F&O market read failed',e);res.status(503).json({error:'F&O market data is temporarily unavailable.'});}});app.get('/home',async(req,res)=>{try{const ids=['marketTicker','metals','mandiStatus'],docs=await Promise.all(ids.map(id=>db.doc('publicData/'+id).get())),data={};docs.forEach((d,i)=>data[ids[i]]=d.exists?d.data():null);res.set('Cache-Control','public, max-age=30, stale-while-revalidate=120').json(data);}catch(e){res.status(503).json({error:'Dashboard data is temporarily unavailable.'});}});
app.get('/fuel',async(req,res)=>{const city=String(req.query.city||'').trim();if(!city||city.length>80)return res.status(400).json({error:'Enter a valid city.'});try{const s=await db.doc('fuelPrices/'+safeKey(city)).get();if(!s.exists)return res.status(404).json({error:'No fuel price has been entered for this city yet.'});res.set('Cache-Control','public, max-age=60').json(s.data());}catch(e){res.status(503).json({error:'Fuel prices are temporarily unavailable.'});}});
app.get('/mandi/filters',async(req,res)=>{const {state='',district='',market=''}=req.query,type=!state?'state':!district?'district':!market?'market':'commodity';try{let q=db.collection('mandiLookups').where('type','==',type);if(state)q=q.where('state','==',String(state));if(district)q=q.where('district','==',String(district));if(market)q=q.where('market','==',String(market));const s=await q.limit(3000).get(),options=[...new Set(s.docs.map(d=>d.data().value).filter(Boolean))].sort();res.set('Cache-Control','public, max-age=300').json({options,count:options.length});}catch(e){res.status(503).json({error:'Mandi filters are temporarily unavailable.'});}});
app.get('/mandi/rates',async(req,res)=>{const state=String(req.query.state||''),district=String(req.query.district||''),market=String(req.query.market||''),commodity=String(req.query.commodity||'');if(!state||!district||!market||!commodity)return res.status(400).json({error:'Select State, District, Market and Commodity.'});try{const s=await db.collection('mandiRates').where('state','==',state).where('district','==',district).where('market','==',market).where('commodity','==',commodity).orderBy('arrivalDateSort','desc').limit(30).get(),rows=s.docs.map(d=>d.data()).map(r=>({...r,minPerKg:r.minPrice/100,maxPerKg:r.maxPrice/100,modalPerKg:r.modalPrice/100}));res.set('Cache-Control','public, max-age=120').json({rows,label:'Wholesale mandi price'});}catch(e){res.status(503).json({error:'Mandi rates are temporarily unavailable.'});}});
app.get('/weather',async(req,res)=>{const city=String(req.query.city||'').trim();if(!city||city.length>80)return res.status(400).json({error:'Enter a city name.'});const ref=db.collection('weatherCache').doc(safeKey(city));try{
 const cached=await ref.get();if(cached.exists&&Date.now()-Number(cached.data().cachedAtMs||0)<1800000)return res.set('Cache-Control','public, max-age=300').json(cached.data());
 const geo=await jsonFetch('https://geocoding-api.open-meteo.com/v1/search?name='+encodeURIComponent(city)+'&count=1&language=en&format=json'),place=geo.results?.[0];if(!place)return res.status(404).json({error:'City not found. Try another city name.'});
 const w=await jsonFetch('https://api.open-meteo.com/v1/forecast?latitude='+place.latitude+'&longitude='+place.longitude+'&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&forecast_days=5&timezone=auto');
 const data={city:place.name,region:place.admin1||'',country:place.country||'',latitude:place.latitude,longitude:place.longitude,current:w.current,daily:w.daily,cachedAt:new Date().toISOString(),cachedAtMs:Date.now(),source:'Open-Meteo'};await ref.set(data);res.set('Cache-Control','public, max-age=300').json(data);
 }catch(e){const c=await ref.get();if(c.exists)return res.json({...c.data(),stale:true,warning:'Showing the last saved weather update.'});res.status(503).json({error:'Weather is temporarily unavailable.'});}});
app.post('/admin/fuel',async(req,res)=>{try{
 const authHeader=String(req.headers.authorization||'').trim(),token=authHeader.toLowerCase().startsWith('bearer ')?authHeader.slice(7).trim():'';if(!token)return res.status(401).json({error:'Admin sign-in required.'});
 const user=await getAuth().verifyIdToken(token);if(!ADMIN_UID)return res.status(503).json({error:'Admin access is not configured on the server.'});if(!isConfiguredAdmin(user.uid,{ADMIN_UID}))return res.status(403).json({error:'Not authorized.'});
 const {city,petrol,diesel}=req.body||{};if(typeof city!=='string'||!city.trim()||city.length>80||!Number.isFinite(Number(petrol))||!Number.isFinite(Number(diesel))||Number(petrol)<=0||Number(diesel)<=0)return res.status(400).json({error:'Enter a city and valid petrol and diesel prices.'});
 const data={city:city.trim(),petrol:Number(petrol),diesel:Number(diesel),updatedAt:FieldValue.serverTimestamp(),updatedAtIso:new Date().toISOString(),updatedBy:user.uid};await db.doc('fuelPrices/'+safeKey(city)).set(data);res.json({ok:true,city:data.city,petrol:data.petrol,diesel:data.diesel,updatedAt:data.updatedAtIso});
 }catch(e){res.status(401).json({error:'Could not verify admin session.'});}});
exports.api=onRequest({region:REGION,cors:false,maxInstances:5},app);
exports.dailyFnoUniverseJob=onSchedule({schedule:'30 8 * * 1-5',timeZone:'Asia/Kolkata',region:REGION,retryCount:1},async()=>updateFnoUniverse());
exports.fnoQuotesJob=onSchedule({schedule:'every 5 minutes',timeZone:'Asia/Kolkata',region:REGION,retryCount:1,timeoutSeconds:540,memory:'1GiB'},async()=>{if(process.env.FNO_QUOTES_ENABLED!=='true'||!isMarketWindow())return;const ref=db.doc('publicData/fnoMarketSnapshot');try{await updateFnoQuotes();}catch(e){console.error('F&O quote refresh failed',e);await markStale(ref,e);}});
exports.marketTickerJob=onSchedule({schedule:'every 1 minutes',timeZone:'Asia/Kolkata',region:REGION,retryCount:1},async()=>updateTicker());
exports.dailyMetalsJob=onSchedule({schedule:'15 7 * * *',timeZone:'Asia/Kolkata',region:REGION,retryCount:1},async()=>updateMetals());
exports.dailyMandiJob=onSchedule({schedule:'45 7 * * *',timeZone:'Asia/Kolkata',region:REGION,secrets:[DATA_GOV_IN_API_KEY],timeoutSeconds:540,memory:'1GiB',retryCount:1},async()=>updateMandi());
