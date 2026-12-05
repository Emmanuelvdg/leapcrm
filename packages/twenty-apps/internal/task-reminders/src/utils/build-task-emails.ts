import { MAX_DIGEST_TASKS_PER_SECTION } from 'src/constants/reminder-delivery';
import { TASK_TYPE, type TaskType } from 'src/constants/task-type';
import { isTaskType } from 'src/utils/reminder-settings';
import {
  describeTaskTargets,
  type ReminderTaskNode,
  type WorkspaceMemberNode,
} from 'src/utils/task-records';
import { formatDateTime } from 'src/utils/time-zone';

export type EmailContent = { subject: string; text: string; html: string };

const TASK_TYPE_LABEL: Record<TaskType, string> = {
  [TASK_TYPE.CALL]: 'Call',
  [TASK_TYPE.MEETING]: 'Meeting',
  [TASK_TYPE.FOLLOW_UP]: 'Follow-up',
  [TASK_TYPE.SITE_VISIT]: 'Site visit',
  [TASK_TYPE.TO_DO]: 'To-do',
};

const UNTITLED_TASK = 'Untitled task';
const BRAND_COLOR = '#2563EB';

export const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

// Subjects are single-line headers.
const toSingleLine = (value: string): string =>
  value.replace(/[\r\n]+/g, ' ').trim();

const taskTitle = (task: ReminderTaskNode): string =>
  toSingleLine(task.title ?? '') || UNTITLED_TASK;

export const buildTaskUrl = (
  baseUrl: string | null,
  taskId: string,
): string | null =>
  baseUrl ? `${baseUrl.replace(/\/+$/, '')}/object/task/${taskId}` : null;

const formatDueAt = (
  task: ReminderTaskNode,
  recipient: { timeZone: string; locale?: string | null },
): string =>
  task.dueAt
    ? formatDateTime({
        date: new Date(task.dueAt),
        timeZone: recipient.timeZone,
        locale: recipient.locale,
      })
    : 'No due date';

const greeting = (member: WorkspaceMemberNode): string => {
  const firstName = (member.name?.firstName ?? '').trim();

  return firstName ? `Hi ${firstName},` : 'Hi,';
};

const wrapHtml = (inner: string): string =>
  `<!doctype html><html><body style="margin:0;padding:24px;background:#f5f7fb;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1f2937;">` +
  `<div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:8px;padding:24px;">${inner}` +
  `<p style="margin:24px 0 0;font-size:12px;color:#6b7280;">Sent by the Task reminders app in clicksy.ai.</p></div></body></html>`;

const buttonHtml = (url: string, label: string): string =>
  `<p style="margin:20px 0 0;"><a href="${escapeHtml(url)}" style="display:inline-block;background:${BRAND_COLOR};color:#ffffff;text-decoration:none;padding:10px 16px;border-radius:6px;font-weight:600;">${escapeHtml(label)}</a></p>`;

export const buildReminderEmail = ({
  task,
  recipient,
  timeZone,
  baseUrl,
}: {
  task: ReminderTaskNode;
  recipient: WorkspaceMemberNode;
  timeZone: string;
  baseUrl: string | null;
}): EmailContent => {
  const title = taskTitle(task);
  const dueAt = formatDueAt(task, { timeZone, locale: recipient.locale });
  const typeLabel = isTaskType(task.taskType)
    ? TASK_TYPE_LABEL[task.taskType]
    : null;
  const linkedRecords = describeTaskTargets(task.taskTargets);
  const taskUrl = buildTaskUrl(baseUrl, task.id);

  const details: [string, string][] = [
    ['Due', dueAt],
    // The short zone name alone ("GMT+5:30", "UTC") is easy to misread when
    // the rep's profile follows the browser and the workspace default is used.
    ['Time zone', timeZone],
    ...(typeLabel ? ([['Type', typeLabel]] as [string, string][]) : []),
    ...(linkedRecords.length > 0
      ? ([['Linked to', linkedRecords.join(', ')]] as [string, string][])
      : []),
  ];

  const text = [
    greeting(recipient),
    '',
    `Reminder: "${title}" is due ${dueAt}.`,
    '',
    ...details.map(([label, value]) => `${label}: ${value}`),
    ...(taskUrl ? ['', `Open the task: ${taskUrl}`] : []),
  ].join('\n');

  const html = wrapHtml(
    `<p style="margin:0 0 12px;">${escapeHtml(greeting(recipient))}</p>` +
      `<h2 style="margin:0 0 16px;font-size:18px;">${escapeHtml(title)}</h2>` +
      `<table style="border-collapse:collapse;font-size:14px;">${details
        .map(
          ([label, value]) =>
            `<tr><td style="padding:4px 16px 4px 0;color:#6b7280;vertical-align:top;">${escapeHtml(label)}</td><td style="padding:4px 0;">${escapeHtml(value)}</td></tr>`,
        )
        .join('')}</table>` +
      (taskUrl ? buttonHtml(taskUrl, 'Open the task') : ''),
  );

  return {
    subject: toSingleLine(`Reminder: ${title} is due ${dueAt}`),
    text,
    html,
  };
};

