# Task reminders

**Tell calls, meetings, follow-ups and site visits apart from to-dos, give every task a reminder, and email reps when tasks are due.**

## What you get

- Three new fields on **Tasks**:
  - **Type**: Call, Meeting, Follow-up, Site visit or To-do (the default). Meetings and site visits are appointments.
  - **End time**: when an appointment ends. The due date is when it starts.
  - **Reminder (minutes before)**: how long before the due time to remind the assignee. Empty means no reminder.
- **A default reminder per type.** A task created without a reminder gets the offset of its type. When a task's type changes later (tasks made in the app are saved before you pick a type), the reminder moves to the new type's offset if it was empty or still the old type's default; a reminder you set yourself stays. Defaults: Call 15, Meeting 30, Follow-up 15, Site visit 60, To-do none. Change them in the app settings (`CALL_REMINDER_MINUTES_BEFORE`, `MEETING_REMINDER_MINUTES_BEFORE`, `FOLLOW_UP_REMINDER_MINUTES_BEFORE`, `SITE_VISIT_REMINDER_MINUTES_BEFORE`, `TO_DO_REMINDER_MINUTES_BEFORE`); empty a setting for no default.
- Task views, in the sidebar under **Agenda**:
  - **My agenda**: your open tasks due today or tomorrow, earliest first.
  - **My overdue**: your open tasks past their due time.
  - **Appointments**: open meetings and site visits for everyone, earliest first.

