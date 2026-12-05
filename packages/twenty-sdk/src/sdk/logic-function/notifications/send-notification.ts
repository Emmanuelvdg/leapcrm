import { postGraphqlRequest } from '@/sdk/logic-function/utils/post-graphql-request.util';

export type SendNotificationInput = {
  recipientWorkspaceMemberIds: string[];
  title: string;
  body?: string | null;
  // The server rejects anything but an in-app path or an http(s) URL.
  link?: string | null;
  shouldSendEmail?: boolean;
};

export type SentNotification = {
  id: string;
  recipientWorkspaceMemberId: string;
  title: string;
  body: string | null;
  link: string | null;
  source: string | null;
  readAt: string | null;
  createdAt: string;
};

const CREATE_NOTIFICATION_MUTATION = `
  mutation CreateNotification($input: CreateNotificationInput!) {
    createNotification(input: $input) {
      id
      recipientWorkspaceMemberId
      title
      body
      link
      source
      readAt
      createdAt
    }
  }
`;

export const sendNotification = async (
  input: SendNotificationInput,
): Promise<SentNotification[]> => {
  const { createNotification } = await postGraphqlRequest<
    { input: SendNotificationInput },
    { createNotification: SentNotification[] }
  >({
    query: CREATE_NOTIFICATION_MUTATION,
    variables: { input },
    caller: 'sendNotification',
  });

  return createNotification;
};
