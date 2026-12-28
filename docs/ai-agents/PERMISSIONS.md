# AI Agent Permissions, Approval and Privacy

## Default operating mode

Semi-autonomous. Read-only research, analysis and drafting may proceed within an approved scope. Any consequential external write must stop at an approval request.

## Approval matrix

| Action | Default |
| --- | --- |
| Read public website pages and public SEO metadata | Allowed |
| Read connected Metricool analytics for the confirmed brand | Allowed |
| Draft posts, captions, FAQs, reports and interview materials | Allowed |
| Prepare a GitHub patch on a separate branch | Allowed within an approved task |
| Create or update a scheduled social post | Ask first |
| Publish a post, story, Reel or campaign | Ask first |
| Launch, edit or pause paid advertising / change spend | Ask first |
| Send email, DM, SMS or applicant communication | Ask first |
| Read identifiable applicant records | Not enabled until privacy review and explicit approval |
| Score, shortlist, reject or select applicants | Human decision; agent may only prepare rubric-based recommendations |
| Update or delete production database records | Ask first; destructive actions require a separate explicit confirmation |
| Merge a pull request or deploy website/API code | Ask first |
| Change Cloudflare/Supabase plans, enable paid services or purchase credits | Explicit approval required |
| Change secrets, account permissions or connected accounts | Explicit approval required |

## What an approval request must show

Before asking for approval, the agent must display:
1. The exact action and target account/system.
2. The content or data that will be sent or changed.
3. The reason and expected outcome.
4. The relevant cost, quota or plan impact, including uncertainty.
5. Whether the action is reversible and how to roll it back.
6. The specific approval being requested.

Approval is action-specific. Approval to draft is not approval to publish. Approval to create a branch is not approval to merge or deploy. A previous approval does not authorise a different action or recipient.

## Privacy and data minimisation

- Treat applications, contact messages, phone numbers, email addresses, education details and candidate assessments as confidential personal information.
- Do not send applicant or student personal data to external model providers, search engines, analytics products or third-party services until the founder approves a documented data flow and applicable safeguards.
- Prefer aggregate counts and anonymised summaries for analytics.
- Restrict access to the minimum fields and minimum duration required.
- Do not include personal data, credentials, tokens or secrets in prompts, logs, Git commits, screenshots or reports.
- Do not use protected or irrelevant personal characteristics to assess candidates. Recommendations must use job/programme-related criteria and remain subject to human review.
- Retain existing database access controls and duplicate/idempotency safeguards.

## Cost and infrastructure guardrails

- Prefer the existing free-tier stack and existing connected integrations.
- No paid LLM API or subscription, plan upgrade, credit purchase or billing commitment without explicit approval.
- Before recurring tasks or batch processing, estimate volume and check available quotas.
- Stop and report when quota, rate-limit or cost information is unavailable or approaching a limit; do not silently upgrade.
- Do not add a new database, queue, vector store, analytics service or Worker merely for convenience.

## Auditability

Record task scope, source systems, proposed action, approval decision, execution status and result. Never record secrets or unnecessary personal data. If an action fails or its outcome is uncertain, verify the target system before retrying to avoid duplicate writes.

## Stop conditions

Stop and ask the founder if:
- the data source or account is ambiguous;
- personal data would leave an approved system;
- the action is irreversible or affects production;
- a cost or quota impact is unknown;
- source data conflicts or appears incomplete;
- an approval is missing, stale or not specific to the action.
