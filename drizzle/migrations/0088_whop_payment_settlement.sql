ALTER TABLE public.payments DROP CONSTRAINT payments_provider_check;
ALTER TABLE public.payments ADD CONSTRAINT payments_provider_check CHECK (provider = ANY (ARRAY['paystack','payoneer','nowpayments','stripe','paddle','flutterwave','whop']));
CREATE POLICY "whop payments are server created" ON public.payments AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK (provider <> 'whop');
CREATE UNIQUE INDEX payments_whop_transaction_unique ON public.payments ((metadata->>'whop_payment_id')) WHERE provider='whop' AND metadata->>'whop_payment_id' IS NOT NULL;
CREATE OR REPLACE FUNCTION public.settle_whop_topup(_payment_id uuid, _reference text, _transaction_id text, _amount numeric, _checkout_id text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE p public.payments%ROWTYPE;
BEGIN
 SELECT * INTO p FROM public.payments WHERE id=_payment_id AND provider='whop' FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Payment not found'; END IF;
 IF p.provider_reference IS DISTINCT FROM _reference OR p.currency <> 'USD' OR p.amount IS DISTINCT FROM _amount OR p.metadata->>'whop_checkout_id' IS DISTINCT FROM _checkout_id OR COALESCE(_checkout_id,'') = '' OR COALESCE(_transaction_id,'') !~ '^pay_[A-Za-z0-9]+$' OR p.metadata->>'purpose' IS DISTINCT FROM 'credit_topup' THEN RAISE EXCEPTION 'Payment mismatch'; END IF;
 IF p.status='paid' THEN
  IF p.metadata->>'whop_payment_id' IS DISTINCT FROM _transaction_id THEN RAISE EXCEPTION 'Payment transaction mismatch'; END IF;
  RETURN false;
 END IF;
 IF p.status NOT IN ('pending','failed') THEN RAISE EXCEPTION 'Payment is not eligible'; END IF;
 UPDATE public.payments SET status='paid',paid_at=now(),admin_note=NULL,metadata=metadata || jsonb_build_object('whop_payment_id',_transaction_id) WHERE id=p.id;
 PERFORM public.topup_account(p.account_id,p.credits,'Card / bank top-up USD ' || p.amount::text || ' — ' || _reference);
 RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.settle_whop_topup(uuid,text,text,numeric,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.settle_whop_topup(uuid,text,text,numeric,text) TO service_role;