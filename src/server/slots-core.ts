export type Interval = { start:number; end:number };
export function availableSlots(windows:Interval[], busy:Interval[], duration:number, step:number, earliest:number) {
  if (![duration,step].every(value=>Number.isFinite(value)&&value>0)) throw new RangeError("Invalid slot duration or step");
  const results=new Set<number>();
  for(const window of windows) {
    for(let start=window.start;start+duration<=window.end;start+=step) {
      const end=start+duration;
      if(start>=earliest&&!busy.some(item=>start<item.end&&item.start<end)) results.add(start);
    }
  }
  return [...results].sort((a,b)=>a-b);
}
