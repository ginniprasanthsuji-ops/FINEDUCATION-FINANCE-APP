(()=>{'use strict';
function showSection(id,options={}){
 const section=document.getElementById(id);if(!section)return false;
 document.querySelectorAll('main > section').forEach(view=>view.classList.toggle('fin-active-view',view===section));
 if(id==='financial-calculators'){
  const categories=document.getElementById('calculator-categories'),detail=document.getElementById('calculator-detail');
  if(categories)categories.hidden=false;if(detail)detail.hidden=true;
  document.querySelectorAll('[data-calc-panel]').forEach(p=>p.hidden=true);
 }
 if(!options.noHistory){const url=new URL(location.href);url.searchParams.delete('tab');if(options.tab)url.searchParams.set('tab',options.tab);url.hash=id;history.pushState({view:id,tab:options.tab||null},'',url);}
 if(!options.skipScroll)window.scrollTo({top:0,behavior:'auto'});
 const active=(id==='financial-calculators'||id==='monthly-planner')?'home':id;
 document.querySelectorAll('.fin-bottom-nav button').forEach(b=>b.classList.toggle('active',b.dataset.target===active));
 if(id==='products'&&options.tab){const ids={mutual_funds:'product-mutual-funds',loans:'product-loans'};const target=document.getElementById(ids[options.tab]||'');document.querySelectorAll('#products .card').forEach(c=>c.classList.remove('fin-product-target'));if(target){target.classList.add('fin-product-target');target.scrollIntoView({block:'center',behavior:'smooth'});}}
 else if(id!=='products'||!options.tab)document.querySelectorAll('#products .card').forEach(c=>c.classList.remove('fin-product-target'));
 return true;
}
window.showSection=showSection;
window.addEventListener('popstate',()=>{const id=(location.hash||'#home').slice(1),tab=new URLSearchParams(location.search).get('tab');showSection(document.getElementById(id)?id:'home',{noHistory:true,tab,skipScroll:true});});
document.addEventListener('click',e=>{
 const nav=e.target.closest('.fin-bottom-nav [data-target]');
 if(nav){e.preventDefault();showSection(nav.dataset.target);return;}
 const language=e.target.closest('[data-language]');
 if(language){document.dispatchEvent(new CustomEvent('fin-language-select',{detail:{language:language.dataset.language}}));}
});
document.addEventListener('DOMContentLoaded',()=>{const id=(location.hash||'#home').slice(1),tab=new URLSearchParams(location.search).get('tab');showSection(document.getElementById(id)?id:'home',{noHistory:true,tab,skipScroll:true});});
})();