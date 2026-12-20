import {ShieldAlert, ShieldCheck, LockKeyhole, LockKeyholeOpen, UserRound} from 'lucide-react'
import { scenarios, type Scenario, type Frame, type Snapshot } from './simulation'

function Storage({safe,resource}:{safe:boolean;resource:string}){
  const key=safe?'green':'pink'
  return <svg className="storage" viewBox="0 0 112 116" aria-hidden="true">
    <defs>
      <linearGradient id={key}>
        <stop stopColor="currentColor" stopOpacity=".4"/>
        <stop offset=".26" stopColor="currentColor" stopOpacity=".16"/>
        <stop offset=".8" stopColor="currentColor" stopOpacity=".06"/>
        <stop offset="1" stopColor="currentColor" stopOpacity=".34"/>
      </linearGradient>
      <linearGradient id={key+'top'} x2=".6" y2="1">
        <stop stopColor="currentColor" stopOpacity=".64"/>
        <stop offset="1" stopColor="currentColor" stopOpacity=".18"/>
      </linearGradient>
    </defs>
    {[65,42,19].map((y,i)=><g key={y} transform={'translate(56 '+y+')'}>
      <path d="M-39 0v18a39 13 0 0 0 78 0V0" fill="#12161f"/>
      <path d="M-39 0v18a39 13 0 0 0 78 0V0" fill={'url(#'+key+')'} stroke="currentColor" strokeWidth="1.5"/>
      <ellipse rx="39" ry="13" fill="#14161e" stroke="currentColor" strokeWidth="1.5"/>
      <ellipse rx="39" ry="13" fill={'url(#'+key+'top)'} />
      <circle cx="24" cy="18" r="2" fill="currentColor"/>
      <circle cx="30" cy="16" r="1.6" fill="currentColor"/>
    </g>)}
    <text x="56" y="114" textAnchor="middle" fontSize="12" fontWeight="550" fill="currentColor">{resource}</text>
  </svg>
}

// Five paths illustrate the flow. The event log lists every individual request.
function Wires({safe,active,progress}:{safe:boolean;active:boolean;progress:number}){
  const paths=Array.from({length:5},(_,i)=>{
    const y=20+i*33
    return safe ? 'M50 '+y+' C153 '+y+',128 86,219 86 S303 86,392 86'
      : 'M50 '+y+' C174 '+y+',234 '+(86+(i-2)*10)+',392 '+(86+(i-2)*10)
  })
  return <svg viewBox="0 0 480 172" className="wires" aria-hidden="true">
    {paths.map((path,i)=>{
      const phase=active ? (progress*1.7+.21*i)%1 : [.61,.33,.76,.49,.22][i]
      const t=1-phase
      const x=safe? (phase<.5?50+338*phase:219+(phase-.5)*346)
        : 50*t**3+3*174*t*t*phase+3*234*t*phase**2+392*phase**3
      const p=safe?Math.min(1,(x-50)/169):phase
      const y=86+(i-2)*(33+(safe?-33:-23)*p*p*(3-2*p))
      return <g key={i}>
        <path d={path} fill="none" stroke="currentColor" opacity={safe&&i!==2?.36:.55} strokeWidth="1.4"/>
        <path d={path} fill="none" stroke="currentColor" opacity=".55" strokeWidth="1" strokeDasharray="1 7"/>
        <circle r="11" cx="34" cy={20+i*33} fill="currentColor" opacity=".10"/>
        <circle r="11" cx="34" cy={20+i*33} fill="none" stroke="currentColor" strokeOpacity=".48"/>
        <UserRound x="27.5" y={13.5+i*33} width="13" height="13" strokeWidth="2"/>
        <circle className="pulse" cx={x} cy={y} r="4" fill="currentColor"/>
        <circle cx={x} cy={y} r="1.7" fill="#fff"/>
      </g>
    })}
    {safe&&<g transform="translate(220,86)"><rect x="-20" y="-20" width="40" height="40" rx="11" fill="#11302f" stroke="currentColor"/><LockKeyhole x="-10" y="-10" width={20} height={20}/></g>}
  </svg>
}

type Props = {safe:boolean;scenario:Scenario;frame?:Frame;running:boolean;progress:number;finished:boolean}
export function Flow({safe,scenario,frame,running,progress,finished}:Props){
  const meta=scenarios[scenario]
  const state:Snapshot=frame?.[safe?'safe':'unsafe']??{value:meta.initial,accepted:0,rejected:0,errors:0}
  const counter=scenario==='counter'
  const icon=safe?<ShieldCheck/>:<ShieldAlert/>
  const tag=state.errors?'Race detected':finished?'Consistent':running?'Running':frame?'Paused':'Ready'
  const values=counter?[[state.accepted,'Writes'],[state.value,'Counted'],[state.errors,meta.failure]]
    :[[state.accepted,meta.success],[state.rejected,'Rejected'],[state.errors,meta.failure]]
  return <section className={'panel comparison '+(safe?'safe':'unsafe')}>
    <div className="cardHeading">
      <span className="tile">{icon}</span>
      <div><h2>{safe?'Protected':'Unprotected'}</h2>
        <span className="method">{safe?(counter?'Atomic increment':'Compare and swap'):(counter?'Read, add, write':'Check then write')}</span>
      </div>
      <span className={'badge '+(!finished&&!state.errors?'pending':!state.errors?'good':'')}>{tag}</span>
    </div>
    <div className="diagram" aria-hidden="true">
      <Wires safe={safe} active={running} progress={progress} />
      <Storage safe={safe} resource={meta.resource}/>
    </div>
    <div className="metrics">
      {values.map(([value,label],i)=><div key={label}>
        <strong className={(i===0&&safe)||(i===2&&!safe&&state.errors)?'accent':''}>{value}</strong>
        <span>{label}</span>
      </div>)}
    </div>
  </section>
}
