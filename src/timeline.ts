import type { Event } from './data';
import { normalizeTimeline, type PublicRecord } from './publicEvidence';

export type Category = PublicRecord['kind'];
export const categories = ['banked','global'] as const;
export const labels = {banked:'赠送重置次数', global:'公共额度重置', signal:'待确认'};
export const states = {announced:'公告', preview:'预告', observed:'第三方观察', uncertain:'待核实记录'};

interface Group {
  records: PublicRecord[];
  history: Event[];
  conflict: boolean;
}

function basis(row: PublicRecord | Event) {
  if ('origins' in row) return row.dayOnly ? null : row.timeBasis;
  if (row.status === 'observed') return 'observation';
  if (row.status === 'announced' || row.status === 'preview') return 'announcement';
  return null;
}

function differs(a: PublicRecord | Event, b: PublicRecord | Event) {
  if (a.kind !== b.kind) return true;
  const type = basis(a);
  return (type === 'announcement' || type === 'observation') && type === basis(b)
    && Math.abs(Date.parse(a.at)-Date.parse(b.at)) > 60000;
}

export function buildTimeline(raw: unknown, history: Event[]) {
  let timeline: ReturnType<typeof normalizeTimeline>;
  try { timeline = normalizeTimeline(raw); } catch { return null; }
  const groups: Group[] = [];
  const byId = new Map<string,Group>();
  for (const record of timeline.entries) {
    // Only normalizeTimeline's verified author + ID links can join records.
    let group = record.url ? byId.get(record.id) : undefined;
    if (!group) {
      group = {records:[],history:[],conflict:false};
      groups.push(group);
      if (record.url) byId.set(record.id,group);
    }
    group.records.push(record);
  }
  for (const e of history) {
    const id = /^https:\/\/(?:www\.)?(?:twitter|x)\.com\/thsottiaux\/status\/(\d{10,25})\/?(?:[?#].*)?$/i.exec(e.url)?.[1];
    const group = id && byId.get(id);
    if (!group || group.history.some(h => h.at===e.at && h.kind===e.kind && h.timeBasis===e.timeBasis &&
        h.dayOnly===e.dayOnly && h.origins[0]===e.origins[0])) continue;
    group.history.push(e);
  }
  for (const group of groups) {
    const rows = [...group.records,...group.history];
    group.conflict = rows.some((a,i) => rows.slice(i+1).some(b => differs(a,b)));
  }
  function category(kind: Category) {
    const records = timeline.entries.filter(e => e.kind===kind);
    const latest = records[0];
    const announcement = records.find(e => e.status==='announced');
    const relevant = groups.filter(g => g.records.some(r => r.kind===kind));
    const conflict = relevant.some(g => g.conflict && g.records.some(r => r===latest || r===announcement));
    const latestGroup = relevant.find(g => g.records.includes(latest));
    const historyAnnouncement = latestGroup?.history.find(e => e.kind===kind && e.timeBasis==='announcement');
    return {latest,announcement,historyAnnouncement,groups:relevant,conflict};
  }
  return {updated:timeline.updated,banked:category('banked'),global:category('global'),groups};
}
export type Timeline = ReturnType<typeof buildTimeline>;
