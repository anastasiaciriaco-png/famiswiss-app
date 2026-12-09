import type { Entry } from '../../src/data/schema';

/**
 * One adapter per source. An adapter fetches from an official API (never scraping), maps the
 * records to entries and says which existing entries it owns, so entries the source no longer
 * lists can be removed. If fetch() throws, the pipeline keeps that source's previous entries.
 */
export interface SourceAdapter {
  /** Short name used in logs and the changelog. */
  name: string;
  /** Entry ids from this source start with this prefix. */
  idPrefix: string;
  /** Returns false (with a reason) when the adapter cannot run, e.g. a missing API key. */
  enabled(): true | string;
  fetch(ctx: { today: string; existing: Entry[] }): Promise<Entry[]>;
}
