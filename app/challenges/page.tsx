import Link from 'next/link'
import { ArrowUpRight, Compass } from 'lucide-react'
import { challenges } from '../../lib/investigations'
export default function Challenges(){return <main className="wrap page"><p className="eyebrow"><Compass size={17}/> INVESTIGATION CHALLENGES</p><h1>Choose a problem to explore.</h1><p className="intro">Use your own constructions and measurements to make a case.</p><div className="cards">{challenges.map(c=><Link key={c.id} href={'/challenges/'+c.id} className="card challenge-card"><span className="eyebrow">{c.category}</span><h2>{c.title}</h2><p>{c.prompt}</p><span className="card-link">View challenge <ArrowUpRight size={17}/></span></Link>)}</div></main>}
