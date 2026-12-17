'use strict';

import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.4.0/firebase-app.js';
import {
  getAuth, RecaptchaVerifier, signInWithPhoneNumber, onAuthStateChanged,
  signOut, updateProfile
} from 'https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js';

const config = {
  apiKey: 'AIzaSyDvRl9o-nE0Y_2oabYEFnBWHM3-M-DGIa4',
  authDomain: 'fineducation-finance-app-86376.firebaseapp.com',
  projectId: 'fineducation-finance-app-86376',
  storageBucket: 'fineducation-finance-app-86376.firebasestorage.app',
  messagingSenderId: '199573862079',
  appId: '1:199573862079:web:823dd176d299768a87780a',
  measurementId: 'G-8QSM4E669G'
};

// A separate named Firebase app/auth instance keeps Customer sessions isolated
// from the existing Admin email/password auth listener.
const customerApp = initializeApp(config, 'fineducation-customer-auth');
const customerAuth = getAuth(customerApp);
let confirmation = null;
let verifier = null;
let resendAllowedAt = 0;

const byId = (id) => document.getElementById(id);
const phoneForm = byId('customerPhoneForm');
const otpForm = byId('customerOtpForm');
const profile = byId('customerProfile');
const message = byId('customerAuthMessage');

function say(text, error = false) {
  if (!message) return;
  message.textContent = text;
  message.style.color = error ? '#b42318' : '';
}
function newVerifier() {
  if (verifier) {
    try { verifier.clear(); } catch (_) {}
  }
  verifier = new RecaptchaVerifier(customerAuth, 'customer-recaptcha', { size: 'normal' });
  return verifier;
}
function validIndianMobile(value) {
  return /^[6-9][0-9]{9}$/.test(value);
}

