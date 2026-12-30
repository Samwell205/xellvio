DROP POLICY "Team editors can write profiles" ON public.profiles;

CREATE POLICY "Team editors can write profiles" ON public.profiles
  FOR ALL TO authenticated
  USING (account_id <> (select auth.uid()) AND public.has_account_access(account_id, 'editor'::account_member_role))
  WITH CHECK (account_id <> (select auth.uid()) AND public.has_account_access(account_id, 'editor'::account_member_role));