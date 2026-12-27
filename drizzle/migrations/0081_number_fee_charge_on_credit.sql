CREATE OR REPLACE FUNCTION public.charge_twilio_line_after_credit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE r record;
BEGIN
  SELECT phone_number, monthly_fee_usd, renews_at INTO r
    FROM public.tenant_twilio_lines
   WHERE account_id = NEW.account_id AND billing_status = 'past_due'
     AND phone_number IS NOT NULL AND renews_at IS NOT NULL AND renews_at <= now()
     AND status <> 'released'
   FOR UPDATE SKIP LOCKED;
  IF NOT FOUND THEN RETURN NEW; END IF;
  -- Never let the fee stop the credit itself: on any failure the hourly renewal retries.
  BEGIN
    PERFORM public.debit_account(NEW.account_id, r.monthly_fee_usd, NULL,
      'Dedicated toll-free number ' || r.phone_number || ' — monthly renewal');
    UPDATE public.tenant_twilio_lines SET charged_at = now(), renews_at = r.renews_at + interval '1 month',
      billing_status = 'current', last_renewal_error = NULL, past_due_since = NULL, overdue_notice_stage = 0,
      last_overdue_notice_at = NULL, updated_at = now() WHERE account_id = NEW.account_id;
  EXCEPTION WHEN OTHERS THEN
    NULL;
  END;
  RETURN NEW;
END $function$;

REVOKE ALL ON FUNCTION public.charge_twilio_line_after_credit() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS credit_pays_overdue_number_fee ON public.credit_transactions;
CREATE TRIGGER credit_pays_overdue_number_fee
  AFTER INSERT ON public.credit_transactions
  FOR EACH ROW WHEN (NEW.type IN ('topup', 'refund'))
  EXECUTE FUNCTION public.charge_twilio_line_after_credit();

SELECT cron.alter_job(
  jobid,
  command := replace(command, $a$body := '{}'::jsonb$a$, $b$body := '{}'::jsonb, timeout_milliseconds := 120000$b$)
) FROM cron.job
WHERE jobname = 'lifecycle-checks-hourly' AND command NOT LIKE '%timeout_milliseconds%';

SELECT cron.schedule(
  'number-fee-notices',
  '34 * * * *',
  $cron$SELECT net.http_post(
    url := 'https://xellvio.com/api/public/number-fee-notices',
    headers := jsonb_build_object('Content-Type','application/json','x-cron-secret', (SELECT value FROM public.internal_job_secrets WHERE name = 'cron')),
    body := '{}'::jsonb,
    timeout_milliseconds := 120000
  );$cron$
);