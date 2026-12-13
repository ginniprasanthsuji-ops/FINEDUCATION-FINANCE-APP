'use strict';
const TAX_CONFIG = {
  financialYear: '2026-27', cessRate: 0.04,
  standardDeduction: { old: 50000, new: 75000 },
  rebate: { old: { incomeLimit: 500000, max: 12500 }, new: { incomeLimit: 1200000, max: 60000 } },
  slabs: {
    old: [{upTo:250000,rate:0},{upTo:500000,rate:.05},{upTo:1000000,rate:.20},{upTo:Infinity,rate:.30}],
    new: [{upTo:400000,rate:0},{upTo:800000,rate:.05},{upTo:1200000,rate:.10},{upTo:1600000,rate:.15},{upTo:2000000,rate:.20},{upTo:2400000,rate:.25},{upTo:Infinity,rate:.30}]
  },
  surcharge: {
    old: [{above:5000000,rate:.10},{above:10000000,rate:.15},{above:20000000,rate:.25},{above:50000000,rate:.37}],
    new: [{above:5000000,rate:.10},{above:10000000,rate:.15},{above:20000000,rate:.25}]
  },
  deductions: { section80C:150000, section80CCD1B:50000, section80D:100000, section24b:200000, section80TTA:10000 }
};
function slabTax(income, slabs) {
  let tax=0,floor=0;
  for(const slab of slabs){const taxable=Math.max(0,Math.min(income,slab.upTo)-floor);tax+=taxable*slab.rate;floor=slab.upTo;if(income<=slab.upTo)break;}
  return tax;
}
function surchargeRate(income,regime){let rate=0;for(const tier of TAX_CONFIG.surcharge[regime])if(income>tier.above)rate=tier.rate;return rate;}
function calculateTax(income,regime,options={}){
  const taxableIncome=Math.max(0,Number(income||0)-TAX_CONFIG.standardDeduction[regime]-(regime==='old'?Math.max(0,Number(options.deductions||0)):0));
  let baseTax=slabTax(taxableIncome,TAX_CONFIG.slabs[regime]);const rebate=TAX_CONFIG.rebate[regime];
  if(taxableIncome<=rebate.incomeLimit)baseTax=Math.max(0,baseTax-Math.min(baseTax,rebate.max));
  const surcharge=baseTax*surchargeRate(taxableIncome,regime),cess=(baseTax+surcharge)*TAX_CONFIG.cessRate;
  return {taxableIncome,baseTax,surcharge,cess,total:Math.round(baseTax+surcharge+cess)};
}
function calculateIncomeTax(grossSalary,options={}){
  const gross=Math.max(0,Number(grossSalary)||0),oldNoSavings=calculateTax(gross,'old'),newRegime=calculateTax(gross,'new'),s=options.savings||{},d=TAX_CONFIG.deductions;
  const caps={section80C:d.section80C,section80CCD1B:d.section80CCD1B,section80D:Math.min(d.section80D,Math.max(0,Number(s.section80D||d.section80D))),section24b:d.section24b,section80E:Math.max(0,Number(s.section80E||0)),section80TTA:d.section80TTA,section80G:Math.max(0,Number(s.section80G||0))};
  const maxDeduction=Object.values(caps).reduce((a,b)=>a+b,0),oldWithSavings=calculateTax(gross,'old',{deductions:maxDeduction});
  const actualDeductions=Object.keys(caps).reduce((sum,key)=>sum+Math.min(caps[key],Math.max(0,Number(s[key]??0))),0);
  const oldWithEnteredSavings=calculateTax(gross,'old',{deductions:actualDeductions});
  const minimumEstimatedYearlyTax=Math.min(oldWithSavings.total,newRegime.total),totalYearlyTaxSaved=Math.max(0,oldNoSavings.total-minimumEstimatedYearlyTax);
  return {financialYear:TAX_CONFIG.financialYear,oldNoSavings,newRegime,oldWithSavings,oldWithEnteredSavings,minimumEstimatedYearlyTax,totalYearlyTaxSaved,monthlyEquivalentSaved:Math.round(totalYearlyTaxSaved/12),betterRegime:oldWithSavings.total<newRegime.total?'Old':'New',maxDeduction,note:'Simplified estimate. Surcharge marginal relief, special-rate income, age-based old-regime exemption limits and individual eligibility conditions may change the result. Verify with official sources.'};
}
function calculateSip({monthlyAmount,annualReturn,years,annualStepUp=0,inflation=0}){
  const p=Math.max(0,Number(monthlyAmount)||0),nYears=Math.max(0,Number(years)||0),months=Math.round(nYears*12),r=Math.pow(1+(Number(annualReturn)||0)/100,1/12)-1,step=Math.max(-99,Number(annualStepUp)||0)/100;
  let balance=0,invested=0,flatBalance=0,flatInvested=0;const table=[];
  for(let m=1;m<=months;m++){const contribution=p*Math.pow(1+step,Math.floor((m-1)/12));balance=balance*(1+r)+contribution;invested+=contribution;flatBalance=flatBalance*(1+r)+p;flatInvested+=p;if(m%12===0)table.push({year:m/12,invested:Math.round(invested),value:Math.round(balance),gain:Math.round(balance-invested)});}
  const realValue=balance/Math.pow(1+Math.max(-99,Number(inflation)||0)/100,nYears);
  return {invested:Math.round(invested),futureValue:Math.round(balance),wealthGained:Math.round(balance-invested),realValue:Math.round(realValue),withoutStepUp:{invested:Math.round(flatInvested),futureValue:Math.round(flatBalance)},withStepUp:{invested:Math.round(invested),futureValue:Math.round(balance)},table};
}
function calculateEmi({principal,annualRate,tenureMonths,tenureYears}){
  const amount=Math.max(0,Number(principal)||0),months=Math.max(1,Math.round(Number(tenureMonths)||Number(tenureYears)*12||1)),r=Math.max(0,Number(annualRate)||0)/1200;
  const emi=r===0?amount/months:amount*r*Math.pow(1+r,months)/(Math.pow(1+r,months)-1);
  let balance=amount,totalInterest=0,yearPrincipal=0,yearInterest=0;const table=[];
  for(let m=1;m<=months;m++){const interest=balance*r,principalPaid=Math.min(balance,emi-interest);balance=Math.max(0,balance-principalPaid);totalInterest+=interest;yearPrincipal+=principalPaid;yearInterest+=interest;if(m%12===0||m===months){table.push({year:Math.ceil(m/12),principal:Math.round(yearPrincipal),interest:Math.round(yearInterest),balance:Math.round(balance)});yearPrincipal=0;yearInterest=0;}}
  return {emi:Math.round(emi),totalInterest:Math.round(totalInterest),totalPayment:Math.round(amount+totalInterest),interestShare:amount+totalInterest?totalInterest/(amount+totalInterest):0,table};
}
function calculateFd({principal,annualRate,years,compounding=4,seniorCitizen=false}){
  const p=Math.max(0,Number(principal)||0),rate=(Math.max(0,Number(annualRate)||0)+(seniorCitizen?.5:0))/100,n=Math.max(1,Number(compounding)||4),maturityAt=y=>p*Math.pow(1+rate/n,n*y),term=Math.max(1,Math.round(Number(years)||1));
  const table=Array.from({length:term},(_,i)=>({year:i+1,value:Math.round(maturityAt(i+1)),interest:Math.round(maturityAt(i+1)-p)}));
  return {maturityAmount:Math.round(maturityAt(term)),interestEarned:Math.round(maturityAt(term)-p),fiveYear:Math.round(maturityAt(5)),tenYear:Math.round(maturityAt(10)),table};
}
const FinCalculators={TAX_CONFIG,slabTax,calculateTax,calculateIncomeTax,calculateSip,calculateEmi,calculateFd};
if(typeof module!=='undefined'&&module.exports)module.exports=FinCalculators;
if(typeof globalThis!=='undefined')globalThis.FinCalculators=FinCalculators;
