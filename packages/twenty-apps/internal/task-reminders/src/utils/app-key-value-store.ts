import { kv } from 'twenty-sdk/logic-function';

import { type KeyValueStore } from 'src/utils/digest-preference-token';

export const appKeyValueStore: KeyValueStore = {
  get: (key) => kv.get(key),
  set: (key, value) => kv.set(key, value),
};
