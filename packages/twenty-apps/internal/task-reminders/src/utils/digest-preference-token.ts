import {
  DIGEST_PREFERENCE_ROUTE_PATH,
  DIGEST_PREFERENCE_SECRET_KEY,
} from 'src/constants/reminder-delivery';

export type KeyValueStore = {
  get: <TValue>(key: string) => Promise<TValue | null>;
  set: <TValue>(key: string, value: TValue) => Promise<void>;
};

const SECRET_BYTE_LENGTH = 32;

const toBase64Url = (bytes: Uint8Array): string => {
  let binary = '';

  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
};

export const getDigestPreferenceSecret = async ({
  store,
  shouldCreate,
}: {
  store: KeyValueStore;
  shouldCreate: boolean;
}): Promise<string | null> => {
  const existing = await store.get<string>(DIGEST_PREFERENCE_SECRET_KEY);

  if (typeof existing === 'string' && existing !== '') {
    return existing;
  }

  if (!shouldCreate) {
    return null;
  }

  const secret = toBase64Url(
    crypto.getRandomValues(new Uint8Array(SECRET_BYTE_LENGTH)),
  );

  await store.set(DIGEST_PREFERENCE_SECRET_KEY, secret);

  return secret;
};

// The preference link works without signing in, so it carries an HMAC of
// the member id: only the member who got the email can change their setting.
export const signDigestPreferenceToken = async ({
  secret,
  workspaceMemberId,
}: {
  secret: string;
  workspaceMemberId: string;
}): Promise<string> => {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign(
    'HMAC',
    key,
    encoder.encode(`task-digest-preference:${workspaceMemberId}`),
  );

  return toBase64Url(new Uint8Array(signature));
};

const constantTimeEquals = (left: string, right: string): boolean => {
  if (left.length !== right.length) {
    return false;
  }

  let difference = 0;

  for (let index = 0; index < left.length; index += 1) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }

  return difference === 0;
};

export const verifyDigestPreferenceToken = async ({
  secret,
  workspaceMemberId,
  token,
}: {
  secret: string;
  workspaceMemberId: string;
  token: string;
}): Promise<boolean> =>
  token !== '' &&
  workspaceMemberId !== '' &&
  constantTimeEquals(
    await signDigestPreferenceToken({ secret, workspaceMemberId }),
    token,
  );

export const buildDigestPreferenceUrl = ({
  baseUrl,
  workspaceMemberId,
  token,
}: {
  baseUrl: string | null;
  workspaceMemberId: string;
  token: string;
}): string | null =>
  baseUrl
    ? `${baseUrl}/s${DIGEST_PREFERENCE_ROUTE_PATH}?member=${encodeURIComponent(workspaceMemberId)}&t=${encodeURIComponent(token)}`
    : null;
