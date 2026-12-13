# EduEarn subscription product specification

Status: product proposal approved by the project owner for specification. Not implemented; no subscription checkout or recurring billing is active.

## Product decisions

- EduEarn Plus is completely ad-free for the subscribed account.
- Creator Pro is available to every creator, regardless of subscriber count.
- Offer both monthly and annual billing. Annual plans should include a discount, with the exact annual price and discount to be decided before launch.
- Keep EduEarn Basic free.
- EduEarn Campus is an institution offering with custom pricing.

## Proposed plans and starting prices

These are planning prices, not live offers or commitments. Confirm final prices, taxes, fees, refund terms and payment-provider rules before checkout is built.

| Plan | Proposed price | Intended audience | Proposed benefits |
|---|---:|---|---|
| EduEarn Basic | Free | All users | Discover public resources, follow creators, save resources, standard experience |
| EduEarn Plus | ₹99/month | Learners | Completely ad-free EduEarn experience, advanced resource discovery, personal learning collections, learning progress and history, premium learner features |
| EduEarn Creator Pro | ₹199/month | All creators | Advanced creator analytics, audience insights, resource performance reports, profile customization, scheduling and productivity tools |
| EduEarn Campus | Custom | Institutions | Institution dashboards, teacher/student management, private learning spaces, usage analytics and centralized administration |

Annual billing is planned for Plus and Creator Pro. Apply a discount versus twelve monthly payments, but do not invent or publish an annual price until the amount is approved.

## Ad-free Plus entitlement

- Plus removes EduEarn-served advertising placements for the active subscriber, including site-wide placements and creator-content ad placements shown through EduEarn.
- Do not show display, video, or sponsored ad units to Plus subscribers.
- Affiliate links or commercial recommendations, if retained, must be clearly disclosed and must not be disguised as editorial content. Decide whether to suppress these for Plus before launch; the approved "ad-free" promise must not be misleading.
- Ad-free status is an account entitlement and must be checked securely. Never rely solely on a browser-controlled flag.
- A learner's Plus subscription does not change the creator's subscriber-count tier or the creator's eligibility for storage/monetization.

## Creator Pro eligibility and boundaries

- Any account with creator status may subscribe, including creators with fewer than 25 subscribers.
- Creator Pro benefits are creator tools and analytics; eligibility is not restricted by follower/subscriber count.
- Creator Pro does not automatically unlock hosted file storage, paid-content monetization, creator ad revenue share, or any other existing threshold-based benefit.
- Existing creator thresholds remain independent:
  - 0–24 subscribers: no creator-attributed ad share.
  - 25–99: external-link-only resource delivery under the current storage policy; eligible creator ad share tier is 20%.
  - 100+: hosted storage unlocks; eligible creator ad share starts at 30%, with higher tiers governed by the separate advertising schedule.
- Creator Pro does not guarantee earnings, subscribers, reach, or monetization approval.

## Billing and account rules

- Support monthly and annual recurring billing for Plus and Creator Pro.
- Show the billing interval, total charge, renewal date, cancellation process, and applicable taxes before confirmation.
- Provide a clear way to manage/cancel renewal and explain what happens to access at the end of the paid period.
- Define refunds, failed payments, chargebacks, grace periods, plan changes, duplicate purchases and subscription expiry before launch.
- Entitlements must be granted only after trusted server-side payment-provider confirmation/webhook verification. Never grant paid features from a client-side success screen.
- Keep subscription revenue in its own ledger/source category, separate from advertising earnings, paid-resource sales, affiliate commissions and sponsorships.
- Do not apply creator advertising revenue-share percentages to subscription revenue unless a separate creator subscription/revenue-sharing policy is explicitly approved.
- Because the project owner is under 18, a parent/legal guardian must manage contractual payment-provider onboarding, identity/KYC, tax and payout arrangements until legally eligible. Do not falsify age or account ownership.

## Revenue reporting

Track at minimum:
- Gross subscription charges by plan, billing interval and currency.
- Taxes, payment-provider fees, refunds, chargebacks and net subscription receipts.
- Active, trialing (if ever offered), past-due, cancelled and expired subscriptions.
- Monthly recurring revenue and annual recurring revenue using clearly documented definitions.
- New subscriptions, renewals, cancellations and plan changes.
- Plus ad-free entitlement status and Creator Pro entitlement status.

## Launch gates

1. Approve final monthly and annual prices, including the annual discount.
2. Review consumer terms, privacy disclosures, cancellation/refund policy, taxes and applicable Indian payment rules with a parent/guardian and qualified professionals.
3. Choose and approve a payment provider and guardian-managed account arrangement.
4. Implement server-side checkout, signed webhook verification, idempotency, subscription lifecycle handling and an auditable ledger.
5. Implement secure entitlements and test expiry, failed renewal, refund and chargeback behaviour.
6. Verify that Plus users see no EduEarn-served ads and that Creator Pro works for creators at every subscriber tier.
7. Keep subscriptions disabled until all checks pass.

## Separation from other EduEarn revenue

Subscription revenue is the fourth independent revenue stream alongside:
1. Advertising revenue (including the separate creator-attributed advertising share schedule).
2. Paid resources and courses (paid-content revenue split remains undecided).
3. Affiliate commissions and sponsorships.
4. EduEarn subscriptions (Plus, Creator Pro and Campus).

No subscription revenue split or creator commission is approved by this specification.
