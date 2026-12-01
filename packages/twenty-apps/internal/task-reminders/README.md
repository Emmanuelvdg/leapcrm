# Task reminders

**Tell calls, meetings, follow-ups and site visits apart from to-dos, and give every task a reminder.**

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

This app stores reminders; it does not send them yet.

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

The default reminder is set by the `on-task-created` and `on-task-type-updated` logic functions, which run on the `task.created` event and on `task.updated` when the type changes, so the worker must be running.
