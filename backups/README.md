# Repository backups and rollback

This folder documents the repository's backup and recovery process.

## Backup strategy

Git already stores the complete source history. To avoid maintaining duplicate copies of the website, InternPro uses:

1. **Snapshot branches** named `backup/snapshot-YYYY-MM-DD`. Each branch points to the exact repository state at the time it was created.
2. **Release tags** for important approved milestones when a release is ready.
3. **Pull requests** for all changes. Review and approval remain required before merging.
4. **This folder** as the human-readable index and recovery guide.

A snapshot branch is a rollback reference, not a deployment. Creating one does not change `main` or the live website.

## How to restore a snapshot

### Preferred: create a revert/restore pull request

1. Open the required `backup/snapshot-YYYY-MM-DD` branch in GitHub.
2. Compare it with `main` to identify the changes to reverse.
3. Create a separate restore branch and prepare a pull request targeting `main`.
4. Review the diff and checks carefully.
5. Merge only after explicit approval. Cloudflare may deploy automatically after a merge, depending on its Git integration.

### Emergency reference

If a known-good snapshot is needed, use the snapshot branch as the source for a restore branch. Do not force-push or reset `main` as a routine rollback method.

## Important safeguards

- Never store API keys, tokens, passwords, environment files, database credentials, or private applicant/customer data in this folder.
- A Git backup covers tracked repository files only. It does not back up Supabase records, Google Sheets, Cloudflare secrets, or other external services.
- Before database or infrastructure changes, create a separate provider-native backup/export and verify its recovery procedure.
- Keep snapshot branches; do not delete them after a rollback.
- Add a dated entry to `backup-history.md` whenever a new snapshot is created.
