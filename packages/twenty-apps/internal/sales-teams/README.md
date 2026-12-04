# Sales teams

**Teams, sub-teams, managers and reporting lines for the sales floor.** Group workspace members into nested sales teams, give each team a manager and a region or business unit, and record who each person reports to. Workflows and AI agents can ask for every member of a team, sub-teams included.

## What you get

- **Sales teams** (sidebar: Sales teams), opening on the **Team tree** view: each team with its parent team, sub-teams, manager, region / business unit and members.
- Each sales team record has:
  - **Team** tab: the team's sub-teams as an indented tree (click one to open it) and every member of the team and its sub-teams, with their team and who they report to. **Reports to** can be changed right there by people allowed to update workspace members (see below); everyone else sees it read-only. A manager who already reports, directly or indirectly, to that person is not offered, so reporting lines cannot loop.
  - **Details** tab: every field. Add or remove members with the **Members** field.
  - **Timeline** tab.
- On workspace members: **Team**, **Reports to**, **Direct reports** and **Teams managed**.
- **Get team members**: a workflow action and AI tool. Give it a team id; it returns `memberIds`, `teamIds` and `members` (id, name, email, team, reports-to; `''` when a value is missing) for the team and all its sub-teams.

## Heads up

- A member belongs to one team. Put managers on the team they lead (as **Manager**) and on the team they sit in (as a member).
- Parent team links are free to edit, so a loop (A under B under A) can be saved. Lookups visit each team once, so a loop never hangs, but fix it in the Team tree view.
- Archiving a team does not move its sub-teams. A sub-team whose parent is archived becomes a top-level team: its members are no longer counted under the archived team's parents. Give it a new parent team to put it back in the tree.

## Who can assign team membership and Reports to

**Team** and **Reports to** live on the workspace member record, and Twenty only lets a role update workspace member records when it has the **Workspace Members** settings permission, granted per role under Settings > Roles. Roles with full settings access, such as Admin, have it; the default Member role does not.

- **With the permission**: add or remove people with the team's **Members** field, and set anyone's **Reports to** in the **Team** tab, including your own.
- **Without it**: you can view teams, members and reporting lines but cannot change them, not even on your own record. The **Team** tab shows **Reports to** read-only with a note, and the **Members** field refuses the change. Ask a workspace admin.
- Team records themselves (name, parent team, **Manager**, region) follow the normal object permissions for Sales teams, so anyone who can edit sales teams can change them.
- The app's role carries the Workspace Members permission only so the **Team** tab can save on behalf of someone who has it; the viewer's own role is always checked as well.

Workspace member records have no page of their own, so set **Team** from the team's **Members** field and **Reports to** from the **Team** tab.

## Development

Run Yarn through Corepack (`corepack yarn ...`) so the version pinned in `packageManager` is used:

```bash
corepack yarn install
corepack yarn test
corepack yarn twenty remote:add     # point at a clicksy.ai server with an API key
corepack yarn twenty -r <remote> dev
```

Always pass the remote with `-r`: the default remote may be production.
