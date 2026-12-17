ALTER TABLE public.tenant_twilio_lines
  ADD COLUMN IF NOT EXISTS past_due_since timestamptz,
  ADD COLUMN IF NOT EXISTS overdue_notice_stage integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_overdue_notice_at timestamptz,
  ADD COLUMN IF NOT EXISTS removed_for_nonpayment_at timestamptz,
  ADD COLUMN IF NOT EXISTS removal_notified_at timestamptz;

UPDATE public.tenant_twilio_lines
   SET past_due_since = COALESCE(renews_at, updated_at)
 WHERE billing_status = 'past_due' AND past_due_since IS NULL AND status <> 'released';

CREATE OR REPLACE FUNCTION public.release_unpaid_twilio_lines()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE r record; released integer := 0;
BEGIN
  FOR r IN SELECT l.account_id, l.phone_number, l.phone_sid FROM public.tenant_twilio_lines l
    WHERE l.billing_status = 'past_due' AND l.status <> 'released' AND l.phone_number IS NOT NULL
      AND l.past_due_since IS NOT NULL AND l.past_due_since <= now() - interval '30 days'
      -- Never remove a number before its owner received the final warning.
      AND l.overdue_notice_stage >= 4 AND l.last_overdue_notice_at IS NOT NULL
      AND l.last_overdue_notice_at <= now() - interval '20 hours'
      AND NOT EXISTS (SELECT 1 FROM public.twilio_verified_inventory i
                       WHERE i.phone_sid = l.phone_sid AND i.lease_until IS NOT NULL AND i.lease_until > now())
    FOR UPDATE OF l SKIP LOCKED
  LOOP
    UPDATE public.tenant_twilio_lines
       SET status = 'released', renews_at = NULL, charged_at = NULL, billing_status = 'current',
           past_due_since = NULL, overdue_notice_stage = 0, last_overdue_notice_at = NULL,
           removed_for_nonpayment_at = now(), removal_notified_at = NULL,
           status_detail = 'This number was removed because its monthly fee was unpaid for 30 days.',
           updated_at = now()
     WHERE account_id = r.account_id;
    DELETE FROM public.sender_assets WHERE account_id = r.account_id AND phone_number = r.phone_number;
    UPDATE public.twilio_verified_inventory
       SET assigned_account_id = NULL, assignment_state = 'available', available = true, lease_until = NULL, last_error = NULL
     WHERE phone_sid = r.phone_sid AND assigned_account_id = r.account_id;
    released := released + 1;
  END LOOP;
  RETURN released;
END $function$;

REVOKE ALL ON FUNCTION public.release_unpaid_twilio_lines() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.release_unpaid_twilio_lines() TO service_role;

CREATE OR REPLACE FUNCTION public.charge_twilio_line_renewals()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE r record; charged integer := 0;
BEGIN
  FOR r IN SELECT account_id, phone_number, monthly_fee_usd, renews_at FROM public.tenant_twilio_lines
    WHERE phone_number IS NOT NULL AND renews_at IS NOT NULL AND renews_at <= now() AND status <> 'released'
    FOR UPDATE SKIP LOCKED
  LOOP
    BEGIN
      PERFORM public.debit_account(r.account_id, r.monthly_fee_usd, NULL, 'Dedicated toll-free number ' || r.phone_number || ' — monthly renewal');
      UPDATE public.tenant_twilio_lines SET charged_at = now(), renews_at = r.renews_at + interval '1 month',
        billing_status = 'current', last_renewal_error = NULL, past_due_since = NULL, overdue_notice_stage = 0,
        last_overdue_notice_at = NULL, updated_at = now() WHERE account_id = r.account_id;
      charged := charged + 1;
    EXCEPTION WHEN OTHERS THEN
      UPDATE public.tenant_twilio_lines SET
        past_due_since = CASE WHEN billing_status = 'past_due' THEN COALESCE(past_due_since, now()) ELSE now() END,
        overdue_notice_stage = CASE WHEN billing_status = 'past_due' THEN overdue_notice_stage ELSE 0 END,
        last_overdue_notice_at = CASE WHEN billing_status = 'past_due' THEN last_overdue_notice_at ELSE NULL END,
        billing_status = 'past_due', last_renewal_error = SQLERRM, updated_at = now()
        WHERE account_id = r.account_id;
    END;
  END LOOP;
  PERFORM public.release_unpaid_twilio_lines();
  RETURN charged;
END $function$;