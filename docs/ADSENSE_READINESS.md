# EduEarn advertising provider readiness

Status: preparation only. No advertising provider is connected and no ads should be served until the checks below are complete.

## Account ownership and age

- The AdSense publisher account must be created and owned by the parent/legal guardian using the adult's own Google Account while the project owner is under 18.
- Google states that an approved guardian account receives payments for a publisher under 18.
- The minor must not create an AdSense account in their own name or submit false age, identity, tax, or payment information.
- The adult account holder is responsible for provider terms, identity verification, tax/payment details, and account administration.

## Before applying

- Review the live site against current AdSense eligibility and programme policies.
- Ensure the site has substantial original educational content, clear navigation, working public pages, and accurate contact information.
- Review user-generated content moderation, copyright reporting, prohibited content handling, and the process for removing unsuitable material.
- Have a parent/guardian review the Privacy Policy, Terms, and any advertising disclosures with qualified legal advice where needed. Current legal text is plain-language product copy, not legal advice.
- Confirm the provider's current India availability, account requirements, site eligibility, and payment requirements directly in the adult account.

## Privacy and teen protections

- Third-party advertising is currently disabled.
- Do not introduce behavioural profiling or personalised ad targeting for users under 18.
- Before ads are enabled, decide how age-related protections and legally required consent will be implemented. Do not infer age from a username or collect additional personal data solely for advertising without a documented legal and privacy review.
- Keep advertising separate from educational content and label ad placements clearly.
- Do not place ads beside unreviewed content, private resources, account/security screens, or sensitive user information.
- Re-check Google's current teen/child ad-serving requirements and India's applicable privacy requirements immediately before integration and launch.

## Engineering gates

1. Keep the ad integration feature flag OFF by default.
2. Do not add live provider scripts, publisher IDs, ad slots, or ads.txt entries until the adult account is approved and provider instructions are available.
3. Do not accept ad revenue or earnings events from browser/client code.
4. Implement provider reporting ingestion through a trusted server-side process; validate provider-originated data, deduplicate events, and preserve audit history.
5. Reconcile eligible revenue, creator/platform split, invalid traffic adjustments, currency precision, and payout policy before recording verified earnings.
6. Keep the agreed creator advertising share schedule separate from paid-resource revenue sharing.
7. Test the disabled state, age-treatment behaviour, consent handling, content exclusions, and error handling before enabling any production ad slot.

## Existing EduEarn model

The agreed creator share of eligible ad revenue attributed to a creator is:

| Creator subscribers | Creator share | EduEarn share |
|---:|---:|---:|
| 0–24 | 0% | 100% |
| 25–99 | 20% | 80% |
| 100–499 | 30% | 70% |
| 500–999 | 40% | 60% |
| 1,000–4,999 | 50% | 50% |
| 5,000+ | 60% | 40% |

This is a proposed platform allocation policy, not a promise of earnings or withdrawals. It applies only to eligible advertising revenue attributed to creator content/audience. Paid-content revenue sharing remains a separate, undecided policy.

## Official references to re-check before launch

- AdSense age requirement: https://support.google.com/adsense/answer/14230
- AdSense eligibility: https://support.google.com/adsense/answer/9724
- Ad-serving protections for teens: https://support.google.com/adsense/answer/12171027
- Age treatment for ad requests: https://support.google.com/adsense/answer/9007197
- Google publisher policies: https://support.google.com/publisherpolicies/

These links are references, not an approval or legal-compliance determination.
