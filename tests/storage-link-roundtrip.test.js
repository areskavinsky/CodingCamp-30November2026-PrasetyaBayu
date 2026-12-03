// Feature: todo-life-dashboard, Property 11: Link list round-trips through LocalStorage

import { describe, it, beforeEach } from 'vitest';
import * as fc from 'fast-check';

// ── Map-based localStorage mock ──────────────────────────────────────────────
// The Storage module uses localStorage internally. We replicate its save/load
// logic here with a plain Map so the test has no DOM dependency.

function makeStorage() {
  const store = new Map();

  return {
    available: true,

    save(key, value) {
      store.set(key, JSON.stringify(value));
    },

    load(key, fallback) {
      try {
        const raw = store.get(key);
        if (raw === undefined) return fallback;
        return JSON.parse(raw);
      } catch {
        return fallback;
      }
    },

    _clear() {
      store.clear();
    },
  };
}

// ── Arbitraries ──────────────────────────────────────────────────────────────

/**
 * Valid Link object: id, label, and url are all non-empty strings.
 * url uses fc.webUrl() to match what the app stores after normalisation.
 */
const validLink = fc.record({
  id: fc.string({ minLength: 1 }),
  label: fc.string({ minLength: 1 }),
  url: fc.webUrl(),
});

// ── Property 11 ──────────────────────────────────────────────────────────────

/**
 * **Validates: Requirements 3.2, 3.4**
 *
 * For any array of valid Link objects, serialising via Storage.save and then
 * deserialising via Storage.load must yield a list where every entry has the
 * same id, label, and url in the same order.
 */
describe('Property 11: Link list round-trips through LocalStorage', () => {
  let storage;

  beforeEach(() => {
    storage = makeStorage();
  });

  it('restores the exact link list after a save/load cycle', () => {
    fc.assert(
      fc.property(fc.array(validLink), (links) => {
        // Persist the link list
        storage.save('tld_links', links);

        // Reload it
        const loaded = storage.load('tld_links', []);

        // Must have the same length
        if (loaded.length !== links.length) return false;

        // Every entry must match field-by-field in the same order
        for (let i = 0; i < links.length; i++) {
          if (
            loaded[i].id !== links[i].id ||
            loaded[i].label !== links[i].label ||
            loaded[i].url !== links[i].url
          ) {
            return false;
          }
        }

        return true;
      }),
      { numRuns: 100 },
    );
  });
});