export type DigestSections = {
  overdue: ReminderTaskNode[];
  dueToday: ReminderTaskNode[];
};

const digestSectionLines = ({
  heading,
  tasks,
  timeZone,
  locale,
}: {
  heading: string;
  tasks: ReminderTaskNode[];
  timeZone: string;
  locale?: string | null;
}) => {
  const shown = tasks.slice(0, MAX_DIGEST_TASKS_PER_SECTION);
  const hiddenCount = tasks.length - shown.length;
  const items = shown.map((task) => {
    const linkedRecords = describeTaskTargets(task.taskTargets);

    return {
      task,
      title: taskTitle(task),
      dueAt: formatDueAt(task, { timeZone, locale }),
      linkedTo: linkedRecords.join(', '),
    };
  });

  return { heading, items, hiddenCount, total: tasks.length };
};

export const buildDigestEmail = ({
  sections,
  recipient,
  timeZone,
  baseUrl,
  preferenceUrl,
}: {
  sections: DigestSections;
  recipient: WorkspaceMemberNode;
  timeZone: string;
  baseUrl: string | null;
  preferenceUrl: string | null;
}): EmailContent => {
  const groups = [
    digestSectionLines({
      heading: 'Overdue',
      tasks: sections.overdue,
      timeZone,
      locale: recipient.locale,
    }),
    digestSectionLines({
      heading: 'Due today',
      tasks: sections.dueToday,
      timeZone,
      locale: recipient.locale,
    }),
  ].filter((group) => group.total > 0);

  const summary = [
    sections.dueToday.length > 0
      ? `${sections.dueToday.length} due today`
      : null,
    sections.overdue.length > 0 ? `${sections.overdue.length} overdue` : null,
  ]
    .filter((part) => part !== null)
    .join(', ');

  const textSections = groups.flatMap((group) => [
    '',
    `${group.heading} (${group.total})`,
    ...group.items.map((item) => {
      const taskUrl = buildTaskUrl(baseUrl, item.task.id);

      return `- ${item.title} (due ${item.dueAt})${item.linkedTo ? ` - ${item.linkedTo}` : ''}${taskUrl ? `\n  ${taskUrl}` : ''}`;
    }),
    ...(group.hiddenCount > 0
      ? [`...and ${group.hiddenCount} more in the Agenda views.`]
      : []),
  ]);

  const text = [
    greeting(recipient),
    '',
    `Your tasks for today: ${summary}.`,
    ...textSections,
    '',
    `Times are in ${timeZone}.`,
    ...(preferenceUrl ? ['', `Stop these daily emails: ${preferenceUrl}`] : []),
  ].join('\n');

  const htmlSections = groups
    .map(
      (group) =>
        `<h3 style="margin:20px 0 8px;font-size:15px;">${escapeHtml(group.heading)} (${group.total})</h3>` +
        `<ul style="margin:0;padding-left:20px;font-size:14px;">${group.items
          .map((item) => {
            const taskUrl = buildTaskUrl(baseUrl, item.task.id);
            const title = taskUrl
              ? `<a href="${escapeHtml(taskUrl)}" style="color:${BRAND_COLOR};">${escapeHtml(item.title)}</a>`
              : escapeHtml(item.title);

            return `<li style="margin:0 0 6px;">${title}<br><span style="color:#6b7280;">Due ${escapeHtml(item.dueAt)}${item.linkedTo ? ` &middot; ${escapeHtml(item.linkedTo)}` : ''}</span></li>`;
          })
          .join('')}</ul>` +
        (group.hiddenCount > 0
          ? `<p style="margin:4px 0 0;font-size:13px;color:#6b7280;">...and ${group.hiddenCount} more in the Agenda views.</p>`
          : ''),
    )
    .join('');

  const html = wrapHtml(
    `<p style="margin:0 0 12px;">${escapeHtml(greeting(recipient))}</p>` +
      `<p style="margin:0;">Your tasks for today: <strong>${escapeHtml(summary)}</strong>.</p>` +
      htmlSections +
      `<p style="margin:16px 0 0;font-size:13px;color:#6b7280;">Times are in ${escapeHtml(timeZone)}.</p>` +
      (preferenceUrl
        ? `<p style="margin:24px 0 0;font-size:12px;color:#6b7280;"><a href="${escapeHtml(preferenceUrl)}" style="color:#6b7280;">Stop these daily emails</a></p>`
        : ''),
  );

  return {
    subject: `Your tasks today: ${summary}`,
    text,
    html,
  };
};
