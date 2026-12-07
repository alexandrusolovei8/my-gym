import type { Clock } from '@/db/clock';
import { GymLogDB } from '@/db/database';
import { createRepositories } from '@/db/repositories';

/** Clock that advances 1 ms on every call, so timestamps are predictable and strictly increasing. */
export function createTestClock(start = 1_700_000_000_000): Clock {
  let now = start;
  return () => now++;
}

/** Fresh, isolated in-memory database (fake-indexeddb) with its repositories. */
export function createTestDb(clockStart?: number) {
  const db = new GymLogDB(`gymlog-test-${crypto.randomUUID()}`);
  const clock = createTestClock(clockStart);
  const repos = createRepositories(db, clock);
  return { db, clock, repos, dispose: () => db.delete() };
}
