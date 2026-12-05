# Lead management

**Work people as leads.** Every person gets a Lead status and a Lead owner, so reps can see their own leads, where each one stands, which leads have no next step, which follow-ups are overdue and which new leads nobody has contacted yet.

## What you get

- **Lead status** on People: New, Contacted, Qualified, Nurture, Unqualified, Converted
- **Lead owner** on People: the team member working the lead (and **Leads owned** on each member)
- **Lead status changed**: when the status last changed, kept up to date automatically
- **Open tasks**, **Overdue tasks** and **Next task due** on People and Companies, kept up to date automatically
- **First response (min)** on People: minutes from creation to your team's first outbound contact
- **Not contacted** on People: set on leads with no contact yet that are older than the threshold you choose
- A **Leads** folder in the sidebar with:
  - **My leads**: leads you own, most recently moved first
  - **Leads by status**: a Kanban board grouped by status
  - **Unassigned leads**: open leads (New, Contacted, Qualified, Nurture) with no owner
  - **No active task**: open leads with no open task, by owner
  - **Overdue follow-ups**: open leads with at least one overdue task, by owner
  - **Not contacted**: open leads nobody has contacted yet, by owner, oldest first
  - **Lead follow-up**: a dashboard with counts for open leads and the three views above, open leads by owner and by source, and leads by status

All fields are ordinary person and company fields, readable through the REST and GraphQL APIs as `leadStatus`, `leadOwnerId` (or `leadOwner`), `leadStatusChangedAt`, `openTaskCount`, `overdueTaskCount`, `nextTaskDueAt`, `firstResponseMinutes` and `awaitingFirstContact`. Only Lead status and Lead owner are editable; the app maintains the rest.

## How the status is set

- A new person with no status gets **New**. This covers people created by the Lead capture form, by hand, by import and through the API.
- People created by email or calendar sync are correspondents, not leads, and get no status.
- Whenever the status changes, **Lead status changed** is set to the time of the change.

## How follow-up fields are kept current

- **Task counts** are recounted whenever a task is created, completed, reopened, rescheduled, deleted or restored, and whenever a task is linked to or unlinked from a person or company. Done and deleted tasks are not counted. A task is overdue once its due date has passed; **Next task due** is the earliest upcoming due date.
- Every hour the app recounts records whose next task just became overdue, and every night (04:30 UTC) it recounts everything as a safety net. Overdue counts can lag the due time by up to an hour.
- Two task changes landing at the same moment can both recount a record and the slower one may write a count that is already out of date. The hourly and nightly runs correct it.
- **First response** and **Not contacted** require the **Last contact** app (it provides **Last contact** and **Last outbound**). Without it installed, First response stays empty and nobody is flagged Not contacted; task counts still work.
- **First response** is recorded once, when Last outbound goes from empty to set (your team's first outbound contact), and never changes afterwards. Last outbound only keeps the latest contact, so people who already had one when this app was installed keep an empty First response rather than a wrong one. If the Last contact app is installed after this one, its backfill sets Last outbound to each person's latest contact, which is then recorded as their first response.
- **Not contacted** is set every hour on leads (any lead status) with no Last contact that were created longer ago than **NOT_CONTACTED_AFTER_HOURS** (default 24, change it in the app's settings). It is cleared as soon as Last contact is set, or at the next hourly run when the person stops being a lead or, after the threshold is raised, is back inside it.

## Rate limits and large workspaces

The server allows each app a limited number of API calls per minute (500 by default), shared by every workspace the app is installed in. The app reads in pages of 200, writes records that get the same values in one call, and waits for the limit to refill when it is hit. The install, hourly and nightly runs stop shortly before their 5-minute timeout and report `isComplete: false`; the next run continues, because it only writes records that are still wrong.

## Group the follow-up views by owner

Grouping by a team member cannot be shipped with the app, because each group is tied to a specific member. The three follow-up views are sorted by Lead owner instead. To group one:

1. Open the view, then **Options** > **Group by** > **Lead owner**.
2. Add a group for each rep you want to see (and keep **No value** for unowned leads).

## Lead follow-up dashboard

- The source chart groups open leads by how they were created (form, import, manual, API, email...). If the **Lead capture** app is installed and you want the marketing source instead, edit the widget and group by **Lead source**. The app does not do this itself so it can be installed without Lead capture.
- The dashboard counts use the same filters as the views.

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
- Task counts and Not contacted are filled in for existing records right after install (and again after each upgrade); on large workspaces the hourly run finishes Not contacted and the nightly run finishes task counts the first pass did not reach.
