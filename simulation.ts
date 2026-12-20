export type Scenario = 'seat'|'sale'|'counter'
export type Snapshot = {value:number;accepted:number;rejected:number;errors:number}
export type Frame = {
  time:number; id:number; phase:'read'|'write'; read:number; safeRead:number
  applied:boolean|null; safeApplied:boolean|null; unsafe:Snapshot; safe:Snapshot
}
export type Trace = {scenario:Scenario;count:number;delay:number;initial:number;frames:Frame[]}
export const scenarios = {
  seat:{name:'Seat booking',resource:'Seat A1',initial:1,action:'book the last seat',failure:'Overbooked',success:'Confirmed',
    explanation:'Each request checks whether seat A1 is available. Several readers can see the same free seat before the first booking commits. The atomic operation lets only one request claim it.'},
  sale:{name:'Flash sale',resource:'Inventory',initial:3,action:'buy from a stock of three items',failure:'Oversold',success:'Orders',
    explanation:'Three units are available. A stale stock value lets multiple buyers claim the same unit. The protected version reads the latest quantity and retries when a competing write wins.'},
  counter:{name:'View counter',resource:'Views',initial:0,action:'increment the same page counter',failure:'Lost updates',success:'Counted',
    explanation:'Each visit should add one view. Two requests that read 0 can both store 1. An atomic increment combines the read and write so neither visit disappears.'}
}
export const engineMode = new URLSearchParams(location.search).get('engine')==='api' ? 'api' : 'wasm'
async function initialize(){
  if(engineMode==='api') return async(s:Scenario,n:number,d:number):Promise<Trace>=>{
    const r=await fetch('./api/run?scenario='+s+'&count='+n+'&delay='+d)
    if(!r.ok) throw Error('API unavailable')
    return r.json()
  }
  const modulePath='./_framework/dotnet.js'
  const {dotnet}=await import(modulePath)
  const runtime=await dotnet.create()
  const exports=await runtime.getAssemblyExports('RaceLab.dll')
  return async(s:Scenario,n:number,d:number):Promise<Trace>=>JSON.parse(exports.Browser.Run(s,n,d))
}
let engine:ReturnType<typeof initialize>|undefined
export async function execute(s:Scenario,n:number,d:number){
  engine??=initialize()
  const run=await engine
  return run(s,n,d)
}
export function csv(t:Trace){
  const rows=t.frames.map(x=>[x.time,x.id,x.phase,x.read,x.safeRead,x.applied,x.safeApplied,x.unsafe.value,x.safe.value,x.unsafe.errors,x.safe.errors].join(','))
  const data='ms,request,phase,unsafe_read,safe_read,unsafe_applied,safe_applied,unsafe_value,safe_value,unsafe_errors,safe_errors\n'+rows.join('\n')
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([data],{type:'text/csv'}))
  a.download='racelab-'+t.scenario+'-'+t.count+'-'+t.delay+'ms.csv'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
