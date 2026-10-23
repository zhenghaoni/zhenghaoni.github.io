export function dateKey(t,tz){return new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit'}).format(t);}
export function clock(t,tz){return new Intl.DateTimeFormat('en-GB',{timeZone:tz,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(t);}
export function buildDays(start,end,tz){
 const days=[];let a=start,key=dateKey(a,tz);
 // Probe every 30 min, then bisect day changes. Handles DST and partial edge days.
 for(let t=Math.min(start+1800000,end);;t=Math.min(t+1800000,end)){
  if(t===end || dateKey(t,tz)!==key){
   let boundary=t;
   if(t!==end){let lo=Math.max(a,t-1800000),hi=t;while(hi-lo>1){let mid=Math.floor((lo+hi)/2);if(dateKey(mid,tz)===key)lo=mid;else hi=mid;}boundary=hi;}
   days.push({start:a,end:boundary,key});a=boundary;key=dateKey(a,tz);
  }
  if(t===end)break;
 }
 return days;
}
export function segments(day,busy){
 const out=[];let cursor=day.start;
 for(const b of busy){const a=Math.max(b.start,day.start),z=Math.min(b.end,day.end);if(a>=z)continue;if(cursor<a)out.push({start:cursor,end:a,busy:false});out.push({start:a,end:z,busy:true});cursor=z;}
 if(cursor<day.end)out.push({start:cursor,end:day.end,busy:false});return out;
}
