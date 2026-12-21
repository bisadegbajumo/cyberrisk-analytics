# Underwriting methodology

[Project overview and roadmap](../README.md#development-roadmap)

## Stage 1D · Scoring version 1D.1

The [configuration](../backend/config/scoring_v1.json) contains illustrative assumptions chosen for this project. No commercial claims data was used to calibrate them. Higher values indicate more risk. Frequency and severity rank relative concerns on a 0–100 scale. Neither estimates incident probability, expected claim count, loss in pounds or a premium.

### Reproduce the score

The [engine](../backend/app/assessment.py) assigns each control a penalty of 0 for Implemented, 50 for Partial, 100 for Absent and 75 for Unknown. Unknown triggers an evidence request. Each of the [twelve questions](../backend/app/questionnaire.py) captures one self-reported status. Optional notes aid human review and have no numerical weight.

| Category | Inputs within category | Frequency weight | Severity weight | Maximum overall points |
| --- | --- | ---: | ---: | ---: |
| Identity and access | 60% MFA, 40% privileged access | 30% | 10% | 20 |
| Endpoint and network | 30% EDR, 25% patching, 15% vulnerability management, 15% email security, 15% segmentation | 30% | 10% | 20 |
| Data protection | 75% backups, 25% sensitive record volume | 5% | 25% | 15 |
| Business resilience | 15% training, 20% incident response, 25% continuity and recovery, 25% dependent revenue, 15% recovery gap | 10% | 30% | 20 |
| Third-party exposure | 70% highest service risk, 30% supplier reviews | 5% | 15% | 10 |
| Incident history | Three-year incident count | 20% | 10% | 15 |

- Scale declared records and incidents linearly to 100 at 100,000 records and three incidents respectively. Cap both at 100. An empty data inventory counts as unknown.
- Use the percentage of revenue dependent on critical services directly. A recovery target exceeding tolerable downtime scores 100, otherwise 0. Missing figures give the affected input 75.
- For each service, multiply criticality (10 low, 40 moderate, 70 high, 100 critical, 75 unknown) by the average of alternative and failover penalties divided by 100. An alternative scores 0, no alternative 100. Failover scores 0 when tested, 50 when partly tested and 100 when untested. Unknown answers score 75. Use the highest result across services. Without a structured inventory use 75. This cannot distinguish an unreported inventory from a confirmed absence of dependencies.
- Industry, turnover, staff size, claims notes, insurance limits and costs remain context. The model assigns no sector-specific vulnerability or premium.

Compute each category as a weighted average. Apply each column of weights independently, average the two unrounded indicators equally and round half up to a whole number. The displayed components round independently. The comparison without safeguards sets all twelve controls to Absent and removes service mitigations while holding exposure, recovery gap and history fixed. It is a sensitivity exercise with a limited definition of inherent risk.

**Northbridge example.** With the original sample profile, resilience contributes 12 points, data protection about 11.25, identity 10, third parties 7.5, incidents 5 and endpoint 6.25. The total rounds to 52. Implementing MFA removes 50 × 60% × 20% = 6 points. The new weights and expanded answers make direct comparisons with 1C.1 misleading.

### Interpreting the Stage 1E dashboard

The top three drivers are individual inputs with the largest positive weighted contributions, including provisional penalties for unknowns. Each category groups several inputs or a single input. The green fill represents points on a common scale. The track represents the category maximum. Independently rounded figures may differ slightly from their sum.

Modelled reduction is the difference between the displayed score without safeguards and the current score. For the sample this is 83 − 52 = 31 points. This sensitivity comparison does not measure observed loss prevention. Unknown controls receive the configured provisional penalty, so some of the difference can reflect assumptions.

The improvement preview holds the profile and incident closure answer fixed. It sets selected controls to Implemented and reruns the same assessment including mandatory review rules. Replacing Unknown with Implemented assumes favourable evidence. Confirm actual changes separately in the questionnaire.

### Referral policy

Bands run from Very low (0–20) through Low (21–40), Moderate (41–60), High (61–80) and Critical (81–100).

1. Decline only if the score still reaches 81 when missing inputs receive their most favourable treatment.
2. Otherwise refer at 41 or above, or when a mandatory rule fires. These include partial or absent MFA, absent backups, unknown MFA, backups or EDR, two or more unknown controls, unresolved or unconfirmed incident closure, a recovery gap or a critical service with no alternative.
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

## Reading control evidence

An implemented status refers to the whole scope of the question. Use Partial for incomplete coverage, Absent for confirmed gaps across the entire scope and Unknown when the position is unclear. A known answer can still describe a weak control. The dashboard counts only Implemented towards maturity.

| Priority area | Evidence prompt | Maximum overall points |
| --- | --- | ---: |
| MFA | Enforcement and exceptions | 12 |
| Protected backups | Scope and retention | 11.25 |
| EDR | Reporting devices and monitoring ownership | 6 |
| Patch management | Deadlines and overdue updates | 5 |
| Privileged access | Separate admin accounts and reviews | 8 |

The selection draws on [Marsh’s twelve controls](https://www.marsh.com/ca/services/cyber-risk/insights/cyber-resilience-twelve-key-controls-to-strengthen-your-security.html). Weights are project assumptions. Generic endpoint protection does not establish EDR deployment. The supplier question covers governance, while service details measure dependence on specific providers. No evidence is automatically verified.

## Comparing saved assessments

Changes are calculated as selected minus earlier. A negative difference indicates a lower model score. Category changes are measured on each category’s 0–100 scale, while the overall change uses the weighted score. On the original Northbridge example, implementing MFA reduces identity risk by 30 points and the overall score by six. The recommendation can remain Refer.

The comparison uses saved results without recalculating old assessments under today's rules. Changes in business exposures, incident information or scoring versions may explain a difference even when the recorded control statuses are unchanged. Review source reports before attributing a change to an intervention.

## Beyond individual assessment

- **Policy wording.** Evaluate grants, exclusions, endorsements and sublimits together. Flag possible non-affirmative exposure for human review, including in traditional insurance lines. Missing keywords cannot establish coverage. See [Lloyd’s Y5381](https://assets.lloyds.com/media/35926dc8-c885-497b-aed8-6d2f87c1415d/Y5381%20Market%20Bulletin%20-%20Cyber-attack%20exclusions.pdf).
- **Pricing.** Relative indicators need exposure periods, claim counts and amounts before statistical calibration. Distinguish expected claims per policy-year from the probability of any claim. Estimate mean cost per claim on a consistent coverage basis. See the [CAS frequency and severity discussion](https://forum.casact.org/article/91188-considerations-for-managing-potential-bias-in-pricing-models).
- **Accumulation.** Reconcile vendor aliases before grouping. Count each policy once per scenario even when several of its services are affected. Aggregate limits measure concentration. Model outage duration, recovery, policy terms and correlation before estimating losses or applying reinsurance. See [Lloyd’s Cloud Down](https://www.lloyds.com/insights/risk-reports/cloud-down).
