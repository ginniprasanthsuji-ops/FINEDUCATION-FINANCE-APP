'use strict';
const TAX_CONFIG={financialYear:'2026-27',cessRate:.04,standardDeduction:75000,rebate:{incomeLimit:1200000,max:60000},slabs:[{upTo:400000,rate:0},{upTo:800000,rate:.05},{upTo:1200000,rate:.10},{upTo:1600000,rate:.15},{upTo:2000000,rate:.20},{upTo:2400000,rate:.25},{upTo:Infinity,rate:.30}],surcharge:[{above:5000000,rate:.10},{above:10000000,rate:.15},{above:20000000,rate:.25}]};
function slabTax(income,slabs){let tax=0,floor=0;for(const slab of slabs){const taxable=Math.max(0,Math.min(income,slab.upTo)-floor);tax+=taxable*slab.rate;floor=slab.upTo;if(income<=slab.upTo)break;}return tax;}
function calculateIncomeTax(grossSalary){const gross=Math.max(0,Number(grossSalary)||0),taxableIncome=Math.max(0,gross-TAX_CONFIG.standardDeduction);let baseTax=slabTax(taxableIncome,TAX_CONFIG.slabs);if(taxableIncome<=TAX_CONFIG.rebate.incomeLimit)baseTax=Math.max(0,baseTax-TAX_CONFIG.rebate.max);let rate=0;for(const tier of TAX_CONFIG.surcharge)if(taxableIncome>tier.above)rate=tier.rate;const surcharge=baseTax*rate,cess=(baseTax+surcharge)*TAX_CONFIG.cessRate,newRegime={taxableIncome,baseTax,surcharge,cess,total:Math.round(baseTax+surcharge+cess)};return{financialYear:TAX_CONFIG.financialYear,newRegime,note:'New Tax Regime estimate only.'};}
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
function calculatePositionSize({capital,riskPercent,entryPrice,stopLoss,targetPrice=0,direction='long'}){
  const account=Math.max(0,Number(capital)||0),riskPct=Math.max(0,Number(riskPercent)||0),entry=Number(entryPrice)||0,stop=Number(stopLoss)||0,target=Number(targetPrice)||0;
  const side=direction==='short'?'short':'long',riskAmount=account*riskPct/100,perShare=Math.abs(entry-stop);
  const validPrices=entry>0&&stop>0&&entry!==stop;
  const stopValid=side==='long'?stop<entry:stop>entry;
  const targetValid=target>0&&(side==='long'?target>entry:target<entry);
  if(!account||!riskPct||!validPrices||!stopValid)return{valid:false,reason:!account?'Enter a trading capital greater than zero.':!riskPct?'Enter a risk percentage greater than zero.':!validPrices?'Entry and stop-loss prices must be positive and different.':side==='long'?'For a Long trade, stop-loss must be below entry price.':'For a Short trade, stop-loss must be above entry price.',quantity:0,riskAmount,perShare};
  const quantity=Math.floor(riskAmount/perShare),positionValue=quantity*entry,actualRisk=quantity*perShare,rewardPerShare=targetValid?Math.abs(target-entry):0,potentialReward=quantity*rewardPerShare;
  return{valid:true,quantity,riskAmount,perShare,positionValue,actualRisk,actualRiskPercent:account?actualRisk/account*100:0,rewardRisk:targetValid?rewardPerShare/perShare:null,potentialReward,targetValid,side};
}
const FinCalculators={TAX_CONFIG,slabTax,calculateIncomeTax,calculateSip,calculateEmi,calculateFd,calculatePositionSize};
if(typeof module!=='undefined'&&module.exports)module.exports=FinCalculators;
if(typeof globalThis!=='undefined')globalThis.FinCalculators=FinCalculators;
