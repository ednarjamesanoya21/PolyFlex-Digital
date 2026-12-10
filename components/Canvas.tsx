'use client'
import type { PointerEvent, KeyboardEvent, RefObject } from 'react'
import type { Point } from '../lib/geometry'
import { distance, toScreen } from '../lib/geometry'
import type { Scene } from '../lib/investigations'

export type Target={kind:'vertex'|'edge'|'point'|'draft'|'segment'; id:string; index:number}
export type Instrument={point:Point; rotation:number; reflex:boolean; flip?:boolean}
const radians=(d:number)=>d*Math.PI/180
export function InstrumentGraphic({kind,item,units,onMove,onRotate}:{kind:'ruler'|'protractor';item:Instrument;units:number;onMove:(e:PointerEvent<SVGGElement>)=>void;onRotate:(e:PointerEvent<SVGCircleElement>)=>void}){
  const ruler=kind==='ruler'
  const radius=110
  const rulerLength=8*units
  const tick=(i:number,r:number)=>({x:r*Math.cos(radians(i)),y:-r*Math.sin(radians(i))})
  return <g transform={`translate(${item.point.x} ${item.point.y}) rotate(${item.rotation}) scale(1 ${item.flip?-1:1})`} onPointerDown={onMove} className="instrument">
    {ruler?<><rect x="-10" y="-3" width={rulerLength+20} height="43" rx="5" fill="#fde68a" fillOpacity=".82" stroke="#a05a11"/>
    {Array.from({length:81},(_,i)=><g key={i}><path d={`M${i*units/10} 0v${i%10===0?15:i%5===0?10:6}`} stroke="#854d0e"/>{i%10===0&&<text x={i*units/10} y="29" textAnchor="middle">{i/10}</text>}</g>)}</>:<>
      <path d={`M${-radius} 0 A${radius} ${radius} 0 0 1 ${radius} 0Z`} fill="#bae6fd" fillOpacity=".75" stroke="#036991"/>
      {Array.from({length:37},(_,i)=>i*5).map(i=>{const a=tick(i,radius),b=tick(i,i%10===0?radius-10:radius-5),l=tick(i, radius-23);return <g key={i}><path d={`M${a.x} ${a.y}L${b.x} ${b.y}`} stroke="#075985"/>{i%10===0&&<text x={l.x} y={l.y+3} textAnchor="middle" transform={item.flip?`translate(0 ${2*(l.y+3)}) scale(1 -1)`:undefined}>{i}</text>}</g>})}
      <path d="M-7 0h14M0 -7v14" stroke="#075985" strokeWidth="2"/>{item.reflex&&<path d="M95 3A95 95 0 0 1 -95 3" fill="none" stroke="#036991" strokeDasharray="5 5"/>}</>}
    <circle cx={ruler?rulerLength:radius*.68} cy={ruler?40:-radius*.68} r="8" fill="white" stroke={ruler?'#a05a11':'#075985'} strokeWidth="2" className="rotate-handle" onPointerDown={onRotate}><title>Drag to rotate</title></circle>
  </g>
}
type Props={scene:Scene; svgRef:RefObject<SVGSVGElement|null>; grid:boolean; gridStep:number; labels:boolean; zoom:number; offset:Point; selected:Target|null; active:string; instrument:Instrument; units:number; reading:{a:Point;b:Point; label:string}|null; onDown:(e:PointerEvent<SVGElement>,target?:Target)=>void; onMove:(e:PointerEvent<SVGSVGElement>)=>void; onEnd:(e:PointerEvent<SVGSVGElement>,cancel?:boolean)=>void; onInstrument:(e:PointerEvent<SVGElement>,rotation:boolean)=>void; onKeyboard:(e:KeyboardEvent<SVGSVGElement>)=>void; cursor:Point}
export default function Canvas(p:Props){
  const step=p.gridStep*p.zoom
  const points=new Map(p.scene.points.map(v=>[v.id,v]))
  const same=(t:Target)=>p.selected?.kind===t.kind&&p.selected.id===t.id&&p.selected.index===t.index
  const edge=(a:Point,b:Point,t:Target,color:string)=>{
    const picked=same(t)
    return <g key={t.index} onPointerDown={e=>p.onDown(e,t)} className="edge">
      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={picked?'#f59e0b':color} strokeWidth={picked?4:2.5} vectorEffect="non-scaling-stroke"/>
      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="transparent" strokeWidth="17" vectorEffect="non-scaling-stroke"/>
    </g>
  }
  const vertex=(v:Scene['points'][number],t:Target,color:string)=>{
    const picked=same(t)
    return <g key={v.id} transform={`translate(${v.x} ${v.y})`} onPointerDown={e=>p.onDown(e,t)} className="vertex">
      <circle r={13/p.zoom} fill="transparent"/><circle r={(picked?6.5:4.8)/p.zoom} fill="white" stroke={picked?'#d97706':color} strokeWidth="2.4" vectorEffect="non-scaling-stroke"/>
      {p.labels&&<text x={9/p.zoom} y={-10/p.zoom} fontSize={13/p.zoom} fill="#373266">{v.label}</text>}
    </g>
  }
  return <svg className={`canvas tool-${p.active}`} tabIndex={0} role="group" aria-label="Geometry canvas. Use arrow keys to move the construction cursor, then Enter to place a point." viewBox="0 0 900 600" ref={p.svgRef} onPointerDown={e=>p.onDown(e)} onPointerMove={p.onMove} onPointerUp={e=>p.onEnd(e)} onPointerCancel={e=>p.onEnd(e,true)} onKeyDown={p.onKeyboard}>
    <defs><pattern id="canvas-grid" width={step} height={step} x={p.offset.x%step} y={p.offset.y%step} patternUnits="userSpaceOnUse"><path d={`M${step} 0H0V${step}`} stroke="#e4e9f4" fill="none"/></pattern></defs>
    <rect width="900" height="600" fill="white"/>{p.grid&&<><rect width="900" height="600" fill="url(#canvas-grid)"/><path d={`M0 ${300*p.zoom+p.offset.y} H900 M${450*p.zoom+p.offset.x} 0V600`} stroke="#ced8ef" strokeDasharray="4 5"/></>}
    <g transform={`translate(${p.offset.x} ${p.offset.y}) scale(${p.zoom})`}>
      {p.scene.polygons.map(poly=><g key={poly.id}><polygon points={poly.vertices.map(v=>`${v.x},${v.y}`).join(' ')} fill={poly.color} fillOpacity=".15"/>{poly.vertices.map((v,i)=>edge(v,poly.vertices[(i+1)%poly.vertices.length],{kind:'edge',id:poly.id,index:i},poly.color))}</g>)}
      {p.scene.segments.map(seg=>{const a=points.get(seg.a),b=points.get(seg.b);return a&&b?<g key={seg.id}>{edge(a,b,{kind:'segment',id:seg.id,index:0},'#64748b')}</g>:null})}
      {p.scene.draft.length>1&&<polyline points={p.scene.draft.map(v=>`${v.x},${v.y}`).join(' ')} fill="none" stroke="#4f46e5" strokeDasharray="5 4" strokeWidth="2" vectorEffect="non-scaling-stroke"/>}
      {p.scene.polygons.map(poly=><g key={poly.id}>{poly.vertices.map((v,i)=>vertex(v,{kind:'vertex',id:poly.id,index:i},poly.color))}</g>)}
      {p.scene.points.map(v=>vertex(v,{kind:'point',id:v.id,index:0},p.scene.pending===v.id?'#d97706':'#4f46e5'))}
      {p.scene.draft.map((v,i)=>vertex(v,{kind:'draft',id:v.id,index:i},i===0&&p.scene.draft.length>=3?'#0891b2':'#4f46e5'))}
      {p.active==='ruler'||p.active==='protractor'?<InstrumentGraphic kind={p.active} item={p.instrument} units={p.units} onMove={e=>p.onInstrument(e,false)} onRotate={e=>p.onInstrument(e,true)}/>:null}
    </g>
    {p.reading&&distance(p.reading.a,p.reading.b)>0&&(()=>{const a=toScreen(p.reading.a,p.offset,p.zoom),b=toScreen(p.reading.b,p.offset,p.zoom);return <g pointerEvents="none"><rect x={(a.x+b.x)/2-54} y={(a.y+b.y)/2-34} width="108" height="25" rx="6" fill="#20204b"/><text x={(a.x+b.x)/2} y={(a.y+b.y)/2-17} fill="white" textAnchor="middle" fontSize="13">{p.reading.label}</text></g>})()}
    <circle className="keyboard-cursor" cx={p.cursor.x} cy={p.cursor.y} r="8" fill="none" stroke="#4338ca" strokeDasharray="3 2" pointerEvents="none"/>
  </svg>
}
