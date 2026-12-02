import {ensureSchema,query,audit} from './db.js';
import {requireAdmin} from './auth.js';
import {KEYWORDS} from './growth-keywords.js';
const SITE=process.env.SITE_URL||'https://mubestdigital.vercel.app';
const clean=(v,n=4000)=>String(v??'').trim().slice(0,n);
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const id=v=>/^[1-9]\d{0,14}$/.test(String(v))?String(v):null;
const date=v=>!v?null:/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v?v:false;
const send=(res,status,data)=>{res.setHeader('Cache-Control','private, no-store');return res.status(status).json(data);};
const err=(res,status,error)=>send(res,status,{error});
export default async function business(req,res,mode){try{
 if(!['GET','POST'].includes(req.method))return err(res,405,'Method not allowed.');
 if(req.method==='POST'&&(req.headers.origin!==SITE.replace(/\/$/,'')||req.headers['sec-fetch-site']==='cross-site'||Number(req.headers['content-length']||0)>18000))return err(res,403,'Request not allowed.');
 const b=req.method==='POST'?(typeof req.body==='string'?JSON.parse(req.body):req.body||{}):{};
 await ensureSchema();
 if(mode==='event'&&req.method==='POST'){
  if(!uuid(b.event_id)||!uuid(b.visit_id)||!['page_view','service_click','portfolio_click','enquiry_click','form_start'].includes(b.event_type))return err(res,400,'Invalid event.');
  const path=clean(b.path,180);if(!/^\/[a-z0-9/_-]*$/i.test(path)||/^\/(?:admin|client-portal|feedback)(?:\/|$)/i.test(path))return err(res,400,'Invalid path.');
  if(await requireAdmin(req)||/bot|crawler|spider|headless|preview/i.test(req.headers['user-agent']||''))return send(res,200,{ignored:true});
  const source=clean(b.source,100).toLowerCase().replace(/[^a-z0-9.-]/g,'')||'direct';
  await query("INSERT INTO md_conversion_events(event_id,visit_id,event_type,path,source) SELECT $1,$2,$3,$4,$5 WHERE (SELECT COUNT(*) FROM md_conversion_events WHERE visit_id=$2 AND created_at>NOW()-INTERVAL '1 hour')<180 ON CONFLICT DO NOTHING",[b.event_id,b.visit_id,b.event_type,path,source]);return send(res,200,{ok:true});
 }
 const admin=await requireAdmin(req);if(!admin)return err(res,401,'Admin sign-in required.');
 if(mode!=='admin')return err(res,404,'Unknown route.');
 if(req.method==='GET'){
 const [events,paths,leads,invoices,campaigns,newsletter,services,portfolio,posts,plan,totals,reviewIssues]=await Promise.all([
 query("SELECT event_type,COUNT(*)::int AS events,COUNT(DISTINCT visit_id)::int AS sessions FROM md_conversion_events WHERE created_at>NOW()-INTERVAL '30 days' GROUP BY event_type"),
 query("SELECT path,source,COUNT(*)::int AS views FROM md_conversion_events WHERE event_type='page_view' AND created_at>NOW()-INTERVAL '30 days' GROUP BY path,source ORDER BY views DESC LIMIT 80"),
 query("SELECT l.id,l.name,l.email,l.service,l.budget,l.status,l.created_at,COALESCE(c.stage,'new') AS stage,COALESCE(c.notes,'') AS crm_notes,c.follow_up FROM leads l LEFT JOIN md_crm c ON c.lead_id=l.id ORDER BY l.created_at DESC LIMIT 500"),
 query("SELECT i.*,l.name AS client_name FROM md_invoices i JOIN leads l ON l.id=i.lead_id ORDER BY i.id DESC LIMIT 300"),
 query("SELECT * FROM md_campaign_drafts ORDER BY id DESC LIMIT 200"),
 query("SELECT status,COUNT(*)::int AS count FROM blog_newsletter_requests GROUP BY status"),
 query("SELECT slug,title FROM services WHERE status='published' ORDER BY title"),
 query("SELECT slug,title,category,details->'service_categories' AS categories FROM portfolio_projects WHERE status='published' ORDER BY title"),
 query("SELECT slug,title,service,status FROM blog_posts ORDER BY updated_at DESC LIMIT 300"),
 query("SELECT * FROM md_content_plan ORDER BY due_date NULLS LAST,id DESC LIMIT 300"),
 query("SELECT COUNT(*)::int AS enquiries,COUNT(DISTINCT conversion_visit)::int AS attributed_sessions FROM leads WHERE created_at>NOW()-INTERVAL '30 days'"),
 query("SELECT f.id,f.project_slug,p.portfolio_slug AS portal_slug FROM feedback_submissions f JOIN portal_projects p ON p.id=f.portal_project_id WHERE f.status='approved' AND f.project_slug='luxury-real-estate-video-advertisement' AND f.quote ILIKE '%Grand Haven Suites%'")
 ]);
 return send(res,200,{events,paths,leads,invoices,campaigns,newsletter,services,portfolio,posts,plan,keywords:KEYWORDS.map(k=>({slug:k.slug,title:k.title,category:k.category})),totals:totals[0],reviewIssues,domain:{site:SITE,gscConfigured:!!(process.env.GSC_CLIENT_EMAIL&&process.env.GSC_PRIVATE_KEY&&process.env.GSC_SITE_URL)}});
 }
 const action=b.action;let record;
 if(action==='crm'){const key=id(b.lead_id),stage=clean(b.stage,30),due=date(b.follow_up);if(!key||!['new','contacted','qualified','proposal','won','lost'].includes(stage)||due===false)return err(res,400,'Invalid lead or stage.');[record]=await query("INSERT INTO md_crm(lead_id,stage,notes,follow_up) SELECT id,$2,$3,$4 FROM leads WHERE id=$1 ON CONFLICT(lead_id) DO UPDATE SET stage=EXCLUDED.stage,notes=EXCLUDED.notes,follow_up=EXCLUDED.follow_up,updated_at=NOW() RETURNING lead_id AS id",[key,stage,clean(b.notes),due]);}
 else if(action==='invoice_create'){const key=id(b.lead_id),title=clean(b.title,200),currency=clean(b.currency,3),amount=clean(b.amount,30),due=date(b.due_date);if(!key||!title||!['USD','EUR','GBP','NGN'].includes(currency)||!/^\d{1,8}(\.\d{1,2})?$/.test(amount)||Number(amount)<=0||due===false)return err(res,400,'Enter a valid client, amount, currency and date.');const minor=Math.round(Number(amount)*100);[record]=await query("INSERT INTO md_invoices(lead_id,title,currency,amount_minor,due_date,notes) SELECT id,$2,$3,$4,$5,$6 FROM leads WHERE id=$1 RETURNING id",[key,title,currency,minor,due,clean(b.notes)]);}
 else if(action==='invoice_status'){const key=id(b.id),status=clean(b.status,20);if(!key||!['issued','paid','void'].includes(status))return err(res,400,'Invalid invoice status.');[record]=await query("UPDATE md_invoices SET status=$2,updated_at=NOW() WHERE id=$1 AND ((status='draft' AND $2 IN ('issued','void')) OR (status='issued' AND $2 IN ('paid','void'))) RETURNING id",[key,status]);}
 else if(action==='campaign'){const title=clean(b.title,200),subject=clean(b.subject,250),body=clean(b.body,10000);if(!title||!subject||!body)return err(res,400,'Complete all draft fields.');[record]=await query("INSERT INTO md_campaign_drafts(title,subject,body) VALUES($1,$2,$3) RETURNING id",[title,subject,body]);}
 else if(action==='plan_create'){const kind=clean(b.kind,20),title=clean(b.title,250),due=date(b.due_date);if(!['article','portfolio','video'].includes(kind)||!title||due===false)return err(res,400,'Invalid planning item.');[record]=await query("INSERT INTO md_content_plan(kind,title,service,due_date) VALUES($1,$2,$3,$4) RETURNING id",[kind,title,clean(b.service,180),due]);}
 else if(action==='plan_status'){const key=id(b.id),status=clean(b.status,20);if(!key||!['planned','in_progress','done'].includes(status))return err(res,400,'Invalid planning status.');[record]=await query("UPDATE md_content_plan SET status=$2 WHERE id=$1 RETURNING id",[key,status]);}
 else return err(res,400,'Unknown action.');
 if(!record)return err(res,409,'Record not found or transition not allowed.');await audit(admin.user_id,action,'business_centre',record.id,'Business Centre update');return send(res,200,{ok:true,id:record.id});
 }catch(e){console.error('Business Centre:',e?.code||e?.name);return err(res,503,'Business Centre temporarily unavailable.');}}
