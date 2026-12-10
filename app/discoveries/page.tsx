'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ArrowRight, NotebookPen, Plus } from 'lucide-react'
import { listWork, type Investigation } from '../../lib/investigations'
export default function Discoveries(){
  const [items,setItems]=useState<Investigation[]|null>(null)
  useEffect(()=>setItems(listWork()),[])
  return <main className="wrap page"><p className="eyebrow"><NotebookPen size={17}/> INVESTIGATION NOTEBOOK</p><div className="section-head"><h1>My discoveries</h1><Link className="primary button" href="/lab"><Plus size={18}/> New investigation</Link></div><p className="intro">Open saved work to continue exploring, edit your notes, or export your investigation.</p>{items?.length===0&&<div className="card empty"><NotebookPen size={28}/><h2>No saved investigations yet</h2><Link className="resume" href="/lab">Open Geometry Laboratory <ArrowRight size={17}/></Link></div>}<div className="cards">{items?.map(w=><Link key={w.id} className="card" href={'/lab?id='+encodeURIComponent(w.id)}><span className="eyebrow">{new Date(w.modified).toLocaleDateString()}</span><h2>{w.title}</h2><p>{w.scene.polygons.length} polygons · {w.rows.length} measurement records</p><span className="card-link">Continue investigation <ArrowRight size={16}/></span></Link>)}</div></main>
}
