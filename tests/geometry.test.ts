import assert from 'node:assert/strict'
import { test } from 'node:test'
import { angle,area,centimeters,distance,intersects,isConvex,moveVertex,orientation,perimeter,snap,toScreen,toWorld,valid,type Constraint } from '../lib/geometry'
const square=[{x:0,y:0},{x:40,y:0},{x:40,y:40},{x:0,y:40}]
const vertices=square.map((point,i)=>({...point,id:String(i),label:'ABCD'[i]}))
const near=(a:number,b:number,tolerance=1e-6)=>assert.ok(Math.abs(a-b)<tolerance,`${a} differs from ${b}`)
test('distance and scale use world units',()=>{
  assert.equal(distance({x:-1,y:-2},{x:2,y:2}),5)
  assert.equal(centimeters(distance(square[0],square[1]),20),2)
  assert.equal(perimeter(square),160)
  assert.equal(area(square),1600)
})
test('interior angles are winding independent and include reflex angles',()=>{
  assert.equal(angle(square,0),90)
  const convexTriangle=[{x:0,y:0},{x:1,y:0},{x:0,y:1}]
  assert.equal(angle(convexTriangle,1),45)
  const concave=[...square.slice(0,3),{x:20,y:20},square[3]]
  assert.equal(orientation(concave),1)
  assert.equal(angle(concave,3),270)
  assert.equal(angle([...concave].reverse(),1),270)
  assert.equal(isConvex(concave),false)
})
test('validation rejects crossings, overlaps and collapsed shapes',()=>{
  assert.ok(valid(square))
  assert.ok(!valid([square[0],square[2],square[1],square[3]]))
  assert.ok(!valid([square[0],square[1],{x:20,y:0},square[2],square[3]]))
  assert.ok(!valid([square[0],square[0],square[2]]))
  assert.ok(intersects(square[0],square[2],square[1],square[3]))
  assert.ok(!intersects(square[0],square[1],square[2],square[3]))
})
test('coordinate transforms invert and preserve measured lengths at different zoom levels',()=>{
  const offset={x:17,y:-23}
  for(const zoom of [.4,1,2,4]){
    const samples=square.map(p=>toWorld(toScreen(p,offset,zoom),offset,zoom))
    near(distance(samples[0],samples[1]),40)
  }
  assert.deepEqual(snap({x:12,y:-13},25),{x:0,y:-25})
})
test('the solver preserves all four locked lengths during a feasible drag',()=>{
  const constraints=vertices.map((_,index):Constraint=>({id:String(index),polygon:'square',index,kind:'length',value:40}))
  const moved=moveVertex(vertices,1,{x:48,y:10},constraints,true)
  assert.ok(moved)
  assert.equal(moved[1].x,48)
  for(let i=0;i<4;i++) near(distance(moved[i],moved[(i+1)%4]),40,.011)
  assert.deepEqual(vertices.map(({x,y})=>({x,y})),square)
})
test('the solver preserves a locked angle and rejects a collapsed triangle',()=>{
  const lock:Constraint={id:'right',polygon:'square',index:0,kind:'angle',value:90}
  const moved=moveVertex(vertices,1,{x:50,y:10},[lock],true)
  assert.ok(moved)
  near(angle(moved,0),90,.011)
  assert.equal(moveVertex(vertices.slice(0,3),0,vertices[1],[],true),null)
})
