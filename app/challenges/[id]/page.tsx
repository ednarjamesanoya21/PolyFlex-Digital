import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { challenges } from '../../../lib/investigations'
export function generateStaticParams(){return challenges.map(({id})=>({id}))}
export default async function Challenge({params}:{params:Promise<{id:string}>}){
  const {id}=await params
  const c=challenges.find(challenge=>challenge.id===id)
  if(!c) notFound()
  return <main className="wrap page"><Link className="resume" href="/challenges"><ArrowLeft size={16}/> All challenges</Link><article className="card problem-card"><p className="eyebrow">{c.category}</p><h1>{c.title}</h1><p className="intro">{c.prompt}</p><Link className="primary button" href={'/lab?challenge='+id}>Open Geometry Laboratory <ArrowRight size={18}/></Link></article></main>
}
