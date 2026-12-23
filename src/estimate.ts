import type { Timeline } from './timeline';
export const DAY = 24 * 60 * 60 * 1000;
export function estimateNext(timeline: Timeline, now: number) {
  const times = (timeline?.global.groups ?? [])
    .filter(group => !group.conflict)
    .map(group => group.records.filter(record => record.kind === 'global' && record.status === 'observed')
      .map(record => Date.parse(record.at)).filter(time => Number.isFinite(time) && time <= now).sort((a, b) => b - a)[0])
    .filter((time): time is number => time !== undefined).sort((a, b) => b - a);
  const unique = [...new Set(times)];
  const last = unique[0] ?? null;
  const recent = unique.slice(0, 6);
  const gaps = recent.slice(1).map((time, i) => recent[i] - time).filter(gap => gap > 0).sort((a, b) => a - b);
  if (last === null || gaps.length < 3) return { last, target: null, sample: gaps.length };
  const middle = Math.floor(gaps.length / 2);
  const interval = gaps.length % 2 ? gaps[middle] : (gaps[middle - 1] + gaps[middle]) / 2;
  return { last, target: last + interval, sample: gaps.length };
}
