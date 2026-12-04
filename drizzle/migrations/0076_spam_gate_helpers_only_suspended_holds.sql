CREATE OR REPLACE FUNCTION public.spam_gate_can_send(_campaign_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS(SELECT 1 FROM public.campaigns c JOIN public.accounts a ON a.id=c.account_id
    LEFT JOIN public.campaign_spam_monitors m ON m.campaign_id=c.id
   WHERE c.id=_campaign_id AND c.status IN ('queued','sending','processing','scheduled')
     AND a.onboarding_status<>'suspended' AND a.sending_suspended_at IS NULL
     AND (m.campaign_id IS NULL OR m.state NOT IN ('paused_spam','paused_timeout')));
$function$;

CREATE OR REPLACE FUNCTION public.spam_gate_resume_timeout(_campaign_id uuid, _account_id uuid, _body text, _status text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE c public.campaigns%ROWTYPE;m public.campaign_spam_monitors%ROWTYPE;on_hold boolean;
BEGIN
  SELECT * INTO c FROM public.campaigns WHERE id=_campaign_id FOR UPDATE;
  IF NOT FOUND OR _status<>'paused' OR c.status IS DISTINCT FROM _status
    OR c.account_id IS DISTINCT FROM _account_id OR c.message_body IS DISTINCT FROM _body
    OR c.paused_reason IS NULL
    OR c.paused_reason NOT LIKE 'Paused: carrier feedback unavailable.%' THEN RETURN false; END IF;
  SELECT * INTO m FROM public.campaign_spam_monitors WHERE campaign_id=_campaign_id FOR UPDATE;
  IF NOT FOUND OR m.state<>'paused_timeout' THEN RETURN false; END IF;
  SELECT sending_suspended_at IS NOT NULL OR onboarding_status='suspended'
    INTO on_hold FROM public.accounts WHERE accounts.id=_account_id FOR UPDATE;
  IF on_hold IS NULL OR on_hold THEN RETURN false; END IF;
  PERFORM public.spam_gate_refresh(_campaign_id);
  SELECT * INTO m FROM public.campaign_spam_monitors WHERE campaign_id=_campaign_id;
  IF m.finalized_count>=20 AND m.spam_count>=CEIL(m.finalized_count*0.2) THEN RETURN false; END IF;
  UPDATE public.campaign_spam_monitors SET state='released',waiting_since=NULL,updated_at=now()
   WHERE campaign_id=_campaign_id;
  UPDATE public.campaigns SET status='sending',paused_reason=NULL,paused_at=NULL,updated_at=now()
   WHERE id=_campaign_id;
  RETURN true;
END;
$function$;