# Sales teams

**Teams, sub-teams, managers and reporting lines for the sales floor.** Group workspace members into nested sales teams, give each team a manager and a region or business unit, and record who each person reports to. Workflows and AI agents can ask for every member of a team, sub-teams included.

## What you get

- **Sales teams** (sidebar: Sales teams), opening on the **Team tree** view: each team with its parent team, sub-teams, manager, region / business unit and members.
- Each sales team record has:
  - **Team** tab: the team's sub-teams as an indented tree (click one to open it) and every member of the team and its sub-teams, with their team and who they report to. **Reports to** can be changed right there.
  - **Details** tab: every field. Add or remove members with the **Members** field.
  - **Timeline** tab.
- On workspace members: **Team**, **Reports to**, **Direct reports** and **Teams managed**.
- **Get team members**: a workflow action and AI tool. Give it a team id; it returns `memberIds`, `teamIds` and `members` (id, name, email, team, reports-to) for the team and all its sub-teams.

## Heads up

- A member belongs to one team. Put managers on the team they lead (as **Manager**) and on the team they sit in (as a member).
- Parent team links are free to edit, so a loop (A under B under A) can be saved. Lookups visit each team once, so a loop never hangs, but fix it in the Team tree view.
- Workspace member records have no page of their own, so set **Team** from the team's **Members** field and **Reports to** from the **Team** tab. Changing another member's **Reports to** needs permission to update workspace members.

## Development

Run Yarn through Corepack (`corepack yarn ...`) so the version pinned in `packageManager` is used:

```bash
corepack yarn install
corepack yarn test
corepack yarn twenty remote:add     # point at a clicksy.ai server with an API key
corepack yarn twenty -r <remote> dev
```

Always pass the remote with `-r`: the default remote may be production.
