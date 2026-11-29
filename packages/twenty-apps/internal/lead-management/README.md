# Lead management

**Work people as leads.** Every person gets a Lead status and a Lead owner, so reps can see their own leads, where each one stands, and which new leads nobody has picked up yet.

## What you get

- **Lead status** on People: New, Contacted, Qualified, Nurture, Unqualified, Converted
- **Lead owner** on People: the team member working the lead (and **Leads owned** on each member)
- **Lead status changed**: when the status last changed, kept up to date automatically
- A **Leads** folder in the sidebar with three views:
  - **My leads**: leads you own, most recently moved first
  - **Leads by status**: a Kanban board grouped by status
  - **Unassigned leads**: open leads (New, Contacted, Qualified, Nurture) with no owner

All three fields are ordinary person fields, readable and writable through the REST and GraphQL APIs as `leadStatus`, `leadOwnerId` (or `leadOwner`) and `leadStatusChangedAt`.

## How the status is set

- A new person with no status gets **New**. This covers people created by the Lead capture form, by hand, by import and through the API.
- People created by email or calendar sync are correspondents, not leads, and get no status.
- Whenever the status changes, **Lead status changed** is set to the time of the change.

## Billing

Free: no AI, no credits.

## Development

Run Yarn through Corepack (`corepack yarn ...`) so the version pinned in `packageManager` is used:

```bash
corepack yarn install
corepack yarn test
corepack yarn twenty remote:add     # point at a clicksy.ai server with an API key
corepack yarn twenty -r <remote> dev
```

Always pass the remote with `-r`: the default remote may be production.

The `twenty` script preloads `scripts/posix-relative-paths.cjs`: twenty-sdk writes Windows backslashes into handler paths, which the server rejects. It is a no-op on macOS and Linux.

## Heads up

- People who existed before install have no status and no owner. Set them in bulk from the People table if they are leads.
- Setting New on a fresh person is itself a status change, so the change date is written twice within a second. This is harmless.
