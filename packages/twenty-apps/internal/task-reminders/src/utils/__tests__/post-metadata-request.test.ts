import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { postMetadataRequest } from 'src/utils/post-metadata-request';

const REQUEST = { query: 'mutation { ping }', variables: { id: 'member-1' } };

describe('postMetadataRequest', () => {
  beforeEach(() => {
    vi.stubEnv('TWENTY_API_URL', 'https://api.example.com/');
    vi.stubEnv('TWENTY_APP_ACCESS_TOKEN', 'app-token');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('posts to the metadata endpoint with the app token', async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response(JSON.stringify({ data: { ping: true } }), {
          status: 200,
        }),
    );

    vi.stubGlobal('fetch', fetchMock);

    await expect(postMetadataRequest(REQUEST)).resolves.toEqual({
      ping: true,
    });
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.example.com/metadata',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify(REQUEST),
        headers: expect.objectContaining({
          Authorization: 'Bearer app-token',
        }),
      }),
    );
  });

  it('reports GraphQL errors by their message, as rate limits are', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              errors: [{ message: 'Limit reached (500 tokens per 60000 ms)' }],
            }),
            { status: 200 },
          ),
      ),
    );

    await expect(postMetadataRequest(REQUEST)).rejects.toThrow(
      'Limit reached (500 tokens per 60000 ms)',
    );
  });

  it('reports HTTP failures with the status text and body', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response('upstream timed out', {
            status: 504,
            statusText: 'Gateway Timeout',
          }),
      ),
    );

    await expect(postMetadataRequest(REQUEST)).rejects.toThrow(
      'Gateway Timeout: upstream timed out',
    );
  });

  it('fails clearly outside the app runtime', async () => {
    vi.stubEnv('TWENTY_APP_ACCESS_TOKEN', '');

    await expect(postMetadataRequest(REQUEST)).rejects.toThrow(
      'TWENTY_API_URL and TWENTY_APP_ACCESS_TOKEN must be set',
    );
  });
});
