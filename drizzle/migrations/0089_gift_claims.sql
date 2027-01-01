CREATE TABLE public.gift_claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign text NOT NULL DEFAULT 'appreciation-2027',
  account_id uuid NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  recipient_email text NOT NULL,
  first_name text NOT NULL,
  display_name text NOT NULL,
  token text NOT NULL UNIQUE DEFAULT (replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')),
  status text NOT NULL DEFAULT 'invited' CHECK (status IN ('invited','claimed','preparing','shipped','delivered')),
  invite_sent_at timestamptz,
  claimed_at timestamptz,
  full_name text,
  custom_name text,
  shirt_size text,
  shirt_color text,
  address_line1 text,
  address_line2 text,
  city text,
  region text,
  postal_code text,
  country text,
  phone text,
  carrier text,
  tracking_number text,
  tracking_url text,
  admin_notes text,
  shipped_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (campaign, account_id)
);
CREATE INDEX gift_claims_account_id_idx ON public.gift_claims (account_id);
GRANT ALL ON public.gift_claims TO service_role;
ALTER TABLE public.gift_claims ENABLE ROW LEVEL SECURITY;

INSERT INTO public.gift_claims (account_id, recipient_email, first_name, display_name) VALUES
  ('8938c56c-1545-4221-9d94-c7a68b51613e', 'samueldurosinmi69@gmail.com', 'Samuel', 'SAMWELL'),
  ('603aacde-100d-46ab-99bc-ea2b20b9fe8d', 'dreyjohnny2@gmail.com', 'Drey', 'Drey Johnny'),
  ('4ef16a5a-9fd5-4625-81e0-d1f98c7eee6a', 'richardlaks14@gmail.com', 'Promise', 'Promise Richard');