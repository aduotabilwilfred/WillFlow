/**
 * The app used to be called "FluentFlow" and stored data under `fluentflow_*` keys.
 * Move anything saved under the old prefix to the `willflow_*` prefix, once, so
 * existing users keep their profile, history and settings after the rename.
 */
const LEGACY_PREFIX = 'fluentflow_';
const PREFIX = 'willflow_';

export const migrateLegacyStorage = (): void => {
  try {
    const legacyKeys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(LEGACY_PREFIX)) legacyKeys.push(key);
    }
    for (const oldKey of legacyKeys) {
      const newKey = PREFIX + oldKey.slice(LEGACY_PREFIX.length);
      const value = localStorage.getItem(oldKey);
      if (value !== null && localStorage.getItem(newKey) === null) {
        localStorage.setItem(newKey, value);
      }
      localStorage.removeItem(oldKey);
    }
  } catch {
    // Storage unavailable (private mode, quota): nothing to migrate.
  }
};
