import { BLOG_STARTERS } from './blog-starters.js';
import { SERVICE_CATALOGUE, SERVICE_PORTFOLIO_CATEGORIES } from './service-catalogue.js';
import { neon } from "@neondatabase/serverless";
import { DEFAULT_SETTINGS, DEFAULT_PAGES, DEFAULT_SERVICES, DEFAULT_PORTFOLIO, DEFAULT_FAQS } from "./defaults.js";

let sqlClient;
let schemaPromise;

export function db() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not configured in Vercel.");
  if (!sqlClient) sqlClient = neon(process.env.DATABASE_URL);
  return sqlClient;
}

export async function query(statement, params = []) {
  return db().query(statement, params);
}

const schema = [
`CREATE TABLE IF NOT EXISTS admin_users (
  id BIGSERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)`,
`CREATE TABLE IF NOT EXISTS admin_sessions (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)`,
`CREATE INDEX IF NOT EXISTS admin_sessions_expiry_idx ON admin_sessions(expires_at)`,
`CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)`,
`CREATE TABLE IF NOT EXISTS site_pages (
  slug TEXT PRIMARY KEY,
  draft JSONB NOT NULL DEFAULT '{}'::jsonb,
  published JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'published',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  published_at TIMESTAMPTZ
)`,
`CREATE TABLE IF NOT EXISTS portfolio_projects (
  id BIGSERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  category TEXT DEFAULT '',
  excerpt TEXT DEFAULT '',
  description TEXT DEFAULT '',
  cover_image TEXT DEFAULT '',
  gallery JSONB NOT NULL DEFAULT '[]'::jsonb,
  project_url TEXT DEFAULT '',
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  published_at TIMESTAMPTZ
)`,
`ALTER TABLE portfolio_projects ADD COLUMN IF NOT EXISTS details JSONB NOT NULL DEFAULT '{}'::jsonb`, 
`CREATE TABLE IF NOT EXISTS portfolio_engagement (
 event_id UUID PRIMARY KEY, project_id BIGINT NOT NULL REFERENCES portfolio_projects(id) ON DELETE CASCADE,
 visitor_id UUID NOT NULL, event_type TEXT NOT NULL CHECK(event_type IN ('impression','click','view','video_play','video_complete','contact','engagement')),
 seconds INTEGER NOT NULL DEFAULT 0 CHECK(seconds BETWEEN 0 AND 1800),
 source TEXT NOT NULL DEFAULT '', country TEXT NOT NULL DEFAULT '', device TEXT NOT NULL DEFAULT '',
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)`,
`CREATE INDEX IF NOT EXISTS portfolio_engagement_date_idx ON portfolio_engagement(created_at,project_id)`,
`CREATE INDEX IF NOT EXISTS portfolio_engagement_visitor_idx ON portfolio_engagement(visitor_id,created_at)`,
`CREATE TABLE IF NOT EXISTS services (
  id BIGSERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  summary TEXT DEFAULT '',
  description TEXT DEFAULT '',
  tag TEXT DEFAULT '',
  icon TEXT DEFAULT 'website',
  deliverables JSONB NOT NULL DEFAULT '[]'::jsonb,
  sort_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)`,
`CREATE TABLE IF NOT EXISTS testimonials (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT DEFAULT '',
  company TEXT DEFAULT '',
  quote TEXT NOT NULL,
  avatar_url TEXT DEFAULT '',
  rating INTEGER NOT NULL DEFAULT 5,
  sort_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)`,
 `ALTER TABLE testimonials ADD COLUMN IF NOT EXISTS service_slug TEXT NOT NULL DEFAULT ''`,
`ALTER TABLE testimonials ADD COLUMN IF NOT EXISTS project_slug TEXT NOT NULL DEFAULT ''`,
`ALTER TABLE testimonials ADD COLUMN IF NOT EXISTS featured BOOLEAN NOT NULL DEFAULT FALSE`,
`CREATE TABLE IF NOT EXISTS feedback_invites (id BIGSERIAL PRIMARY KEY,token_hash TEXT UNIQUE NOT NULL,label TEXT NOT NULL DEFAULT '',service_slug TEXT NOT NULL DEFAULT '',project_slug TEXT NOT NULL DEFAULT '',created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),expires_at TIMESTAMPTZ NOT NULL DEFAULT NOW()+INTERVAL '30 days',used_at TIMESTAMPTZ,revoked_at TIMESTAMPTZ)`,
`CREATE TABLE IF NOT EXISTS feedback_submissions (id BIGSERIAL PRIMARY KEY,invite_id BIGINT REFERENCES feedback_invites(id) ON DELETE SET NULL,testimonial_id BIGINT UNIQUE REFERENCES testimonials(id) ON DELETE SET NULL,name TEXT NOT NULL,email TEXT NOT NULL,company TEXT NOT NULL DEFAULT '',role TEXT NOT NULL DEFAULT '',service_slug TEXT NOT NULL DEFAULT '',project_slug TEXT NOT NULL DEFAULT '',quote TEXT NOT NULL,rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),consent BOOLEAN NOT NULL DEFAULT FALSE,status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected','archived')),created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`,
`CREATE INDEX IF NOT EXISTS feedback_inbox_idx ON feedback_submissions(status,created_at DESC)`,
`CREATE INDEX IF NOT EXISTS feedback_email_idx ON feedback_submissions(email,created_at DESC)`,
`CREATE TABLE IF NOT EXISTS faqs (
  id BIGSERIAL PRIMARY KEY,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)`,
`CREATE TABLE IF NOT EXISTS media_assets (
  id BIGSERIAL PRIMARY KEY,
  url TEXT NOT NULL UNIQUE,
  pathname TEXT DEFAULT '',
  filename TEXT DEFAULT '',
  content_type TEXT DEFAULT '',
  size_bytes BIGINT NOT NULL DEFAULT 0,
  alt_text TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)`,
`CREATE TABLE IF NOT EXISTS leads (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  service TEXT DEFAULT '',
  budget TEXT DEFAULT '',
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new',
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)`,
 `CREATE TABLE IF NOT EXISTS portal_clients (
 id BIGSERIAL PRIMARY KEY,lead_id BIGINT REFERENCES leads(id) ON DELETE SET NULL,email TEXT NOT NULL UNIQUE,name TEXT NOT NULL,password_hash TEXT, status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','active','suspended','permanent')),suspended_until TIMESTAMPTZ,force_password BOOLEAN NOT NULL DEFAULT FALSE,session_version INTEGER NOT NULL DEFAULT 0,created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)`,
`CREATE TABLE IF NOT EXISTS portal_tokens (token_hash TEXT PRIMARY KEY,client_id BIGINT NOT NULL REFERENCES portal_clients(id) ON DELETE CASCADE,purpose TEXT NOT NULL CHECK(purpose IN ('activate','reset')),expires_at TIMESTAMPTZ NOT NULL)`,
`CREATE TABLE IF NOT EXISTS portal_sessions (token_hash TEXT PRIMARY KEY,client_id BIGINT NOT NULL REFERENCES portal_clients(id) ON DELETE CASCADE,version INTEGER NOT NULL,expires_at TIMESTAMPTZ NOT NULL)`,
`CREATE TABLE IF NOT EXISTS portal_projects (id BIGSERIAL PRIMARY KEY,client_id BIGINT NOT NULL REFERENCES portal_clients(id) ON DELETE CASCADE,lead_id BIGINT UNIQUE REFERENCES leads(id) ON DELETE SET NULL,title TEXT NOT NULL,service TEXT NOT NULL DEFAULT '',service_slug TEXT NOT NULL DEFAULT '',portfolio_slug TEXT NOT NULL DEFAULT '',description TEXT NOT NULL DEFAULT '',status TEXT NOT NULL DEFAULT 'planning' CHECK(status IN ('planning','in_progress','revision','delivered','completed','on_hold')),progress INTEGER NOT NULL DEFAULT 0 CHECK(progress BETWEEN 0 AND 100),due_date DATE,milestones TEXT NOT NULL DEFAULT '',delivery_url TEXT NOT NULL DEFAULT '',delivered_at TIMESTAMPTZ,confirmed_at TIMESTAMPTZ,created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`,
`CREATE TABLE IF NOT EXISTS portal_messages (id BIGSERIAL PRIMARY KEY,project_id BIGINT NOT NULL REFERENCES portal_projects(id) ON DELETE CASCADE,sender TEXT NOT NULL CHECK(sender IN ('admin','client')),body TEXT NOT NULL,created_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`,
`CREATE TABLE IF NOT EXISTS portal_login_limits (bucket TEXT PRIMARY KEY,attempts INTEGER NOT NULL DEFAULT 0,expires_at TIMESTAMPTZ NOT NULL)`,
`ALTER TABLE feedback_submissions ADD COLUMN IF NOT EXISTS portal_project_id BIGINT REFERENCES portal_projects(id) ON DELETE CASCADE`,
`CREATE UNIQUE INDEX IF NOT EXISTS portal_review_once ON feedback_submissions(portal_project_id) WHERE portal_project_id IS NOT NULL`,
`CREATE INDEX IF NOT EXISTS portal_projects_client_idx ON portal_projects(client_id)`,
`CREATE INDEX IF NOT EXISTS portal_messages_project_idx ON portal_messages(project_id,id)`,
 `ALTER TABLE portal_projects ADD COLUMN IF NOT EXISTS milestone_plan JSONB NOT NULL DEFAULT '[]'::jsonb`,
`ALTER TABLE leads ADD COLUMN IF NOT EXISTS conversion_visit UUID`,
`CREATE TABLE IF NOT EXISTS md_conversion_events (event_id UUID PRIMARY KEY,visit_id UUID NOT NULL,event_type TEXT NOT NULL CHECK(event_type IN ('page_view','service_click','portfolio_click','enquiry_click','form_start')),path TEXT NOT NULL,source TEXT NOT NULL DEFAULT 'direct',created_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`,
`CREATE INDEX IF NOT EXISTS md_conversion_time ON md_conversion_events(created_at,visit_id)`,
`CREATE TABLE IF NOT EXISTS md_crm (lead_id BIGINT PRIMARY KEY REFERENCES leads(id) ON DELETE CASCADE,stage TEXT NOT NULL DEFAULT 'new' CHECK(stage IN ('new','contacted','qualified','proposal','won','lost')),notes TEXT NOT NULL DEFAULT '',follow_up DATE,updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`,
`CREATE TABLE IF NOT EXISTS md_invoices (id BIGSERIAL PRIMARY KEY,lead_id BIGINT REFERENCES leads(id) ON DELETE SET NULL,client_name TEXT NOT NULL,title TEXT NOT NULL,currency TEXT NOT NULL CHECK(currency IN ('USD','EUR','GBP','NGN')),amount_minor BIGINT NOT NULL CHECK(amount_minor>0),status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','issued','paid','void')),due_date DATE,notes TEXT NOT NULL DEFAULT '',created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`,
`CREATE TABLE IF NOT EXISTS md_campaign_drafts (id BIGSERIAL PRIMARY KEY,title TEXT NOT NULL,subject TEXT NOT NULL,body TEXT NOT NULL,audience TEXT NOT NULL DEFAULT 'consented newsletter subscribers',created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`,
`CREATE TABLE IF NOT EXISTS md_content_plan (id BIGSERIAL PRIMARY KEY,kind TEXT NOT NULL CHECK(kind IN ('article','portfolio','video')),title TEXT NOT NULL,service TEXT NOT NULL DEFAULT '',due_date DATE,status TEXT NOT NULL DEFAULT 'planned' CHECK(status IN ('planned','in_progress','done')),created_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`,
`CREATE UNIQUE INDEX IF NOT EXISTS md_content_plan_unique ON md_content_plan(kind,title)`,
`INSERT INTO md_content_plan(kind,title,service) VALUES ('portfolio','Prepare portfolio project: Business service website','websites'),('portfolio','Prepare portfolio project: Wix website redesign','websites'),('portfolio','Prepare portfolio project: WordPress business website','websites'),('portfolio','Prepare portfolio project: Responsive landing page','websites'),('portfolio','Prepare portfolio project: Booking website UX','websites'),('portfolio','Prepare portfolio project: Webflow marketing website','websites'),('portfolio','Prepare portfolio project: Website conversion redesign','websites'),('portfolio','Prepare portfolio project: Klaviyo welcome flow','email'),('portfolio','Prepare portfolio project: Klaviyo abandoned checkout flow','email'),('portfolio','Prepare portfolio project: Klaviyo post-purchase sequence','email'),('portfolio','Prepare portfolio project: Newsletter campaign design','email'),('portfolio','Prepare portfolio project: Klaviyo signup and segmentation','email'),('portfolio','Prepare portfolio project: Beauty product video','video'),('portfolio','Prepare portfolio project: App product explainer','video'),('portfolio','Prepare portfolio project: Short-form ad creative','video'),('portfolio','Prepare portfolio project: Lifestyle UGC concept','video'),('portfolio','Prepare portfolio project: Shopify storefront setup','ecommerce'),('portfolio','Prepare portfolio project: Product detail page optimization','ecommerce'),('portfolio','Prepare portfolio project: Etsy shop and listing optimization','ecommerce'),('portfolio','Prepare portfolio project: Ecommerce conversion walkthrough','ecommerce'),('portfolio','Prepare portfolio project: Brand visual identity','branding'),('portfolio','Prepare portfolio project: Product packaging design','branding'),('portfolio','Prepare portfolio project: Social creative system','branding'),('portfolio','Prepare portfolio project: Technical SEO audit','seo-growth'),('portfolio','Prepare portfolio project: Keyword and content strategy','seo-growth'),('portfolio','Prepare portfolio project: Ad campaign measurement setup','ads'),('article','How to audit a Klaviyo welcome flow','email'),('article','How to plan a post-purchase email sequence','email'),('article','Email signup forms: what to test before launch','email'),('article','Website redesign checklist for small businesses','websites'),('article','How to plan a responsive booking website','websites'),('article','What to include on a high-intent landing page','websites'),('article','Shopify product page checklist','ecommerce'),('article','Etsy listing optimization checklist','ecommerce'),('article','How to brief a short-form product advertisement','video'),('article','How to evaluate UGC creative before launch','video'),('article','How to prioritize a technical SEO audit','seo-growth'),('article','Preparing a brand identity brief','branding') ON CONFLICT(kind,title) DO NOTHING`,
`CREATE TABLE IF NOT EXISTS ai_chat_usage (
  day DATE NOT NULL DEFAULT CURRENT_DATE,
  visitor_hash TEXT NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY(day,visitor_hash)
)`,
 `CREATE TABLE IF NOT EXISTS blog_posts (
 id BIGSERIAL PRIMARY KEY,slug TEXT NOT NULL UNIQUE,title TEXT NOT NULL,description TEXT NOT NULL DEFAULT '',category TEXT NOT NULL DEFAULT '',service TEXT NOT NULL DEFAULT '',body TEXT NOT NULL DEFAULT '',source TEXT NOT NULL DEFAULT '',status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published','archived')),created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),published_at TIMESTAMPTZ
)`,
 `ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS cover_image TEXT NOT NULL DEFAULT ''`,
`ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS cover_alt TEXT NOT NULL DEFAULT ''`,
`ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS author TEXT NOT NULL DEFAULT 'Mubest Digital'`,
`ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS youtube_url TEXT NOT NULL DEFAULT ''`,
`ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS portfolio_slug TEXT NOT NULL DEFAULT ''`,
`ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS featured BOOLEAN NOT NULL DEFAULT FALSE`,
`CREATE TABLE IF NOT EXISTS blog_engagement (post_id BIGINT NOT NULL REFERENCES blog_posts(id) ON DELETE CASCADE,visitor_id UUID NOT NULL,visit_id UUID NOT NULL,event_type TEXT NOT NULL CHECK(event_type IN ('view','service_click','portfolio_click','contact_click','read_75')),created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),PRIMARY KEY(post_id,visit_id,event_type))`,
`CREATE INDEX IF NOT EXISTS blog_engagement_date_idx ON blog_engagement(created_at,post_id)`,
`CREATE TABLE IF NOT EXISTS blog_newsletter_requests(email TEXT PRIMARY KEY,created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),consent_version TEXT NOT NULL DEFAULT 'v1',status TEXT NOT NULL DEFAULT 'pending')`,
`CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT REFERENCES admin_users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT DEFAULT '',
  summary TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)`,
`CREATE TABLE IF NOT EXISTS content_revisions (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT REFERENCES admin_users(id) ON DELETE SET NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  snapshot JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)`
];

