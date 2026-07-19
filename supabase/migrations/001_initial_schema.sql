-- Acquire Platform: Initial Schema
-- Multi-tenant CRM foundation with organizations, users, and leads.

-- ── Extensions ──────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── organizations ───────────────────────────────────────────────────────
CREATE TABLE organizations (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name       text NOT NULL,
  slug       text UNIQUE NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ── users ───────────────────────────────────────────────────────────────
CREATE TABLE users (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  email           text UNIQUE NOT NULL,
  role            text NOT NULL DEFAULT 'member',
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_users_organization_id ON users(organization_id);

-- ── leads ───────────────────────────────────────────────────────────────
CREATE TABLE leads (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

  -- Phase 1: Core identity & discovery
  business_name        text NOT NULL,
  industry             text,
  phone                text,
  email                text,
  address              text,
  city                 text,
  state                text,
  zip                  text,
  country              text,
  website              text,
  google_business_url  text,
  yelp_url             text,
  facebook_url         text,
  bbb_url              text,
  owner_name           text,
  social_profiles      jsonb,
  hours                jsonb,
  reviews_rating       numeric(3,2) CHECK (reviews_rating >= 0 AND reviews_rating <= 5),
  reviews_count        integer,
  photos               jsonb,
  business_description text,
  estimated_company_size text,
  estimated_revenue    text,
  years_in_business    integer,

  -- Phase 2: Opportunity analysis
  website_exists            boolean,
  website_age_days          integer,
  website_speed_score       integer CHECK (website_speed_score >= 0 AND website_speed_score <= 100),
  accessibility_score       integer CHECK (accessibility_score >= 0 AND accessibility_score <= 100),
  seo_score                 integer CHECK (seo_score >= 0 AND seo_score <= 100),
  security_score            integer CHECK (security_score >= 0 AND security_score <= 100),
  mobile_responsive         boolean,
  broken_links_count        integer,
  has_schema_markup         boolean,
  has_analytics             boolean,
  google_business_optimized boolean,
  social_activity_score     integer CHECK (social_activity_score >= 0 AND social_activity_score <= 100),
  review_quality_score      integer CHECK (review_quality_score >= 0 AND review_quality_score <= 100),

  -- Computed scores
  opportunity_score       integer CHECK (opportunity_score >= 0 AND opportunity_score <= 100),
  estimated_lost_revenue  numeric,
  growth_score            integer CHECK (growth_score >= 0 AND growth_score <= 100),
  buying_intent_score     integer CHECK (buying_intent_score >= 0 AND buying_intent_score <= 100),
  overall_priority_score  integer CHECK (overall_priority_score >= 0 AND overall_priority_score <= 100),

  -- Pipeline metadata
  status     text NOT NULL DEFAULT 'discovered',
  source     text,
  notes      text,
  tags       jsonb,

  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ── Indexes ─────────────────────────────────────────────────────────────
CREATE INDEX idx_leads_organization_id     ON leads(organization_id);
CREATE INDEX idx_leads_industry            ON leads(industry);
CREATE INDEX idx_leads_city                ON leads(city);
CREATE INDEX idx_leads_state               ON leads(state);
CREATE INDEX idx_leads_status              ON leads(status);
CREATE INDEX idx_leads_opportunity_score   ON leads(opportunity_score);
CREATE INDEX idx_leads_overall_priority_score ON leads(overall_priority_score);
CREATE INDEX idx_leads_created_at          ON leads(created_at);
CREATE INDEX idx_leads_website             ON leads(website);

-- ── Updated_at triggers ─────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_organizations_updated_at
  BEFORE UPDATE ON organizations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER set_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER set_leads_updated_at
  BEFORE UPDATE ON leads
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ── Row Level Security ──────────────────────────────────────────────────
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;

-- Organizations: users can only see their own organization
CREATE POLICY "Users see own organization"
  ON organizations
  FOR SELECT
  USING (
    id IN (
      SELECT organization_id FROM users
      WHERE users.id = auth.uid()
    )
  );

-- Users: can see members of their own organization
CREATE POLICY "Users see org members"
  ON users
  FOR SELECT
  USING (
    organization_id IN (
      SELECT organization_id FROM users
      WHERE users.id = auth.uid()
    )
  );

-- Leads: full CRUD scoped to the user's own organization
CREATE POLICY "Users select own org leads"
  ON leads
  FOR SELECT
  USING (
    organization_id IN (
      SELECT organization_id FROM users
      WHERE users.id = auth.uid()
    )
  );

CREATE POLICY "Users insert own org leads"
  ON leads
  FOR INSERT
  WITH CHECK (
    organization_id IN (
      SELECT organization_id FROM users
      WHERE users.id = auth.uid()
    )
  );

CREATE POLICY "Users update own org leads"
  ON leads
  FOR UPDATE
  USING (
    organization_id IN (
      SELECT organization_id FROM users
      WHERE users.id = auth.uid()
    )
  )
  WITH CHECK (
    organization_id IN (
      SELECT organization_id FROM users
      WHERE users.id = auth.uid()
    )
  );

CREATE POLICY "Users delete own org leads"
  ON leads
  FOR DELETE
  USING (
    organization_id IN (
      SELECT organization_id FROM users
      WHERE users.id = auth.uid()
    )
  );
