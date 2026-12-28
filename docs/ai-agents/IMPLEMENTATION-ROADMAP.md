# Implementation Roadmap

This roadmap is deliberately incremental to protect the live website, student information and free-tier limits.

## Phase 1 — Foundation specification

**Deliverables**
- Agent architecture and role charters.
- Approval, privacy and cost guardrails.
- Tool-to-agent map and staged rollout.

**Acceptance**
- Founder reviews and approves the design.
- No production files, secrets, database schemas or Cloudflare settings are changed.

## Phase 2 — Read-only pilot

**Marketing**
- Confirm Metricool brand and Instagram connection.
- Read analytics and best-time data.
- Produce a weekly report and draft content only.

**SEO & Website**
- Read public pages and repository files.
- Produce an SEO and technical audit.
- Prepare changes on a separate branch and open a draft PR for review.

**Student Support**
- Build an approved FAQ knowledge set from public website pages.
- Test answers for accuracy and escalation behavior.

**Operations**
- Compile a manual weekly summary from available approved sources.
- Check whether recurring reminders are useful before scheduling them.

**Recruitment**
- Start with synthetic/test data and anonymised workflow examples only.
- Map existing application fields and duplicate rules.
- Do not connect identifiable production applicant records in this phase.

**Acceptance**
- Read-only operations are verified.
- No social publishing, external messaging, candidate decisions or production writes occur.
- Data access and quota implications are documented.

## Phase 3 — Approval-gated actions

Implement narrow workflows with preview-before-execute:
- Metricool post scheduling after the founder approves the exact network, media, text and time.
- GitHub PR creation after the founder approves the proposed file changes.
- Student response sending only after the founder approves the exact recipient and message.
- Recruitment workflow updates only after privacy review and human approval.

Every action must be idempotent where possible and verified after execution.

## Phase 4 — Limited recurring automation

Only after successful pilot testing:
- Weekly Instagram analytics brief.
- Weekly SEO issue summary.
- Weekly operations report.
- Optional application-volume summary using aggregate, non-identifying data.

For each recurring task, define owner, schedule, data scope, output destination, quota limits, pause control and failure notification. Do not schedule recurring applicant-data processing until the privacy review is approved.

## Runtime implementation options

1. **ChatGPT-first pilot:** use the connected Metricool and GitHub capabilities, plus approved task reminders. Lowest setup overhead; not a separate always-on production service.
2. **Website-integrated agent service:** a separate Cloudflare Worker or other runtime, only after selecting a model/provider, defining secrets and data handling, estimating quotas and approving the design. Keep it separate from `internpro-application-api`.
3. **Hybrid:** use ChatGPT for founder-facing orchestration and a separately secured service for approved, narrow website workflows.

## Technical gates before a production runtime

- Select the model/provider and confirm pricing/free limits; no provider is assumed.
- Decide where agent instructions, task state and approval records live.
- Define authentication, role-based access, rate limits and audit logs.
- Establish data-retention and deletion rules.
- Define prompt-injection defenses for website content, forms and imported documents.
- Add tests for duplicate execution, failed jobs, retries and permission bypass.
- Document rollback and emergency pause.
- Obtain explicit founder approval before provisioning or deployment.

## Initial recommendation

Start with the ChatGPT-first read-only pilot. Metricool is already connected to the InternPro brand and GitHub access to the website repository is available. Do not deploy an agent Worker or connect applicant PII until the pilot, provider choice and privacy review are complete.
