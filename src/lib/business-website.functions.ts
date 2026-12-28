import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { businessWebsiteUrl } from './business-website';

export const readBusinessWebsite = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ url: z.string().trim().min(1).max(2048).transform(businessWebsiteUrl) }).parse(input))
  .handler(async ({ context, data }) => {
    const { resolveActingAccount, assertOwner } = await import('./acting-account.server');
    assertOwner(await resolveActingAccount(context.userId));
    const { suggestWebsiteDetails } = await import('./business-website.server');
    return suggestWebsiteDetails(data.url);
  });
