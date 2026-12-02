/* Shared public navigation: catalogue-driven, keyboard and touch accessible. */
(()=>{'use strict';
const header=document.querySelector('.site-header'),nav=header?.querySelector('[data-site-nav]'),inner=header?.querySelector('.header-inner'),toggle=header?.querySelector('[data-menu-toggle]');
if(!header||!nav||!inner||!toggle||nav.dataset.mdAdvanced)return;
const el=(tag,cls='',text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const link=(href,cls,text)=>{const a=el('a',cls,text);a.href=href;return a;};
const icon=(path)=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('width','19');s.setAttribute('height','19');s.setAttribute('fill','none');s.setAttribute('stroke','currentColor');s.setAttribute('stroke-width','1.8');s.setAttribute('stroke-linecap','round');s.setAttribute('stroke-linejoin','round');s.setAttribute('aria-hidden','true');for(const d of path){const p=document.createElementNS(s.namespaceURI,'path');p.setAttribute('d',d);s.append(p);}return s;};
const desktop=matchMedia('(min-width:1101px)'),hover=matchMedia('(hover:hover) and (pointer:fine)'),menus=[];
const pagePath=location.pathname.replace(/\/+$/,'')||'/';
nav.dataset.mdAdvanced='1';header.classList.add('md-advanced-header');
nav.id=nav.id||'md-main-navigation';toggle.setAttribute('aria-controls',nav.id);
nav.querySelectorAll('a[href="/client-portal/"]').forEach(a=>a.remove());
let account=inner.querySelector('.md-client-login');
if(!account){account=link('/client-portal/','md-client-login','');account.append(icon(['M4 21v-2a8 8 0 0 1 16 0v2','M16 7.5a4 4 0 1 1-8 0 4 4 0 0 1 8 0']));}
account.setAttribute('aria-label','Client Portal');account.title='Client Portal';if(pagePath==='/client-portal'){account.classList.add('is-active');account.setAttribute('aria-current','page');}
let cta=inner.querySelector('.header-cta');if(!cta){cta=link('/start-project/','button header-cta','Start a project ↗');inner.insertBefore(cta,toggle);}
cta.before(account);
const active=pagePath.startsWith('/services')?'/services/':pagePath.startsWith('/portfolio')?'/portfolio/':pagePath.startsWith('/blog')?'/blog/':pagePath==='/'?'/':pagePath+'/';
for(const a of nav.querySelectorAll(':scope > a')){const on=a.getAttribute('href')===active;a.classList.toggle('active',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}
let opened=null,closeTimer;
function closeMenu(focus=false){clearTimeout(closeTimer);if(!opened)return;const m=opened;opened=null;m.wrap.classList.remove('is-open');m.button.setAttribute('aria-expanded','false');m.panel.hidden=true;if(focus)m.button.focus();}
function openMenu(m){clearTimeout(closeTimer);if(opened===m)return;closeMenu();opened=m;m.wrap.classList.add('is-open');m.button.setAttribute('aria-expanded','true');m.panel.hidden=false;}
function closeMobile(focus=false){closeMenu();nav.classList.remove('open');document.body.classList.remove('menu-open');toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-label','Open navigation');if(focus)toggle.focus();}
function measure(){header.style.setProperty('--md-menu-space',Math.max(120,window.innerHeight-header.getBoundingClientRect().bottom-12)+'px');header.classList.toggle('is-scrolled',scrollY>24);}
measure();window.addEventListener('resize',measure,{passive:true});window.addEventListener('scroll',measure,{passive:true});if('ResizeObserver'in window){const obs=new ResizeObserver(measure);obs.observe(header);}
desktop.addEventListener('change',()=>{closeMobile();measure();});
toggle.addEventListener('click',()=>{if(nav.classList.contains('open'))closeMobile();else{measure();nav.classList.add('open');document.body.classList.add('menu-open');toggle.setAttribute('aria-expanded','true');toggle.setAttribute('aria-label','Close navigation');}});
function makeMenu(name,href,heading,desc){const original=nav.querySelector(':scope > a[href="'+href+'"]');if(!original)return null;
const wrap=el('div','md-nav-group'),button=el('button','md-nav-expand');button.type='button';button.setAttribute('aria-label','Expand '+name.toLowerCase());button.setAttribute('aria-expanded','false');button.append(icon(['m6 9 6 6 6-6']));
const panel=el('section','md-mega-panel md-mega-'+name.toLowerCase());panel.id='md-mega-'+name.toLowerCase();panel.hidden=true;panel.setAttribute('aria-label',name+' navigation');button.setAttribute('aria-controls',panel.id);
const top=el('div','md-mega-head'),intro=el('div');intro.append(el('small','md-mega-kicker',name==='Services'?'OUR CAPABILITIES':'SELECTED WORK'),el('h2','',heading),el('p','',desc));top.append(intro,link(href,'md-mega-all',name==='Services'?'Explore all services ↗':'View all projects ↗'));
const body=el('div','md-mega-body'),grid=el('div','md-mega-grid'),side=el('aside','md-mega-side');side.append(el('span','md-mega-kicker','LET’S WORK TOGETHER'),el('h3','','Have a project in mind?'),el('p','','Tell us what you want to achieve and we can discuss the next steps.'),link('/start-project/','md-mega-cta','Start a project ↗'),link('/contact/','md-mega-contact','Contact us →'));body.append(grid,side);panel.append(top,body);
original.before(wrap);wrap.append(original,button,panel);const m={wrap,button,panel,grid,top};menus.push(m);
button.addEventListener('click',()=>opened===m?closeMenu():openMenu(m));
button.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();openMenu(m);panel.querySelector('a')?.focus();}});
wrap.addEventListener('pointerenter',()=>{if(desktop.matches&&hover.matches)openMenu(m);});wrap.addEventListener('pointerleave',()=>{if(desktop.matches&&hover.matches&&!wrap.contains(document.activeElement))closeTimer=setTimeout(()=>{if(opened===m)closeMenu();},180);});
wrap.addEventListener('focusout',()=>{setTimeout(()=>{if(opened===m&&!wrap.contains(document.activeElement)&&!(desktop.matches&&hover.matches&&wrap.matches(':hover')))closeMenu();},0);});
grid.append(link(href,'md-mega-fallback','Browse '+name.toLowerCase()+' →'));return m;}
const services=makeMenu('Services','/services/','Find the right digital service.','Explore our full range of digital capabilities.');
const portfolio=makeMenu('Portfolio','/portfolio/','Explore the work.','Discover published projects, creative approaches and deliverables.');
const mobileCta=link(cta.getAttribute('href')||'/start-project/','md-mobile-project','Start a project ↗');nav.append(mobileCta);
nav.addEventListener('click',e=>{if(e.target.closest('a'))closeMobile();});
document.addEventListener('pointerdown',e=>{if(!header.contains(e.target))closeMobile();else if(opened&&!opened.wrap.contains(e.target)&&!toggle.contains(e.target))closeMenu();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(opened){e.preventDefault();closeMenu(true);}else if(nav.classList.contains('open')){e.preventDefault();closeMobile(true);}}});
function validSlug(s){return typeof s==='string'&&/^[a-z0-9][a-z0-9_-]{0,179}$/i.test(s);}
function safeImage(s){try{const u=new URL(s,location.origin);return typeof s==='string'&&s.trim()&&u.protocol==='https:'&&!u.username&&!u.password?u.href:'';}catch{return '';}}
function fill(data){if(!data)return;const settings=data.settings||{};
for(const a of nav.querySelectorAll(':scope > a,.md-nav-group > a')){const key=({'/':'nav_home_label','/about/':'nav_about_label','/services/':'nav_services_label','/portfolio/':'nav_portfolio_label','/contact/':'nav_contact_label'})[a.getAttribute('href')];if(key&&settings[key])a.textContent=String(settings[key]);}
if(services){const rows=(Array.isArray(data.services)?data.services:[]).filter(s=>validSlug(s.slug)&&s.title);if(rows.length){services.grid.replaceChildren();rows.forEach((s,i)=>{const a=link('/services/#'+encodeURIComponent(s.slug),'md-service-item',''),num=el('span','md-service-num',String(i+1).padStart(2,'0')),copy=el('span','md-mega-copy');copy.append(el('strong','',s.title));if(s.summary||s.description)copy.append(el('small','',String(s.summary||s.description).slice(0,125)));a.append(num,copy,el('span','md-mega-arrow','↗'));services.grid.append(a);});services.top.querySelector('p').textContent='Browse all '+rows.length+' published service categories.';}}
if(portfolio){const rows=(Array.isArray(data.portfolio)?data.portfolio:[]).filter(p=>validSlug(p.slug)&&p.title);if(rows.length){portfolio.grid.replaceChildren();for(const p of rows){const a=link('/portfolio/projects/'+encodeURIComponent(p.slug)+'/','md-project-item',''),visual=el('span','md-project-thumb'),src=safeImage(p.cover_image);if(src){const img=el('img');img.src=src;img.alt='';img.loading='lazy';img.addEventListener('error',()=>img.remove());visual.append(img);}else visual.textContent='MD';const copy=el('span','md-mega-copy');copy.append(el('strong','',p.title),el('small','',p.category||'Portfolio project'));a.append(visual,copy,el('span','md-mega-arrow','↗'));portfolio.grid.append(a);}}}
}
(window.MubestPublicContentPromise ||= fetch('/api/public-content',{cache:'no-store'}).then(r=>r.ok?r.json():null)).then(fill).catch(()=>{});
})();