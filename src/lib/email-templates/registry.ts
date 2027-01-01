import type { ComponentType } from 'react'
import { template as tollfreeSubmitted } from './tollfree-submitted'
import { template as tollfreeApproved } from './tollfree-approved'
import { template as tollfreeRejected } from './tollfree-rejected'
import { template as tollfreeInfoRequested } from './tollfree-info-requested'
import { template as teamInvite } from './team-invite'
import { template as generic } from './generic'
import { template as verifierSignupCode } from './verifier-signup-code'
import { template as accountSignupCode } from './account-signup-code'
import { template as giftInvitation } from './gift-invitation'
import { template as giftClaimConfirmation } from './gift-claim-confirmation'
import { ownerComponent } from './owner-designs'


export interface TemplateEntry {
  component: ComponentType<any>
  subject: string | ((data: Record<string, any>) => string)
  displayName?: string
  previewData?: Record<string, any>
  /** Fixed recipient — overrides caller-provided recipientEmail when set. */
  to?: string
}

/**
 * Template registry — maps template names to their React Email components.
 */
export const TEMPLATES: Record<string, TemplateEntry> = {
  'tollfree-submitted': tollfreeSubmitted,
  'tollfree-approved': tollfreeApproved,
  'tollfree-rejected': tollfreeRejected,
  'tollfree-info-requested': tollfreeInfoRequested,
  'team-invite': teamInvite,
  'generic': generic,
  'verifier-signup-code': verifierSignupCode,
  'account-signup-code': accountSignupCode,
  'gift-invitation': giftInvitation,
  'gift-claim-confirmation': giftClaimConfirmation,
}

for (const name of Object.keys(TEMPLATES)) {
  // Gift emails were designed for the appreciation campaign and keep their own layout.
  if (name !== 'generic' && !name.startsWith('gift-')) TEMPLATES[name] = { ...TEMPLATES[name], component: ownerComponent(name) }
}