async function seed() {
  const sql = db();
  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    await sql.query(
      "INSERT INTO site_settings (key, value) VALUES ($1, $2::jsonb) ON CONFLICT (key) DO NOTHING",
      [key, JSON.stringify(value)]
    );
  }
  for (const [slug, content] of Object.entries(DEFAULT_PAGES)) {
    await sql.query(
      "INSERT INTO site_pages (slug, draft, published, status, published_at) VALUES ($1, $2::jsonb, $2::jsonb, 'published', NOW()) ON CONFLICT (slug) DO NOTHING",
      [slug, JSON.stringify(content)]
    );
  }
  for (const item of DEFAULT_SERVICES) {
    await sql.query(
      `INSERT INTO services (slug,title,summary,description,tag,icon,deliverables,sort_order,status)
       VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9) ON CONFLICT (slug) DO NOTHING`,
      [item.slug,item.title,item.summary,item.description,item.tag,item.icon,JSON.stringify(item.deliverables),item.sort_order,item.status]
    );
  }

  // Refresh the original hero copy once; never overwrite a customized hero or an unrelated draft.
  await sql.query(`
    WITH migration AS (
      INSERT INTO site_settings(key,value) VALUES ('home_positioning_v2_applied','true'::jsonb)
      ON CONFLICT(key) DO NOTHING RETURNING key
    )
    UPDATE site_pages SET
      published=published || jsonb_build_object('hero_title',$3::text,'hero_description',$4::text),
      draft=CASE WHEN draft->>'hero_title'=$1 AND draft->>'hero_description'=$2
        THEN draft || jsonb_build_object('hero_title',$3::text,'hero_description',$4::text) ELSE draft END
    WHERE slug='home' AND published->>'hero_title'=$1 AND published->>'hero_description'=$2
      AND EXISTS(SELECT 1 FROM migration)
  `,["Digital work that moves your business forward.","From websites and ecommerce experiences to email marketing and creative content, I help businesses turn good ideas into digital work that works.","Better websites. Smarter marketing. Stronger brands.","I help businesses build professional websites, strengthen customer relationships through email marketing and stand out with compelling digital content."]);
  // Atomic, one-time additive catalogue migration. Preserve existing copy, status and custom services.
  await sql.query(`
    WITH migration AS (
      INSERT INTO site_settings(key,value) VALUES ('service_catalogue_v2_applied','true'::jsonb)
      ON CONFLICT(key) DO NOTHING RETURNING key
    ), incoming AS (
      SELECT * FROM jsonb_to_recordset($1::jsonb) AS r(slug text,title text,summary text,description text,tag text,icon text,deliverables jsonb,sort_order integer,status text)
    ), merged AS (
      INSERT INTO services(slug,title,summary,description,tag,icon,deliverables,sort_order,status)
      SELECT i.slug,i.title,i.summary,i.description,i.tag,i.icon,i.deliverables,i.sort_order,i.status FROM incoming i CROSS JOIN migration
      ON CONFLICT(slug) DO UPDATE SET deliverables=(
        SELECT COALESCE(jsonb_agg(val ORDER BY first_ord),'[]'::jsonb) FROM (
          SELECT val,MIN(ord) AS first_ord FROM jsonb_array_elements(COALESCE(services.deliverables,'[]'::jsonb)||EXCLUDED.deliverables) WITH ORDINALITY AS x(val,ord) GROUP BY val
        ) unique_items
      ),updated_at=NOW() RETURNING id
    )
    UPDATE site_settings s SET value=(
      SELECT COALESCE(jsonb_agg(val ORDER BY first_ord),'[]'::jsonb) FROM (
        SELECT val,MIN(ord) AS first_ord FROM jsonb_array_elements(COALESCE(s.value,'[]'::jsonb)||$2::jsonb) WITH ORDINALITY AS x(val,ord) GROUP BY val
      ) unique_items
    ),updated_at=NOW() WHERE s.key='portfolio_service_categories' AND EXISTS(SELECT 1 FROM migration)
  `, [JSON.stringify(SERVICE_CATALOGUE),JSON.stringify(SERVICE_PORTFOLIO_CATEGORIES)]);
  await sql.query(`WITH migration AS (INSERT INTO site_settings(key,value) VALUES ('blog_starters_v1_applied','true'::jsonb) ON CONFLICT(key) DO NOTHING RETURNING key)
 INSERT INTO blog_posts(slug,title,description,category,service,body,source,status)
 SELECT x.slug,x.title,x.description,x.category,x.service,x.body,x.source,'draft' FROM jsonb_to_recordset($1::jsonb) AS x(slug text,title text,description text,category text,service text,body text,source text) CROSS JOIN migration ON CONFLICT(slug) DO NOTHING`,[JSON.stringify(BLOG_STARTERS)]);
  await sql.query(`WITH migration AS (INSERT INTO site_settings(key,value) VALUES ('blog_launch_v2_applied','true'::jsonb) ON CONFLICT(key) DO NOTHING RETURNING key)
 UPDATE blog_posts p SET status='published',published_at=COALESCE(p.published_at,NOW()),updated_at=NOW(),cover_image=CASE WHEN p.cover_image='' THEN '/assets/blog/'||p.slug||'.svg' ELSE p.cover_image END,cover_alt=CASE WHEN p.cover_alt='' THEN 'Illustrated guide: '||p.title ELSE p.cover_alt END,featured=CASE WHEN p.slug='klaviyo-abandoned-checkout-flow-guide' THEN TRUE ELSE p.featured END,source=CASE WHEN p.slug='shopify-store-conversion-checklist' AND p.source='' THEN 'https://help.shopify.com/en/manual/reports-and-analytics/shopify-reports/report-types/default-reports/behaviour-reports' ELSE p.source END WHERE p.slug=ANY($1::text[]) AND p.status IN ('draft','published') AND EXISTS(SELECT 1 FROM migration)`,[BLOG_STARTERS.map(p=>p.slug)]);
  for (const item of DEFAULT_PORTFOLIO) {
    await sql.query(
      `INSERT INTO portfolio_projects (slug,title,category,excerpt,description,cover_image,gallery,project_url,featured,sort_order,status,published_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9,$10,$11,NOW()) ON CONFLICT (slug) DO NOTHING`,
      [item.slug,item.title,item.category,item.excerpt,item.description,item.cover_image,JSON.stringify(item.gallery),item.project_url,item.featured,item.sort_order,item.status]
    );
  }
  for (const item of DEFAULT_FAQS) {
    await sql.query(
      `INSERT INTO faqs (question,answer,sort_order,status)
       SELECT $1,$2,$3,$4 WHERE NOT EXISTS (SELECT 1 FROM faqs WHERE question=$1)`,
      [item.question,item.answer,item.sort_order,item.status]
    );
  }
}

