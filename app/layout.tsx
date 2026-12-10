import Link from 'next/link'
import { Hexagon, FlaskConical, Compass, NotebookPen } from 'lucide-react'
import './globals.css'
export const metadata={title:'PolyFlex Digital | Geometry Lab',description:'An interactive polygon investigation lab for Grade 7 mathematics.'}
export default function Layout({children}:{children:React.ReactNode}){
  return <html lang="en"><body><header className="site-nav"><Link href="/" className="brand"><span><Hexagon size={23}/></span>PolyFlex <b>Digital</b></Link><nav aria-label="Main navigation"><Link href="/lab"><FlaskConical size={17}/> <span>Laboratory</span></Link><Link href="/challenges"><Compass size={17}/> <span>Challenges</span></Link><Link href="/discoveries"><NotebookPen size={17}/> <span>My discoveries</span></Link></nav><span className="grade">GRADE 7 MATHEMATICS</span></header>{children}</body></html>
}
