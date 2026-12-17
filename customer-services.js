(()=>{'use strict';
const categories={
complaint:['Service issue','Delay / no response','Payment issue','Staff behaviour','Incorrect information','Other'],
kyc:['New KYC','KYC update','Re-KYC','KYC status'],
tax:['New ITR filing','ITR revision','Form 16 assistance','ITR status','Other tax enquiry'],
sip:['New SIP registration','SIP pause','SIP restart','SIP top-up','SIP date change','SIP query'],
order:['Order status','Document status','Callback request'],
other:['Mutual Fund enquiry','Insurance enquiry','Loan enquiry','Financial education','Other']
};
const labels={complaint:'Complaint Form',kyc:'KYC Assistance Form',tax:'Income Tax Assistance Form',sip:'SIP Service Form',order:'Order Status Form',other:'Service Request Form'};
const wrap=()=>document.getElementById('fin-service-form-wrap');
document.addEventListener('click',e=>{
const open=e.target.closest('[data-open-service]');if(open){const type=open.dataset.openService,form=wrap();if(!form)return;
document.getElementById('fin-service-type').value=type;document.getElementById('fin-service-form-title').textContent=labels[type];
const select=document.getElementById('fin-service-category');select.replaceChildren(...categories[type].map(v=>{const o=document.createElement('option');o.value=v;o.textContent=v;return o;}));
document.getElementById('fin-tax-checklist').hidden=type!=='tax';form.hidden=false;form.scrollIntoView({behavior:'smooth',block:'start'});}
if(e.target.closest('[data-close-service]'))wrap().hidden=true;
});
document.getElementById('fin-service-form')?.addEventListener('submit',e=>{
e.preventDefault();const type=document.getElementById('fin-service-type').value;
const get=id=>document.getElementById(id)?.value?.trim()||'';
const name=get('fin-customer-name'),phone=get('fin-customer-phone'),subject=get('fin-service-subject'),details=get('fin-service-details'),category=get('fin-service-category');
const panLast4=type==='tax'?get('fin-pan-last4').toUpperCase():'',year=type==='tax'?get('fin-tax-year'):'';
if(!/^[6-9][0-9]{9}$/.test(phone)){document.getElementById('fin-service-form-status').textContent='Enter a valid 10-digit Indian mobile number.';return;}
const message=['FINEDUCATION INSTITUTE – Customer Enquiry','Service: '+type,'Category: '+category,'Name: '+name,'Mobile: '+phone,'Subject: '+subject,'Details: '+details,panLast4?'PAN last 4: '+panLast4:'',year?'Financial year: '+year:''].filter(Boolean).join('\n');
const url='https://wa.me/917794097864?text='+encodeURIComponent(message);
window.open(url,'_blank','noopener,noreferrer');
document.getElementById('fin-service-form-status').textContent='WhatsApp opened with your enquiry text. Please review and press Send in WhatsApp.';
});
})();