(()=>{'use strict';
const $=id=>document.getElementById(id),lang=()=>window.FinLang?.current?.()||'te',t=(k)=>window.FinLang?.t?.(k)||k;
const fmt=n=>'₹'+new Intl.NumberFormat('en-IN',{maximumFractionDigits:0}).format(Math.round(Number(n)||0));
const rows=[
{id:'home',input:'budgetHome',labelKey:'homeExpenses',color:'#ef8b68',side:'expense'},
{id:'emi',input:'budgetEmi',labelKey:'emi',color:'#f4b45e',side:'expense'},
{id:'sip',input:'budgetSip',labelKey:'sip',color:'#169b91',side:'future'},
{id:'emergency',input:'budgetEmergency',labelKey:'emergency',color:'#48b58b',side:'future'},
{id:'insurance',input:'budgetInsurance',labelKey:'insurance',color:'#78a9d6',side:'future'},
{id:'other',input:'budgetOther',labelKey:'others',color:'#d88953',side:'expense'}];
const number=id=>Number(String($(id)?.value||'').replace(/[^0-9]/g,''))||0;
const paise=(v,s)=>s>0?Math.round(v/s*100):0;
function render(){
 const salary=number('plannerSalary'),vals=rows.map(r=>({...r,amount:number(r.input)})),total=vals.reduce((a,r)=>a+r.amount,0),remaining=salary-total,abs=Math.abs(remaining);
 vals.forEach(r=>{const input=$(r.input);if(input)input.setAttribute('aria-label',t(r.labelKey));});
 const box=$('plannerRemaining');box.className='fin-planner-remaining '+(remaining===0?'is-balanced':remaining>0?'is-left':'is-over');
 box.textContent=remaining===0?t('fullyAllocated'):remaining>0?t('stillAllocate').replace('{amount}',fmt(remaining)):t('overAllocated').replace('{amount}',fmt(abs));
 const smart=$('plannerSmartRedirect');smart.replaceChildren();
 if(remaining!==0){const b=document.createElement('button');b.type='button';b.className='fin-planner-smart-button';b.textContent=remaining>0?t('planSIP'):t('planLoan');b.addEventListener('click',()=>{const u=new URL(location.href);u.searchParams.set('tab',remaining>0?'mutual_funds':'loans');u.hash='products';location.href=u.toString();});smart.append(b);}
 const bar=$('plannerStackedBar'),legend=$('plannerLegend');bar.replaceChildren();legend.replaceChildren();
 vals.forEach(r=>{const share=salary>0?r.amount/salary*100:0,seg=document.createElement('span');seg.style.width=Math.max(0,share)+'%';seg.style.background=r.color;seg.title=t(r.labelKey)+' '+fmt(r.amount);bar.append(seg);const item=document.createElement('span'),swatch=document.createElement('i');swatch.style.background=r.color;item.append(swatch,document.createTextNode(t(r.labelKey)));legend.append(item);});
 const expense=vals.filter(r=>r.side==='expense'),future=vals.filter(r=>r.side==='future'),sumPaise=arr=>arr.reduce((a,r)=>a+paise(r.amount,salary),0);
 const node=r=>'<div class="fin-mind-node"><strong>'+t(r.labelKey)+'</strong><b>'+paise(r.amount,salary)+' '+t('paise')+'</b><small>'+fmt(r.amount)+'</small></div>';
 const left=expense.map(node).join(''),right=future.map(node).join('');
 const remainLine=remaining>0?'<p class="fin-mind-extra">'+t('leftPaise').replace('{amount}',paise(remaining,salary))+'</p>':remaining<0?'<p class="fin-mind-warning">'+t('overPaise').replace('{amount}',paise(abs,salary))+'</p>':'';
 $('plannerMindmap').innerHTML='<div class="fin-mind-headings"><strong class="expense-heading">'+t('expensesPaise').replace('{amount}',sumPaise(expense))+'</strong><strong class="future-heading">'+t('futurePaise').replace('{amount}',sumPaise(future))+'</strong></div><div class="fin-mind-diagram"><svg viewBox="0 0 360 300" aria-hidden="true"><path d="M180 150 C145 150 145 42 72 42 M180 150 C145 150 145 150 72 150 M180 150 C145 150 145 258 72 258 M180 150 C215 150 215 42 288 42 M180 150 C215 150 215 150 288 150 M180 150 C215 150 215 258 288 258" fill="none" stroke="currentColor" stroke-opacity=".35" stroke-width="2" stroke-linecap="round"/></svg><div class="fin-mind-side fin-mind-left">'+left+'</div><div class="fin-mind-center"><strong>₹1</strong><small>100 '+t('paise')+'</small></div><div class="fin-mind-side fin-mind-right">'+right+'</div></div>'+remainLine;
}
function clean(el){const raw=el.value.replace(/[^0-9]/g,'');if(el.value!==raw){const pos=el.selectionStart;el.value=raw;try{el.setSelectionRange(Math.max(0,pos-(el.value.length-raw.length)),Math.max(0,pos-(el.value.length-raw.length)));}catch{}}}
['plannerSalary',...rows.map(r=>r.input)].forEach(id=>{const el=$(id);if(!el)return;el.addEventListener('focus',()=>el.select());el.addEventListener('input',()=>{clean(el);render();});el.addEventListener('blur',()=>{const n=number(id);el.value=n?new Intl.NumberFormat('en-IN',{maximumFractionDigits:0}).format(n):'0';});});
$('plannerWhatsapp')?.addEventListener('click',()=>{const salary=number('plannerSalary'),sip=number('budgetSip'),message=t('whatsappMessage').replace('{salary}',fmt(salary)).replace('{sip}',fmt(sip));window.open('https://wa.me/917794097864?text='+encodeURIComponent(message),'_blank','noopener');});
window.addEventListener('fin-language-change',render);render();
})();