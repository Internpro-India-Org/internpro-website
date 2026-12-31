# Backup history

| Date (UTC) | Snapshot branch | Source | Notes |
|---|---|---|---|
| 2026-12-31 | `backup/snapshot-2026-12-31` | `main` at branch creation | Initial Git snapshot created as a rollback reference while introducing this backup system. |

## Adding future backups

For each important milestone:
- Create `backup/snapshot-YYYY-MM-DD` from the exact approved commit or branch.
- Record the date, branch, source commit SHA, and purpose in this file.
- For major approved releases, also create a descriptive Git tag (for example, `v1.0.0`).
- Keep the backup branch unchanged after creation so it remains a reliable reference.
