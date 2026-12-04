CREATE OR REPLACE FUNCTION public.spam_gate_claim(_campaign_id uuid, _limit integer)
 RETURNS TABLE(id uuid, phone_e164 text, rendered_body text, country_code text, segments_count integer, cost numeric, attempt_number integer, force_sms boolean)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  c public.campaigns%ROWTYPE;
  m public.campaign_spam_monitors%ROWTYPE;
  on_hold boolean;
  claimed jsonb;
  rec record;
  fresh integer:=0;
  added integer;
BEGIN
  IF _limit IS NULL OR _limit<=0 THEN RETURN; END IF;
  SELECT * INTO c FROM public.campaigns WHERE campaigns.id=_campaign_id FOR UPDATE;
  IF NOT FOUND OR c.status NOT IN ('queued','sending','processing','scheduled') THEN RETURN; END IF;
  SELECT * INTO m FROM public.campaign_spam_monitors WHERE campaign_id=_campaign_id FOR UPDATE;
  IF m.state IN ('paused_spam','paused_timeout') THEN RETURN; END IF;
  SELECT a.sending_suspended_at IS NOT NULL OR a.onboarding_status='suspended'
    INTO on_hold FROM public.accounts a WHERE a.id=c.account_id;
  IF on_hold IS NULL OR on_hold THEN RETURN; END IF;
  IF m.campaign_id IS NOT NULL THEN
    IF EXISTS(SELECT 1 FROM public.campaign_spam_receipt_invalidations
               WHERE campaign_id=_campaign_id) THEN
      PERFORM public.spam_gate_refresh(_campaign_id);
      SELECT * INTO m FROM public.campaign_spam_monitors WHERE campaign_id=_campaign_id;
    END IF;
    IF m.finalized_count>=20 AND m.spam_count>=CEIL(m.finalized_count*0.2) THEN
      PERFORM public.spam_gate_do_pause(_campaign_id,'spam');
      RETURN;
    END IF;
  END IF;
  BEGIN
    SELECT jsonb_agg(to_jsonb(x)) INTO claimed
      FROM public.claim_campaign_messages(_campaign_id,_limit) x;
    SELECT a.sending_suspended_at IS NOT NULL OR a.onboarding_status='suspended'
      INTO on_hold FROM public.accounts a WHERE a.id=c.account_id FOR UPDATE;
    IF on_hold IS NULL OR on_hold THEN
      RAISE SQLSTATE 'PT001' USING MESSAGE='Account hold won claim';
    END IF;
    IF m.campaign_id IS NOT NULL THEN
      FOR rec IN SELECT * FROM jsonb_to_recordset(COALESCE(claimed,'[]'::jsonb))
        AS x(id uuid,phone_e164 text,rendered_body text,country_code text,
             segments_count integer,cost numeric,attempt_number integer,force_sms boolean) LOOP
        INSERT INTO public.campaign_spam_reservations(message_id,attempt_number,campaign_id)
        VALUES(rec.id,rec.attempt_number,_campaign_id) ON CONFLICT DO NOTHING;
        GET DIAGNOSTICS added=ROW_COUNT;
        fresh:=fresh+added;
      END LOOP;
      IF fresh>0 THEN
        UPDATE public.campaign_spam_monitors
          SET submitted_count=submitted_count+fresh,updated_at=now()
          WHERE campaign_id=_campaign_id;
      END IF;
    END IF;
  EXCEPTION WHEN SQLSTATE 'PT001' THEN RETURN;
  END;
  RETURN QUERY SELECT * FROM jsonb_to_recordset(COALESCE(claimed,'[]'::jsonb))
    AS x(id uuid,phone_e164 text,rendered_body text,country_code text,
         segments_count integer,cost numeric,attempt_number integer,force_sms boolean);
END;
$function$;