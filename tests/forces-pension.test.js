'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const rules=require('../forces-pension-rules');
global.ForcesPensionRules=rules;
const {servicePension,projectNps,allocateLumpSum,commutation,gratuity,leaveEncashment,familyPension,disabilityElement,upsPension,dsopProjection}=require('../forces-pension-calculations');
test('Army PBOR service pension: qualifying service and last-pay basis',()=>{const r=servicePension({force:'army',rank:'PBOR',serviceYears:20,lastEmoluments:60000,averageEmoluments:58000});assert.equal(r.eligible,true);assert.equal(r.monthly,30000);});
test('Army commissioned officer uses higher 10-month average',()=>{const r=servicePension({force:'army',rank:'Officer',serviceYears:22,lastEmoluments:80000,averageEmoluments:90000});assert.equal(r.monthly,45000);});
test('Army below qualifying service is ineligible',()=>{const r=servicePension({force:'army',rank:'PBOR',serviceYears:14.99,lastEmoluments:80000});assert.equal(r.eligible,false);assert.equal(r.monthly,0);});
test('Army minimum pension floor applies',()=>{const r=servicePension({force:'army',rank:'PBOR',serviceYears:15,lastEmoluments:10000});assert.equal(r.monthly,9000);});
test('CAPF OPS illustrative pension uses higher emoluments',()=>{const r=servicePension({force:'capf',serviceYears:25,lastEmoluments:50000,averageEmoluments:55000});assert.equal(r.monthly,27500);});
test('NPS projection preserves opening balance at zero contributions and zero return',()=>{const r=projectNps({openingBalance:100000,monthlyContribution:0,annualReturn:0,years:5});assert.equal(r.corpus,100000);assert.equal(r.lumpSum,60000);assert.equal(r.annuityCorpus,40000);});
test('NPS projection grows with monthly contributions',()=>{const a=projectNps({openingBalance:0,monthlyContribution:1000,annualReturn:0,years:1});assert.equal(a.corpus,12000);assert.equal(a.lumpSum,7200);});
test('NPS projection handles positive returns and rounds',()=>{const r=projectNps({openingBalance:50000,monthlyContribution:2000,annualReturn:8,years:10});assert.ok(r.corpus>290000);assert.equal(r.lumpSum,Math.round(r.corpus*.6));});
test('lump-sum allocation validates total percentages',()=>{assert.equal(allocateLumpSum({amount:100000,percentages:[25,25,25,25]}).valid,true);assert.equal(allocateLumpSum({amount:100000,percentages:[20,20,20,20]}).valid,false);assert.equal(allocateLumpSum({amount:100000,percentages:[0,0,0,100]}).amounts[3],100000);});

