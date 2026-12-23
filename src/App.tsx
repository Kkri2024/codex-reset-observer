import { detailTabs, detailTabFromHash, nextDetailTab, type DetailTab } from './detailTabs';
import { Dashboard } from './Dashboard';
import { buildTimeline } from './timeline';
import { Overview, TimelineEvidence, useEvidenceNavigation } from './TimelineView';
import { PublicUpdates, ForecastEvidence } from './PublicUpdates';
import { PUBLIC_ID } from './publicEvidence';
import { useEffect, useMemo, useState } from 'react';
import { Activity,ArrowUpRight,ChevronDown,RefreshCw } from 'lucide-react';
import { formatTime,mergeEvents,type Zone } from './data';
import { sourceState,type Reading } from './store';
import { useReadings } from './useReadings';
import { History } from './History';
import { Stats } from './Stats';
import {useFilters} from './historyState';
const requestLabels:Record<string,string>={status:'最新状态',history:'历史记录',forecast:'预测',signal:'公开信号',feed:'Tibo 动态',timeline:'公共重置时间线',audit:'预测回测依据'};
function Out({href,children}:{href:string;children:React.ReactNode}){return href?<a href={href} target="_blank" rel="noopener noreferrer">{children}<ArrowUpRight size={14} aria-hidden="true"/></a>:null;}

