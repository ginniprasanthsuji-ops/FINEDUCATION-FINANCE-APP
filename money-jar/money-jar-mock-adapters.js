(function(root){'use strict';
const KycProvider={
 async verifyPan({name,pan}){const clean=String(pan||'').replace(/\s/g,'').toUpperCase();if(!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(clean))return {status:'REJECTED',reason:'Use a valid-format TEST PAN in test mode.'};return {status:'VERIFIED',referenceId:'MOCK-PAN-'+Date.now(),maskedPan:clean.slice(0,5)+'****'+clean.slice(-1),nameMatch:Boolean(name)};},
 async verifyAadhaarViaDigiLocker({last4}){if(!/^\d{4}$/.test(String(last4||'')))return {status:'REJECTED',reason:'Enter four test digits only.'};return {status:'VERIFIED',referenceId:'MOCK-DL-'+Date.now(),last4:String(last4)};}
};
const PaymentProvider={
 async createMandate({groupId,amountPaise}){return {status:'ACTIVE',mandateId:'MOCK-MANDATE-'+groupId+'-'+Date.now(),maxAmountPaise:amountPaise,provider:'MOCK'};},
 async getMandateStatus(mandateId){return {mandateId,status:'ACTIVE',provider:'MOCK'};},
 async executeDebit({amountPaise,idempotencyKey}){return {status:'SUCCESS',amountPaise,transactionId:'MOCK-DEBIT-'+idempotencyKey,provider:'MOCK'};},
 async revokeMandate(mandateId){return {status:'REVOKED',mandateId,provider:'MOCK'};},
 async payout({amountPaise,idempotencyKey}){return {status:'SUCCESS',amountPaise,utr:'MOCK-UTR-'+idempotencyKey,provider:'MOCK'};},
 async verifyVpa(vpa){return {status:/^[\w.-]+@[\w.-]+$/.test(String(vpa||''))?'VERIFIED':'REJECTED',accountHolderName:'MOCK TEST ACCOUNT',provider:'MOCK'};},
 async handleWebhook(){return {accepted:false,reason:'Mock adapter does not accept external webhooks.'};}
};
root.MoneyJarAdapters={KycProvider,PaymentProvider};
})(typeof window!=='undefined'?window:globalThis);
