import { formatTime, type Zone } from './data';

export function elapsed(at:string,now:number) {
  const minutes=Math.floor((now-Date.parse(at))/60000);
  if (!Number.isFinite(minutes)||minutes<0) return null;
  if (minutes<1) return '不到 1 分钟';
  if (minutes<60) return minutes+' 分钟';
  if (minutes<1440) return Math.floor(minutes/60)+' 小时';
  return Math.floor(minutes/1440)+' 天';
}

export function ReadingTime({at,zone,now}:{at:string;zone:Zone;now:number}) {
  const age=elapsed(at,now);
  return <time dateTime={at}>{formatTime(at,zone)}{age&&<span className="relative"> · {age}前</span>}</time>;
}
