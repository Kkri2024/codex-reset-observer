import { elapsed, ReadingTime } from './ReadingTime';
import { useRef, useState } from 'react';
import { ArrowDown, ChevronDown } from 'lucide-react';
import { formatTime, type Event, type Zone } from './data';
import { PUBLIC_HOME, publicStale } from './publicEvidence';
import { categories, labels, states, type Category, type Timeline } from './timeline';
import type { Reading } from './store';

type Props = {timeline:Timeline; reading:Reading; zone:Zone; now:number};
function freshness({reading,timeline,now}:Props) {
  const outcome = reading.requests.timeline.outcome;
  if (!timeline) return outcome==='waiting' ? '正在等待时间线数据…' : '时间线读取失败，请稍后刷新。';
  if (outcome==='failed') return '更新失败，本机缓存仅供历史参考';
  if (outcome==='waiting') return '等待更新，本机缓存仅供历史参考';
  if (publicStale(timeline.updated,now)) return '来源已过期或时间异常，仅供历史参考';
  return '';
}
function Stamp(props:Props) {
  const warning = freshness(props);
  return <div role="status" className={warning?'timeline-warning':'meta'}>
    {warning}{props.timeline && <>{warning && ' · '}更新于 {formatTime(props.timeline.updated,props.zone)}</>}
  </div>;
}
function Time({at,zone,dayOnly}:{at:string;zone:Zone;dayOnly?:boolean}) {
  return <time dateTime={at}>{formatTime(at,zone,dayOnly)}</time>;
}
function Source() {
  return <a href={PUBLIC_HOME} target="_blank" rel="noopener noreferrer">codex-reset.com</a>;
}
export function Overview({legacy,show,...props}:Props & {legacy:Event[];show:(kind:Category)=>void}) {
  const {timeline,zone}=props;
  const last=categories.map(kind=>timeline?.[kind].announcement?.at)
    .filter((at):at is string=>!!at && Date.parse(at)<=props.now)
    .sort((a,b)=>Date.parse(b)-Date.parse(a))[0];
  const age=last&&elapsed(last,props.now);
  return <section className="today-panel public-panel" aria-labelledby="today-title">
    <div className="today-heading"><h1 id="today-title">公共重置状态</h1>{age&&<span className="meta age">距上次公告已过 {age}</span>}<span className="meta independent">独立观察 · 非官方</span></div>
    <Stamp {...props}/>
    {categories.map(kind=>{
      const item=timeline?.[kind], latest=item?.latest, announcement=item?.announcement;
      const fallback=!latest && legacy.find(e=>!e.conflict && e.kind===kind);
      return <div className="reset-line" key={kind}>
        <h2>{labels[kind]}</h2>
        {latest ? <>
          <span className={'badge '+latest.status}>{states[latest.status]}</span>
          <div className="reset-description">
            <div className="reset-time"><ReadingTime at={latest.at} zone={zone} now={props.now}/></div>
            {latest.status==='preview' && <p>预告时间不代表已经生效。</p>}
            {latest.status==='observed' && <p>仅代表来源监测账户的情况。</p>}
            {latest.status==='uncertain' && item.historyAnnouncement
              ? <p>历史来源将同一原帖列为公告，主时间线尚未确认。</p>
              : announcement && latest!==announcement && <p>主时间线最近公告 <Time at={announcement.at} zone={zone}/></p>}
            {latest.effective && <p>来源注明生效时间 <Time at={latest.effective} zone={zone}/></p>}
            {item.conflict && <p className="warning">同帖来源有差异，请核对证据。</p>}
          </div>
          <div className="reset-actions">
            {latest.url && <a target="_blank" rel="noopener noreferrer" href={latest.url}>查看原帖 ↗</a>}
            <button className="text-button" aria-label={labels[kind]+' · 核对证据'} aria-controls="timeline-proof" onClick={()=>show(kind)}>核对证据 <ArrowDown size={14}/></button>
          </div>
        </> : <div className="reset-fallback">
          {timeline && <p>时间线尚未收录此类记录，未收录不代表未发生。</p>}
          {fallback ? <p>历史参考 · {fallback.origins.map(id=>`codexreset.${id}`).join('、')} <Time at={fallback.at} zone={zone} dayOnly={fallback.dayOnly}/> {fallback.url && <a href={fallback.url} target="_blank" rel="noopener noreferrer">查看来源 ↗</a>}</p>
            : !timeline && (props.reading.requests.timeline.outcome==='waiting'?<div className="waiting-line"/>:<p>当前状态未知</p>)}
        </div>}
      </div>;
    })}
    <p className="footnote">赠送次数通常需自行使用。实际到账以个人账户为准。<br/>数据：<Source/></p>
  </section>;
}

