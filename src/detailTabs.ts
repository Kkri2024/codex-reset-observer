export type DetailTab = 'tibo' | 'history' | 'sources';
export const detailTabs: {id:DetailTab; label:string}[] = [
  {id:'tibo',label:'动态'}, {id:'history',label:'历史'}, {id:'sources',label:'来源'}
];
export function detailTabFromHash(hash:string):DetailTab {
  const id=hash.replace(/^#/,'');
  if(id==='history'||id==='timeline-proof') return 'history';
  if(id==='sources'||id==='forecast') return 'sources';
  return 'tibo';
}
export function nextDetailTab(current:DetailTab,key:string):DetailTab|null {
  const i=detailTabs.findIndex(tab=>tab.id===current);
  const j=key==='ArrowRight'?(i+1)%detailTabs.length:key==='ArrowLeft'?(i+detailTabs.length-1)%detailTabs.length:key==='Home'?0:key==='End'?detailTabs.length-1:-1;
  return j<0?null:detailTabs[j].id;
}