function Navigation({current,go}:{current:DetailTab|'main';go:(id:DetailTab|'main')=>void}) {
  const links = [{id:'main',label:'最新'},...detailTabs] as const;
  return <nav aria-label="主要导航">{links.map(({id,label})=><a key={id} href={'#'+id} aria-current={id===current?'location':undefined} onClick={e=>{e.preventDefault();go(id);}}>{label}</a>)}</nav>;
}
export default function App(){
  const [tab,setTab] = useState<DetailTab>(()=>detailTabFromHash(window.location.hash));
  const [current,setCurrent] = useState<DetailTab|'main'>(()=>!window.location.hash||window.location.hash==='#main'?'main':detailTabFromHash(window.location.hash));
  useEffect(()=>{const sync=()=>{const hash=window.location.hash;setTab(detailTabFromHash(hash));setCurrent(!hash||hash==='#main'?'main':detailTabFromHash(hash));}; window.addEventListener('popstate',sync); window.addEventListener('hashchange',sync); return ()=>{window.removeEventListener('popstate',sync);window.removeEventListener('hashchange',sync);};},[]);
  useEffect(()=>{const hash=window.location.hash; const wrapper=document.getElementById(hash==='#timeline-proof'?'history-evidence':hash==='#forecast'?'forecast-disclosure':'') as HTMLDetailsElement | null; if(wrapper){wrapper.open=true; const target=document.getElementById(hash.slice(1)); if(target instanceof HTMLDetailsElement) target.open=true; requestAnimationFrame(()=>target?.scrollIntoView({block:'start'}));}},[]);
  function selectTab(next:DetailTab, scroll=false) {
    setTab(next); setCurrent(next);
    if(window.location.hash !== '#'+next) window.history.pushState(null,'','#'+next);
    if(scroll) requestAnimationFrame(()=>document.getElementById('more')?.scrollIntoView({block:'start',behavior:'smooth'}));
  }
  function go(id:DetailTab|'main') {
    if(id==='main'){setCurrent('main');window.history.pushState(null,'','#main'); document.getElementById('main')?.scrollIntoView({block:'start',behavior:'smooth'});}
    else selectTab(id,true);
  }
  function tabKey(e:React.KeyboardEvent, id:DetailTab) {
    const next=nextDetailTab(id,e.key);
    if(next){e.preventDefault();selectTab(next);document.getElementById('tab-'+next)?.focus();}
  }

  const {readings,loading,now,cacheWarning,refresh,remaining}=useReadings();
  const [filters,setFilters]=useFilters(),zone=filters.tz;
  const rawEvents=useMemo(()=>readings.flatMap(r=>r.payload?.events??[]),[readings]);
  const events=useMemo(()=>mergeEvents(rawEvents),[rawEvents]);
  const main=readings[0], publicReading=readings.find(r=>r.source.id===PUBLIC_ID)!;
  const raw=publicReading.parts.timeline?.raw;
  const timeline=useMemo(()=>buildTimeline(raw,rawEvents),[raw,rawEvents]);
  const nav=useEvidenceNavigation();
  const evidenceProps={timeline,reading:publicReading,zone,now};
  const historyReady=main.requests.history?.outcome==='success';
  const states=readings.map(sourceState);
  const sourceSummary=states.some(s=>s.includes('失败'))?'部分来源请求失败，详情见下方':states.some(s=>s.includes('缓存'))?'部分来源使用缓存或等待更新':states.every(s=>s.includes('成功'))?'各来源本次连接成功':'部分来源等待更新';
  const lastFetch=Math.max(0,...readings.flatMap(r=>Object.values(r.parts).map(p=>Date.parse(p.fetchedAt))));
  return <><a className="skip" href="#main">跳到主要内容</a><header className="site-header"><a className="brand" href="#main"><span className="brand-icon"><Activity size={20} aria-hidden="true"/></span>Codex 重置观察站</a><Navigation current={current} go={go}/><div className="header-controls"><label className="zone"><span className="sr-only">显示时区</span><select value={zone} onChange={e=>setFilters({tz:e.target.value as Zone})}><option value="Asia/Shanghai">北京时间 UTC+8</option><option value="UTC">协调世界时 UTC</option></select></label><button className="primary" disabled={loading||remaining>0} onClick={()=>void refresh()}><RefreshCw size={15} className={loading?'spin':''} aria-hidden="true"/>{loading?'刷新中…':remaining>0?`${remaining} 秒后可刷新`:'刷新数据'}</button></div></header><main id="main"><Dashboard timeline={timeline} zone={zone} now={now} loading={loading}/>
<section id="more" className="detail-card" aria-label="更多详情">
  <div className="detail-tabs" role="tablist" aria-label="详情分类">
    {detailTabs.map(({id,label})=><button type="button" role="tab" id={'tab-'+id} key={id} aria-selected={tab===id} aria-controls={'panel-'+id} tabIndex={tab===id?0:-1} onClick={()=>selectTab(id)} onKeyDown={e=>tabKey(e,id)}>{label}</button>)}
  </div>
  {cacheWarning&&<p className="notice">浏览器未允许保存缓存，当前数据仍可查看。</p>}
  <div role="tabpanel" id="panel-tibo" aria-labelledby="tab-tibo" hidden={tab!=='tibo'}>
    <PublicUpdates reading={publicReading} zone={zone} now={now}/>
  </div>
  <div role="tabpanel" id="panel-history" aria-labelledby="tab-history" hidden={tab!=='history'}>
    <History events={events} filters={filters} onChange={setFilters} available={historyReady}>{null}</History>
    <details className="aux-disclosure" id="history-evidence"><summary>公共状态与时间线证据 <ChevronDown size={16}/></summary>
      <Overview {...evidenceProps} legacy={events} show={nav.show}/>
      <TimelineEvidence {...evidenceProps} nav={nav} historyReady={historyReady}/>
    </details>
    <details className="stats-disclosure"><summary>重置间隔统计 <ChevronDown size={16}/></summary><Stats events={events} zone={zone} range={filters.range} onRange={range=>setFilters({range})} now={now}/></details>
  </div>
  <div role="tabpanel" id="panel-sources" aria-labelledby="tab-sources" hidden={tab!=='sources'}>
    <section id="sources" aria-labelledby="sources-title"><div className="section-head"><h2 id="sources-title">数据来源</h2><span className="meta" role="status">{loading?'正在请求…':lastFetch?`最近读取 ${formatTime(new Date(lastFetch).toISOString(),zone)}`:'尚未成功读取'}</span></div><p className="section-description"><strong>{sourceSummary}。</strong></p>{readings.map(r=><SourceRow key={r.source.id} r={r} zone={zone}/>)}<details className="reading-notes"><summary>来源与刷新说明</summary><p>来源可能共用上游，不等于多次独立核验。本机读取、上游更新和预测基准是不同时间；页面可见时每 5 分钟刷新。关闭页面后不采集。</p></details></section>
    <details className="aux-disclosure" id="forecast-disclosure"><summary>估算依据 <ChevronDown size={16}/></summary><ForecastEvidence reading={publicReading} legacy={readings.filter(r=>r.source.id!==PUBLIC_ID)} zone={zone} now={now}/></details>
  </div>
</section><footer><span><Activity size={16} aria-hidden="true"/>Codex 重置观察站</span><p>独立第三方工具，与 OpenAI 无隶属关系。</p></footer>
  </main></>;
}
function SourceRow({r,zone}:{r:Reading;zone:Zone}){return <details className="source-row"><summary><span>{r.source.name}</span><span className="source-summary-meta">{r.payload?.updated?`上游更新 ${formatTime(r.payload.updated,zone)}`:"暂无上游更新时间"}</span><span className="state">{sourceState(r)}</span><ChevronDown size={14} aria-hidden="true"/></summary><div className="source-expanded"><Out href={r.source.home}>打开来源网站</Out><p>上游更新于 {formatTime(r.payload?.updated??null,zone)}</p>{r.source.endpoints.map(ep=><div className="endpoint" key={ep.part}><strong>{requestLabels[ep.part]}</strong><span>{r.requests[ep.part]?.outcome==='success'?'本次连接成功':r.requests[ep.part]?.outcome==='failed'?'本次请求失败':r.parts[ep.part]?'本机缓存／等待更新':'等待更新'}</span><p>最近成功：{formatTime(r.parts[ep.part]?.fetchedAt??null,zone)}</p>{r.requests[ep.part]?.outcome==='failed'&&r.parts[ep.part]&&<p>显示本机缓存</p>}{r.requests[ep.part]?.error&&<p className="warning">{r.requests[ep.part].error}。可稍后刷新或查看来源网站。</p>}</div>)}</div></details>;}
