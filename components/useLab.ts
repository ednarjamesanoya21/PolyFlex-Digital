'use client'
import { useState,useRef,useEffect } from 'react'
import type { PointerEvent,KeyboardEvent } from 'react'
import { angle,centimeters,distance,moveVertex,snap,toWorld,valid,type Point,type Polygon } from '../lib/geometry'
import { emptyScene,listWork,newWork,persist,uid,type Scene,type Investigation } from '../lib/investigations'
import type { Instrument,Target } from './Canvas'
const colors=['#4f46e5','#0284a8','#b45309','#be185d','#15803d','#7e22ce']
export type Query={id?:string;challenge?:string;resume?:string}
type Drag={kind:'vertex'|'pan'|'instrument'|'rotate'; start:Point; offset:Point; scene:Scene; target?:Target; instrument:Instrument; changed?:boolean}
const defaultView={grid:true,snap:false,gridStep:25,labels:true,units:50,zoom:1,offset:{x:0,y:0}}
export function useLab(query:Query){
  const [work,setWork]=useState<Investigation|null>(null)
  const [view,setView]=useState(defaultView)
  const [active,setActive]=useState('polygon')
  const [selected,setSelected]=useState<Target|null>(null)
  const [status,setStatus]=useState('')
  const [saving,setSaving]=useState('Saved on this device')
  const [instrument,setInstrument]=useState<Instrument>({point:{x:120,y:130},rotation:0,reflex:false})
  const [reading,setReading]=useState<{a:Point;b:Point;label:string;row:string[]}|null>(null)
  const [cursor,setCursor]=useState({x:450,y:300})
  const [history,setHistory]=useState<{past:Scene[];future:Scene[]}>({past:[],future:[]})
  const svgRef=useRef<SVGSVGElement>(null)
  const drag=useRef<Drag|null>(null)
  const scene=work?.scene
  useEffect(()=>{
    const saved=listWork()
    const session=new URL(location.href).searchParams.get('id')
    const existing=session?saved.find(w=>w.id===session):query.resume?saved[0]:undefined
    const next=existing??newWork(query.challenge)
    setWork(next);setView({...defaultView,...next.view})
    if(session&&!existing) setStatus('That investigation could not be found on this device.')
  },[query])
  useEffect(()=>{
    if(!work||drag.current) return
    try{
      persist({...work,view})
      const url=new URL(location.href)
      if(url.searchParams.get('id')!==work.id){
        url.searchParams.set('id',work.id);url.searchParams.delete('resume')
        historyReplace(url)
      }
      setSaving('Saved on this device')
    }catch{setSaving('Local save failed. Export JSON to keep your work.')}
  },[work,view])
  function update(patch:Partial<Investigation>){setWork(w=>w?{...w,...patch,modified:Date.now()}:w)}
  function push(before:Scene){setHistory(h=>({past:[...h.past.slice(-79),before],future:[]}))}
  function commit(next:Scene){if(!scene)return;push(scene);update({scene:next});setReading(null)}
  function undo(redo=false){
    if(!scene)return
    const items=redo?history.future:history.past
    const next=items.at(-1)
    if(!next)return
    setHistory(redo?{past:[...history.past,scene],future:items.slice(0,-1)}:{past:items.slice(0,-1),future:[...history.future,scene]})
    update({scene:next});setSelected(null);setReading(null);setStatus('')
  }
  function choose(tool:string){setActive(tool);setStatus('');setReading(null)}
  function select(t:Target|null){setSelected(t);setReading(null);setStatus('')}
  const selectedPoly=scene?.polygons.find(p=>p.id===selected?.id)
  const selectedVertex=selected?.kind==='vertex'?selectedPoly?.vertices[selected.index]:selected?.kind==='point'?scene?.points.find(v=>v.id===selected.id):undefined
  function screen(e:{clientX:number;clientY:number}){
    const matrix=svgRef.current?.getScreenCTM()
    return matrix?new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse()):{x:0,y:0}
  }
  const world=(p:Point)=>toWorld(p,view.offset,view.zoom)
  const snapped=(p:Point)=>snap(p,view.snap?view.gridStep:0)
  function place(p:Point,t?:Target){
    if(!scene)return
    const poly=scene.polygons.find(x=>x.id===t?.id)
    const vertex=t?.kind==='point'?scene.points.find(x=>x.id===t.id):t?.kind==='vertex'?poly?.vertices[t.index]:undefined
    if(active==='polygon'){
      if(t?.kind==='draft'&&t.index===0){close();return}
      if(scene.draft.length>=20){setStatus('Close the construction before adding more vertices.');return}
      const q=vertex??p
      if(scene.draft.some(v=>distance(v,q)<1e-6)){setStatus('Choose a different position or close the polygon.');return}
      commit({...scene,draft:[...scene.draft,{x:q.x,y:q.y,id:uid(),label:String.fromCharCode(65+scene.draft.length)}]})
      setStatus(scene.draft.length>=2?'Select the first vertex or use Close polygon.':'')
    }else if(active==='point'||active==='segment'){
      const existing=t?.kind==='point'?vertex:undefined
      const q=vertex??p
      const a=existing??{x:q.x,y:q.y,id:uid(),label:'P'+(scene.points.length+1)}
      if(active==='segment'&&scene.pending===a.id)return
      const points=existing?scene.points:[...scene.points,a]
      if(active==='point'){if(!existing)commit({...scene,points});select({kind:'point',id:a.id,index:0});return}
      const first=scene.points.find(point=>point.id===scene.pending)
      if(first&&distance(first,a)<1e-6){setStatus('Choose a different endpoint.');return}
      commit({...scene,points,segments:first?[...scene.segments,{id:uid(),a:first.id,b:a.id}]:scene.segments,pending:first?undefined:a.id})
      setStatus(first?'Segment added.':'Select or place a second point.')
    }else if(active==='eraser'&&t){erase(t)}
    else if(t&&(active==='ruler'||active==='protractor'||active==='length'||active==='angle')){
      select(t); measure(t,active)
    }else select(t??null)
  }
  function close(){
    if(!scene)return
    if(scene.draft.length<3){setStatus('Place at least three vertices to close the polygon.');return}
    if(!valid(scene.draft)){setStatus('The construction crosses itself or has overlapping edges. Adjust the vertices before closing.');return}
    const poly={id:uid(),name:'Polygon '+(scene.polygons.length+1),vertices:scene.draft,color:colors[scene.polygons.length%colors.length],closed:true}
    commit({...scene,polygons:[...scene.polygons,poly],draft:[]});select({kind:'vertex',id:poly.id,index:0});setStatus(poly.name+' added.')
  }
  function start(e:PointerEvent<SVGElement>,t?:Target){
    if(!scene||e.button!==0&&e.button!==1)return
    e.stopPropagation()
    const p=screen(e)
    const kind=active==='pan'||e.button===1||e.shiftKey?'pan':active==='select'&&t&&['vertex','point','draft'].includes(t.kind)?'vertex':null
    if(!kind){place(snapped(world(p)),t);return}
    if(kind==='vertex')select(t!)
    drag.current={kind,start:p,offset:view.offset,scene,target:t,instrument}
    svgRef.current?.setPointerCapture(e.pointerId)
  }
  function instrumentStart(e:PointerEvent<SVGElement>,rotate:boolean){
    if(!scene)return
    e.stopPropagation()
    drag.current={kind:rotate?'rotate':'instrument',start:screen(e),offset:view.offset,scene,instrument}
    svgRef.current?.setPointerCapture(e.pointerId)
  }
  function changedVertex(s:Scene,t:Target,p:Point):Scene|null{
    if(t.kind==='point')return {...s,points:s.points.map(v=>v.id===t.id?{...v,...p}:v)}
    if(t.kind==='draft')return {...s,draft:s.draft.map(v=>v.id===t.id?{...v,...p}:v)}
    const poly=s.polygons.find(x=>x.id===t.id)
    if(!poly||t.kind!=='vertex')return null
    const vertices=moveVertex(poly.vertices,t.index,p,s.constraints.filter(c=>c.polygon===poly.id),true)
    return vertices?{...s,polygons:s.polygons.map(x=>x.id===poly.id?{...x,vertices}:x)}:null
  }
  function move(e:PointerEvent<SVGSVGElement>){
    const d=drag.current
    if(!d)return
    const p=screen(e), dx=p.x-d.start.x,dy=p.y-d.start.y
    if(d.kind==='pan'){setView(v=>({...v,offset:{x:d.offset.x+dx,y:d.offset.y+dy}}));return}
    if(d.kind==='instrument'){setInstrument({...d.instrument,point:{x:d.instrument.point.x+dx/view.zoom,y:d.instrument.point.y+dy/view.zoom}});return}
    if(d.kind==='rotate'){
      const a=world(d.start), b=world(p), center=d.instrument.point
      const direction=(q:Point)=>Math.atan2(q.y-center.y,q.x-center.x)*180/Math.PI
      setInstrument({...d.instrument,rotation:d.instrument.rotation+direction(b)-direction(a)});return
    }
    if(!d.changed&&Math.hypot(dx,dy)<2)return
    const t=d.target!
    const original=t.kind==='point'?d.scene.points.find(v=>v.id===t.id):t.kind==='draft'?d.scene.draft[t.index]:d.scene.polygons.find(poly=>poly.id===t.id)?.vertices[t.index]
    if(!original)return
    const next=changedVertex(d.scene,t,snapped({x:original.x+dx/view.zoom,y:original.y+dy/view.zoom}))
    if(!next){setStatus('Move blocked by polygon edges or locked measurements.');return}
    d.changed=true;update({scene:next});setStatus('')
  }
  function end(e:PointerEvent<SVGSVGElement>,cancel=false){
    const d=drag.current
    if(!d)return
    drag.current=null
    if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId)
    if(d.changed&&cancel)update({scene:d.scene})
    else if(d.changed){push(d.scene);setWork(w=>w?{...w}:w)}
    if(d.kind==='pan')setView(v=>({...v,offset:cancel?d.offset:v.offset}))
    if(cancel&&(d.kind==='instrument'||d.kind==='rotate'))setInstrument(d.instrument)
  }
  function measure(t:Target, mode=active){
    if(!scene)return
    const poly=scene.polygons.find(p=>p.id===t.id)
    const length=mode==='ruler'||mode==='length'
    const rightTarget=length?t.kind==='edge'||(mode==='ruler'&&t.kind==='segment'):t.kind==='vertex'
    if(!rightTarget){setStatus(length?'Select a side to use this tool.':'Select a polygon vertex to use this tool.');return}
    const seg=scene.segments.find(l=>l.id===t.id)
    const a=poly?.vertices[t.index]??scene.points.find(p=>p.id===seg?.a)
    const b=poly?.vertices[(t.index+1)%poly.vertices.length]??scene.points.find(p=>p.id===seg?.b)
    if(!a||!b)return
    const value=length?distance(a,b):angle(poly!.vertices,t.index)
    if(!Number.isFinite(value))return
    if(mode==='length'||mode==='angle'){
      if(!poly)return
      const existing=scene.constraints.find(c=>c.polygon===poly.id&&c.index===t.index&&c.kind===mode)
      commit({...scene,constraints:existing?scene.constraints.filter(c=>c.id!==existing.id):[...scene.constraints,{id:uid(),polygon:poly.id,index:t.index,kind:mode,value}]})
      setStatus(existing?'Lock removed.':'Measurement locked.');return
    }
    const text=length?centimeters(value,view.units).toFixed(2):value.toFixed(1)
    const rotation=Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI
    const flip=!length&&poly? (angleDirection(poly,t.index,b,a)>0)!==(value>180):false
    setInstrument({point:a,rotation,flip,reflex:!length&&value>180})
    setReading({a,b,label:text+(length?' cm':'°'),row:[poly?.name??'Segment',poly?String(poly.vertices.length):'1',length?a.label+'–'+b.label:a.label,length?text:'',length?'':text,'']})
  }
  function erase(t:Target){
    if(!scene)return
    if(t.kind==='draft'){commit({...scene,draft:scene.draft.filter(v=>v.id!==t.id)});select(null);return}
    if(t.kind==='point'){commit({...scene,points:scene.points.filter(v=>v.id!==t.id),segments:scene.segments.filter(s=>s.a!==t.id&&s.b!==t.id),pending:scene.pending===t.id?undefined:scene.pending});select(null);return}
    if(t.kind==='segment'){commit({...scene,segments:scene.segments.filter(s=>s.id!==t.id)});select(null);return}
    const poly=scene.polygons.find(p=>p.id===t.id)
    if(!poly)return
    if(t.kind==='vertex'){
      const vertices=poly.vertices.filter((_,i)=>i!==t.index)
      if(scene.constraints.some(c=>c.polygon===poly.id)){setStatus('Remove this polygon’s locks before editing its vertices.');return}
      if(!valid(vertices)){setStatus('Removing this vertex would invalidate the polygon. Use Delete polygon to remove it.');return}
      commit({...scene,polygons:scene.polygons.map(p=>p.id===poly.id?{...p,vertices}:p)})
    }else{deletePolygon(poly.id);return}
    select(null)
  }
  function changeLock(id:string,value:number){
    if(!scene||!Number.isFinite(value)||value<=0)return
    const constraint=scene.constraints.find(c=>c.id===id)
    const polygon=scene.polygons.find(p=>p.id===constraint?.polygon)
    if(!constraint||!polygon||constraint.kind==='angle'&&value>=360)return
    const constraints=scene.constraints.map(c=>c.id===id?{...c,value:constraint.kind==='length'?value*view.units:value}:c)
    const vertex=polygon.vertices[constraint.index]
    const vertices=moveVertex(polygon.vertices,constraint.index,vertex,constraints.filter(c=>c.polygon===polygon.id),true)
    if(!vertices){setStatus('That measurement could not be reached with the current locks.');return}
    commit({...scene,constraints,polygons:scene.polygons.map(p=>p.id===polygon.id?{...p,vertices}:p)})
    setStatus('Locked measurement updated.')
  }
  function deletePolygon(id:string){
    if(!scene)return
    commit({...scene,polygons:scene.polygons.filter(p=>p.id!==id),constraints:scene.constraints.filter(c=>c.polygon!==id)});select(null)
  }
  function insert(){
    if(!scene||!selectedPoly||selected?.kind!=='edge')return
    if(scene.constraints.some(c=>c.polygon===selectedPoly.id)){setStatus('Remove this polygon’s locks before editing its vertices.');return}
    if(selectedPoly.vertices.length>=20){setStatus('This polygon already has 20 vertices.');return}
    const vertices=[...selectedPoly.vertices], i=selected.index
    const a=vertices[i],b=vertices[(i+1)%vertices.length]
    const label=Array.from({length:26},(_,n)=>String.fromCharCode(65+n)).find(l=>!vertices.some(v=>v.label===l))!
    vertices.splice(i+1,0,{x:(a.x+b.x)/2,y:(a.y+b.y)/2,id:uid(),label})
    commit({...scene,polygons:scene.polygons.map(p=>p.id===selectedPoly.id?{...p,vertices}:p)});select({kind:'vertex',id:selectedPoly.id,index:i+1})
  }
  function duplicate(){
    if(!scene||!selectedPoly)return
    const id=uid(), p={...selectedPoly,id,name:selectedPoly.name+' copy',color:colors[scene.polygons.length%colors.length],vertices:selectedPoly.vertices.map(v=>({...v,id:uid(),x:v.x+55,y:v.y+38}))}
    commit({...scene,polygons:[...scene.polygons,p],constraints:[...scene.constraints,...scene.constraints.filter(c=>c.polygon===selectedPoly.id).map(c=>({...c,id:uid(),polygon:id}))]})
    select({kind:'vertex',id,index:0})
  }
  function translateSelected(dx:number,dy:number){
    if(!scene||!selectedPoly||!Number.isFinite(dx)||!Number.isFinite(dy))return
    commit({...scene,polygons:scene.polygons.map(p=>p.id===selectedPoly.id?{...p,vertices:p.vertices.map(v=>({...v,x:v.x+dx,y:v.y+dy}))}:p)})
  }
  function editVertex(p:Point,label:string){
    if(!scene||!selected||!selectedVertex||!Number.isFinite(p.x)||!Number.isFinite(p.y)||!label.trim())return
    const changed=changedVertex(scene,selected,p)
    if(!changed){setStatus('Move blocked by polygon edges or locked measurements.');return}
    const next=selected.kind==='point'?{...changed,points:changed.points.map(v=>v.id===selectedVertex.id?{...v,label}:v)}:{...changed,polygons:changed.polygons.map(poly=>poly.id===selected.id?{...poly,vertices:poly.vertices.map(v=>v.id===selectedVertex.id?{...v,label}:v)}:poly)}
    commit(next);setStatus('')
  }
  function zoomBy(factor:number){
    setView(v=>{const zoom=Math.max(.4,Math.min(4,v.zoom*factor));const focus={x:450,y:300};const origin=toWorld(focus,v.offset,v.zoom);return {...v,zoom,offset:{x:focus.x-origin.x*zoom,y:focus.y-origin.y*zoom}}})
  }
  function keyboard(e:KeyboardEvent<SVGSVGElement>){
    if(!scene)return
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();undo(e.shiftKey);return}
    const directions:Record<string,Point>={ArrowLeft:{x:-1,y:0},ArrowRight:{x:1,y:0},ArrowUp:{x:0,y:-1},ArrowDown:{x:0,y:1}}
    const d=directions[e.key]
    if(d){e.preventDefault();const step=(view.snap?view.gridStep*view.zoom:10)*(e.shiftKey?3:1);setCursor(c=>({x:Math.max(0,Math.min(900,c.x+d.x*step)),y:Math.max(0,Math.min(600,c.y+d.y*step))}));return}
    if(e.key==='Enter'){e.preventDefault();const p=snapped(world(cursor));const first=scene.draft[0];place(p,first&&distance(p,first)<13/view.zoom?{kind:'draft',id:first.id,index:0}:undefined)}
    if(e.key==='Escape'){select(null);if(scene.draft.length||scene.pending)commit({...scene,draft:[],pending:undefined})}
  }
  function save(){
    if(!work)return
    try{persist({...work,view});setStatus('Investigation saved on this device.');setSaving('Saved on this device')}
    catch{setStatus('Local save failed. Export JSON to keep your work.')}
  }
  function reset(){commit(emptyScene());select(null);setStatus('Canvas reset. Use Undo to restore the construction.')}
  function open(w:Investigation){setWork(w);setView({...defaultView,...w.view});setHistory({past:[],future:[]});select(null);setStatus('Workspace imported.')}
  return {work,scene,view,setView,active,choose,selected,select,selectedPoly,selectedVertex,status,setStatus,saving,instrument,setInstrument,reading,svgRef,cursor,history,undo,update,close,start,move,end,instrumentStart,measure,erase,changeLock,deletePolygon,insert,duplicate,translateSelected,editVertex,zoomBy,keyboard,save,reset,open,commit}
}
function historyReplace(url:URL){window.history.replaceState(window.history.state,'',url)}
function angleDirection(poly:Polygon,index:number,b:Point,a:Point){
  const prev=poly.vertices[(index+poly.vertices.length-1)%poly.vertices.length]
  return (b.x-a.x)*(prev.y-a.y)-(b.y-a.y)*(prev.x-a.x)
}