export async function ensureSchema() {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      for (const statement of schema) {
        // Concurrent cold starts can try to create the same PostgreSQL type at once.
        // IF NOT EXISTS is not fully concurrency-safe at pg_type catalog level.
        for (let attempt = 0; ; attempt++) {
          try { await query(statement); break; }
          catch (error) {
            const concurrentCreate = error?.code === "23505" &&
              String(error?.message || "").includes("pg_type_typname_nsp_index");
            if (!concurrentCreate || attempt >= 4) throw error;
            await new Promise(resolve => setTimeout(resolve, 80 * (attempt + 1)));
          }
        }
      }
      await seed();
    })().catch((error) => {
      schemaPromise = null;
      throw error;
    });
  }
  await schemaPromise;
}

export async function audit(userId, action, entityType, entityId = "", summary = "") {
  await query(
    "INSERT INTO audit_logs (user_id,action,entity_type,entity_id,summary) VALUES ($1,$2,$3,$4,$5)",
    [userId || null, action, entityType, String(entityId || ""), summary]
  );
}

export async function revision(userId, entityType, entityId, snapshot) {
  if (!snapshot) return;
  await query(
    "INSERT INTO content_revisions (user_id,entity_type,entity_id,snapshot) VALUES ($1,$2,$3,$4::jsonb)",
    [userId || null, entityType, String(entityId), JSON.stringify(snapshot)]
  );
}
