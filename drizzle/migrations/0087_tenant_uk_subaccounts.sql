CREATE TABLE public.tenant_uk_subaccounts (
  account_id uuid PRIMARY KEY,
  subaccount_sid text UNIQUE,
  auth_token_enc bytea,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.tenant_uk_subaccounts TO service_role;
ALTER TABLE public.tenant_uk_subaccounts ENABLE ROW LEVEL SECURITY;