if (phoneForm && otpForm && profile) {
  phoneForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const mobile = byId('customerPhone').value.trim();
    if (!validIndianMobile(mobile)) return say('Enter a valid 10-digit Indian mobile number.', true);
    try {
      say('Preparing secure OTP verification…');
      const appVerifier = verifier || newVerifier();
      confirmation = await signInWithPhoneNumber(customerAuth, '+91' + mobile, appVerifier);
      resendAllowedAt = Date.now() + 30000;
      phoneForm.hidden = true;
      otpForm.hidden = false;
      say('OTP sent. Enter the 6-digit code received on your phone.');
    } catch (error) {
      console.error('Customer OTP send failed', error);
      if (verifier) { try { verifier.clear(); } catch (_) {} verifier = null; }
      const code = error?.code || 'unknown';
      const detail = ({
        'auth/unauthorized-domain': 'This website domain is not authorized in Firebase Authentication.',
        'auth/operation-not-allowed': 'Phone sign-in is disabled in Firebase Authentication.',
        'auth/captcha-check-failed': 'reCAPTCHA verification failed. Reload and try again.',
        'auth/invalid-app-credential': 'Firebase app verification failed. Check reCAPTCHA and authorized domains.',
        'auth/too-many-requests': 'Too many attempts. Please wait before trying again.',
        'auth/quota-exceeded': 'Firebase SMS quota has been exceeded.',
        'auth/billing-not-enabled': 'Firebase project billing configuration is required for this SMS operation.'
      })[code] || (error?.message || 'Unknown Firebase error.');
      say('OTP send failed [' + code + ']: ' + detail, true);
    }
  });

  otpForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const code = byId('customerOtp').value.trim();
    if (!/^\d{6}$/.test(code)) return say('Enter the 6-digit OTP.', true);
    if (!confirmation) return say('Request a new OTP first.', true);
    try {
      await confirmation.confirm(code);
      confirmation = null;
      say('Mobile verified successfully. Checking your customer registration…');
      await loadCustomerProfile(customerAuth.currentUser);
    } catch (error) {
      console.error('Customer OTP verification failed', error);
      say(error.code === 'auth/invalid-verification-code'
        ? 'Incorrect OTP. Please check and try again.'
        : 'OTP verification failed. Request a new OTP if it has expired.', true);
    }
  });

  byId('customerResendOtp').addEventListener('click', async () => {
    if (Date.now() < resendAllowedAt) {
      const seconds = Math.ceil((resendAllowedAt - Date.now()) / 1000);
      return say('Please wait ' + seconds + ' seconds before requesting another OTP.', true);
    }
    try {
      const mobile = byId('customerPhone').value.trim();
      if (!validIndianMobile(mobile)) return say('Enter a valid mobile number.', true);
      confirmation = await signInWithPhoneNumber(customerAuth, '+91' + mobile, newVerifier());
      resendAllowedAt = Date.now() + 30000;
      say('A new OTP has been sent.');
    } catch (error) {
      console.error('Customer OTP resend failed', error);
      say('Could not resend OTP. Please try again later.', true);
    }
  });

  let customerAccessMode = 'login';
  const loginModeButton = byId('customerLoginMode');
  const registerModeButton = byId('customerRegisterMode');
  function setCustomerAccessMode(mode) {
    customerAccessMode = mode;
    loginModeButton?.setAttribute('aria-pressed', String(mode === 'login'));
    registerModeButton?.setAttribute('aria-pressed', String(mode === 'register'));
    const note = byId('customerAuthModeNote');
    if (note) note.textContent = mode === 'register'
      ? 'New customer registration: enter your mobile number, verify Firebase OTP, then complete your name, city and state.'
      : 'Existing customers: enter your registered mobile number and verify Firebase OTP.';
  }
  loginModeButton?.addEventListener('click', () => setCustomerAccessMode('login'));
  registerModeButton?.addEventListener('click', () => setCustomerAccessMode('register'));

  async function customerApi(path, method='GET', body) {
    const token = await customerAuth.currentUser?.getIdToken();
    const base = window.FINEDUCATION_CONFIG?.API_BASE_URL;
    if (!token || !base) throw new Error('Customer session or API configuration is unavailable.');
    const response = await fetch(base + path, {
      method, headers: { Authorization: 'Bearer ' + token, ...(body ? {'Content-Type':'application/json'} : {}) },
      ...(body ? { body: JSON.stringify(body) } : {})
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || 'Customer profile request failed.');
    return payload;
  }
  async function loadCustomerProfile(user) {
    try {
      const result = await customerApi('/customer/profile');
      const data = result.profile;
      if (!data || !data.fullName) {
        byId('customerRegistration').hidden = false; profile.hidden = true;
        byId('customerRegisterName').value = user.displayName || ''; return;
      }
      byId('customerRegistration').hidden = true; profile.hidden = false;
      byId('customerIdentity').textContent = user.phoneNumber || 'Verified phone account';
      byId('customerDisplayName').value = data.fullName || user.displayName || '';
      byId('customerProfileSummary').textContent = [data.email, data.city, data.state].filter(Boolean).join(' · ');
      loadCustomerRequests();
      loadFinancialDashboard();
    } catch (error) { console.error('Customer profile load failed', error); say(error.message || 'Unable to load customer profile.', true); }
  }
  byId('customerCompleteRegistration').addEventListener('click', async () => {
    const fullName=byId('customerRegisterName').value.trim(),email=byId('customerRegisterEmail').value.trim(),city=byId('customerRegisterCity').value.trim(),state=byId('customerRegisterState').value.trim();
    if(!fullName||fullName.length>100||!city||city.length>80||!state||state.length>80)return say('Enter your full name, city and state.',true);
    try { await updateProfile(customerAuth.currentUser,{displayName:fullName}); await customerApi('/customer/profile','POST',{fullName,email,city,state}); say('Customer registration completed successfully.'); await loadCustomerProfile(customerAuth.currentUser); }
    catch(error){console.error('Customer registration failed',error);say(error.message||'Unable to complete registration.',true);}
  });
  byId('customerSaveProfile').addEventListener('click', async () => {
    const user=customerAuth.currentUser,fullName=byId('customerDisplayName').value.trim();
    if(!user)return say('Please sign in first.',true);
    if(!fullName||fullName.length>100)return say('Enter your name (1–100 characters).',true);
    try { await updateProfile(user,{displayName:fullName}); await customerApi('/customer/profile','POST',{fullName}); say('Profile updated successfully.'); await loadCustomerProfile(user); }
    catch(error){console.error('Customer profile update failed',error);say(error.message||'Unable to save profile.',true);}
  });

  byId('customerLogout').addEventListener('click', async () => {
    try {
      await signOut(customerAuth);
      say('Customer logged out.');
    } catch (error) {
      console.error('Customer logout failed', error);
      say('Logout failed. Please retry.', true);
    }
  });

  async function loadFinancialDashboard() {
    const token=await customerAuth.currentUser?.getIdToken(),base=window.FINEDUCATION_CONFIG?.API_BASE_URL;
    const targets={holdings:byId('customerFundHoldings'),research:byId('customerResearchFeed'),vault:byId('customerVaultList'),complaints:byId('customerComplaintStatus')};
    if(!token||!base)return;
    Object.values(targets).forEach(el=>{if(el)el.textContent='Loading…';});
    try{
      const response=await fetch(base+'/customer/financial-dashboard',{headers:{Authorization:'Bearer '+token}});
      const data=await response.json();if(!response.ok)throw new Error(data.error||'Dashboard load failed.');
      const render=(el,items,empty,formatter)=>{el.replaceChildren();if(!items.length){el.textContent=empty;return;}items.forEach(item=>{const card=document.createElement('article');card.className='metric';formatter(card,item);el.append(card);});};
      render(targets.holdings,data.holdings||[],'No investment records have been added to your account.',(card,x)=>{const h=document.createElement('strong');h.textContent=x.name||'Investment';const p=document.createElement('p');p.textContent=[x.category,x.folioLast4?'Folio •••• '+x.folioLast4:'',x.units?'Units: '+x.units:'',x.status].filter(Boolean).join(' · ');card.append(h,p);});
      render(targets.research,data.research||[],'No admin-published research is available yet.',(card,x)=>{const h=document.createElement('strong');h.textContent=(x.assetType||'Research')+': '+(x.name||'');const p=document.createElement('p');p.textContent=x.symbol||'';const s=document.createElement('p');s.textContent=x.summary||'';const risk=document.createElement('small');risk.textContent=x.riskNote||'For financial education only. Not investment advice.';card.append(h,p,s,risk);});
      render(targets.vault,data.vault||[],'Your digital vault is ready. No documents have been added yet.',(card,x)=>{const h=document.createElement('strong');h.textContent=x.title||x.fileName||'Document';const p=document.createElement('p');p.textContent=[x.documentType,x.uploadedAtIso].filter(Boolean).join(' · ');card.append(h,p);if(x.downloadUrl){const a=document.createElement('a');a.href=x.downloadUrl;a.rel='noopener noreferrer';a.textContent='Open document';card.append(a);}});
      render(targets.complaints,data.complaints||[],'No complaints or service requests found.',(card,x)=>{const h=document.createElement('strong');h.textContent=x.subject||x.type||'Request';const p=document.createElement('p');p.textContent='Ticket: '+(x.ticketId||'—')+' | Status: '+(x.status||'New');card.append(h,p);});
    }catch(error){Object.values(targets).forEach(el=>{if(el)el.textContent=error.message||'Unable to load dashboard.';});}
  }
  byId('customerRefreshDashboard')?.addEventListener('click',loadFinancialDashboard);

  async function loadCustomerRequests() {
    const list = byId('customerRequestsList');
    const status = byId('customerRequestsMessage');
    if (!list || !status) return;
    const token = await customerAuth.currentUser?.getIdToken();
    const base = window.FINEDUCATION_CONFIG?.API_BASE_URL;
    if (!token || !base) { status.textContent = 'Sign in and configure the API to view requests.'; return; }
    status.textContent = 'Loading your requests…';
    list.replaceChildren();
    try {
      const response = await fetch(base + '/customer/requests', {
        headers: { Authorization: 'Bearer ' + token }
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Unable to load requests.');
      const requests = Array.isArray(payload.requests) ? payload.requests : [];
      if (!requests.length) { status.textContent = 'No service requests found.'; return; }
      requests.forEach((request) => {
        const card = document.createElement('article');
        card.className = 'metric';
        const title = document.createElement('h3');
        title.textContent = request.subject || request.type || 'Service request';
        const ticket = document.createElement('p');
        ticket.textContent = 'Ticket ID: ' + (request.ticketId || 'Not available');
        const state = document.createElement('p');
        state.textContent = 'Status: ' + (request.status || 'New');
        const date = document.createElement('small');
        date.textContent = request.createdAtIso ? 'Submitted: ' + new Date(request.createdAtIso).toLocaleString() : '';
        card.append(title, ticket, state, date);
        list.append(card);
      });
      status.textContent = requests.length + ' request(s) loaded.';
    } catch (error) {
      console.error('Customer request history failed', error);
      status.textContent = error.message || 'Unable to load your requests.';
    }
  }

  byId('customerRefreshRequests')?.addEventListener('click', loadCustomerRequests);

  function renderCustomer(user) {
    const signedIn = Boolean(user);
    phoneForm.hidden = signedIn;
    otpForm.hidden = signedIn || !confirmation;
    profile.hidden = !signedIn;
    byId('customerRegistration').hidden = true;
    if (signedIn) {
      byId('customerIdentity').textContent = user.phoneNumber || 'Verified phone account';
      byId('customerDisplayName').value = user.displayName || '';
      window.getCustomerIdToken = () => user.getIdToken();
      loadCustomerProfile(user);
    } else {
      byId('customerIdentity').textContent = '';
      byId('customerDisplayName').value = '';
      byId('customerRegistration').hidden = true;
      window.getCustomerIdToken = async () => null;
    }
  }
  onAuthStateChanged(customerAuth, renderCustomer);
}

// Staff/RM role changes are shown only in the existing Admin dashboard.
// The backend verifies the configured Admin UID and writes an audit event.
const roleForm = byId('staffRoleForm');
if (roleForm) {
  roleForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const uid = byId('staffRoleUid').value.trim();
    const role = byId('staffRoleValue').value;
    const status = byId('staffRoleMessage');
    if (!uid || uid.length > 128) { status.textContent = 'Enter a valid Firebase Auth UID.'; return; }
    try {
      const token = await window.getFirebaseIdToken?.();
      if (!token) { status.textContent = 'Existing Admin login required.'; return; }
      const base = window.FINEDUCATION_CONFIG?.API_BASE_URL;
      if (!base) { status.textContent = 'API configuration is missing.'; return; }
      const response = await fetch(base + '/admin/users/' + encodeURIComponent(uid) + '/role', {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ role })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Role update failed.');
      status.textContent = 'Role updated to ' + role + '. The user must sign in again for new claims.';
      roleForm.reset();
    } catch (error) {
      console.error('Staff role update failed', error);
      status.textContent = error.message || 'Unable to update role.';
    }
  });
}
