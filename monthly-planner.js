(()=>{'use strict';
const $=id=>document.getElementById(id), fmt=n=>'₹'+new Intl.NumberFormat('en-IN',{maximumFractionDigits:0}).format(Math.round(Number(n)||0));
const rows=[
{id:'home',input:'budgetHome',value:'budgetHomeValue',label:'ఇంటి ఖర్చులు',color:'#ef8b68',side:'expense'},
{id:'emi',input:'budgetEmi',value:'budgetEmiValue',label:'EMI',color:'#f4b45e',side:'expense'},
{id:'sip',input:'budgetSip',value:'budgetSipValue',label:'SIP',color:'#169b91',side:'future'},
{id:'emergency',input:'budgetEmergency',value:'budgetEmergencyValue',label:'ఎమర్జెన్సీ ఫండ్',color:'#48b58b',side:'future'},
{id:'insurance',input:'budgetInsurance',value:'budgetInsuranceValue',label:'ఇన్సూరెన్స్',color:'#78a9d6',side:'future'},
{id:'other',input:'budgetOther',value:'budgetOtherValue',label:'ఇతరాలు',color:'#d88953',side:'expense'}];
const paise=(v,s)=>s>0?Math.round(v/s*100):0;
function render(){
 const salary=Math.max(0,Number($('plannerSalary').value)||0);
 rows.forEach(r=>{const el=$(r.input);el.max=String(salary);if(Number(el.value)>salary)el.value=String(Math.floor(salary/500)*500);$(r.value).textContent=fmt(el.value);});
 const vals=rows.map(r=>({...r,amount:Number($(r.input).value)||0})),total=vals.reduce((a,r)=>a+r.amount,0),remaining=salary-total,abs=Math.abs(remaining);
 const box=$('plannerRemaining');box.className='fin-planner-remaining '+(remaining===0?'is-balanced':remaining>0?'is-left':'is-over');
 box.innerHTML=remaining===0?'<strong>అన్నీ కేటాయించారు</strong>':remaining>0?'<strong>ఇంకా కేటాయించాల్సింది: '+fmt(remaining)+'</strong>':'<strong>జీతం కంటే ఎక్కువ కేటాయించారు</strong><span>అదనంగా: '+fmt(abs)+'</span>';
 const smart=$('plannerSmartRedirect');smart.replaceChildren();
 if(remaining>0){const b=document.createElement('button');b.type='button';b.className='fin-planner-smart-button';b.textContent=fmt(remaining)+' తో SIP ప్లాన్ చేయండి';b.addEventListener('click',()=>{const u=new URL(location.href);u.searchParams.set('tab','mutual_funds');u.hash='products';location.href=u.toString();});smart.append(b);}
 else if(remaining<0){const b=document.createElement('button');b.type='button';b.className='fin-planner-smart-button';b.textContent='లోన్ ప్లాన్ చేయండి';b.addEventListener('click',()=>{const u=new URL(location.href);u.searchParams.set('tab','loans');u.hash='products';location.href=u.toString();});smart.append(b);}
 const bar=$('plannerStackedBar'),legend=$('plannerLegend');bar.replaceChildren();legend.replaceChildren();
 vals.forEach(r=>{const share=salary>0?r.amount/salary*100:0,seg=document.createElement('span');seg.style.width=Math.max(0,share)+'%';seg.style.background=r.color;seg.title=r.label+' '+fmt(r.amount);bar.append(seg);const item=document.createElement('span'),swatch=document.createElement('i');swatch.style.background=r.color;item.append(swatch,document.createTextNode(r.label));legend.append(item);});
 const expense=vals.filter(r=>r.side==='expense'),future=vals.filter(r=>r.side==='future'),sumPaise=arr=>arr.reduce((a,r)=>a+paise(r.amount,salary),0);
 const node=r=>'<div class="fin-mind-node"><strong>'+r.label+'</strong><b>'+paise(r.amount,salary)+' పైసలు</b><small>'+fmt(r.amount)+'</small></div>';
 const left=expense.map(node).join(''),right=future.map(node).join('');
 const remainLine=remaining>0?'<p class="fin-mind-extra">మిగిలింది: '+paise(remaining,salary)+' పైసలు</p>':remaining<0?'<p class="fin-mind-warning">'+paise(abs,salary)+' పైసలు ఎక్కువ</p>':'';
 $('plannerMindmap').innerHTML='<div class="fin-mind-headings"><strong class="expense-heading">ఖర్చులు: '+sumPaise(expense)+' పైసలు</strong><strong class="future-heading">భవిష్యత్తు: '+sumPaise(future)+' పైసలు</strong></div><div class="fin-mind-diagram"><svg viewBox="0 0 360 300" aria-hidden="true"><path d="M180 150 C145 150 145 42 72 42 M180 150 C145 150 145 150 72 150 M180 150 C145 150 145 258 72 258 M180 150 C215 150 215 42 288 42 M180 150 C215 150 215 150 288 150 M180 150 C215 150 215 258 288 258" fill="none" stroke="currentColor" stroke-opacity=".35" stroke-width="2" stroke-linecap="round"/></svg><div class="fin-mind-side fin-mind-left">'+left+'</div><div class="fin-mind-center"><strong>₹1</strong><small>100 పైసలు</small></div><div class="fin-mind-side fin-mind-right">'+right+'</div></div>'+remainLine;
}
$('plannerSalary')?.addEventListener('input',render);rows.forEach(r=>$(r.input)?.addEventListener('input',render));
$('plannerWhatsapp')?.addEventListener('click',()=>{const salary=Number($('plannerSalary').value)||0;const details=rows.map(r=>r.label+' '+fmt(Number($(r.input).value)||0)).join(', ');const message='నా నెల జీతం '+fmt(salary)+'. నా బడ్జెట్ వివరాలు: '+details+'. దీని గురించి మాట్లాడగలరా?';window.open('https://wa.me/917794097864?text='+encodeURIComponent(message),'_blank','noopener');});
render();
})();