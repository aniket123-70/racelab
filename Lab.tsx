import {useEffect, useRef, useState} from 'react'
import {createRoot} from 'react-dom/client'
import {Activity, BookOpen, ChevronDown, CircleHelp, Code2, Download, Eye, Github, Link2, ListTree, Pause, Play, RotateCcw, ShoppingBag, SkipBack, SkipForward, Ticket, X, Lightbulb} from 'lucide-react'
import {scenarios, execute, engineMode, csv, type Frame, type Scenario, type Trace} from './simulation'
import {Flow} from './Flow'

const link='https://github.com/aniket123-70/racelab'
const ids=Object.keys(scenarios) as Scenario[]
const params=new URLSearchParams(location.search)
const selected=ids.find(k=>k===params.get('scenario'))??'seat'
const counts=[5,10,25,50,100]
const initialCount=counts.find(n=>n===Number(params.get('n')))??10
const input=Number(params.get('delay')??60)
const initialDelay=Number.isInteger(input)&&input>=0&&input<=100?input:60
const tabs=['Event log','C# code','Explanation']
const format=(id:number)=>'R'+String(id).padStart(2,'0')
function Wave(){
  return <svg className="wave" aria-hidden="true" viewBox="0 0 640 145" preserveAspectRatio="none">
    <defs>
      <linearGradient id="wave"><stop stopColor="#8565fd" stopOpacity="0"/><stop offset=".4" stopColor="#8f69ff"/><stop offset=".75" stopColor="#9f8cff"/><stop offset="1" stopColor="#7342e1" stopOpacity="0"/></linearGradient>
    </defs>
    {Array.from({length:24},(_,i)=><path key={i} fill="none" stroke="url(#wave)" strokeWidth="1.1" opacity={.24+.018*i}
      d={'M0 '+(60+i*3)+' C160 '+(20+i*5)+' 166 '+(218-i*6)+' 325 '+(73-i*1.6)+' S505 '+(150+i*1.6)+' 650 '+(15+i*1.7)}/>)}
  </svg>
}

