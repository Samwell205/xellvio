CREATE OR REPLACE FUNCTION public.number_filtered_by_networks(_phone text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  WITH recent AS (
    SELECT error_code
    FROM public.messages
    WHERE sender_used = _phone
      AND created_at > now() - interval '30 days'
      AND status IN ('delivered', 'undelivered')
    ORDER BY created_at DESC
    LIMIT 200
  )
  SELECT count(*) >= 20
     AND count(*) FILTER (WHERE error_code = 'TW30007') * 5 >= count(*)
  FROM recent;
$$;

REVOKE ALL ON FUNCTION public.number_filtered_by_networks(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.number_filtered_by_networks(text) TO service_role;

CREATE OR REPLACE FUNCTION public.hold_filtered_number_from_stock()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF OLD.assigned_account_id IS NOT NULL AND NEW.assigned_account_id IS NULL
     AND public.number_filtered_by_networks(NEW.phone_number) THEN
    NEW.available := false;
    NEW.last_error := 'Held back from sale: the phone networks were refusing texts from this number as spam when it was last used.';
  END IF;
  RETURN NEW;
END $$;

REVOKE ALL ON FUNCTION public.hold_filtered_number_from_stock() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS hold_filtered_number_from_stock ON public.twilio_verified_inventory;
CREATE TRIGGER hold_filtered_number_from_stock
BEFORE UPDATE OF assigned_account_id ON public.twilio_verified_inventory
FOR EACH ROW EXECUTE FUNCTION public.hold_filtered_number_from_stock();