CREATE TABLE public.intl_numbers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  country_code text NOT NULL,
  phone_number text,
  number_key text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active','failed','released')),
  billing_status text NOT NULL DEFAULT 'current' CHECK (billing_status IN ('current','past_due')),
  setup_fee_usd numeric NOT NULL DEFAULT 50,
  monthly_fee_usd numeric NOT NULL DEFAULT 30,
  carrier_setup_usd numeric,
  carrier_monthly_usd numeric,
  inbound_ready boolean NOT NULL DEFAULT false,
  charged_at timestamptz,
  renews_at timestamptz,
  past_due_since timestamptz,
  overdue_notice_stage integer NOT NULL DEFAULT 0,
  last_renewal_error text,
  failure_reason text,
  released_at timestamptz,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.intl_numbers TO authenticated;
GRANT ALL ON public.intl_numbers TO service_role;

ALTER TABLE public.intl_numbers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members view their business numbers" ON public.intl_numbers
  FOR SELECT TO authenticated
  USING ((select public.has_account_access(account_id, 'viewer'::public.account_member_role)));

CREATE UNIQUE INDEX intl_numbers_one_open_per_country ON public.intl_numbers (account_id, country_code)
  WHERE status IN ('pending','active');
CREATE UNIQUE INDEX intl_numbers_active_phone ON public.intl_numbers (phone_number)
  WHERE status = 'active' AND phone_number IS NOT NULL;
CREATE INDEX intl_numbers_renewal_idx ON public.intl_numbers (renews_at) WHERE status = 'active';

CREATE TRIGGER intl_numbers_touch BEFORE UPDATE ON public.intl_numbers
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE OR REPLACE FUNCTION public.charge_intl_number_renewals()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  r record;
  charged integer := 0;
BEGIN
  FOR r IN
    SELECT id, account_id, phone_number, monthly_fee_usd, renews_at FROM public.intl_numbers
    WHERE status = 'active' AND renews_at IS NOT NULL AND renews_at <= now()
    FOR UPDATE SKIP LOCKED
  LOOP
    BEGIN
      PERFORM public.debit_account(r.account_id, r.monthly_fee_usd, NULL, 'Two-way number ' || r.phone_number || ' — monthly fee');
      UPDATE public.intl_numbers
        SET charged_at = now(),
            renews_at = r.renews_at + interval '1 month',
            billing_status = 'current',
            past_due_since = NULL,
            overdue_notice_stage = 0,
            last_renewal_error = NULL
        WHERE id = r.id;
      charged := charged + 1;
    EXCEPTION WHEN OTHERS THEN
      UPDATE public.intl_numbers
        SET billing_status = 'past_due',
            past_due_since = COALESCE(past_due_since, now()),
            last_renewal_error = SQLERRM
        WHERE id = r.id;
    END;
  END LOOP;
  RETURN charged;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.charge_intl_number_renewals() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.charge_intl_number_renewals() TO service_role;

SELECT cron.schedule('charge-intl-number-renewals', '9 * * * *', $cron$SELECT public.charge_intl_number_renewals();$cron$);