import { valid, type Vertex, type Polygon, type Constraint, type Point } from './geometry'
export const challenges = [
  {id:'tile-maker',title:"The Tile Maker’s Claim",category:'SIDE LENGTHS',prompt:'A tile maker claims that any polygon with equal side lengths must have the same shape. Construct mathematical examples to determine whether the claim is always true. Use your constructions and measurements as evidence.'},
  {id:'architect',title:"The Architect’s Blueprint",category:'CONSTRUCTION',prompt:'An architect needs two different designs, each having exactly five sides. Construct both designs and investigate their similarities and differences. Explain how you could distinguish the two designs mathematically.'},
  {id:'designer',title:"The Designer’s Debate",category:'INTERIOR ANGLES',prompt:'A designer claims that a polygon with equal interior angles must also have equal side lengths. Investigate whether this claim is always true. Support your conclusion using mathematical constructions.'},
  {id:'perfect-polygon',title:'The Perfect Polygon',category:'DESIGN',prompt:'A manufacturer wants to produce a polygon-shaped decoration in which all sides and corners are alike. Construct a design that satisfies these conditions. Explain what makes your construction different from your other polygons.'},
  {id:'lost-blueprint',title:'The Lost Blueprint',category:'GEOMETRIC EVIDENCE',prompt:'A blueprint for a quadrilateral lists three consecutive side lengths of 4 cm, 3 cm, and 4 cm. The angle between the first two sides is 90°. Investigate whether different constructions can satisfy these measurements and whether the information determines a unique shape.'},
]
export const prompts=['What do you notice?','What mathematical relationships did you discover?','What examples support your observations?','What is your conjecture?','How can you justify your conclusion?']
export const columns=['Polygon name','Sides','Side or vertex','Length (cm)','Angle (°)','Observations']
export type Scene={polygons:Polygon[]; points:Vertex[]; segments:{id:string; a:string; b:string}[]; draft:Vertex[]; constraints:Constraint[]; pending?:string}
export type Investigation={id:string; title:string; challenge:string; scene:Scene; notes:string[]; rows:string[][]; evidence:string[]; created:number; modified:number; view?:{grid:boolean;snap:boolean;gridStep:number;labels:boolean;units:number;zoom:number;offset:Point}}
export const uid=()=>globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)
export const emptyScene=():Scene=>({polygons:[],points:[],segments:[],draft:[],constraints:[]})
export const newWork=(challenge=''):Investigation=>({id:uid(),title:challenges.find(c=>c.id===challenge)?.title??'Untitled investigation',challenge,scene:emptyScene(),notes:prompts.map(()=>''),rows:[],evidence:[],created:Date.now(),modified:Date.now()})
const key='polyflex-investigations-v1'
export function listWork():Investigation[]{
  try {const data=JSON.parse(localStorage.getItem(key)??'[]'); return Array.isArray(data)?data:[]}
  catch{return []}
}
export function persist(work:Investigation){
  localStorage.setItem(key,JSON.stringify([work,...listWork().filter(x=>x.id!==work.id)]))
}
export function download(name:string,data:Blob){
  const url=URL.createObjectURL(data)
  const link=document.createElement('a'); link.href=url; link.download=name; link.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}
export function parseWork(raw:string): Investigation {
  const w=JSON.parse(raw)
  const isText=(v:unknown)=>typeof v==='string'
  const finite=(v:unknown)=>Number.isFinite(v)
  const point=(v:Vertex)=>v&&finite(v.x)&&finite(v.y)&&isText(v.id)&&isText(v.label)
  const s=w?.scene
  if (!w || !isText(w.title)||!isText(w.challenge)||!s||
      !Array.isArray(w.notes)||w.notes.length!==prompts.length||!w.notes.every(isText)||
      !Array.isArray(w.rows)||!w.rows.every((r:unknown)=>Array.isArray(r)&&r.length===columns.length&&r.every(isText))||
      !Array.isArray(w.evidence)||!w.evidence.every((v:unknown)=>typeof v==='string'&&v.startsWith('data:image/svg+xml'))||
      !Array.isArray(s.points)||!s.points.every(point)||!Array.isArray(s.draft)||s.draft.length>20||!s.draft.every(point)||
      !Array.isArray(s.polygons)||!s.polygons.every((p:Polygon)=>p&&isText(p.id)&&isText(p.name)&&/^#[0-9a-f]{6}$/i.test(p.color)&&p.closed===true&&Array.isArray(p.vertices)&&p.vertices.length>=3&&p.vertices.length<=20&&p.vertices.every(point)&&valid(p.vertices))||
      !Array.isArray(s.segments)||!s.segments.every((l:Scene['segments'][number])=>l&&isText(l.id)&&[l.a,l.b].every(id=>s.points.some((p:Vertex)=>p.id===id)))||
      !Array.isArray(s.constraints)||!s.constraints.every((c:Constraint)=>c&&isText(c.id)&&['angle','length'].includes(c.kind)&&finite(c.value)&&Number.isInteger(c.index)&&c.index>=0&&s.polygons.some((p:Polygon)=>p.id===c.polygon&&c.index<p.vertices.length))) throw Error('Invalid PolyFlex workspace')
  const v=w.view
  const view=v && typeof v.grid==='boolean' && typeof v.snap==='boolean' && typeof v.labels==='boolean' &&
    [10,25,50].includes(v.gridStep) && [25,40,50,75,100].includes(v.units) && finite(v.zoom) && v.zoom>=.4 && v.zoom<=4 &&
    finite(v.offset?.x) && finite(v.offset?.y) ? v : undefined
  const pending=s.points.some((p:Vertex)=>p.id===s.pending)?s.pending:undefined
  return {title:w.title,challenge:w.challenge,scene:{...s,pending},notes:w.notes,rows:w.rows,evidence:w.evidence,view,id:uid(),created:Date.now(),modified:Date.now()}
}
