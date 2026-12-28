# InternPro India AI Agents

Status: foundation proposal; no production agent runtime is enabled by this documentation.

## Purpose

Create five specialised assistants coordinated by a Master Agent. The system is semi-autonomous: agents may research, analyse, monitor approved sources and prepare drafts. A human approval is required before consequential external actions.

## Architecture

```text
Founder / authorised operator
          |
          v
Master Agent — task routing, policy checks, approval queue, reporting
          |
  +-------+---------+-----------+-----------+-----------+
  |                 |           |           |           |
Marketing       Recruitment  Student     SEO &       Operations
Agent           Agent        Support     Website     Agent
                             Agent       Agent
  |                 |           |           |           |
Metricool       Restricted   Approved    GitHub      Reports,
analytics       application  FAQs and    read-first  task tracking
and drafts      summaries    website     proposals   and summaries
                              content
          |
          v
Approval gate — preview, scope, impact, cost, explicit approval
          |
          v
Approved execution through existing connected services
```

## Existing systems and boundaries

- Public website: existing static website service; preserve its root and deployment settings.
- Application API: separate Cloudflare Worker named `internpro-application-api`, deployed from `worker/`.
- Database: Supabase is the primary data store.
- Application spreadsheet: Google Sheets is a secondary copy, not the source of truth.
- Social publishing and analytics: Metricool brand `internproindia`; Instagram is the currently confirmed connected network.
- Source control: `Internpro-India-Org/internpro-website`; changes must use reviewed pull requests.

Do not merge the agents into the existing form API Worker. Do not change website/API deployment roots, build commands, Worker names, cron schedules, database schemas or secrets as part of this foundation.

## Agent roster

1. **Master / InternPro AI Director** — routes tasks, checks permissions, coordinates agents and reports to the founder.
2. **Marketing Agent** — Instagram strategy, content drafts, performance summaries and campaign proposals.
3. **Recruitment Agent** — programme-specific application workflow, duplicate awareness, rubric-based candidate summaries and interview preparation.
4. **Student Support Agent** — answers from approved programme information, application instructions and published FAQs.
5. **SEO & Website Agent** — audits public pages, metadata, links, sitemap and performance opportunities; prepares code changes as pull requests.
6. **Operations Agent** — maintains task summaries, recurring review packs, issue tracking and cross-agent status reports.

## Shared task contract

Every task should carry:
- task ID and requesting person;
- responsible agent and objective;
- approved source scope;
- data classification and minimum required fields;
- proposed action and expected outcome;
- estimated external cost / quota impact, if any;
- risk level and approval requirement;
- status: `proposed`, `awaiting_approval`, `approved`, `executed`, `rejected` or `failed`;
- execution result and audit reference.

## Execution phases

### Phase 1 — Foundation (this PR)
Define agent roles, permission boundaries, tool map, approval contract and rollout plan. No production behavior changes.

### Phase 2 — Read-only integrations
Validate Metricool and GitHub reads. Establish approved, minimal, aggregate-only reporting for business metrics. Confirm data permissions before connecting any student records.

### Phase 3 — Human-approved actions
Prepare content, support replies, website patches and candidate-review recommendations. Require a specific approval for each external write or release.

### Phase 4 — Limited routine automation
Only enable narrowly scoped, reversible tasks after the founder approves their schedule, data scope, quotas and rollback path.

## Free-tier and change-control policy

- Prefer existing connected services and free-tier capabilities.
- No paid model/API, paid SaaS, Cloudflare upgrade, database upgrade or increased billing commitment without explicit founder approval.
- Estimate and monitor quotas before enabling recurring or high-volume work.
- Do not put secrets in Git, browser code, prompts or reports.
- Do not deploy, merge or publish from an agent without approval.
- Keep a manual fallback for every workflow.

## Current limitations

This PR establishes the governance and implementation specification. It does not create five independent always-on model processes, connect Supabase to an AI model, publish Instagram posts, send student messages, or deploy a new Worker. Those require separate implementation and connection approvals.
