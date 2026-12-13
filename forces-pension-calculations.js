(function(root){'use strict';
const rules=()=>root.ForcesPensionRules.rules;
function servicePension({force='army',rank='PBOR',serviceYears=0,lastEmoluments=0,averageEmoluments=0}){
 const r=rules(),army=force==='army',minimumYears=army?(rank==='Officer'?r.armyOfficerQualifyingYears.value:r.armyPborQualifyingYears.value):null;
 const qualifying=army?Number(serviceYears)>=minimumYears:true;
 if(!qualifying)return {eligible:false,monthly:0,serviceYears:Number(serviceYears)||0,reason:'Below minimum qualifying service'};
 const rate=army?r.armyServicePensionRate.value:r.capfOpsPensionRate.value;
 const base=Math.max(0,Number(lastEmoluments)||0,Number(averageEmoluments)||0);
 return {eligible:true,monthly:Math.max(r.armyMinimumPension.value,base*rate),reckonableEmoluments:base};
}
function projectNps({openingBalance=0,monthlyContribution=0,annualReturn=0,years=0}){
 const b=Math.max(0,Number(openingBalance)||0),c=Math.max(0,Number(monthlyContribution)||0),y=Math.max(0,Math.floor(Number(years)||0)),r=Math.max(-99,Number(annualReturn)||0)/100;
 let corpus=b;
 for(let m=0;m<y*12;m++)corpus=corpus*(1+r)**(1/12)+c;
 return {corpus:Math.round(corpus),lumpSum:Math.round(corpus*rules().npsLumpSumMaximum.value),annuityCorpus:Math.round(corpus*rules().npsAnnuityMinimum.value)};
}
function allocateLumpSum({amount=0,percentages=[]}){
 const a=Math.max(0,Number(amount)||0),p=percentages.map(x=>Math.max(0,Number(x)||0)),sum=p.reduce((x,y)=>x+y,0);
 if(p.length!==4||Math.abs(sum-100)>1e-8)return {valid:false,totalPercent:sum,amounts:[]};
 return {valid:true,totalPercent:sum,amounts:p.map(x=>Math.round(a*x/100))};
}
const api={servicePension,projectNps,allocateLumpSum};
root.ForcesPensionCalculations=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