function withRules(overrides,fn){
 const original={};for(const [k,v] of Object.entries(overrides)){original[k]=rules.rules[k];rules.rules[k]={...rules.rules[k],value:v};}
 try{fn();}finally{for(const [k,v] of Object.entries(original))rules.rules[k]=v;}
}
test('commutation: three factor/percentage examples and max guard',()=>{
 withRules({commutationMaximum:.50,commutationFactors:{age60:8.194,age61:8.093},commutationRestorationYears:15},()=>{
  assert.equal(commutation({monthlyPension:40000,percentage:50,ageNextBirthday:'age60'}).lumpSum,1966560);
  assert.equal(commutation({monthlyPension:20000,percentage:25,ageNextBirthday:'age61'}).reducedMonthly,15000);
  assert.throws(()=>commutation({monthlyPension:20000,percentage:60,ageNextBirthday:'age60'}),/maximum/);
 });
});
test('gratuity: below ceiling, ceiling reached and zero service',()=>{
 withRules({gratuityFormulaMultiplier:1,gratuityCeiling:2000000},()=>{
  assert.equal(gratuity({emoluments:50000,qualifyingHalfYears:20}).amount,1000000);
  assert.equal(gratuity({emoluments:100000,qualifyingHalfYears:30}).amount,2000000);
  assert.equal(gratuity({emoluments:50000,qualifyingHalfYears:0}).amount,0);
 });
});
test('leave encashment: normal, cap reached and zero days',()=>{
 withRules({leaveEncashmentMaxDays:300},()=>{
  assert.equal(leaveEncashment({basic:30000,daPercent:50,leaveDays:30}).amount,45000);
  assert.deepEqual(leaveEncashment({basic:30000,daPercent:0,leaveDays:400}),{days:300,amount:300000,capped:true});
  assert.equal(leaveEncashment({basic:30000,leaveDays:0}).amount,0);
 });
});
test('family pension: ordinary floor and special/liberalised rates',()=>{
 withRules({familyPensionOrdinaryRate:.30,familyPensionMinimum:9000,familyPensionSpecialRate:.60,familyPensionLiberalisedRate:1},()=>{
  assert.equal(familyPension({emoluments:20000}).monthly,9000);
  assert.equal(familyPension({emoluments:50000,category:'special'}).monthly,30000);
  assert.equal(familyPension({emoluments:50000,category:'liberalised'}).monthly,50000);
 });
});
test('disability element: below threshold, proportional and full rate',()=>{
 withRules({disabilityThreshold:20,disabilityFullRate:.30},()=>{
  assert.equal(disabilityElement({serviceElement:30000,disabilityPercent:19}).monthly,0);
  assert.equal(disabilityElement({serviceElement:30000,disabilityPercent:50}).monthly,4500);
  assert.equal(disabilityElement({serviceElement:30000,disabilityPercent:100}).monthly,9000);
 });
});
test('UPS: eligibility edge and payout examples',()=>{
 withRules({upsAssuredPayoutRate:.50},()=>{
  assert.equal(upsPension({averageBasicPayLast12Months:60000,qualifyingYears:25}).monthly,30000);
  assert.equal(upsPension({averageBasicPayLast12Months:60000,qualifyingYears:24}).eligible,false);
  assert.equal(upsPension({averageBasicPayLast12Months:0,qualifyingYears:30}).monthly,0);
 });
});
test('DSOP projection: zero interest, positive interest and zero contribution',()=>{
 assert.equal(dsopProjection({balance:100000,monthlyContribution:1000,annualInterestRate:0,years:1}),112000);
 assert.ok(dsopProjection({balance:100000,monthlyContribution:1000,annualInterestRate:7.1,years:1})>112000);
 assert.ok(dsopProjection({balance:100000,monthlyContribution:0,annualInterestRate:7.1,years:1})>100000);
});
test('unverified rule values disable unsupported calculations rather than guessing',()=>{
 assert.throws(()=>commutation({monthlyPension:10000,percentage:50,ageNextBirthday:60}),/not verified/);
 assert.throws(()=>gratuity({emoluments:50000,qualifyingHalfYears:20}),/not verified/);
 assert.throws(()=>leaveEncashment({basic:50000,leaveDays:20}),/not verified/);
});

test('CAPF OPS estimate does not incorrectly apply the Army minimum pension floor',()=>{
 const r=servicePension({force:'capf',serviceYears:25,lastEmoluments:10000,averageEmoluments:10000});
 assert.equal(r.monthly,5000);
});
test('NPS salary growth increases later monthly contributions',()=>{
 const flat=projectNps({openingBalance:0,monthlyContribution:1000,annualReturn:0,salaryGrowth:0,years:2});
 const growing=projectNps({openingBalance:0,monthlyContribution:1000,annualReturn:0,salaryGrowth:10,years:2});
 assert.equal(flat.corpus,24000);
 assert.ok(growing.corpus>flat.corpus);
});

// Regression suite includes CAPF floor and NPS salary-growth checks.

// Re-run after pension calculation syntax correction.

// Verify annual salary growth in the NPS projection implementation.
