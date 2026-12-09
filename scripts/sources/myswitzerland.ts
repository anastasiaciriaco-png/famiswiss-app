import type { SourceAdapter } from './types';

/**
 * Switzerland Tourism open data (MySwitzerland). Switched off until a key exists: set
 * MYSWITZERLAND_API_URL and MYSWITZERLAND_API_KEY (as GitHub Actions secrets) from the official
 * documentation. The base URL is not written here because it has not been confirmed yet.
 */
export const mySwitzerland: SourceAdapter = {
  name: 'myswitzerland',
  idPrefix: 'mys-',
  enabled: () => (process.env.MYSWITZERLAND_API_URL && process.env.MYSWITZERLAND_API_KEY ? true : 'MYSWITZERLAND_API_URL / MYSWITZERLAND_API_KEY fehlen'),
  async fetch() {
    throw new Error('Mapping folgt, sobald Zugang und Dokumentation vorliegen.');
  },
};