- **Reminder emails.** Every 5 minutes the app emails the assignee of each open task whose reminder time (due time minus the reminder) has come. The email has the task title, its due time with the time zone it is shown in (see [Time zones](#time-zones)), its type, the people, companies and deals it is linked to, and a link to the task. Each task gets one reminder:
  - The new **Reminder sent** field on Tasks records when it went out. A task with it filled is not reminded again.
  - Changing the due time, the reminder or the assignee after the reminder went out clears **Reminder sent**, so the new reminder is sent (to the new assignee, if the reminder time is still inside the catch-up window below).
  - A task completed, rescheduled or reassigned while a run is sending is checked again as it is written, so no reminder goes out for a stale due time or to the previous assignee.
  - Late or skipped runs catch up: any reminder that came due in the last 60 minutes and was not sent goes out on the next run. Older ones are dropped, so an outage or a fresh install does not send a burst of stale reminders. Reminders set more than 7 days (10,080 minutes) before the due time are not sent.
  - A failed send is retried on the next runs while it is inside those 60 minutes. A send that fails with a gateway timeout or a dropped connection is not retried within the run, because the email may already have been queued; the next run tries again.
- **Daily digest.** Every rep with open tasks due today or overdue gets one email a day at 8:00 in their time zone (see [Time zones](#time-zones)), listing overdue tasks and tasks still due today, each linked to the task. A missed run is caught up during the next 3 hours. Reps with nothing due get no email. Each section shows up to 25 tasks.
- **Digest opt-out.** The new **No daily task digest** field on workspace members turns the digest off for a member. Members cannot edit their own workspace member record, so every digest carries a "Stop these daily emails" link to a page where the rep turns the digest off, or back on, with one click. The link is signed for that member and cannot be used for anyone else. Admins can also tick the field on the member's record. Reminder emails are not affected.

## Server requirement

This app only works on the clicksy.ai fork of the Twenty server, from the release that adds the `sendApplicationEmail` metadata mutation. Upstream Twenty does not have that mutation: the `"twenty": ">=2.26.0"` range in `package.json` only reflects the SDK features the app uses and does not mean an upstream 2.26+ server can send its emails. On a server without the mutation, the fields, views and default reminders still work, but every reminder and digest send fails with a GraphQL error naming `sendApplicationEmail`.

## Setting up email

Reminder and digest emails go through the server's own transactional mailer, the one that sends password resets and invitations: the app hands each email to the server, which queues it for the worker, and the worker sends it with the server's `EMAIL_DRIVER` (SMTP in production) from `EMAIL_FROM_ADDRESS`. The sender name is `Task reminders via <EMAIL_FROM_NAME>` (the app's name first), and the server adds a short footer saying the email was sent by the Task reminders app in the workspace, so reminders cannot be mistaken for the server's own password reset or invitation emails. The app only names the workspace member; the server looks up their address, so the app cannot mail anyone outside the workspace.

The server caps each app at 500 recipients per hour per workspace. A send over the cap is rejected before anything is queued; the app retries it within the run if the cap refills in time, and otherwise on the next runs while the reminder is inside its catch-up window.

1. Make sure the server's email is configured (`EMAIL_DRIVER=SMTP` and the `EMAIL_SMTP_*` and `EMAIL_FROM_*` variables). If password reset emails arrive, this is done. The worker must be running, and the server must have the `sendApplicationEmail` mutation the app calls.
2. In the app settings, set `DEFAULT_TIME_ZONE` to the time zone most of your reps work in, as an IANA name such as `Asia/Kolkata` or `Europe/Amsterdam`. This step is required in practice: see [Time zones](#time-zones).

Emails are on as soon as the app is installed. Other settings:

- `SEND_REMINDER_EMAILS`: turn off to stop reminder emails. While off, no task is marked as reminded. Default on.
- `SEND_DAILY_DIGEST`: turn off to stop the daily digest for everyone. Default on.
- `DIGEST_HOUR`: hour of the day (0-23) the digest is sent in each rep's time zone. Default 8.

## Upgrading

Emails are on by default, also for workspaces that installed an earlier version of the app without email set up. Right after the upgrade, the first runs send:

- a reminder for every open task whose reminder came due in the last 60 minutes and was not sent yet;
- the daily digest to reps whose digest hour passed within the last 3 hours today and who have not had one.

To avoid that burst, turn off `SEND_REMINDER_EMAILS` and `SEND_DAILY_DIGEST` before upgrading and back on afterwards, or upgrade at a quiet hour. The server must be on the release described in [Server requirement](#server-requirement) before the app is upgraded.

## Time zones

A rep's profile time zone is used only when the rep picked one explicitly. New members follow their browser ("system"), which a server job cannot see, so for them, which is most reps, the app uses `DEFAULT_TIME_ZONE`. It defaults to `UTC`: until an admin sets it, those reps see due times in UTC and get the digest at 8:00 UTC. Every email names the time zone next to its times ("10:30 AM UTC", "Time zone: UTC") so a UTC time is not mistaken for local time. A rep can also pick their time zone under **Settings > Experience**.

Links in the emails use the workspace's custom domain, or its subdomain URL when it has none.

The "Stop these daily emails" link points at the app's route on the legacy `/s/` path (`<workspace URL>/s/task-reminders/digest-preference`). The server stops serving logic functions created on or after `LOGIC_FUNCTION_LEGACY_ROUTE_CUTOFF` on `/s/` when `PUBLIC_DOMAIN_URL` is also set; such functions are only reachable on the public domain. If your server sets both, check that the link opens after install; the app does not build public-domain links yet.

The app's role has no settings permissions. Its object permissions are limited to reading and updating tasks and workspace members, and reading task targets, people, companies and deals. Sending through the server's mailer needs no permission: any installed app may email members of its own workspace.

## Where the fields show on a task

On the task record page, Type, End time and Reminder land in the **System** section, under Creation date. The app cannot put them in **General**:

- When an app adds a field to Task, the server itself adds that field to the record page and always puts it in the last section, which is System.
- The app cannot claim the field's place on the record page. A `defineViewField` for the same field on the task record page (`taskRecordPageFields`), even one in the General group, is refused at install with "View field already exists". The server's own test `failing-manifest-update-view-field.integration-spec.ts` ("rejects a standalone view field claiming the pair the engine emits for the created field") checks that this is refused.
- Moving the fields after install through the metadata API needs the Views permission, which an app's own token does not carry.

To move them, an admin opens any task, edits the record page layout, and drags Type, End time and Reminder into General once. The change applies to every task.

## Filtering tasks through the API

The new fields are ordinary task fields, so the GraphQL and REST APIs filter on them like any other. For example, a rep's calls and meetings due this week:

```graphql
query {
  tasks(
    filter: {
      taskType: { in: [CALL, MEETING] }
      assigneeId: { eq: "<workspace member id>" }
      dueAt: { gte: "2026-11-30T00:00:00Z", lt: "2026-12-07T00:00:00Z" }
    }
    orderBy: [{ dueAt: AscNullsLast }]
  ) {
    edges {
      node {
        id
        title
        taskType
        dueAt
        endsAt
        reminderMinutesBefore
      }
    }
  }
}
```

## Development

```bash
corepack yarn install
corepack yarn test
corepack yarn typecheck
corepack yarn twenty apply
```

The default reminder is set by the `on-task-created` and `on-task-type-updated` logic functions, which run on the `task.created` event and on `task.updated` when the type changes. `on-task-reminder-time-updated` re-arms a reminder when the due time, the reminder or the assignee changes. `send-due-reminders` (every 5 minutes) and `send-daily-digest` (hourly) are cron functions. All of them need the worker running.

The cron functions stop a little before their timeout and leave the rest to the next run, and retry when the server's per-app rate limit is hit.

Known limits:

- Marking a task as reminded, and handing back a claim when a send fails or the task is no longer due, are ordinary task updates of **Reminder sent**. They emit `task.updated` events like any edit, so workflows, webhooks and the timeline can see them; an app has no way to write without events. `on-task-reminder-time-updated` ignores them because it does not watch that field.