function describe(e:Frame,protectedSide:boolean,counter:boolean){
  const snapshot=protectedSide?e.safeRead:e.read
  if(e.phase==='read') return 'Read '+snapshot+(counter?' views':' remaining')
  const ok=protectedSide?e.safeApplied:e.applied
  const result=protectedSide?e.safe:e.unsafe
  if(counter) return 'Stored '+result.value+(result.value===1?' view':' views')
  return ok?'Confirmed · '+result.value+' left':'Rejected · sold out'
}
const code={
 unsafe:`// Capture a snapshot at arrival
int snapshot = stock;
// Other requests may write here
if (snapshot > 0) {
    stock = snapshot - 1;
    return true;
}
return false;`,
 safe:`while (true) {
    int current = Volatile.Read(ref stock);
    if (current == 0) return false;
    if (Interlocked.CompareExchange(
        ref stock, current - 1, current
    ) == current) return true;
}`,
 lost:`int snapshot = views;
// Another view may arrive here
views = snapshot + 1;`,
 add:`Interlocked.Increment(ref views);`
}
function Examples({counter}:{counter:boolean}){
  return <div className="examples">{[0,1].map(i=><div key={i}>
    <h3>{i?'Protected':'Unprotected'}</h3>
    <pre><code>{counter?i?code.add:code.lost:i?code.safe:code.unsafe}</code></pre>
    </div>)}
    <a href={link+'/blob/main/Engine.cs'} target="_blank" rel="noreferrer">View full C# engine on GitHub</a>
  </div>
}
function Lab(){
  const [scenario,setScenario]=useState<Scenario>(selected)
  const [count,setCount]=useState(initialCount)
  const [delay,setDelay]=useState(initialDelay)
  const [trace,setTrace]=useState<Trace>()
  const [pos,setPos]=useState(0)
  const [running,setRunning]=useState(false)
  const [failed,setFailed]=useState(false)
  const [speed,setSpeed]=useState(1)
  const [tab,setTab]=useState(0)
  const [share,setShare]=useState('')
  const dialog=useRef<HTMLDialogElement>(null)
  const log=useRef<HTMLDivElement>(null)
  const meta=scenarios[scenario]
  const counter=scenario==='counter'
  const total=count*2
  const step=Math.min(Math.floor(pos),total)
  const done=step===total
  const frame=trace?.frames[step-1]
  const first=trace?.frames.findIndex(f=>f.unsafe.errors>0)??-1
  const Icon=scenario==='seat'?Ticket:scenario==='sale'?ShoppingBag:Eye
  const label=''+count+' requests try to '+meta.action+'.'
  useEffect(()=>{
    let ignore=false
    setTrace(undefined);setRunning(false);setPos(0);setFailed(false);setShare('')
    const timer=setTimeout(()=>{
      execute(scenario,count,delay).then(t=>{
        if(!ignore){setTrace(t);setPos(t.frames.length)}
      }).catch(()=>{if(!ignore)setFailed(true)})
    },50)
    return ()=>{ignore=true;clearTimeout(timer)}
  },[scenario,count,delay])
  useEffect(()=>{
    if(!running)return
    let prev=performance.now(),handle=0
    const frame=(now:number)=>{
      const seconds=Math.min(0.12,(now-prev)/1000)
      prev=now
      setPos(p=>Math.min(total,p+seconds*speed*total/Math.max(5,Math.sqrt(total))))
      handle=requestAnimationFrame(frame)
    }
    handle=requestAnimationFrame(frame)
    return ()=>cancelAnimationFrame(handle)
  },[running,total,speed])
  useEffect(()=>{if(done)setRunning(false)},[done])
  useEffect(()=>{if(log.current&&running)log.current.scrollTop=0},[running,step])
  function jump(n:number){
    setRunning(false)
    setPos(Math.max(0,Math.min(n,total)))
    if(log.current)log.current.scrollTop=0
  }
  function play(){
    if(done)setPos(0)
    if(!running)setTab(0)
    setRunning(!running)
  }
  function reset(){
    setScenario('seat');setCount(10);setDelay(60);setTab(0);setSpeed(1);jump(0)
    setShare('')
  }
  async function shareLink(){
    const url=new URL(location.href)
    url.searchParams.set('scenario',scenario)
    url.searchParams.set('n',String(count))
    url.searchParams.set('delay',String(delay))
    try{await navigator.clipboard.writeText(url.toString());setShare('Copied');setTimeout(()=>setShare(''),2400)}
    catch{setShare(url.toString())}
  }
  return <>
  <header><div className="wrap nav">
    <a href="./" className="brand"><img src="./mark.svg" alt=""/>RaceLab</a>
    <div className="navlinks">
      <button className="current" onClick={()=>window.scrollTo({top:0,behavior:'smooth'})}><Activity/>Simulator</button>
      <button onClick={()=>{setRunning(false);dialog.current?.showModal()}}><BookOpen/>How it works</button>
    </div>
    <a className="github" href={link} target="_blank" rel="noreferrer"><Github/>GitHub</a>
  </div></header>
  <main className="wrap">
    <section className="intro">
      <Wave/><h1>Race condition simulator</h1>
      <p>{label} Compare both outcomes side by side.</p>
    </section>
    <section className="panel controls" aria-label="Simulation controls">
      <label><span>Scenario</span><span className="select"><Icon/><select value={scenario} onChange={e=>setScenario(e.target.value as Scenario)}>
        {ids.map(k=><option key={k} value={k}>{scenarios[k].name}</option>)}
      </select><ChevronDown/></span></label>
      <div><span id="request">Requests</span><div className="segments" role="group" aria-labelledby="request">
        {counts.map(n=><button key={n} aria-pressed={count===n} onClick={()=>setCount(n)}>{n}</button>)}
      </div></div>
      <label><span>Write delay <b>{delay} ms</b></span><span className="sliderBox">
        <input type="range" min="0" max="100" step="1" value={delay} aria-label="Write delay" aria-valuetext={delay+' milliseconds'} onChange={e=>setDelay(+e.target.value)} style={{backgroundSize:delay+'% 100%'}}/>
      </span></label>
      <div className="runArea">
        <button className="primary" onClick={play} disabled={!trace}>
          {running?<Pause fill="currentColor"/>:<Play fill="currentColor"/>}
          {failed?'Unavailable':!trace?'Loading…':running?'Pause':!done&&step?'Resume':'Run simulation'}
        </button>
        <button className="reset" onClick={reset} title="Reset to defaults" aria-label="Reset to defaults"><RotateCcw/></button>
      </div>
    </section>
    {failed&&<p role="alert">The {engineMode==='api'?'local API':'WebAssembly runtime'} could not load. <a href="./">Retry the browser demo</a></p>}
    <div className="cards">
      {[false,true].map(safe=><Flow key={String(safe)} {...{safe,scenario,frame,running,progress:pos/total,finished:done}}/>)}
    </div>
    <section className="playbar" aria-label="Replay">
      <div className="transport">
        <button aria-label="Previous event" title="Previous event" onClick={()=>jump(step-1)} disabled={!step}><SkipBack/></button>
        <button aria-label={running?'Pause playback':'Play trace'} title={running?'Pause':'Play trace'} disabled={!trace} onClick={play}>{running?<Pause fill="currentColor"/>:<Play fill="currentColor"/>}</button>
        <button aria-label="Next event" title="Next event" onClick={()=>jump(step+1)} disabled={done||!trace}><SkipForward/></button>
      </div>
      <input aria-label="Replay position" type="range" min="0" max={total} value={step} disabled={!trace} onChange={e=>jump(+e.target.value)} style={{backgroundSize:(step/total*100)+'% 100%'}}/>
      <output>{step} / {total}</output>
      <span className="speed"><select value={speed} aria-label="Playback speed" onChange={e=>setSpeed(+e.target.value)}>
        {[.5,1,2,4].map(n=><option key={n} value={n}>{n}×</option>)}
      </select><ChevronDown/></span>
    </section>
    <section className="panel details">
      <div className="detailHead">
        <div className="tabs">{[ListTree,Code2,Lightbulb].map((Glyph,i)=>
          <button key={i} aria-pressed={tab===i} onClick={()=>setTab(i)}><Glyph/>{tabs[i]}</button>)}</div>
        <div className="tools">
          <button onClick={shareLink} title="Copy link to this experiment" aria-label="Copy link to experiment"><Link2/>{share==='Copied'?'Copied':'Share'}</button>
          <button disabled={!trace} onClick={()=>trace&&csv(trace)} aria-label="Download full event log as CSV" title="Download full log"><Download/>CSV</button>
        </div>
      </div>
      {share.startsWith('http')&&<input className="share" aria-label="Share URL" onFocus={e=>e.currentTarget.select()} readOnly value={share}/>}
      {tab===0&&<>
        <div className="hint">
          <span>{!trace?'Preparing trace':!step?'Press play or step forward to inspect a read.':first>=0&&first<step?
            'First conflict at '+trace.frames[first].time+' ms · '+format(trace.frames[first].id)+' wrote a stale value.':
            done?'No conflict. Increase the delay to overlap more requests.':'Replaying events in simulated time.'}</span>
          {first>=0&&<button onClick={()=>jump(first+1)}>Jump to conflict</button>}
        </div>
        <div ref={log} className="log">
          <table><thead><tr><th>Time</th><th>Request</th><th>Event</th><th>Unprotected</th><th>Protected</th></tr></thead>
          <tbody>{trace?.frames.slice(0,step).reverse().map((f,i)=>{
            const index=step-i-1
            const conflict=f.unsafe.errors>(trace.frames[index-1]?.unsafe.errors??0)
            return <tr key={index} className={conflict?'conflict':''}>
              <td>{f.time} ms</td><td>{format(f.id)}</td><td>{f.phase}</td>
              <td>{describe(f,false,counter)}{conflict?' · conflict':''}</td><td>{describe(f,true,counter)}</td>
            </tr>})}</tbody></table>
        </div>
      </>}
      {tab===1&&<Examples counter={counter}/>}
      {tab===2&&<div className="prose"><h3>{meta.name}</h3><p>{meta.explanation}</p>
        <p>Requests arrive 5 ms apart. Set the write delay to 0 ms and compare the result with 60 ms. A long gap gives other requests time to read the same value before a write.</p>
        <button className="try" onClick={()=>{setDelay(delay>5?0:60);setTab(0)}}>Try {delay>5?'0':'60'} ms</button></div>}
    </section>
    <footer><span>Built by <a href="https://aniket123-70.github.io/">Aniket Deshpande</a></span><span>.NET 10 {engineMode==='api'?'API':'WebAssembly'} · React</span></footer>
  </main>
  <dialog ref={dialog} aria-labelledby="help" onClick={e=>{if(e.target===dialog.current)dialog.current?.close()}}>
    <div className="prose">
      <button className="close" onClick={()=>dialog.current?.close()} aria-label="Close"><X/></button>
      <h2 id="help">How it works</h2>
      <p>A race condition occurs when the order of operations changes the outcome. RaceLab runs the same schedule against two implementations in C#.</p>
      <h3>Start with one seat</h3>
      <p>Ten requests arrive 5 ms apart. With a 60 ms write delay, all ten see the seat as available. Press Run simulation, then jump to the first conflict. Step backward to see who claimed the seat first.</p>
      <h3>Change the outcome</h3>
      <p>Set the delay to 0 ms to remove overlap. Each request now finishes before the next begins. Change the scenario to test stock limits and missed page views.</p>
      <h3>What the numbers mean</h3>
      <p>The summary and log come from a deterministic C# simulation. Five animated lanes illustrate request flow. The clock is simulated, and playback speed only changes the animation. No traffic is sent to a booking service.</p>
      <p>The atomic operations protect one shared value in one process. A real booking system with multiple servers also needs a database constraint or a conditional update.</p>
    </div>
  </dialog>
  </>
}
createRoot(document.getElementById('root')!).render(<Lab/>)
