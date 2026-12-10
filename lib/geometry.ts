export type Point = { x: number; y: number }
export type Vertex = Point & { id: string; label: string }
export type Polygon = { id: string; name: string; vertices: Vertex[]; color: string; closed: boolean }
export type Constraint = { id: string; polygon: string; index: number; kind: 'length' | 'angle'; value: number }
export const EPS = 1e-7
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
export const cross = (a: Point, b: Point, c: Point) => (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)
export const signedArea = (p: Point[]) => p.reduce((s,a,i) => { const b=p[(i+1)%p.length]; return s+a.x*b.y-b.x*a.y },0)/2
export const area = (p: Point[]) => Math.abs(signedArea(p))
export const orientation = (p: Point[]) => Math.sign(signedArea(p))
export const perimeter = (p: Point[]) => p.reduce((s,a,i)=>s+distance(a,p[(i+1)%p.length]),0)
export function angle(p: Point[], i: number) {
  const a=p[(i+p.length-1)%p.length], b=p[i], c=p[(i+1)%p.length]
  if (p.length<3 || distance(a,b)<EPS || distance(b,c)<EPS) return NaN
  const turn=cross(a,b,c)
  const dot=(a.x-b.x)*(c.x-b.x)+(a.y-b.y)*(c.y-b.y)
  const acute=Math.atan2(Math.abs(turn),dot)*180/Math.PI
  return turn*orientation(p)<-EPS ? 360-acute : acute
}
export const isReflex = (p: Point[],i:number) => angle(p,i)>180+EPS
export const isConvex = (p: Point[]) => valid(p) && p.every((_,i)=>!isReflex(p,i))
export function intersects(a:Point,b:Point,c:Point,d:Point) {
  const sign=(n:number)=>Math.abs(n)<EPS?0:Math.sign(n)
  const [u,v,w,z]=[cross(a,b,c),cross(a,b,d),cross(c,d,a),cross(c,d,b)].map(sign)
  const on=(p:Point,q:Point,r:Point)=>r.x>=Math.min(p.x,q.x)-EPS && r.x<=Math.max(p.x,q.x)+EPS && r.y>=Math.min(p.y,q.y)-EPS && r.y<=Math.max(p.y,q.y)+EPS
  return u*v<0 && w*z<0 || !u&&on(a,b,c) || !v&&on(a,b,d) || !w&&on(c,d,a) || !z&&on(c,d,b)
}
export function valid(p:Point[]) {
  if (p.length<3 || area(p)<EPS) return false
  return p.every((a,i)=>{
    const b=p[(i+1)%p.length], c=p[(i+2)%p.length]
    if (distance(a,b)<EPS || (Math.abs(cross(a,b,c))<EPS && (a.x-b.x)*(c.x-b.x)+(a.y-b.y)*(c.y-b.y)>0)) return false
    return p.every((d,j)=>j<=i+1 || (i===0&&j===p.length-1) || !intersects(a,b,d,p[(j+1)%p.length]))
  })
}
export const toScreen = (p:Point, offset:Point, zoom:number):Point => ({x:p.x*zoom+offset.x,y:p.y*zoom+offset.y})
export const toWorld = (p:Point, offset:Point, zoom:number):Point => ({x:(p.x-offset.x)/zoom,y:(p.y-offset.y)/zoom})
export const snap = (p:Point, step:number):Point => step>0 ? {x:Math.round(p.x/step)*step,y:Math.round(p.y/step)*step} : p
export const centimeters = (length:number,units:number) => length/units
export function moveVertex(vertices:Vertex[], index:number, target:Point, constraints:Constraint[], closed:boolean):Vertex[] | null {
  const p=vertices.map((v,i)=>i===index?{...v,...target}:{...v})
  const measure=(c:Constraint)=>c.kind==='length'?distance(p[c.index],p[(c.index+1)%p.length]):angle(p,c.index)
  for(let iteration=0;iteration<100;iteration++){
    for(const c of constraints){
      const current=measure(c)
      if(!Number.isFinite(current)) return null
      const error=current-c.value
      if(Math.abs(error)<1e-4) continue
      const indices=c.kind==='length'?[c.index,(c.index+1)%p.length]:[(c.index+p.length-1)%p.length,c.index,(c.index+1)%p.length]
      const gradients=indices.filter(i=>i!==index).flatMap(i=>(['x','y'] as const).map(axis=>{
        p[i][axis]+=.001
        const derivative=(measure(c)-current)/.001
        p[i][axis]-=.001
        return {i,axis,derivative}
      }))
      const norm=gradients.reduce((sum,g)=>sum+g.derivative**2,0)
      if(!Number.isFinite(norm)||norm<EPS) return null
      for(const g of gradients) p[g.i][g.axis]-=Math.max(-20,Math.min(20,error*g.derivative/norm))
    }
    if(constraints.every(c=>Math.abs(measure(c)-c.value)<.01)) return !closed||valid(p)?p:null
  }
  return null
}
