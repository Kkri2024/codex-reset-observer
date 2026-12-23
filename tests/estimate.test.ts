import { describe, expect, it } from 'vitest';
import { DAY, estimateNext } from '../src/estimate';
import type { Timeline } from '../src/timeline';
const epoch = Date.parse('2026-01-01T00:00:00Z');
const now = epoch + 100 * DAY;
const record = (day: number, status = 'observed', kind = 'global') => ({ at: new Date(epoch + day * DAY).toISOString(), status, kind });
const group = (records: ReturnType<typeof record>[], conflict = false) => ({ records, conflict });
const timeline = (...groups: ReturnType<typeof group>[]) => ({ global: { groups } }) as unknown as Timeline;
describe('estimateNext', () => {
  it('needs at least three intervals for a forecast', () => {
    expect(estimateNext(timeline(), now)).toEqual({ last: null, target: null, sample: 0 });
    expect(estimateNext(timeline(group([record(0)]), group([record(7)]), group([record(14)])), now)).toEqual({ last: epoch + 14 * DAY, target: null, sample: 2 });
  });
  it('uses the median of at most five most recent distinct intervals', () => {
    const groups = [0, 4, 10, 17, 25, 34, 44].map(day => group([record(day)]));
    expect(estimateNext(timeline(...groups), now)).toEqual({ last: epoch + 44 * DAY, target: epoch + 52 * DAY, sample: 5 });
  });
  it('ignores conflicts, non-observed, non-global, future and duplicate readings', () => {
    const groups = [0, 7, 14, 21].map(day => group([record(day)]));
    groups.push(group([record(21)]), group([record(50)], true), group([record(60, 'preview')]), group([record(70, 'observed', 'banked')]), group([record(101)]));
    expect(estimateNext(timeline(...groups), now)).toEqual({ last: epoch + 21 * DAY, target: epoch + 28 * DAY, sample: 3 });
  });
  it('averages the middle two intervals for an even sample', () => {
    const groups = [0, 4, 10, 18, 28].map(day => group([record(day)]));
    expect(estimateNext(timeline(...groups), now)).toEqual({ last: epoch + 28 * DAY, target: epoch + 35 * DAY, sample: 4 });
  });
});
