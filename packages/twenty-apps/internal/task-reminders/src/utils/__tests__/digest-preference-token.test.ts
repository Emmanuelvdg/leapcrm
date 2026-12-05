import { describe, expect, it } from 'vitest';

import {
  getDigestPreferenceSecret,
  type KeyValueStore,
  signDigestPreferenceToken,
  verifyDigestPreferenceToken,
} from 'src/utils/digest-preference-token';
import { parseDigestPreferenceRequest } from 'src/utils/digest-preference';

const createStore = () => {
  const values = new Map<string, unknown>();
  const store: KeyValueStore = {
    get: async <TValue>(key: string) =>
      (values.get(key) ?? null) as TValue | null,
    set: async (key, value) => {
      values.set(key, value);
    },
  };

  return store;
};

describe('digest preference token', () => {
  it('verifies a token for the member it was signed for only', async () => {
    const secret = 'test-secret';
    const token = await signDigestPreferenceToken({
      secret,
      workspaceMemberId: 'member-1',
    });

    expect(
      await verifyDigestPreferenceToken({
        secret,
        workspaceMemberId: 'member-1',
        token,
      }),
    ).toBe(true);
    expect(
      await verifyDigestPreferenceToken({
        secret,
        workspaceMemberId: 'member-2',
        token,
      }),
    ).toBe(false);
    expect(
      await verifyDigestPreferenceToken({
        secret: 'other-secret',
        workspaceMemberId: 'member-1',
        token,
      }),
    ).toBe(false);
  });

  it('creates the secret once and only when asked to', async () => {
    const store = createStore();

    expect(
      await getDigestPreferenceSecret({ store, shouldCreate: false }),
    ).toBeNull();

    const created = await getDigestPreferenceSecret({
      store,
      shouldCreate: true,
    });

    expect(created).toMatch(/^[A-Za-z0-9_-]{40,}$/);
    expect(await getDigestPreferenceSecret({ store, shouldCreate: true })).toBe(
      created,
    );
  });
});

describe('parseDigestPreferenceRequest', () => {
  it('accepts a member, a token and a boolean choice only', () => {
    expect(
      parseDigestPreferenceRequest({ member: 'm', t: 'x', optOut: true }),
    ).toEqual({ workspaceMemberId: 'm', token: 'x', taskDigestOptOut: true });
    expect(
      parseDigestPreferenceRequest({ member: 'm', t: 'x', optOut: 'yes' }),
    ).toBeNull();
    expect(parseDigestPreferenceRequest(undefined)).toBeNull();
  });
});
