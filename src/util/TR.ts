import type { Translations } from '@aneuhold/core-ts-api-lib';

/**
 * Translates keys from a set of translations.
 *
 * Instantiate it with the current value of the translations store:
 *
 * ```ts
 * import { translations } from '#stores/local/translations.ts';
 * import { TR } from '#util/TR.ts';
 *
 * const tr = $derived(new TR($translations));
 * ```
 */
export class TR {
  constructor(private translations: Translations) {}

  /**
   * Returns the translated value for `keyName`, or `###keyName###` when the
   * key is missing.
   *
   * @param keyName The key to look up.
   */
  key(keyName: string) {
    try {
      return this.translations[keyName].value;
    } catch {
      return `###${keyName}###`;
    }
  }
}
