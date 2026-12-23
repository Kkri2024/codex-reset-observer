import { ReadingTime } from './ReadingTime';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, ChevronDown, Filter } from 'lucide-react';
import { formatTime, type Zone } from './data';
import { advanceAlerts, normalizeAudit, normalizeFeed, PUBLIC_HOME, publicStale, type AlertCursor } from './publicEvidence';
import type { Reading } from './store';

function Link({href,children}:{href:string;children:React.ReactNode}) {
  return <a href={href} target="_blank" rel="noopener noreferrer">{children} <ArrowUpRight size={14} aria-hidden="true"/></a>;
}
function Credit() { return <p className="footnote">数据：<Link href={PUBLIC_HOME}>codex-reset.com</Link></p>; }
function readPart<T>(raw:unknown, parse:(raw:unknown)=>T):T|null { try { return parse(raw); } catch { return null; } }
function PartState({reading,part,updated,stale,zone}:{reading:Reading;part:string;updated:string|null;stale:boolean;zone:Zone}) {
  const request=reading.requests[part], fetched=reading.parts[part]?.fetchedAt;
  const state=request?.outcome==='failed'?(fetched?'读取失败 · 本机缓存':'读取失败'):
    request?.outcome==='success'?(stale?'已连接 · 来源数据过期或时间异常':'本次读取成功'):
    fetched?'本机缓存 · 等待更新':'等待更新';
  const warning=request?.outcome!=='success'||stale;
  return <p className="meta public-source-state">
    {warning&&state}{updated&&<>{warning&&' · '}更新于 {formatTime(updated,zone)}</>}
  </p>;
}
export function PublicUpdates({reading,zone,now}:{reading:Reading;zone:Zone;now:number}) {
  const feedRaw=reading.parts.feed?.raw;
  const feed=useMemo(()=>readPart(feedRaw,normalizeFeed),[feedRaw]);
  const [filter,setFilter]=useState('全部');
  const posts=feed?.posts.filter(post=>filter==='全部'||post.relevant===(filter==='已确认'))??[];
  const feedStale=!feed||feed.stale||publicStale(feed.updated,now);
  const feedCurrent=!feedStale&&reading.requests.feed?.outcome==='success';
  const openedAt=useRef(Date.now()), cursor=useRef<AlertCursor|null>(null), [unread,setUnread]=useState(0), [showAll,setShowAll]=useState(false);
  useEffect(()=>{
    if (!feed || !feedCurrent || feed.inconsistent || document.visibilityState!=='visible') return;
    const next=advanceAlerts(cursor.current,feed.posts,openedAt.current);
    cursor.current=next.cursor;
    if(next.added.length) setUnread(n=>n+next.added.length);
  },[feed,feedCurrent,reading.requests.feed]);
  return <>
    <section id="tibo" aria-labelledby="tibo-title">
      <div className="section-head">
        <div><h2 id="tibo-title">Tibo 重置动态</h2>
          <PartState reading={reading} part="feed" updated={feed?.updated??null} stale={feedStale} zone={zone}/>
        </div>
        </div><details className="feed-more"><summary>筛选动态{filter!=='全部'?` · ${filter}`:''} <ChevronDown size={16}/></summary><div className="feed-filter" role="group" aria-label="按重置相关性筛选">
          <span className="meta">重置相关性</span>
          {['全部','已确认','待确认'].map(label=><button key={label} aria-pressed={filter===label}
            onClick={()=>{setFilter(label);setShowAll(false);}}>{label}</button>)}
        </div>
      </details><div role="status" className={unread?'new-post-notice':''}>{unread>0&&<><strong>发现 {unread} 条新的重置相关动态</strong> <button className="secondary" onClick={()=>setUnread(0)}>标为已读</button></>}</div>
      {feed?.inconsistent ? <p className="notice">同一帖子存在内容或时间冲突，已隐藏冲突记录并暂停本次提醒。</p>:null}
      {feed&&feed.scope!=='timeline'&&<p className="notice">当前来源只提供部分动态，可能缺少帖子或回复。</p>}
      {posts.length?<ul className="public-list">{posts.slice(0,showAll?12:3).map(post=><li key={post.id} className={post.relevant?undefined:"pending"}>
        <div className="public-row-head">
          <div className="post-tags"><span className="post-type">{post.reply?'回复':'帖子'}</span>
            <span className={'badge '+(post.relevant?'announced':'uncertain')}>{post.relevant?'重置相关':'相关性待确认'}</span>
          </div>
          <ReadingTime at={post.at} zone={zone} now={now}/>
        </div>
        {post.translation?<p className="post-quote"><span className="meta">译文</span>　{post.translation}</p>:<p className="post-quote" lang="en">{post.text}</p>}
        {post.translation&&post.translation!==post.text&&<details className="original">
          <summary>英文原文 <ChevronDown size={14} aria-hidden="true"/></summary>
          <p className="post-quote" lang="en">{post.text}</p>
        </details>}
        <div className="post-links"><Link href={post.url}>查看原帖</Link>{post.parent&&<Link href={`https://x.com/i/web/status/${post.parent}`}>查看被回复帖</Link>}</div>
      </li>)}</ul>:!feed&&reading.requests.feed?.outcome==='waiting'?<div className="waiting-line"/>:
        <div className="feed-empty" role="status"><Filter size={18} aria-hidden="true"/>
          {feed?.posts.length?<>没有符合此筛选的动态。<button className="secondary" onClick={()=>setFilter('全部')}>查看全部</button></>:'当前没有可显示的动态，请稍后刷新。'}
        </div>}
      {posts.length>3&&<button className="secondary feed-toggle" onClick={()=>setShowAll(v=>!v)}>{showAll?'收起动态':`查看全部 ${Math.min(posts.length,12)} 条动态`}</button>}
      <Credit/>
    </section>
  </>;
}

