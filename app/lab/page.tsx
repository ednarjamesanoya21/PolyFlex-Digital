import Lab from '../../components/Lab'
export default async function LabPage({searchParams}:{searchParams:Promise<{id?:string; challenge?:string; resume?:string}>}){
  const query=await searchParams
  return <Lab key={JSON.stringify(query)} query={query}/>
}
