CREATE OR REPLACE FUNCTION public.has_account_access(_account_id uuid, _min_role account_member_role DEFAULT 'viewer'::account_member_role)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT
    CASE
      WHEN auth.uid() IS NULL THEN false
      WHEN _account_id = auth.uid() THEN true
      WHEN EXISTS (
        SELECT 1 FROM public.accounts a
        WHERE a.id = _account_id
          AND (a.suspended_at IS NOT NULL OR a.onboarding_status::text = 'suspended')
      ) THEN false
      WHEN EXISTS (
        SELECT 1 FROM public.account_members m
        WHERE m.account_id = _account_id
          AND m.user_id = auth.uid()
          AND m.status = 'active'
          AND (
            _min_role = 'viewer'
            OR (_min_role = 'editor' AND m.role IN ('editor','admin'))
            OR (_min_role = 'admin'  AND m.role = 'admin')
          )
      ) THEN true
      ELSE false
    END
$function$;

CREATE OR REPLACE FUNCTION public.own_account_not_suspended()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT NOT EXISTS (
    SELECT 1 FROM public.accounts a
    WHERE a.id = auth.uid()
      AND (a.suspended_at IS NOT NULL OR a.onboarding_status::text = 'suspended')
  )
$function$;

REVOKE EXECUTE ON FUNCTION public.own_account_not_suspended() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.own_account_not_suspended() TO authenticated, service_role;

DROP POLICY "Account owners manage profiles" ON public.profiles;

CREATE POLICY "Account owners view profiles" ON public.profiles
  FOR SELECT TO authenticated
  USING (account_id = (select auth.uid()));

CREATE POLICY "Account owners add profiles" ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (account_id = (select auth.uid()) AND (select public.own_account_not_suspended()));

CREATE POLICY "Account owners edit profiles" ON public.profiles
  FOR UPDATE TO authenticated
  USING (account_id = (select auth.uid()) AND (select public.own_account_not_suspended()))
  WITH CHECK (account_id = (select auth.uid()) AND (select public.own_account_not_suspended()));

CREATE POLICY "Account owners delete profiles" ON public.profiles
  FOR DELETE TO authenticated
  USING (account_id = (select auth.uid()) AND (select public.own_account_not_suspended()));