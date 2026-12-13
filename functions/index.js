'use strict';
const {onRequest}=require('firebase-functions/v2/https');
const {onSchedule}=require('firebase-functions/v2/scheduler');
const {defineSecret}=require('firebase-functions/params');
const {initializeApp}=require('firebase-admin/app');
const {getFirestore,FieldValue}=require('firebase-admin/firestore');
const {getAuth}=require('firebase-admin/auth');
const express=require('express'),cors=require('cors'),crypto=require('node:crypto');
initializeApp();
const db=getFirestore(),DATA_GOV_IN_API_KEY=defineSecret('DATA_GOV_IN_API_KEY'),REGION='asia-south1';
const ADMIN_UID=process.env.ADMIN_UID||'3moc9nQJlnVD32IQ6SzbxW6n2T03';
const ORIGINS=new Set(['https://fineducationinstitute.online','https://www.fineducationinstitute.online','http://fineducationinstitute.online','http://www.fineducationinstitute.online','http://localhost:5000','http://127.0.0.1:5500']);
const app=express();
app.use(cors({origin(origin,cb){if(!origin||ORIGINS.has(origin))return cb(null,true);return cb(new Error('Origin not allowed'));},methods:['GET','POST','OPTIONS'],allowedHeaders:['Content-Type','Authorization']}));
app.use(express.json({limit:'32kb'}));
async function jsonFetch(url,options={}){const r=await fetch(url,{...options,headers:{'User-Agent':'FINEDUCATION-FINANCE/1.0',...(options.headers||{})},signal:AbortSignal.timeout(15000)});if(!r.ok)throw new Error('Provider HTTP '+r.status);return r.json();}
function safeKey(v){return String(v||'').trim().toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,80);}
function indiaMinute(d=new Date()){const p=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(d),g=t=>p.find(x=>x.type===t)?.value;return Number(g('hour'))*60+Number(g('minute'));}\nfunction isMarketWindow(d=new Date()){const p=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Kolkata',weekday:'short'}).formatToParts(d),day=({Sun:0,Mon:1,Tue:2,Wed:3,Thu:4,Fri:5,Sat:6})[p.find(x=>x.type==='weekday')?.value],mins=indiaMinute(d);return day>=1&&day<=5&&mins>=555&&mins<=931;}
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
app.get('/health',(req,res)=>res.json({ok:true,service:'fineducation-finance-api',region:REGION}));
app.get('/home',async(req,res)=>{try{const ids=['marketTicker','metals','mandiStatus'],docs=await Promise.all(ids.map(id=>db.doc('publicData/'+id).get())),data={};docs.forEach((d,i)=>data[ids[i]]=d.exists?d.data():null);res.set('Cache-Control','public, max-age=30, stale-while-revalidate=120').json(data);}catch(e){res.status(503).json({error:'Dashboard data is temporarily unavailable.'});}});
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
 const user=await getAuth().verifyIdToken(token);if(user.uid!==ADMIN_UID)return res.status(403).json({error:'Not authorized.'});
 const {city,petrol,diesel}=req.body||{};if(typeof city!=='string'||!city.trim()||city.length>80||!Number.isFinite(Number(petrol))||!Number.isFinite(Number(diesel))||Number(petrol)<=0||Number(diesel)<=0)return res.status(400).json({error:'Enter a city and valid petrol and diesel prices.'});
 const data={city:city.trim(),petrol:Number(petrol),diesel:Number(diesel),updatedAt:FieldValue.serverTimestamp(),updatedAtIso:new Date().toISOString(),updatedBy:user.uid};await db.doc('fuelPrices/'+safeKey(city)).set(data);res.json({ok:true,city:data.city,petrol:data.petrol,diesel:data.diesel,updatedAt:data.updatedAtIso});
 }catch(e){res.status(401).json({error:'Could not verify admin session.'});}});
exports.api=onRequest({region:REGION,cors:false,maxInstances:5},app);
exports.marketTickerJob=onSchedule({schedule:'every 1 minutes',timeZone:'Asia/Kolkata',region:REGION,retryCount:1},async()=>updateTicker());
exports.dailyMetalsJob=onSchedule({schedule:'15 7 * * *',timeZone:'Asia/Kolkata',region:REGION,retryCount:1},async()=>updateMetals());
exports.dailyMandiJob=onSchedule({schedule:'45 7 * * *',timeZone:'Asia/Kolkata',region:REGION,secrets:[DATA_GOV_IN_API_KEY],timeoutSeconds:540,memory:'1GiB',retryCount:1},async()=>updateMandi());
