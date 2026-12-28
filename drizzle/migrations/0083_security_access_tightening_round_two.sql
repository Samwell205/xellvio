-- Reviews are public only for published, public apps
DROP POLICY IF EXISTS "published reviews are public" ON public.app_reviews;
CREATE POLICY "published reviews are public" ON public.app_reviews
  FOR SELECT TO anon, authenticated
  USING (
    status = 'published'
    AND EXISTS (SELECT 1 FROM public.apps a WHERE a.id = app_reviews.app_id AND a.status = 'published' AND a.visibility = 'public')
  );

-- Installs: hide uninstalled rows from non-admin teammates; only published apps can be installed
DROP POLICY IF EXISTS "workspace reads installs" ON public.app_installations;
CREATE POLICY "workspace reads installs" ON public.app_installations
  FOR SELECT TO authenticated
  USING (
    public.has_account_access(workspace_id, 'viewer'::account_member_role)
    AND (status <> 'uninstalled' OR public.has_account_access(workspace_id, 'admin'::account_member_role))
  );

DROP POLICY IF EXISTS "workspace writes installs" ON public.app_installations;
CREATE POLICY "workspace writes installs" ON public.app_installations
  FOR ALL TO authenticated
  USING (public.has_account_access(workspace_id, 'admin'::account_member_role))
  WITH CHECK (
    public.has_account_access(workspace_id, 'admin'::account_member_role)
    AND EXISTS (SELECT 1 FROM public.apps a WHERE a.id = app_installations.app_id AND a.status = 'published')
  );

-- Apps: only admins (or the app's own server code) decide the publication date
CREATE OR REPLACE FUNCTION public.apps_block_self_publish()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL OR public.has_role('admin'::public.app_role) THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' THEN
    IF NEW.status = 'published' OR NEW.visibility = 'public' THEN
      RAISE EXCEPTION 'Only admins can publish apps or make them public';
    END IF;
    IF COALESCE(NEW.is_featured, false) THEN
      RAISE EXCEPTION 'Only admins can feature apps';
    END IF;
    NEW.published_at := NULL;
  ELSE
    IF (NEW.status = 'published' AND OLD.status IS DISTINCT FROM 'published')
       OR (NEW.visibility = 'public' AND OLD.visibility IS DISTINCT FROM 'public') THEN
      RAISE EXCEPTION 'Only admins can publish apps or make them public';
    END IF;
    IF NEW.is_featured IS DISTINCT FROM OLD.is_featured THEN
      RAISE EXCEPTION 'Only admins can feature apps';
    END IF;
    NEW.published_at := OLD.published_at;
  END IF;
  RETURN NEW;
END $function$;

-- Apps: hidden connection settings are not readable through the public data API
REVOKE SELECT ON public.apps FROM anon, authenticated;
GRANT SELECT (id, developer_id, category_id, name, slug, tagline, short_description, long_description, logo_url, banner_url, accent_color, website_url, documentation_url, privacy_url, terms_url, setup_guide, auth_type, pricing_type, status, visibility, version, install_count, rating, is_featured, keywords, review_notes, submitted_at, published_at, created_at, updated_at)
  ON public.apps TO anon, authenticated;

-- Verifier withdrawals are created by the app after its checks, never directly
DROP POLICY IF EXISTS "verifier_wd self insert" ON public.verifier_withdrawals;

-- Business account row: only teammates with a relevant area switched on
DROP POLICY IF EXISTS "Team members can view their account row" ON public.accounts;
CREATE POLICY "Team members can view their account row" ON public.accounts
  FOR SELECT TO authenticated
  USING (
    public.has_account_access(id, 'viewer'::account_member_role)
    AND (
      public.has_account_permission(id, 'settings')
      OR public.has_account_permission(id, 'billing')
      OR public.has_account_permission(id, 'setup_sms')
    )
  );

-- Team list: removed teammates are visible to business admins only
DROP POLICY IF EXISTS "Members and owners can view team" ON public.account_members;
CREATE POLICY "Members and owners can view team" ON public.account_members
  FOR SELECT TO authenticated
  USING (
    public.has_role('admin'::app_role)
    OR (
      public.has_account_access(account_id, 'viewer'::account_member_role)
      AND (status <> 'removed' OR public.has_account_access(account_id, 'admin'::account_member_role))
    )
  );

-- Payments: a new record can never carry an invented paid or created date
DROP POLICY IF EXISTS "tenant creates own payments" ON public.payments;
CREATE POLICY "tenant creates own payments" ON public.payments
  FOR INSERT TO authenticated
  WITH CHECK (
    account_id = auth.uid()
    AND status = 'pending'
    AND paid_at IS NULL
    AND created_at BETWEEN now() - interval '5 minutes' AND now() + interval '5 minutes'
    AND amount >= 0
    AND credits >= 0
    AND (
      EXISTS (
        SELECT 1 FROM public.credit_packs cp
        WHERE cp.id = payments.pack_id AND cp.is_active = true AND cp.currency = payments.currency
          AND cp.price = payments.amount AND cp.credits = payments.credits
      )
      OR (pack_id IS NULL AND currency = 'USD' AND amount = credits AND amount >= 1 AND amount <= 10000)
    )
  );

-- Support ticket sweep: authenticate with the private scheduler secret
SELECT cron.alter_job(
  jobid,
  command := replace(
    command,
    $a$'Content-Type', 'application/json',$a$,
    $b$'Content-Type', 'application/json', 'x-cron-secret', (SELECT value FROM public.internal_job_secrets WHERE name = 'cron'),$b$
  )
) FROM cron.job
WHERE jobname = 'support-tickets-sweep' AND command NOT LIKE '%x-cron-secret%';