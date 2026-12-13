(function(root){'use strict';
const rules=()=>root.ForcesPensionRules.rules;
function servicePension({force='army',rank='PBOR',serviceYears=0,lastEmoluments=0,averageEmoluments=0}){
 const r=rules(),army=force==='army',minimumYears=army?(rank==='Officer'?r.armyOfficerQualifyingYears.value:r.armyPborQualifyingYears.value):null;
 const qualifying=army?Number(serviceYears)>=minimumYears:true;
 if(!qualifying)return {eligible:false,monthly:0,serviceYears:Number(serviceYears)||0,reason:'Below minimum qualifying service'};
 const rate=army?r.armyServicePensionRate.value:r.capfOpsPensionRate.value;
 const base=Math.max(0,Number(lastEmoluments)||0,Number(averageEmoluments)||0);
 const floor=army?Number(r.armyMinimumPension.value)||0:0;
 return {eligible:true,monthly:Math.max(floor,base*rate),reckonableEmoluments:base};
}
function projectNps({openingBalance=0,monthlyContribution=0,annualReturn=0,salaryGrowth=0,years=0}){
 const b=Math.max(0,Number(openingBalance)||0),c=Math.max(0,Number(monthlyContribution)||0),y=Math.max(0,Math.floor(Number(years)||0)),r=Math.max(-99,Number(annualReturn)||0)/100,g=Math.max(-99,Number(salaryGrowth)||0)/100;
 let corpus=b,contribution=c;
 for(let m=0;m<y*12;m++){if(m>0&&m%12===0)contribution*=1+g;corpus=corpus*(1+r)**(1/12)+contribution;}
 return {corpus:Math.round(corpus),lumpSum:Math.round(corpus*rules().npsLumpSumMaximum.value),annuityCorpus:Math.round(corpus*rules().npsAnnuityMinimum.value)};
}
function allocateLumpSum({amount=0,percentages=[]}){
 const a=Math.max(0,Number(amount)||0),p=percentages.map(x=>Math.max(0,Number(x)||0)),sum=p.reduce((x,y)=>x+y,0);
 if(p.length!==4||Math.abs(sum-100)>1e-8)return {valid:false,totalPercent:sum,amounts:[]};
 return {valid:true,totalPercent:sum,amounts:p.map(x=>Math.round(a*x/100))};
}

function requiredRule(key){
 const r=rules()[key];
 if(!r||r.value===null||r.value===undefined)throw new Error('Rule '+key+' is not verified/configured; calculation disabled.');
 return r.value;
}
function commutation({monthlyPension=0,percentage=0,ageNextBirthday}){
 const max=requiredRule('commutationMaximum'),table=requiredRule('commutationFactors'),years=requiredRule('commutationRestorationYears');
 const pct=Number(percentage),pension=Math.max(0,Number(monthlyPension)||0);
 if(!Number.isFinite(pct)||pct<0||pct/100>max)throw new RangeError('Commutation percentage is outside the configured maximum.');
 const factor=table[String(ageNextBirthday)];
 if(!(Number(factor)>0))throw new Error('No verified commutation factor for this age.');
 const commuted=pension*pct/100;
 return {lumpSum:Math.round(commuted*12*factor),reducedMonthly:Math.round(pension-commuted),restorationYears:years};
}
function gratuity({emoluments=0,qualifyingHalfYears=0}){
 const multiplier=requiredRule('gratuityFormulaMultiplier'),ceiling=requiredRule('gratuityCeiling');
 const raw=Math.max(0,Number(emoluments)||0)*Math.max(0,Number(qualifyingHalfYears)||0)*multiplier;
 return {uncapped:raw,amount:Math.min(raw,ceiling),capped:raw>=ceiling};
}
function leaveEncashment({basic=0,daPercent=0,leaveDays=0}){
 const cap=requiredRule('leaveEncashmentMaxDays'),days=Math.min(Math.max(0,Number(leaveDays)||0),cap);
 const daily=(Math.max(0,Number(basic)||0)*(1+Math.max(0,Number(daPercent)||0)/100))/30;
 return {days,amount:Math.round(daily*days),capped:Number(leaveDays)>cap};
}
function familyPension({emoluments=0,category='ordinary'}){
 const key=category==='ordinary'?'familyPensionOrdinaryRate':category==='special'?'familyPensionSpecialRate':category==='liberalised'?'familyPensionLiberalisedRate':null;
 if(!key)throw new RangeError('Unknown family pension category.');
 const rate=requiredRule(key),base=Math.max(0,Number(emoluments)||0)*rate;
 return {monthly:category==='ordinary'?Math.max(requiredRule('familyPensionMinimum'),base):base,rate};
}
function disabilityElement({serviceElement=0,disabilityPercent=0}){
 const threshold=requiredRule('disabilityThreshold'),fullRate=requiredRule('disabilityFullRate'),pct=Math.max(0,Math.min(100,Number(disabilityPercent)||0));
 return {eligible:pct>=threshold,monthly:pct>=threshold?Math.round(Math.max(0,Number(serviceElement)||0)*fullRate*pct/100):0};
}
function upsPension({averageBasicPayLast12Months=0,qualifyingYears=0,minimumQualifyingYears=25}){
 const rate=requiredRule('upsAssuredPayoutRate'),eligible=Number(qualifyingYears)>=minimumQualifyingYears;
 return {eligible,monthly:eligible?Math.round(Math.max(0,Number(averageBasicPayLast12Months)||0)*rate):0,warning:'UPS applicability to the selected force and employee category must be confirmed.'};
}
function dsopProjection({balance=0,monthlyContribution=0,annualInterestRate,years=0}){
 const rate=Number(annualInterestRate);
 if(!Number.isFinite(rate)||rate<0)throw new RangeError('Enter a non-negative notified annual interest rate.');
 let corpus=Math.max(0,Number(balance)||0);const contribution=Math.max(0,Number(monthlyContribution)||0);
 for(let m=0;m<Math.floor(Math.max(0,Number(years)||0)*12);m++)corpus=corpus*(1+rate/1200)+contribution;
 return Math.round(corpus);
}

const api={servicePension,projectNps,allocateLumpSum,commutation,gratuity,leaveEncashment,familyPension,disabilityElement,upsPension,dsopProjection};
root.ForcesPensionCalculations=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
