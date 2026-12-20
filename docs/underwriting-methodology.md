# Underwriting methodology

[Project overview and roadmap](../README.md#development-roadmap)

## Stage 1C · Scoring version 1C.1

The [configuration](../backend/config/scoring_v1.json) contains illustrative assumptions chosen for this project. No commercial claims data was used to calibrate them. Higher values indicate more risk. Frequency and severity rank relative concerns on a 0–100 scale. Neither estimates incident probability, expected claim count, loss in pounds or a premium.

### Reproduce the score

The [engine](../backend/app/assessment.py) assigns each control a penalty of 0 for Implemented, 50 for Partial, 100 for Absent and 75 for Unknown. Unknown triggers an evidence request. The five existing questions are proxies until Stage 1D.

| Category | Inputs within category | Frequency weight | Severity weight | Maximum overall points |
| --- | --- | ---: | ---: | ---: |
| Identity and access | MFA | 30% | 10% | 20 |
| Endpoint and network | Endpoint protection | 30% | 10% | 20 |
| Data protection | 75% backups, 25% sensitive record volume | 5% | 25% | 15 |
| Business resilience | 25% training, 35% recovery tests, 25% dependent revenue, 15% recovery gap | 10% | 30% | 20 |
| Third-party exposure | Highest service risk | 5% | 15% | 10 |
| Incident history | Three-year incident count | 20% | 10% | 15 |

- Scale declared records and incidents linearly to 100 at 100,000 records and three incidents respectively. Cap both at 100. An empty data inventory counts as unknown.
- Use the percentage of revenue dependent on critical services directly. A recovery target exceeding tolerable downtime scores 100, otherwise 0. Missing figures give the affected input 75.
- For each service, multiply criticality (10 low, 40 moderate, 70 high, 100 critical, 75 unknown) by the average of alternative and failover penalties divided by 100. An alternative scores 0, no alternative 100. Failover scores 0 when tested, 50 when partly tested and 100 when untested. Unknown answers score 75. Use the highest result across services. Without a structured inventory use 75. This cannot distinguish an unreported inventory from a confirmed absence of dependencies.
- Industry, turnover, staff size, claims notes, insurance limits and costs remain context. The model assigns no sector-specific vulnerability or premium.

Compute each category as a weighted average. Apply each column of weights independently, average the two unrounded indicators equally and round half up to a whole number. The displayed components round independently. The comparison without safeguards sets the five controls to Absent and removes service mitigations while holding exposure, recovery gap and history fixed. It is a sensitivity exercise with a limited definition of inherent risk.

**Northbridge example.** With the original sample profile, resilience contributes 12 points, data protection about 11.25, identity 10, third parties 7.5, incidents 5 and endpoint 0. The total rounds to 46. Implementing MFA removes 50 × 20% = 10 points.

### Referral policy

Bands run from Very low (0–20) through Low (21–40), Moderate (41–60), High (61–80) and Critical (81–100).

1. Decline only if the score still reaches 81 when missing inputs receive their most favourable treatment.
2. Otherwise refer at 41 or above, or when a mandatory rule fires. These include partial or absent MFA, absent backups, unknown MFA, backups or endpoint protection, two or more unknown controls, unresolved or unconfirmed incident closure, a recovery gap or a critical service with no alternative.
3. Accept remaining cases. All outcomes are illustrative and depend on self-reported evidence.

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

### Stage 1D

Replace the five broad questions with evidence across twelve control areas. Revisit the weights and test sensitivity before changing the configuration version.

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
