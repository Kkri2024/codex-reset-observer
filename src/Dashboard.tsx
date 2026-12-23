import { formatTime, type Zone } from './data';
import { DAY, estimateNext } from './estimate';
import type { Timeline } from './timeline';
export function Dashboard({ timeline, zone, now, loading }: { timeline: Timeline; zone: Zone; now: number; loading: boolean }) {
  const { last, target, sample } = estimateNext(timeline, now);
  const pending = loading && last === null;
  const lastIso = last === null ? null : new Date(last).toISOString();
  const targetIso = target === null ? null : new Date(target).toISOString();
  const days = target === null ? null : Math.ceil((target - now) / DAY);
  return <section className="reset-dashboard" aria-labelledby="dashboard-title">
    <div className="dashboard-label"><span><i aria-hidden="true" /> RESET OBSERVER / 01</span><span>公共额度 · {zone === 'UTC' ? 'UTC' : 'UTC+8'}</span></div>
    <div className="instrument">
      <div className="instrument-main">
        <h1 id="dashboard-title">下一次重置 <span>预计</span></h1>
        <div className="countdown">{pending ? '读取中…' : days === null ? '暂无预计' : days <= 0 ? '等待新记录' : <>还有 <strong>{days}</strong> 天</>}</div>
        <p className="target-date">{targetIso ? <>预计日期 <time dateTime={targetIso}>{new Intl.DateTimeFormat('zh-CN', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(targetIso))}</time>{days !== null && days <= 0 ? ' · 已过预计时间' : ''}</> : pending ? '正在读取公开记录' : '记录不足，暂时无法推算'}</p>
      </div>
      <div className="last-reading"><span>最近一次 · 公开观测</span><strong>{lastIso ? <time dateTime={lastIso}>{formatTime(lastIso, zone)}</time> : pending ? '读取中…' : '暂无记录'}</strong><small>公共额度重置</small></div>
    </div>
    <div className="dashboard-caption"><span>按最近 {sample || '—'} 个公开观测间隔的中位数推算</span><span>非个人额度</span></div>
  </section>;
}
