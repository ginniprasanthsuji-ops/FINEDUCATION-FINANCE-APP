(()=>{'use strict';
const translations={
hi:{
'Customer Services / కస్టమర్ సేవలు':'ग्राहक सेवाएं','Choose a service below. Your enquiry opens in FINEDUCATION INSTITUTE WhatsApp for follow-up.':'नीचे दी गई सेवा चुनें और अपनी जानकारी भरें। पूछताछ WhatsApp में खुलेगी।',
'Complaint / ఫిర్యాదు / शिकायत':'शिकायत','Choose a complaint category and submit details.':'शिकायत की श्रेणी चुनें और विवरण जमा करें।','Open Complaint Form':'शिकायत फ़ॉर्म खोलें',
'KYC Assistance':'KYC सहायता','New KYC, update or re-KYC enquiry.':'नई KYC, अपडेट या re-KYC के लिए अनुरोध।','Open KYC Form':'KYC फ़ॉर्म खोलें',
'Income Tax Filing':'आयकर रिटर्न','ITR filing assistance and document checklist.':'ITR दाखिल करने में सहायता और दस्तावेज़ सूची।','Open Tax Form':'कर फ़ॉर्म खोलें',
'SIP Services':'SIP सेवाएं','New SIP, pause, restart, top-up or date change.':'नई SIP, रोकना, फिर शुरू करना, टॉप-अप या तारीख बदलना।','Open SIP Form':'SIP फ़ॉर्म खोलें',
'Orders & Status':'ऑर्डर और स्थिति','Request an update on an existing order.':'मौजूदा ऑर्डर की स्थिति पूछें।','Open Order Form':'ऑर्डर फ़ॉर्म खोलें',
'Other Service Request':'अन्य सेवा अनुरोध','Ask for help with another financial service.':'अन्य वित्तीय सेवा के लिए सहायता मांगें।','Open Request Form':'अनुरोध फ़ॉर्म खोलें',
'Service Form':'सेवा फ़ॉर्म','Category':'श्रेणी','Full name':'पूरा नाम','Mobile number':'मोबाइल नंबर','Subject':'विषय','Details (do not include passwords, OTPs or full ID numbers)':'विवरण (पासवर्ड, OTP या पूरा पहचान नंबर न लिखें)',
'Tax document checklist:':'कर दस्तावेज़ सूची:','PAN card copy and Form 16 may be required. Secure upload will be enabled only after private storage and access controls are configured.':'PAN कार्ड की प्रति और Form 16 की आवश्यकता हो सकती है। सुरक्षित अपलोड सुविधा अलग से सक्रिय की जाएगी।',
'PAN last 4 characters (optional)':'PAN के अंतिम 4 अक्षर (वैकल्पिक)','Assessment / Financial Year':'आकलन / वित्तीय वर्ष','Never enter your ITR portal password, bank password or OTP. We will never ask for these.':'अपने ITR पोर्टल का पासवर्ड, बैंक पासवर्ड या OTP कभी दर्ज न करें। हम इन्हें नहीं मांगेंगे।',
'I agree to share the above enquiry details with FINEDUCATION INSTITUTE through WhatsApp.':'मैं ऊपर दी गई पूछताछ की जानकारी WhatsApp के माध्यम से FINEDUCATION INSTITUTE के साथ साझा करने की सहमति देता/देती हूं।',
'Submit via WhatsApp':'WhatsApp से जमा करें','Close':'बंद करें','Privacy notice:':'गोपनीयता सूचना:','Do not send OTPs, passwords, full PAN/Aadhaar numbers or sensitive documents through WhatsApp. A secure document-upload facility is not yet enabled in this section.':'WhatsApp पर OTP, पासवर्ड, पूरा PAN/Aadhaar नंबर या संवेदनशील दस्तावेज़ न भेजें। इस भाग में सुरक्षित दस्तावेज़ अपलोड अभी उपलब्ध नहीं है।',
'Enter a valid 10-digit Indian mobile number.':'कृपया 10 अंकों का सही भारतीय मोबाइल नंबर दर्ज करें।','WhatsApp opened with your enquiry text. Please review and press Send in WhatsApp.':'आपकी पूछताछ WhatsApp में खुल गई है। कृपया जाँचें और WhatsApp में Send दबाएँ।'
},
te:{
'Customer Services / కస్టమర్ సేవలు':'కస్టమర్ సేవలు','Choose a service below. Your enquiry opens in FINEDUCATION INSTITUTE WhatsApp for follow-up.':'క్రింది సేవను ఎంచుకుని వివరాలు నమోదు చేయండి. మీ విచారణ WhatsAppలో తెరుచుకుంటుంది.',
'Complaint / ఫిర్యాదు / शिकायत':'ఫిర్యాదు','Choose a complaint category and submit details.':'ఫిర్యాదు విభాగాన్ని ఎంచుకుని వివరాలు సమర్పించండి.','Open Complaint Form':'ఫిర్యాదు ఫారం తెరవండి',
'KYC Assistance':'KYC సహాయం','New KYC, update or re-KYC enquiry.':'కొత్త KYC, మార్పు లేదా Re-KYC విచారణ.','Open KYC Form':'KYC ఫారం తెరవండి',
'Income Tax Filing':'ఆదాయపు పన్ను రిటర్న్','ITR filing assistance and document checklist.':'ITR ఫైలింగ్ సహాయం మరియు పత్రాల జాబితా.','Open Tax Form':'పన్ను ఫారం తెరవండి',
'SIP Services':'SIP సేవలు','New SIP, pause, restart, top-up or date change.':'కొత్త SIP, పాజ్, మళ్లీ ప్రారంభం, టాప్-అప్ లేదా తేదీ మార్పు.','Open SIP Form':'SIP ఫారం తెరవండి',
'Orders & Status':'ఆర్డర్లు & స్థితి','Request an update on an existing order.':'ఇప్పటికే ఉన్న ఆర్డర్ స్థితిని తెలుసుకోండి.','Open Order Form':'ఆర్డర్ ఫారం తెరవండి',
'Other Service Request':'ఇతర సేవల అభ్యర్థన','Ask for help with another financial service.':'ఇతర ఆర్థిక సేవకు సహాయం కోరండి.','Open Request Form':'అభ్యర్థన ఫారం తెరవండి',
'Service Form':'సేవా ఫారం','Category':'విభాగం','Full name':'పూర్తి పేరు','Mobile number':'మొబైల్ నంబర్','Subject':'విషయం','Details (do not include passwords, OTPs or full ID numbers)':'వివరాలు (పాస్‌వర్డ్‌లు, OTPలు లేదా పూర్తి ID నంబర్లు నమోదు చేయవద్దు)',
'Tax document checklist:':'పన్ను పత్రాల జాబితా:','PAN card copy and Form 16 may be required. Secure upload will be enabled only after private storage and access controls are configured.':'PAN కార్డు కాపీ మరియు Form 16 అవసరం కావచ్చు. సురక్షిత అప్‌లోడ్ సదుపాయం ప్రత్యేకంగా ప్రారంభించాలి.',
'PAN last 4 characters (optional)':'PAN చివరి 4 అక్షరాలు (ఐచ్ఛికం)','Assessment / Financial Year':'అసెస్‌మెంట్ / ఆర్థిక సంవత్సరం','Never enter your ITR portal password, bank password or OTP. We will never ask for these.':'ITR పోర్టల్ పాస్‌వర్డ్, బ్యాంక్ పాస్‌వర్డ్ లేదా OTP నమోదు చేయవద్దు. మేము వీటిని అడగము.',
'I agree to share the above enquiry details with FINEDUCATION INSTITUTE through WhatsApp.':'పై విచారణ వివరాలను WhatsApp ద్వారా FINEDUCATION INSTITUTEతో పంచుకోవడానికి నేను అంగీకరిస్తున్నాను.',
'Submit via WhatsApp':'WhatsApp ద్వారా సమర్పించండి','Close':'మూసివేయండి','Privacy notice:':'గోప్యతా సూచన:','Do not send OTPs, passwords, full PAN/Aadhaar numbers or sensitive documents through WhatsApp. A secure document-upload facility is not yet enabled in this section.':'OTPలు, పాస్‌వర్డ్‌లు, పూర్తి PAN/Aadhaar నంబర్లు లేదా సున్నితమైన పత్రాలను WhatsAppలో పంపవద్దు. ఈ విభాగంలో సురక్షిత డాక్యుమెంట్ అప్‌లోడ్ ఇంకా అందుబాటులో లేదు.',
'Enter a valid 10-digit Indian mobile number.':'దయచేసి సరైన 10 అంకెల భారతీయ మొబైల్ నంబర్ నమోదు చేయండి.','WhatsApp opened with your enquiry text. Please review and press Send in WhatsApp.':'మీ విచారణ WhatsAppలో తెరుచుకుంది. వివరాలు పరిశీలించి WhatsAppలో Send నొక్కండి.'
}};
const categories={
complaint:['Service issue','Delay / no response','Payment issue','Staff behaviour','Incorrect information','Other'],
kyc:['New KYC','KYC update','Re-KYC','KYC status'],
tax:['New ITR filing','ITR revision','Form 16 assistance','ITR status','Other tax enquiry'],
sip:['New SIP registration','SIP pause','SIP restart','SIP top-up','SIP date change','SIP query'],
order:['Order status','Document status','Callback request'],
other:['Mutual Fund enquiry','Insurance enquiry','Loan enquiry','Financial education','Other']};
const categoryTranslations={
hi:{'Service issue':'सेवा संबंधी समस्या','Delay / no response':'देरी / कोई जवाब नहीं','Payment issue':'भुगतान समस्या','Staff behaviour':'कर्मचारी का व्यवहार','Incorrect information':'गलत जानकारी','Other':'अन्य','New KYC':'नई KYC','KYC update':'KYC अपडेट','Re-KYC':'री-KYC','KYC status':'KYC स्थिति','New ITR filing':'नई ITR फाइलिंग','ITR revision':'ITR संशोधन','Form 16 assistance':'Form 16 सहायता','ITR status':'ITR स्थिति','Other tax enquiry':'अन्य कर पूछताछ','New SIP registration':'नई SIP पंजीकरण','SIP pause':'SIP रोकें','SIP restart':'SIP फिर शुरू करें','SIP top-up':'SIP टॉप-अप','SIP date change':'SIP तारीख बदलें','SIP query':'SIP पूछताछ','Order status':'ऑर्डर स्थिति','Document status':'दस्तावेज़ स्थिति','Callback request':'कॉल बैक अनुरोध','Mutual Fund enquiry':'म्यूचुअल फंड पूछताछ','Insurance enquiry':'बीमा पूछताछ','Loan enquiry':'ऋण पूछताछ','Financial education':'वित्तीय शिक्षा'},
te:{'Service issue':'సేవ సమస్య','Delay / no response':'ఆలస్యం / స్పందన లేదు','Payment issue':'చెల్లింపు సమస్య','Staff behaviour':'సిబ్బంది ప్రవర్తన','Incorrect information':'తప్పుడు సమాచారం','Other':'ఇతరాలు','New KYC':'కొత్త KYC','KYC update':'KYC మార్పు','Re-KYC':'Re-KYC','KYC status':'KYC స్థితి','New ITR filing':'కొత్త ITR ఫైలింగ్','ITR revision':'ITR సవరణ','Form 16 assistance':'Form 16 సహాయం','ITR status':'ITR స్థితి','Other tax enquiry':'ఇతర పన్ను విచారణ','New SIP registration':'కొత్త SIP నమోదు','SIP pause':'SIP నిలిపివేత','SIP restart':'SIP మళ్లీ ప్రారంభం','SIP top-up':'SIP టాప్-అప్','SIP date change':'SIP తేదీ మార్పు','SIP query':'SIP విచారణ','Order status':'ఆర్డర్ స్థితి','Document status':'పత్రాల స్థితి','Callback request':'కాల్‌బ్యాక్ అభ్యర్థన','Mutual Fund enquiry':'మ్యూచువల్ ఫండ్ విచారణ','Insurance enquiry':'బీమా విచారణ','Loan enquiry':'రుణ విచారణ','Financial education':'ఆర్థిక విద్య'}};
const originalNodes=new WeakMap();
const labels={complaint:'Complaint Form',kyc:'KYC Assistance Form',tax:'Income Tax Assistance Form',sip:'SIP Service Form',order:'Order Status Form',other:'Service Request Form'};
function translate(lang){
 const root=document.getElementById('customer-services');if(!root)return;
 const map=translations[lang]||{};
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;
 while((n=walker.nextNode())){if(!originalNodes.has(n))originalNodes.set(n,n.nodeValue);const original=originalNodes.get(n),key=original.trim();if(lang==='en')n.nodeValue=original;else if(map[key])n.nodeValue=original.replace(key,map[key]);}
 root.querySelectorAll('input[placeholder],textarea[placeholder]').forEach(el=>{if(!el.dataset.basePlaceholder)el.dataset.basePlaceholder=el.placeholder;el.placeholder=lang==='en'?el.dataset.basePlaceholder:map[el.dataset.basePlaceholder]||el.dataset.basePlaceholder;});
 const type=document.getElementById('fin-service-type')?.value;
 if(type){const title=document.getElementById('fin-service-form-title');if(title)title.textContent=lang==='hi'?({complaint:'शिकायत फ़ॉर्म',kyc:'KYC सहायता फ़ॉर्म',tax:'आयकर सहायता फ़ॉर्म',sip:'SIP सेवा फ़ॉर्म',order:'ऑर्डर फ़ॉर्म',other:'सेवा अनुरोध फ़ॉर्म'}[type]):lang==='te'?({complaint:'ఫిర్యాదు ఫారం',kyc:'KYC సహాయ ఫారం',tax:'ఆదాయపు పన్ను ఫారం',sip:'SIP సేవా ఫారం',order:'ఆర్డర్ ఫారం',other:'సేవా అభ్యర్థన ఫారం'}[type]):labels[type];}
 const select=document.getElementById('fin-service-category');if(select){[...select.options].forEach(o=>{o.textContent=lang==='en'?o.value:(categoryTranslations[lang]?.[o.value]||o.value);});}
}
window.FinServiceI18n=translate;
window.addEventListener('fin-language-change',()=>translate(window.FinLang?.current?.()||'en'));
const wrap=()=>document.getElementById('fin-service-form-wrap');
document.addEventListener('click',e=>{
 const open=e.target.closest('[data-open-service]');if(open){const type=open.dataset.openService,form=wrap();if(!form)return;
 document.getElementById('fin-service-type').value=type;document.getElementById('fin-service-form-title').textContent=labels[type];
 const select=document.getElementById('fin-service-category');select.replaceChildren(...categories[type].map(v=>{const o=document.createElement('option');o.value=v;o.textContent=v;return o;}));
 document.getElementById('fin-tax-checklist').hidden=type!=='tax';form.hidden=false;translate(window.FinLang?.current?.()||'en');form.scrollIntoView({behavior:'smooth',block:'start'});}
 if(e.target.closest('[data-close-service]'))wrap().hidden=true;
});
const signatureCanvas=document.getElementById('fin-service-signature');
const signatureStatus=document.getElementById('fin-signature-status');
const signatureContext=signatureCanvas?.getContext('2d');
let signatureHasInk=false,signatureDrawing=false;
if(signatureContext){signatureContext.lineWidth=5;signatureContext.lineCap='round';signatureContext.lineJoin='round';signatureContext.strokeStyle='#142b45';}
function signaturePoint(event){
 const rect=signatureCanvas.getBoundingClientRect();
 return {x:(event.clientX-rect.left)*signatureCanvas.width/rect.width,y:(event.clientY-rect.top)*signatureCanvas.height/rect.height};
}
signatureCanvas?.addEventListener('pointerdown',event=>{
 event.preventDefault();signatureDrawing=true;signatureCanvas.setPointerCapture?.(event.pointerId);
 const p=signaturePoint(event);signatureContext.beginPath();signatureContext.moveTo(p.x,p.y);signatureContext.lineTo(p.x+0.1,p.y+0.1);signatureContext.stroke();signatureHasInk=true;
 if(signatureStatus)signatureStatus.textContent='Signature captured.';
});
signatureCanvas?.addEventListener('pointermove',event=>{
 if(!signatureDrawing)return;event.preventDefault();const p=signaturePoint(event);signatureContext.lineTo(p.x,p.y);signatureContext.stroke();
});
const finishSignature=()=>{signatureDrawing=false;};
signatureCanvas?.addEventListener('pointerup',finishSignature);
signatureCanvas?.addEventListener('pointercancel',finishSignature);
signatureCanvas?.addEventListener('lostpointercapture',finishSignature);
document.getElementById('fin-signature-clear')?.addEventListener('click',()=>{
 signatureContext?.clearRect(0,0,signatureCanvas.width,signatureCanvas.height);signatureHasInk=false;
 if(signatureStatus)signatureStatus.textContent='Signature required before submission.';
});
const documentInput=document.getElementById('fin-service-document');
documentInput?.addEventListener('change',()=>{
 const file=documentInput.files?.[0],status=document.getElementById('fin-service-document-status');
 if(!file){status.textContent='Allowed: PDF, JPG or PNG. Maximum 5 MB. The file is not uploaded automatically; attach it manually in WhatsApp after it opens.';return;}
 const allowed=['application/pdf','image/jpeg','image/png'];
 if(!allowed.includes(file.type)||file.size>5*1024*1024){documentInput.value='';status.textContent='Invalid file. Choose a PDF, JPG or PNG up to 5 MB.';return;}
 status.textContent='Selected: '+file.name+' ('+(file.size/1024/1024).toFixed(2)+' MB). After WhatsApp opens, attach this file manually using the attachment icon.';
});
document.getElementById('fin-service-form')?.addEventListener('submit',async e=>{
 e.preventDefault();
 const status=document.getElementById('fin-service-form-status');
 const submit=e.currentTarget.querySelector('button[type="submit"]');
 const get=id=>document.getElementById(id)?.value?.trim()||'';
 const selectedType=get('fin-service-type'),category=get('fin-service-category');
 const name=get('fin-customer-name'),phone=get('fin-customer-phone'),subject=get('fin-service-subject'),details=get('fin-service-details');
 const panLast4=selectedType==='tax'?get('fin-pan-last4').toUpperCase():'',year=selectedType==='tax'?get('fin-tax-year'):'';
 const selectedFile=documentInput?.files?.[0]||null;
 if(selectedFile&&(!['application/pdf','image/jpeg','image/png'].includes(selectedFile.type)||selectedFile.size>5*1024*1024)){status.textContent='Choose a PDF, JPG or PNG up to 5 MB.';return;}
 if(!/^[6-9][0-9]{9}$/.test(phone)){status.textContent='Enter a valid 10-digit Indian mobile number.';return;}
 if(!name||!subject||!details){status.textContent='Please complete your name, subject and request details.';return;}
 if(!signatureHasInk){status.textContent='Customer signature is mandatory for every service. Please draw your signature before submitting.';signatureCanvas?.scrollIntoView({behavior:'smooth',block:'center'});return;}
 const signatureBlob=await new Promise(resolve=>signatureCanvas.toBlob(resolve,'image/png'));
 if(!signatureBlob){status.textContent='Unable to capture signature. Please sign again.';return;}
 const signatureFile=new File([signatureBlob],'customer-signature.png',{type:'image/png'});
 let token=null;try{if(typeof window.getCustomerIdToken==='function')token=await window.getCustomerIdToken();}catch(authError){console.info('Guest service submission selected because customer auth is unavailable.');}
 const base=window.FINEDUCATION_CONFIG?.API_BASE_URL;
 if(!base){status.textContent='Service API is not configured. Please try again later.';return;}
 const lower=category.toLowerCase();
 let apiType='general_service';
 if(selectedType==='complaint')apiType='complaint';
 else if(selectedType==='kyc')apiType='kyc_support';
 else if(selectedType==='tax')apiType='income_tax_filing';
 else if(selectedType==='sip'){
  apiType=lower.includes('new sip')?'sip_new_registration':lower.includes('pause')?'sip_pause':lower.includes('restart')?'sip_resume':lower.includes('top-up')?'sip_top_up':lower.includes('date change')?'sip_date_change':'sip_enquiry';
 }else if(lower.includes('loan'))apiType='loan_enquiry';
 else if(lower.includes('insurance'))apiType='insurance_enquiry';
 else if(lower.includes('sip'))apiType='sip_doubt';
 const description=[details,'Category: '+category,'Contact mobile: '+phone,panLast4?'PAN last 4: '+panLast4:'',year?'Financial year: '+year:''].filter(Boolean).join('\n');
 const popup=window.open('about:blank','_blank');
 if(submit)submit.disabled=true;
 status.textContent='Submitting securely and creating your ticket…';
 try{
  const endpoint=token?'/customer/requests':'/public/customer-requests';
  const headers={'Content-Type':'application/json'};if(token)headers.Authorization='Bearer '+token;
  const response=await fetch(base+endpoint,{method:'POST',headers,body:JSON.stringify(token?{type:apiType,subject,description,customerName:name,details:{panLast4,financialYear:year,category,contactMobile:phone}}:{type:apiType,subject,description,customerName:name,customerPhone:phone,consent:document.getElementById('fin-service-consent')?.checked===true,signatureDataUrl:signatureCanvas.toDataURL('image/png'),details:{financialYear:year,category}})});
  const result=await response.json();
  if(!response.ok)throw new Error(result.error||'Unable to submit your request.');
  const message=['FINEDUCATION INSTITUTE – Customer Enquiry','Ticket ID: '+result.ticketId,'Service: '+apiType,'Category: '+category,'Name: '+name,'Mobile: '+phone,'Subject: '+subject,'Details: '+details,selectedFile?'Supporting document selected: '+selectedFile.name+' (attach manually in WhatsApp)':'',panLast4?'PAN last 4: '+panLast4:'',year?'Financial year: '+year:''].filter(Boolean).join('\n');
  let signatureShared=false;
  if(navigator.share&&navigator.canShare?.({files:[signatureFile]})){
    try{await navigator.share({title:'FINEDUCATION customer service signature',text:message,files:[signatureFile]});signatureShared=true;}
    catch(shareError){if(shareError?.name!=='AbortError')console.warn('Signature share was unavailable',shareError);}
  }
  if(!signatureShared){
    const url=URL.createObjectURL(signatureBlob),a=document.createElement('a');a.href=url;a.download='customer-signature.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
    if(popup)popup.location.href='https://wa.me/917794097864?text='+encodeURIComponent(message);
  }else if(popup){popup.close();}
  status.textContent='Request saved. Ticket ID: '+result.ticketId+'. '+(signatureShared?'Share sheet opened; choose WhatsApp to send the signature image and enquiry.':'Signature PNG downloaded. WhatsApp opened; attach customer-signature.png and any selected document manually, then press Send.');
  e.currentTarget.reset();
  signatureContext?.clearRect(0,0,signatureCanvas.width,signatureCanvas.height);signatureHasInk=false;
  if(signatureStatus)signatureStatus.textContent='Signature required before submission.';
 }catch(error){
  if(popup)popup.close();
  console.error('Customer service request submission failed',error);
  status.textContent=error.message||'Unable to submit your request. Please retry.';
 }finally{if(submit)submit.disabled=false;}
});
})();