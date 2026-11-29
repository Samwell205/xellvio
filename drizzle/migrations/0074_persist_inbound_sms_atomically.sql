CREATE OR REPLACE FUNCTION public.persist_inbound_sms(_messages jsonb)
RETURNS TABLE(account_id uuid)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE r record;
BEGIN
  IF jsonb_typeof(_messages) <> 'array' OR jsonb_array_length(_messages) > 250 THEN
    RAISE EXCEPTION 'Invalid inbound message batch';
  END IF;
  FOR r IN SELECT * FROM jsonb_to_recordset(_messages) AS x(account_id uuid, phone_e164 text, body text, from_number text, to_number text, provider_sid text, created_at timestamptz)
  LOOP
    IF r.account_id IS NULL OR r.phone_e164 IS NULL OR r.phone_e164 !~ '^\+[1-9][0-9]{6,14}$' OR r.from_number IS DISTINCT FROM r.phone_e164 OR r.body IS NULL OR length(trim(r.body)) = 0 OR length(r.body) > 1600 OR r.created_at IS NULL THEN
      RAISE EXCEPTION 'Invalid inbound message';
    END IF;
    IF r.to_number IS NOT NULL AND r.to_number !~ '^\+[1-9][0-9]{6,14}$' THEN RAISE EXCEPTION 'Invalid inbound destination'; END IF;
    IF r.provider_sid IS NOT NULL THEN
      PERFORM pg_advisory_xact_lock(hashtextextended(r.account_id::text || ':' || r.provider_sid, 0));
      IF EXISTS (SELECT 1 FROM public.sms_thread_messages s WHERE s.account_id = r.account_id AND s.provider_sid = r.provider_sid) THEN CONTINUE; END IF;
    END IF;
    INSERT INTO public.sms_thread_messages(account_id,phone_e164,direction,body,from_number,to_number,provider_sid,status,created_at)
    VALUES(r.account_id,r.phone_e164,'inbound',r.body,r.from_number,r.to_number,r.provider_sid,'received',r.created_at);
    account_id := r.account_id;
    RETURN NEXT;
  END LOOP;
END;
$$;
REVOKE ALL ON FUNCTION public.persist_inbound_sms(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.persist_inbound_sms(jsonb) TO service_role;