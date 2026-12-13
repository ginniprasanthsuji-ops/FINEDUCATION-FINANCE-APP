(function(root){'use strict';
const C=typeof require==='function'?require('./money-jar-config'):root.MoneyJarConfig;
const rupeesToPaise=value=>{const n=Number(value);if(!Number.isFinite(n)||!Number.isInteger(n*100))throw new Error('Enter a valid rupee amount with up to two decimals.');return Math.round(n*100);};
const paiseToRupees=paise=>{if(!Number.isSafeInteger(paise))throw new Error('Money must be integer paise.');return paise/100;};
function validateInstallment(paise){if(!Number.isSafeInteger(paise)||paise<C.installment.minimumPaise||paise%C.installment.stepPaise!==0)throw new Error('Installment must be at least ₹200 and in ₹100 steps.');return true;}
function potPaise(installmentPaise){validateInstallment(installmentPaise);return installmentPaise*C.groupSize;}
function commissionPaise(pot){if(!Number.isSafeInteger(pot)||pot<0)throw new Error('Invalid pot.');return Math.floor(pot*C.commissionBps/10000);}
function validateGroupInput(input,now=new Date()){
 const name=String(input.name||'').trim();if(name.length<3||name.length>40)throw new Error('Group name must be 3–40 characters.');
 if(/(?:fuck|shit|bitch|పూకు|దెంగు)/i.test(name))throw new Error('Please choose a respectful group name.');
 validateInstallment(input.installmentPaise);
 if(!C.frequencies.includes(input.frequency))throw new Error('Choose weekly or monthly.');
 const start=new Date(input.startDate+'T00:00:00+05:30');if(!input.startDate||Number.isNaN(start.getTime())||start.getTime()<new Date(now.toLocaleString('en-US',{timeZone:C.timezone})).getTime()-86400000)throw new Error('Choose a valid future start date.');
 if(!['PUBLIC','PRIVATE'].includes(input.visibility))throw new Error('Choose public or private visibility.');
 return {name,installmentPaise:input.installmentPaise,frequency:input.frequency,startDate:input.startDate,visibility:input.visibility};
}
function monthlyCommitmentPaise(groups){return groups.filter(g=>!['COMPLETED','DISSOLVED'].includes(g.status)).reduce((sum,g)=>sum+Math.ceil(g.installmentPaise*(g.frequency==='WEEKLY'?52:12)/12),0);}
function incomeLimitPaise(monthlyIncomeLowerPaise){return Math.floor(monthlyIncomeLowerPaise*C.monthlyIncomeCommitmentBps/10000);}
function canJoin({groups,installmentPaise,frequency,monthlyIncomeLowerPaise}){validateInstallment(installmentPaise);const additional=installmentPaise*(frequency==='WEEKLY'?52:12)/12;return monthlyCommitmentPaise(groups)+additional<=incomeLimitPaise(monthlyIncomeLowerPaise);}
function transition(group,action,now=new Date()){
 const next={...group};if(action==='JOIN'&&group.status==='FORMING'&&group.memberIds.length===C.groupSize)next.membersFull=true;
 else if(action==='MANDATES_READY'&&group.status==='FORMING'&&group.memberIds.length===C.groupSize&&group.activeMandateCount===C.groupSize)next.status='READY';
 else if(action==='START'&&group.status==='READY'&&new Date(group.startDate+'T00:00:00+05:30')<=now)next.status='ACTIVE';
 else if(action==='CYCLE_COMPLETE'&&group.status==='ACTIVE'&&group.completedCycles===C.cycles)next.status='COMPLETED';
 else if(action==='EXPIRE'&&group.status==='FORMING'&&now.getTime()-new Date(group.createdAt).getTime()>=C.formingExpiryDays*86400000)next.status='DISSOLVED';
 else throw new Error('Invalid group state transition.');
 return next;
}
function createGroup({creatorId,...input},now=new Date()){
 if(!creatorId)throw new Error('Sign in is required in live mode.');const valid=validateGroupInput(input,now);
 return {id:'mj_'+Math.random().toString(36).slice(2,12),...valid,creatorId,memberIds:[creatorId],waitlist:[],status:'FORMING',cycle:0,completedCycles:0,activeMandateCount:0,membersFull:false,createdAt:now.toISOString(),updatedAt:now.toISOString(),locked:false,timezone:C.timezone,currency:C.currency};
}
const api={rupeesToPaise,paiseToRupees,validateInstallment,potPaise,commissionPaise,validateGroupInput,monthlyCommitmentPaise,incomeLimitPaise,canJoin,transition,createGroup};
if(typeof module!=='undefined'&&module.exports)module.exports=api;root.MoneyJarModel=api;
})(typeof window!=='undefined'?window:globalThis);
