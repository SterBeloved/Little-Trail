# Team service deployment

## Paused deployment checkpoint

The team frontend and backend source have been committed. Backend SQLite tests passed for captain/member authorization, two-device notices, read acknowledgements, invite rotation and team isolation. The team migration and Worker deployment have not been applied to production: Cloudflare dashboard login returned 403 in the cloud browser. The user asked to retain this work and proceed with other features. Do not retry sign-in unless requested. Resume with the additive migration and existing Worker deployment below after access is restored.

The frontend is at `teams.html`. It uses the existing configured Worker origin; no credentials belong in config.js.

1. Keep the deployed `little-trail-api` Worker bindings, secrets and existing statistics tables.
2. In its bound STATS_DB (little-trail-stats), execute the additive `teams-schema.sql` migration.
3. Deploy this `worker.js` to the existing Worker. It is self-contained and can be pasted into the Cloudflare module editor; no imports or additional bindings are required.
4. Verify `/teams/health` with Origin `https://sterbeloved.github.io` returns `available: true`.
5. Test with two browser profiles: captain creates a team, another profile joins using the code or invite QR, captain publishes, member sees and acknowledges the notice. Members must receive 403 on publishing or rotating invitations.

Only nicknames, team memberships, notices and read cursors are shared. Personal history, recovery notes and checklists are never posted to the team service. Member identity is a random 256-bit bearer credential stored in the current browser; only its SHA-256 hash is stored by the service. Identity backups must remain private. QR URLs contain only an invite code, never a captain credential. Rotating a code revokes old invitations while retaining existing memberships.

This version is a notice board with visible-page polling, not background push notifications or member-to-member chat. Each team supports up to 200 members and returns the latest 100 notices, with unread counts covering all notices. Team entry and normal team requests have separate durable per-IP minute limits. Authentication and captain permissions are enforced by the backend, independently of UI visibility.

Run `node --test teams.test.js worker.test.js` in this directory. Tests use isolated SQLite databases and do not contact the live planner.
