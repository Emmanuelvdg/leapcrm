# Sales activities

**Log calls, meetings, site visits and demos as typed activities.** Reps record what they did with a person, company or deal: the type, when it happened, how it went, how long it took and notes. Activities are records of their own, so they can be listed on the record, filtered, counted per rep and used in reports, workflows and scoring.

## What you get

- **Sales activity** object with:
  - **Subject**, **Type** (Call, Meeting, Site visit, Demo, Email, Other), **Occurred at** (defaults to now), **Outcome** (Connected, No answer, Left voicemail, Positive, Negative, Follow-up needed), **Duration (minutes)**, **Notes** and **Owner** (a workspace member).
  - **Target**: one polymorphic field that points at a person, a company or a deal. People, companies and deals get a **Sales activities** relation back, and workspace members get theirs too.
- **Log activity** in the command menu of a single selected person, company or deal (also on its record page). It creates an activity with the target, you as the owner and the current time already filled in, then opens it in the side panel so you only pick the type and outcome and add notes.
- An **Activities** tab on person, company and deal pages (after Timeline) listing the latest 50 activities, newest first, with the type, outcome, duration and owner, and a count for this week. On a company it also lists the activities logged on the company's people, with the person's name. Click a row to open the activity. The tab has its own **Log activity** button and a **Refresh** button.
- Sidebar folder **Sales activities** with two views:
  - **My activities**: your activities, newest first.
  - **This week by rep**: everyone's activities this week, sorted by owner, then newest first.
- **Activity type list for integrations**: `GET /s/activity-types` (signed-in API key or user token) returns the current types and outcomes in display order, as `{ types: [{ value, label, color, position }], outcomes: [...] }`. The same lists are on the metadata API as the options of the `activityType` and `outcome` fields of `salesActivity`.

## Managing types and outcomes

Type and outcome are select fields. Admins add, rename, recolor, reorder or remove options in **Settings > Data model > Sales activities**. The activity type route, the record tab and the views pick the changes up without a new app version. An activity whose type was removed keeps its stored value and the tab shows it as readable text.

## Heads up

- **This week by rep** is sorted by owner, not grouped. Grouping by a relation needs one group per rep, and the reps are not known when the app is installed. To get one section per rep, open the view, choose **Group by > Owner** and add a group per rep with **New group**.
- "This week" in the view follows the viewer's first day of the week from their settings. The count in the record tab uses Monday.
- The record tab lists the latest 50 activities. Use the record's **Sales activities** relation or the views for older ones.
- The tab does not update by itself when you edit an activity in the side panel; use **Refresh**.
- A company's tab does not include activities logged on the company's deals; open the deal for those.

## Development

Run Yarn through Corepack (`corepack yarn ...`) so the version pinned in `packageManager` is used:

```bash
corepack yarn install
corepack yarn test
corepack yarn twenty remote:add     # point at a clicksy.ai server with an API key
corepack yarn twenty -r <remote> dev
```

Always pass the remote with `-r`: the default remote may be production.
