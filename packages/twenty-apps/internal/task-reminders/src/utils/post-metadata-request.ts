export type MetadataRequest = (input: {
  query: string;
  variables: Record<string, unknown>;
}) => Promise<unknown>;

// The metadata client bundled with the server only knows the mutations it
// was generated with, so newer server mutations are called directly with
// the same URL and app token the client reads from the runtime env.
export const postMetadataRequest: MetadataRequest = async ({
  query,
  variables,
}) => {
  const apiUrl = process.env.TWENTY_API_URL;
  const accessToken = process.env.TWENTY_APP_ACCESS_TOKEN;

  if (!apiUrl || !accessToken) {
    throw new Error(
      'TWENTY_API_URL and TWENTY_APP_ACCESS_TOKEN must be set to call the server',
    );
  }

  const response = await fetch(`${apiUrl.replace(/\/+$/, '')}/metadata`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ query, variables }),
  });
  const rawBody = await response.text();

  // Same "<status text>: <body>" shape as the client SDK, so the retry
  // helpers recognise gateway errors and rate limits the same way.
  if (!response.ok) {
    throw new Error(`${response.statusText || response.status}: ${rawBody}`);
  }

  const body = JSON.parse(rawBody) as {
    data?: unknown;
    errors?: { message: string }[];
  };

  if (body.errors && body.errors.length > 0) {
    throw new Error(body.errors.map((error) => error.message).join(', '));
  }

  return body.data;
};