export function useEvidenceNavigation() {
  const ref=useRef<HTMLDetailsElement>(null);
  const [filter,setFilter]=useState<Category|'all'>('all');
  const [limit,setLimit]=useState(6);
  function select(kind:Category|'all') { setFilter(kind); setLimit(6); }
  function show(kind:Category) {
    select(kind);
    const panel=ref.current;
    if (!panel) return;
    panel.open=true;
    panel.querySelector('summary')?.focus({preventScroll:true});
    panel.scrollIntoView({block:'start'});
  }
  return {ref,filter,limit,setLimit,select,show};
}

export function TimelineEvidence({nav,historyReady,...props}:Props & {nav:ReturnType<typeof useEvidenceNavigation>;historyReady:boolean}) {
  const {zone,timeline}=props;
  const groups=(nav.filter==='all'?timeline?.groups:timeline?.[nav.filter].groups)??[];
  return <details id="timeline-proof" className="evidence-details" ref={nav.ref}>
    <summary>时间线证据 <ChevronDown size={16} aria-hidden="true"/></summary>
    <Stamp {...props}/>
    <p>数据：<Source/> · 按原帖核对，记录数不代表发放次数。此处独立于历史筛选、日历、导出和间隔统计。</p>
    {!historyReady && <p className="warning">历史接口未更新，对照记录可能缺失或来自缓存。</p>}
    <div className="tabs" role="group" aria-label="证据类别">
      {(['all',...categories] as const).map(k=><button key={k} aria-pressed={nav.filter===k} onClick={()=>nav.select(k)}>{k==='all'?'全部':labels[k]}</button>)}
    </div>
    {timeline && !groups.length && <p>此类别暂无可核对的时间线记录，可切换类别或稍后刷新。</p>}
    {groups.slice(0,nav.limit).map(({records,history,conflict},index)=>
      <article className="proof-group" key={records[0].id+':'+index}>
        {conflict && <strong className="warning">同帖分类或同类时间有差异</strong>}
        {records.map((r,i)=><div className="proof-row" key={i}>
          <strong>{labels[r.kind]} · {states[r.status]}</strong><Time at={r.at} zone={zone}/><Source/>
          {r.url?<a href={r.url} target="_blank" rel="noopener noreferrer">查看原帖 ↗</a>:<span>无原帖链接</span>}
          {r.effective && <span>来源注明生效时间 <Time at={r.effective} zone={zone}/></span>}
        </div>)}
        {history.map((e,i)=><div className="proof-row" key={i}>
          <span>{labels[e.kind]} · {e.timeBasis==='observation'?'观察':e.timeBasis==='announcement'?'公告':'来源记录'}</span>
          <Time at={e.at} zone={zone} dayOnly={e.dayOnly}/>
          <span>codexreset.{e.origins[0]}</span><a href={e.url} target="_blank" rel="noopener noreferrer">历史原帖 ↗</a>
        </div>)}
      </article>)}
    {groups.length>nav.limit && <button className="secondary" onClick={()=>nav.setLimit(n=>n+6)}>更多证据</button>}
  </details>;
}