export function ForecastEvidence({reading,legacy,zone,now}:{reading:Reading;legacy:Reading[];zone:Zone;now:number}) {
  const raw=reading.parts.audit?.raw;
  const audit=useMemo(()=>readPart(raw,normalizeAudit),[raw]);
  return <section id="forecast" aria-labelledby="forecast-title">
    <div className="section-head"><h2 id="forecast-title">重置估算</h2><span className="meta">实验性参考</span></div>
    <p className="notice"><strong>目前不可可靠估算未来 24 或 48 小时的公共重置概率。</strong></p>
    <PartState reading={reading} part="audit" updated={audit?.updated??null} stale={!audit||publicStale(audit.updated,now)} zone={zone}/>
    <Credit/>
    <details className="evidence-details"><summary>查看依据</summary>
    {audit&&<p className="section-description">来源报告 {audit.sample} 个滚动回测样本；Brier 分数（越低越好）：模型 {audit.model}、朴素基线 {audit.naive}、历史发生率基线 {audit.rate}。{audit.model>=Math.min(audit.naive,audit.rate)?'模型未超过两条基线。':'来源分数未经过本站独立复现。'} 重置基准：{formatTime(audit.basis,zone)}。</p>}
    <p className="footnote">本站未独立复现回测或验证历史覆盖。旧来源的更新时间、历史样本和方法仍可查看。</p>
    {legacy.map(r=><details className="forecast-unavailable" key={r.source.id}>
      <summary>{r.source.name} · 旧估算依据</summary>
      <div className="forecast-expanded">
        <p>{r.payload?.forecast?.explanation||'没有可核对的估算说明。'}</p>
        <p>上游更新于 {formatTime(r.payload?.forecast?.at??null,zone)} · 重置基准：{formatTime(r.payload?.forecast?.basisAt??null,zone)}</p>
        {r.payload?.forecast?.sample!=null&&<p>来源样本数：{r.payload.forecast.sample}</p>}
        <Link href={r.payload?.forecast?.methodUrl||r.source.home}>来源说明</Link>
      </div>
    </details>)}
    </details>
  </section>;
}
