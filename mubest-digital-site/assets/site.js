(()=>{'use strict';if(/^\/(?:admin|client-portal|feedback)(?:\/|$)/.test(location.pathname)||new URLSearchParams(location.search).has('mubest-editor')||navigator.doNotTrack==='1'||navigator.globalPrivacyControl===true||!crypto.randomUUID)return;
let visit;try{visit=sessionStorage.getItem('md_conversion_visit');if(!visit){visit=crypto.randomUUID();sessionStorage.setItem('md_conversion_visit',visit);}}catch{return;}window.MubestConversionVisit=visit;
let source='direct';try{if(document.referrer){const u=new URL(document.referrer);if(u.origin!==location.origin)source=u.hostname;else source=sessionStorage.getItem('md_conversion_source')||'direct';}sessionStorage.setItem('md_conversion_source',source);}catch{}
const send=(event_type,path=location.pathname)=>{if(!/^\/[a-z0-9/_-]*$/i.test(path))return;const data={event_id:crypto.randomUUID(),visit_id:visit,event_type,path,source};fetch('/api/growth-content?mode=business-event',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),keepalive:true}).catch(()=>{});};
send('page_view');document.addEventListener('click',e=>{const a=e.target.closest?.('a[href]');if(!a)return;try{const u=new URL(a.href);if(u.origin!==location.origin)return;const path=u.pathname;if(path.startsWith('/services/'))send('service_click',path);else if(path.startsWith('/portfolio/'))send('portfolio_click',path);else if(path==='/contact/'||path==='/start-project/')send('enquiry_click',path);}catch{}},true);
let started=false;document.addEventListener('input',e=>{if(!started&&e.target.closest?.('[data-contact-form],#v5ProjectBrief')){started=true;send('form_start');}},true);
})();
/* Mubest Digital — public interactions, CMS bridge and Studio 4.0 runtime. */
const menuToggle = document.querySelector('[data-menu-toggle]');
const nav = document.querySelector('[data-site-nav]');
const headerTools=document.querySelector('.site-header .header-inner');
if(headerTools){
 nav?.querySelectorAll('a[href="/client-portal/"]').forEach(a=>a.remove());
 if(!headerTools.querySelector('.md-client-login')){
  const login=document.createElement('a');login.href='/client-portal/';login.className='md-client-login';login.setAttribute('aria-label','Client Portal');login.title='Client Portal';
  if(location.pathname.replace(/\/+$/,'')==='/client-portal'){login.classList.add('is-active');login.setAttribute('aria-current','page');nav?.querySelector('a[href="/contact/"]')?.removeAttribute('aria-current');nav?.querySelector('a[href="/contact/"]')?.classList.remove('active');}
  login.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="7.5" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/></svg>';
  const cta=headerTools.querySelector('.header-cta');if(cta)cta.before(login);else if(menuToggle)menuToggle.before(login);else headerTools.append(login);
 }
 const style=document.createElement('link');style.rel='stylesheet';style.href='/assets/header-login.css?v=1';document.head.append(style);
}
document.querySelectorAll('.site-footer .footer-col:first-of-type,.growth-footer').forEach(footer=>{if(!footer.querySelector('a[href="/client-portal/"]')){const a=document.createElement('a');a.href='/client-portal/';a.textContent='Client portal';footer.append(a);}});
if (menuToggle && nav && !nav.dataset.mdAdvanced) {
  menuToggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    document.body.classList.toggle('menu-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  });
  nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
    nav.classList.remove('open'); document.body.classList.remove('menu-open'); menuToggle.setAttribute('aria-expanded', 'false');
  }));
}
const siteHeader = document.querySelector('.site-header');
if (siteHeader && !siteHeader.classList.contains('md-advanced-header')) {
  const syncHeader = () => siteHeader.classList.toggle('is-scrolled', window.scrollY > 24);
  syncHeader(); window.addEventListener('scroll', syncHeader, { passive: true });
}
const revealItems = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); } }), { threshold:0.12 });
  revealItems.forEach(item => observer.observe(item));
} else revealItems.forEach(item => item.classList.add('is-visible'));
document.querySelectorAll('[data-faq-question]').forEach(button => button.addEventListener('click', () => {
  const item=button.closest('.faq-item'), answer=item?.querySelector('.faq-answer'), open=item?.classList.toggle('open');
  button.setAttribute('aria-expanded', String(Boolean(open))); if(answer)answer.style.maxHeight=open?`${answer.scrollHeight}px`:'0px';
}));
const contactForm=document.querySelector('[data-contact-form]');
if(contactForm){
  const honeypot=document.createElement('input');honeypot.type='text';honeypot.name='website';honeypot.tabIndex=-1;honeypot.autocomplete='off';honeypot.setAttribute('aria-hidden','true');honeypot.style.cssText='position:absolute;left:-10000px;width:1px;height:1px;opacity:0';contactForm.appendChild(honeypot);
  contactForm.addEventListener('submit',async event=>{event.preventDefault();const status=contactForm.querySelector('[data-form-status]');if(!contactForm.reportValidity())return;const button=contactForm.querySelector('[type="submit"]'),original=button?.innerHTML;if(button){button.disabled=true;button.textContent='Sending…';}try{const data=Object.fromEntries(new FormData(contactForm).entries());if(window.MubestConversionVisit)data.conversion_visit=window.MubestConversionVisit;const response=await fetch('/api/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const result=await response.json();if(!response.ok)throw new Error(result.error||'Your enquiry could not be sent.');status.textContent=result.message||'Thank you. Your enquiry has been received.';status.classList.add('show');contactForm.reset();}catch(error){status.textContent=error.message||'Something went wrong. Please try again.';status.classList.add('show');}finally{if(button){button.disabled=false;button.innerHTML=original;}}});
}
const heroVideo=document.querySelector('.hero-video');
const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const saveData=Boolean(navigator.connection&&navigator.connection.saveData);
if(heroVideo&&(reduceMotion||saveData)){heroVideo.pause();heroVideo.removeAttribute('autoplay');}
document.querySelectorAll('[data-current-year]').forEach(node=>node.textContent=new Date().getFullYear());
const editorPreview=new URLSearchParams(location.search).has('mubest-editor');
if(editorPreview){const bridge=document.createElement('script');bridge.src='/assets/visual-editor-bridge.js?v=2-direct';document.body.appendChild(bridge);}
if(!editorPreview){
  const premium=document.createElement('script');premium.src='/assets/premium-v5.js?v=header-v1';premium.defer=true;document.body.appendChild(premium);
}
if(!editorPreview){
  const assistant=document.createElement('script');assistant.src='/assets/ai-widget.js?v=quota-fallback-v1';assistant.defer=true;document.body.appendChild(assistant);
}

const cmsScript=document.createElement('script');cmsScript.src='/assets/cms-public.js?v=header-v1';cmsScript.defer=true;
cmsScript.addEventListener('load',()=>{
  const brandTheme=document.createElement('link');brandTheme.rel='stylesheet';brandTheme.href='/assets/brand-two-color.css';brandTheme.dataset.brandTheme='two-colour';document.head.appendChild(brandTheme);
  if(!document.querySelector('[data-premium-v6-css]')){
    const v6css=document.createElement('link');v6css.rel='stylesheet';v6css.href='/assets/premium-v6.css?v=1';v6css.dataset.premiumV6Css='true';document.head.appendChild(v6css);
  }
  if(!editorPreview && !document.querySelector('[data-premium-v6-js]')){
    const v6=document.createElement('script');v6.src='/assets/premium-v6.js?v=business-v2';v6.dataset.premiumV6Js='true';document.body.appendChild(v6);
  }
});
document.body.appendChild(cmsScript);
if(!editorPreview && ['home','about','services','portfolio','contact'].includes(document.body.dataset.page)){const runtime=document.createElement('script');runtime.src='/assets/studio4-runtime.js?v=premium-v5-1';runtime.defer=true;document.body.appendChild(runtime);}
