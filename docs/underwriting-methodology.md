# Underwriting methodology

[Project overview and roadmap](../README.md#development-roadmap)

## Stage 1B.1 · Current behaviour

This synthetic demonstration has two independent outputs. The score summarises five sample controls and recent incidents. The report also lists facts and questions about business interruption. Those questions do not change the score, decision or premium. There is no pricing model yet.

### Reproduce the score

| Input | Available raw points |
| --- | --- |
| MFA | 0, 10, 15 |
| Immutable backups | 0, 6 |
| Recovery testing | 0, 3, 6 |
| Security training | 0, 3, 6 |
| Endpoint protection | 0, 6, 12 |
| Incidents over three years | 5 each, capped at 10 |

The [preview](../frontend/src/demo.ts) rounds 100 times the sum divided by 55. Northbridge starts at 27 raw points, or 49/100. The five [bands](../frontend/src/bands.ts) cover 0–20, 21–40, 41–60, 61–80 and 81–100. Above 80 the demo declines. Otherwise a score above 40 or absent MFA triggers referral. Remaining cases receive Accept. These assumptions have no commercial claims calibration. A score of 49 does not mean a 49% incident probability.

### Business interruption evidence

| Field | Meaning |
| --- | --- |
| Service type and name | A declared cloud deployment, managed service, identity provider, SaaS application or other software. No exposure is inferred from the firm's industry. |
| Region and primary flag | Optional cloud deployment attributes. A provider may appear in several regions. |
| Criticality, alternative and failover | Assess separately per service. Having an alternative does not establish that switching has been tested. |
| Recovery time objective (RTO) | Target hours to restore operations. |
| Recovery point objective (RPO) | Acceptable data loss in hours. A quarter hour is entered as 0.25. |
| Maximum tolerable downtime | Longest interruption in hours the business can tolerate. |
| Dependent revenue | Percentage of annual revenue reliant on critical services, counted once across the business. |
| Extra operating costs | Estimated incremental pounds per day of disruption, excluding lost revenue. |
| Requested limit | Desired insurance limit in whole pounds, separate from existing cover and excess. |

Leave figures blank for unknown. Zero is explicit. Recovery targets are company-wide. The report flags an RTO above tolerable downtime, a critical dependency with no alternative and a critical dependency without a confirmed full failover test. These prompts support a conversation. They do not establish either a loss or a verified single point of failure.

**Example.** A business targets restoration in eight hours but can tolerate only four. Ask which functions can operate manually during the four-hour gap and when the workaround was last tested. Do not turn annual revenue directly into an insured loss.

## Design for later phases

### Stage 1C and 1D

Use six assessment categories covering identity and access, endpoint and network security, data protection, resilience, third parties and incident history. Document weights, evidence and sensitivity tests with a versioned configuration. Separate inherent exposure from the effect of controls. Keep unknown answers visible. Avoid double counting a single weakness across categories.

| Priority area | Evidence to request | Proposed indicator |
| --- | --- | --- |
| MFA | Remote, cloud and privileged enforcement | Frequency |
| Backups | Offline or immutable copies and successful restores | Severity |
| EDR | Device coverage and monitoring | Both |
| Patch management | Remediation times and overdue critical fixes | Frequency |
| Privileged access | Account separation and access reviews | Both |

Also assess email, vulnerability management, segmentation, training, response, continuity and third parties. This selection draws on [Marsh’s twelve controls](https://www.marsh.com/ca/services/cyber-risk/insights/cyber-resilience-twelve-key-controls-to-strengthen-your-security.html). The proposed indicators are project assumptions. Generic endpoint protection does not establish EDR deployment.

Keep appetite decisions independent of the numerical score. Candidate referrals include missing privileged MFA, unverified recovery, unresolved incidents or unknown critical controls. Later check requested limits against delegated authority and shared dependencies against portfolio appetite.

### Beyond individual assessment

- **Policy wording.** Evaluate grants, exclusions, endorsements and sublimits together. Flag possible non-affirmative exposure for human review, including in traditional insurance lines. Missing keywords cannot establish coverage. See [Lloyd’s Y5381](https://assets.lloyds.com/media/35926dc8-c885-497b-aed8-6d2f87c1415d/Y5381%20Market%20Bulletin%20-%20Cyber-attack%20exclusions.pdf).
- **Pricing.** Relative indicators need exposure periods, claim counts and amounts before statistical calibration. Distinguish expected claims per policy-year from the probability of any claim. Estimate mean cost per claim on a consistent coverage basis. See the [CAS frequency and severity discussion](https://forum.casact.org/article/91188-considerations-for-managing-potential-bias-in-pricing-models).
- **Accumulation.** Reconcile vendor aliases before grouping. Count each policy once per scenario even when several of its services are affected. Aggregate limits measure concentration. Model outage duration, recovery, policy terms and correlation before estimating losses or applying reinsurance. See [Lloyd’s Cloud Down](https://www.lloyds.com/insights/risk-reports/cloud-down).
