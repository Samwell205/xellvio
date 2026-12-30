CREATE OR REPLACE FUNCTION public.profiles_block_suspended_owner()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _acct uuid := CASE WHEN TG_OP = 'DELETE' THEN OLD.account_id ELSE NEW.account_id END;
BEGIN
  IF _uid IS NOT NULL AND _uid = _acct AND NOT public.own_account_not_suspended() THEN
    RAISE EXCEPTION 'This business is suspended, so contacts cannot be changed.';
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$function$;

CREATE TRIGGER trg_profiles_block_suspended_owner
  BEFORE INSERT OR UPDATE OR DELETE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.profiles_block_suspended_owner();