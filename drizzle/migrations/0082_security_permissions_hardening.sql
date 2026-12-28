CREATE OR REPLACE FUNCTION public.has_account_permission(_account_id uuid, _key text)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT CASE
    WHEN auth.uid() IS NULL THEN false
    WHEN _account_id = auth.uid() THEN true
    ELSE EXISTS (
      SELECT 1 FROM public.account_members m
      WHERE m.account_id = _account_id
        AND m.user_id = auth.uid()
        AND m.status = 'active'
        AND (m.role = 'admin' OR (m.permissions ->> _key) = 'true')
    )
  END
$$;
REVOKE ALL ON FUNCTION public.has_account_permission(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_account_permission(uuid, text) TO authenticated, service_role;

DROP POLICY IF EXISTS "Team members can view campaigns" ON public.campaigns;
CREATE POLICY "Team members can view campaigns" ON public.campaigns
  FOR SELECT TO authenticated
  USING (public.has_account_access(account_id, 'viewer'::account_member_role) AND public.has_account_permission(account_id, 'campaigns'));

DROP POLICY IF EXISTS "Team editors can write campaigns" ON public.campaigns;
CREATE POLICY "Team editors can write campaigns" ON public.campaigns
  FOR ALL TO authenticated
  USING (public.has_account_access(account_id, 'editor'::account_member_role) AND public.has_account_permission(account_id, 'campaigns'))
  WITH CHECK (public.has_account_access(account_id, 'editor'::account_member_role) AND public.has_account_permission(account_id, 'campaigns'));

DROP POLICY IF EXISTS "Sellers create own withdrawal requests" ON public.withdrawal_requests;

REVOKE ALL ON FUNCTION public.delete_contact_list(uuid, uuid, boolean) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.apply_message_status_batch(jsonb) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.reverse_refunded_payment(_payment_id uuid, _note text)
RETURNS numeric
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  p record;
  bal numeric;
  take numeric := 0;
BEGIN
  SELECT id, account_id, status, credits INTO p FROM public.payments WHERE id = _payment_id FOR UPDATE;
  IF NOT FOUND OR p.status = 'refunded' THEN RETURN 0; END IF;
  IF p.status = 'paid' AND COALESCE(p.credits, 0) > 0 THEN
    SELECT credit_balance INTO bal FROM public.accounts WHERE id = p.account_id FOR UPDATE;
    take := LEAST(p.credits, GREATEST(COALESCE(bal, 0), 0));
    IF take > 0 THEN
      PERFORM public.debit_account(p.account_id, take, NULL, 'Payment returned by the payment provider — credits removed');
    END IF;
    IF take < p.credits THEN
      _note := _note || format(' — %s of %s credits were already spent and not recovered', p.credits - take, p.credits);
    END IF;
  END IF;
  UPDATE public.payments SET status = 'refunded', admin_note = _note WHERE id = p.id;
  RETURN take;
END $$;
REVOKE ALL ON FUNCTION public.reverse_refunded_payment(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reverse_refunded_payment(uuid, text) TO service_role;