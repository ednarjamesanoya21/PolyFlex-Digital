'use client'
import { useRef } from 'react'
import Link from 'next/link'
import { ArrowDownToLine, ChevronDown, Circle, Compass, Copy, Eraser, FlaskConical, Grid2X2, Hand, Hexagon, LockKeyhole, Maximize, Minus, MousePointer2, NotebookPen, Plus, Redo2, RotateCcw, Ruler, Save, ScanLine, TriangleRight, Undo2 } from 'lucide-react'
import Canvas from './Canvas'
import { useLab,type Query } from './useLab'
import { challenges,columns,download,parseWork,prompts } from '../lib/investigations'
import { evidenceURL,exportPNG,printReport,snapshot } from '../lib/export'
const tools=[
  {id:'select',name:'Select & move',icon:MousePointer2,tip:'Select an object or drag a vertex.'},{id:'point',name:'Point',icon:Circle,tip:'Place a point on the canvas.'},{id:'segment',name:'Line segment',icon:Minus,tip:'Select or place two endpoints.'},{id:'polygon',name:'Polygon',icon:Hexagon,tip:'Place vertices, then select the first vertex to close.'},{id:'pan',name:'Pan',icon:Hand,tip:'Drag to move the workspace.'},
  {id:'ruler',name:'Ruler',icon:Ruler,tip:'Align the ruler or select a side to measure it.'},{id:'protractor',name:'Protractor',icon:TriangleRight,tip:'Align the protractor or select a vertex to measure it.'},{id:'length',name:'Length lock',icon:LockKeyhole,tip:'Select a side to toggle its length lock.'},{id:'angle',name:'Angle lock',icon:ScanLine,tip:'Select a vertex to toggle its angle lock.'},
  {id:'compare',name:'Compare',icon:Copy,tip:'Select and duplicate a polygon or review measurements.'},{id:'eraser',name:'Eraser',icon:Eraser,tip:'Select an object to remove it from the canvas.'},
]
const sections=[['Observations',[0,1]],['Conjecture',[3]],['Supporting evidence',[2]],['Conclusion',[4]]] as const
export default function Lab({query}:{query:Query}){
  const lab=useLab(query)
  const fileRef=useRef<HTMLInputElement>(null)
  const shellRef=useRef<HTMLDivElement>(null)
  const {work,scene,view,active,selectedPoly,selectedVertex}=lab
  if(!work||!scene)return <main className="wrap page"><h1>Opening laboratory…</h1></main>
  const challenge=challenges.find(c=>c.id===work.challenge)
  const tool=tools.find(t=>t.id===active)!
  const polygonEdit=lab.selected?.kind==='edge'
  const addEvidence=()=>{
    if(!lab.svgRef.current)return
    if(work.evidence.length>=12){lab.setStatus('The notebook can hold up to 12 snapshots.');return}
    lab.update({evidence:[...work.evidence,evidenceURL(snapshot(lab.svgRef.current))]});lab.setStatus('Snapshot saved to supporting evidence.')
  }
  async function exportAs(kind:string){
    if(!work||!lab.svgRef.current)return
    const name=work.title.replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'')||'polyflex'
    const svg=snapshot(lab.svgRef.current)
    try{
      if(kind==='json')download(name+'.json',new Blob([JSON.stringify({...work,view},null,2)],{type:'application/json'}))
      if(kind==='svg')download(name+'.svg',new Blob([svg],{type:'image/svg+xml'}))
      if(kind==='png')await exportPNG(svg,name)
      if(kind==='print')printReport(work,challenge?.prompt??'',evidenceURL(svg))
    }catch(error){lab.setStatus(error instanceof Error?error.message:'Could not export investigation.')}
  }
  async function fullscreen(){
    try{if(document.fullscreenElement)await document.exitFullscreen();else if(shellRef.current?.requestFullscreen)await shellRef.current.requestFullscreen();else lab.setStatus('Fullscreen is unavailable in this browser.')}
    catch{lab.setStatus('Fullscreen is unavailable in this browser.')}
  }
  return <main className="lab-shell" ref={shellRef}>
    <div className="lab-heading"><div className="lab-title"><span className="instrument-icon"><FlaskConical size={21}/></span><div><p className="eyebrow">GEOMETRY LABORATORY</p><input aria-label="Investigation title" value={work.title} maxLength={90} onChange={e=>lab.update({title:e.target.value})}/></div></div>
      <div className="lab-actions">
        <button className="icon-button" title="Undo construction change" aria-label="Undo" disabled={!lab.history.past.length} onClick={()=>lab.undo()}><Undo2 size={18}/></button>
        <button className="icon-button" title="Redo construction change" aria-label="Redo" disabled={!lab.history.future.length} onClick={()=>lab.undo(true)}><Redo2 size={18}/></button>
        <button className="icon-button" title="Reset canvas" aria-label="Reset canvas" onClick={lab.reset}><RotateCcw size={17}/></button>
        <button className="icon-button" title="Toggle fullscreen" aria-label="Toggle fullscreen" onClick={fullscreen}><Maximize size={17}/></button>
        <details className="export-menu"><summary className="button secondary"><ArrowDownToLine size={17}/> Export <ChevronDown size={14}/></summary><div>{[['png','Canvas PNG'],['svg','Canvas SVG'],['json','Workspace JSON'],['print','Printable report']].map(([id,label])=><button key={id} onClick={e=>{e.currentTarget.closest('details')?.removeAttribute('open');void exportAs(id)}}>{label}</button>)}<button onClick={()=>fileRef.current?.click()}>Import workspace JSON</button></div></details>
        <input type="file" accept=".json,application/json" hidden ref={fileRef} onChange={async e=>{const file=e.target.files?.[0];e.target.value='';if(file)try{lab.open(parseWork(await file.text()))}catch{lab.setStatus('This file is not a valid PolyFlex workspace.')}}}/>
        <button className="primary button" onClick={lab.save}><Save size={16}/> Save</button>
      </div>
    </div>
    <div className="lab-layout">
      <aside className="toolbar panel" aria-label="Geometry instruments"><div className="panel-heading">Instruments</div>
        {tools.map(({id,name,icon:Icon,tip},i)=><button key={id} className={`tool ${id===active?'active':''} ${i===5||i===9?'group-start':''}`} aria-pressed={id===active} aria-label={name} title={tip} onClick={()=>lab.choose(id)}><Icon size={17}/><span>{name}</span></button>)}
        <button className="tool group-start" aria-pressed={view.grid} aria-label="Grid" title="Show or hide the workspace grid" onClick={()=>lab.setView(v=>({...v,grid:!v.grid}))}><Grid2X2 size={17}/><span>Grid {view.grid?'on':'off'}</span></button>
      </aside>
      <section className="workspace panel" aria-label="Workspace">
        <div className="workspace-heading"><div><span className="live-dot"/> <strong>Workspace</strong></div><label><input type="checkbox" checked={view.snap} onChange={e=>lab.setView(v=>({...v,snap:e.target.checked}))}/> Snap</label><label className="grid-step">Grid <select aria-label="Grid spacing" value={view.gridStep} onChange={e=>lab.setView(v=>({...v,gridStep:Number(e.target.value)}))}>{[10,25,50].map(n=><option key={n} value={n}>{n}</option>)}</select></label><label><input type="checkbox" checked={view.labels} onChange={e=>lab.setView(v=>({...v,labels:e.target.checked}))}/> Labels</label></div>
        <div className="canvas-wrap">
          <Canvas scene={scene} svgRef={lab.svgRef} grid={view.grid} gridStep={view.gridStep} zoom={view.zoom} offset={view.offset} labels={view.labels} active={active} selected={lab.selected} instrument={lab.instrument} units={view.units} reading={lab.reading} onDown={lab.start} onMove={lab.move} onEnd={lab.end} onInstrument={lab.instrumentStart} onKeyboard={lab.keyboard} cursor={lab.cursor}/>
          <div className="zoom-controls"><button aria-label="Zoom out" onClick={()=>lab.zoomBy(1/1.25)}><Minus size={16}/></button><button title="Reset view" onClick={()=>lab.setView(v=>({...v,zoom:1,offset:{x:0,y:0}}))}>{Math.round(view.zoom*100)}%</button><button aria-label="Zoom in" onClick={()=>lab.zoomBy(1.25)}><Plus size={16}/></button></div>
        </div>
        <div className="workspace-footer" role="status"><strong>{tool.name}</strong><span>{lab.status||tool.tip}</span>{active==='polygon'&&scene.draft.length>0&&<><button onClick={lab.close} disabled={scene.draft.length<3}>Close polygon</button><button onClick={()=>lab.commit({...scene,draft:[]})}>Cancel</button></>}</div>
        {(active==='ruler'||active==='protractor')&&<details className="control-box" open><summary>Instrument controls</summary><div className="inline-controls">
          <label>X<input type="number" step="5" value={Math.round(lab.instrument.point.x)} onChange={e=>{const x=e.target.valueAsNumber;if(Number.isFinite(x))lab.setInstrument(v=>({...v,point:{...v.point,x}}))}}/></label>
          <label>Y<input type="number" step="5" value={Math.round(lab.instrument.point.y)} onChange={e=>{const y=e.target.valueAsNumber;if(Number.isFinite(y))lab.setInstrument(v=>({...v,point:{...v.point,y}}))}}/></label>
          <label>Rotation (°)<input type="number" value={Math.round(lab.instrument.rotation)} onChange={e=>{const rotation=e.target.valueAsNumber;if(Number.isFinite(rotation))lab.setInstrument(v=>({...v,rotation}))}}/></label>
          {active==='ruler'?<label>Units per cm<select value={view.units} onChange={e=>{lab.setView(v=>({...v,units:Number(e.target.value)}));lab.select(lab.selected)}}>{[25,40,50,75,100].map(n=><option key={n}>{n}</option>)}</select></label>:<><label><input type="checkbox" checked={lab.instrument.flip??false} onChange={e=>lab.setInstrument(v=>({...v,flip:e.target.checked}))}/> Flip</label><label><input type="checkbox" checked={lab.instrument.reflex} onChange={e=>lab.setInstrument(v=>({...v,reflex:e.target.checked}))}/> Reflex guide</label></>}
          {lab.reading&&<button onClick={()=>{lab.update({rows:[...work.rows,lab.reading!.row]});lab.setStatus('Measurement recorded.')}}>Record {lab.reading.label}</button>}
        </div>{active==='protractor'&&lab.instrument.reflex&&<p>For a reflex angle, measure the smaller opening, then subtract it from 360°.</p>}</details>}
        {(scene.polygons.length>0||scene.points.length>0)&&<details className="control-box" open={active==='compare'||undefined}><summary>Construction controls</summary><div className="inline-controls">
          <label>Polygon<select value={selectedPoly?.id??''} onChange={e=>lab.select(e.target.value?{kind:'vertex',id:e.target.value,index:0}:null)}><option value="">Select polygon</option>{scene.polygons.map(p=><option value={p.id} key={p.id}>{p.name}</option>)}</select></label>
          {selectedPoly&&<><label>Target<select value={(polygonEdit?'edge':'vertex')+':'+lab.selected!.index} onChange={e=>{const [kind,index]=e.target.value.split(':');lab.select({kind:kind==='edge'?'edge':'vertex',id:selectedPoly.id,index:Number(index)})}}>{selectedPoly.vertices.map((v,i)=><option key={v.id} value={'vertex:'+i}>Vertex {v.label}</option>)}{selectedPoly.vertices.map((v,i)=><option key={v.id} value={'edge:'+i}>Side {v.label}–{selectedPoly.vertices[(i+1)%selectedPoly.vertices.length].label}</option>)}</select></label>
          <label>Name<input value={selectedPoly.name} onChange={e=>lab.update({scene:{...scene,polygons:scene.polygons.map(p=>p.id===selectedPoly.id?{...p,name:e.target.value}:p)}})}/></label>
          <button onClick={lab.duplicate}>Duplicate</button><button onClick={()=>lab.deletePolygon(selectedPoly.id)}>Delete polygon</button>
          {active==='compare'&&<form className="inline-controls" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);lab.translateSelected(Number(f.get('dx')),Number(f.get('dy')))}}><label>Move X<input name="dx" type="number" defaultValue="50"/></label><label>Move Y<input name="dy" type="number" defaultValue="0"/></label><button>Move polygon</button></form>}
          {polygonEdit&&<button onClick={lab.insert}>Add vertex to side</button>}
          {(active==='length'||active==='angle'||active==='ruler'||active==='protractor')&&<button onClick={()=>lab.measure(lab.selected!)}>{active==='length'||active==='angle'?'Toggle lock':'Measure target'}</button>}
          {scene.constraints.filter(c=>c.polygon===selectedPoly.id).map(c=><form className="inline-controls" key={c.id+'-'+c.value+'-'+view.units} onSubmit={e=>{e.preventDefault();lab.changeLock(c.id,Number(new FormData(e.currentTarget).get('value')))}}><label>{selectedPoly.vertices[c.index].label} {c.kind==='length'?'side (cm)':'angle (°)'}<input name="value" type="number" min="0.001" max={c.kind==='angle'?359.999:undefined} step="any" defaultValue={Number((c.kind==='length'?c.value/view.units:c.value).toFixed(4))} required/></label><button>Update lock</button><button type="button" onClick={()=>lab.commit({...scene,constraints:scene.constraints.filter(k=>k.id!==c.id)})}>Unlock</button></form>)}</>}
          {scene.points.length>0&&<label>Point<select value={lab.selected?.kind==='point'?lab.selected.id:''} onChange={e=>lab.select(e.target.value?{kind:'point',id:e.target.value,index:0}:null)}><option value="">Select point</option>{scene.points.map(v=><option key={v.id} value={v.id}>{v.label}</option>)}</select></label>}
          {selectedVertex&&<form className="inline-controls" key={selectedVertex.id+selectedVertex.x+','+selectedVertex.y+selectedVertex.label} onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);lab.editVertex({x:Number(f.get('x')),y:Number(f.get('y'))},String(f.get('label')))}}><label>Label<input name="label" defaultValue={selectedVertex.label} maxLength={12} required/></label><label>X<input type="number" step="any" name="x" defaultValue={selectedVertex.x} required/></label><label>Y<input type="number" step="any" name="y" defaultValue={selectedVertex.y} required/></label><button>Apply</button><button type="button" onClick={()=>lab.erase(lab.selected!)}>Delete vertex</button></form>}
        </div></details>}
      </section>
      <aside className="notebook panel" aria-label="Investigation notebook"><div className="panel-heading"><NotebookPen size={17}/> Investigation notebook</div>
        <details open><summary><Compass size={16}/> Current problem</summary>{challenge?<div className="problem"><h3>{challenge.title}</h3><p>{challenge.prompt}</p></div>:<div className="problem"><p>Bring a problem from class or choose an investigation.</p><Link href="/challenges">Browse challenges</Link></div>}</details>
        {sections.slice(0,1).map(([label,indices])=><details key={label} open><summary>{label}</summary>{indices.map(i=><label className="note-label" key={i}>{prompts[i]}<textarea value={work.notes[i]} placeholder="Write your observations…" onChange={e=>lab.update({notes:work.notes.map((v,j)=>i===j?e.target.value:v)})}/></label>)}</details>)}
        <details open={active==='compare'||undefined}><summary>Measurement records <span className="count">{work.rows.length}</span></summary><button onClick={()=>lab.update({rows:[...work.rows,columns.map(()=>'')]})}><Plus size={15}/> Add record</button><div className="records">{work.rows.length>0&&<table><thead><tr>{columns.map(c=><th key={c}>{c}</th>)}<th>Actions</th></tr></thead><tbody>{work.rows.map((row,i)=><tr key={i}>{row.map((cell,j)=><td key={j}><input aria-label={columns[j]+' for record '+(i+1)} value={cell} onChange={e=>lab.update({rows:work.rows.map((r,k)=>k===i?r.map((v,n)=>n===j?e.target.value:v):r)})}/></td>)}<td><button onClick={()=>lab.update({rows:work.rows.filter((_,j)=>j!==i)})}>Remove</button></td></tr>)}</tbody></table>}</div></details>
        {sections.slice(1).map(([label,indices])=><details key={label}><summary>{label}{label==='Supporting evidence'&&<span className="count">{work.evidence.length}</span>}</summary>{indices.map(i=><label className="note-label" key={i}>{prompts[i]}<textarea value={work.notes[i]} onChange={e=>lab.update({notes:work.notes.map((v,j)=>i===j?e.target.value:v)})}/></label>)}{label==='Supporting evidence'&&<><button onClick={addEvidence}>Save canvas snapshot</button>{work.evidence.map((src,i)=><figure key={i}><img src={src} alt={'Construction snapshot '+(i+1)}/><button onClick={()=>lab.update({evidence:work.evidence.filter((_,j)=>j!==i)})}>Remove snapshot {i+1}</button></figure>)}</>}</details>)}
        <div className="notebook-actions"><button onClick={addEvidence}>Save evidence</button><button onClick={()=>exportAs('print')}>Export report</button></div>
      </aside>
    </div>
    <footer className="status-bar"><span><span className="live-dot"/> {lab.saving}</span><span>{lab.selected?.kind==='vertex'||lab.selected?.kind==='point'?1:0} points selected</span><span>Zoom {Math.round(view.zoom*100)}%</span><span>Grid {view.gridStep} units · {(view.gridStep/view.units).toFixed(2)} cm</span><span>{scene.draft.length?'Open construction':'Workspace ready'}</span></footer>
  </main>
}
