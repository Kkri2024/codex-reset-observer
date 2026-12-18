import {describe,expect,it} from 'vitest';
import {buildTimeline} from '../src/timeline';
import {normalize,type Event} from '../src/data';
import {PUBLIC_ID} from '../src/publicEvidence';

const at='2026-11-26T07:26:16Z',id='2125853628250599730';
const credit={announced_at:at,type:'credits',banked_grant:true,id,url:'https://x.com/thsottiaux/status/'+id};
const observation={type:'credits',announced_at:'2026-11-26T06:01:43Z',source:'observed',banked_state:'available',id:'sensor'};
const history:Event={at,id,kind:'banked',title:'',status:'recorded',scope:'',evidence:'',origins:['dev'],timeBasis:'announcement',dayOnly:false,url:'https://twitter.com/thsottiaux/status/'+id+'?s=1'};
const raw=(...events:unknown[])=>({updated_at:'2026-12-18T00:00:00Z',events});
describe('timeline evidence',()=>{
  it('keeps the two grant posts and the unlinked observation separate from statistics',()=>{
    const data=raw(observation,credit,{...credit,id:id+'1',url:credit.url+'1',announced_at:'2026-11-26T02:50:10Z'});
    const t=buildTimeline(data,[history,history])!;
    expect(t.banked.latest.at).toBe(at);
    expect(t.groups.map(g=>g.history.length)).toEqual([1,0,0]);
    expect(t.groups[1].records[0].url).toBe('');
    expect(normalize(PUBLIC_ID,{timeline:data}).events).toEqual([]);
  });
  it('keeps announcement and later observation of the same post without a time conflict',()=>{
    const t=buildTimeline(raw(credit,{...observation,id,url:credit.url,announced_at:'2026-11-27T00:00:00Z'}),[history])!;
    expect(t.groups).toHaveLength(1);
    expect(t.banked.latest.status).toBe('observed');
    expect(t.banked.announcement?.at).toBe(at);
    expect(t.banked.conflict).toBe(false);
  });
  it('flags classification and time differences only for comparable timestamps',()=>{
    const check=(patch:Partial<Event>)=>buildTimeline(raw(credit),[{...history,...patch}])!.banked.conflict;
    expect(check({kind:'global'})).toBe(true);
    expect(check({at:'2026-11-26T07:27:16Z'})).toBe(false);
    expect(check({at:'2026-11-26T07:27:17Z'})).toBe(true);
    expect(check({dayOnly:true,at:'2026-11-26'})).toBe(false);
    expect(check({timeBasis:'observation',at:'2026-11-27T00:00:00Z'})).toBe(false);
  });
  it('does not infer an announcement from preview or from a history label alone',()=>{
    const t=buildTimeline(raw({...credit,preview:true}),[history])!;
    expect(t.banked.latest.status).toBe('preview');
    expect(t.banked.announcement).toBeUndefined();
    const pending=buildTimeline(raw({...credit,banked_grant:false}),[history])!;
    expect(pending.banked.latest.status).toBe('uncertain');
    expect(pending.banked.historyAnnouncement).toBe(history);
  });
  it('rejects similar links and never groups observations by proximity or sensor ID',()=>{
    const t=buildTimeline(raw(credit,observation,observation),[history.url.replace('thsottiaux','other'),credit.url+'/photo/1'].map(url=>({...history,url})))!;
    expect(t.groups).toHaveLength(3);
    expect(t.groups[0].history).toHaveLength(0);
  });
  it('distinguishes malformed and empty responses',()=>{
    expect(buildTimeline({},[])).toBeNull();
    expect(buildTimeline(raw(),[])?.groups).toEqual([]);
  });
});
