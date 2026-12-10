import { columns, download, prompts, type Investigation } from './investigations'
export function snapshot(canvas:SVGSVGElement){
  const copy=canvas.cloneNode(true) as SVGSVGElement
  copy.setAttribute('xmlns','http://www.w3.org/2000/svg')
  copy.setAttribute('width','900');copy.setAttribute('height','600')
  copy.querySelector('.keyboard-cursor')?.remove()
  copy.querySelectorAll('.instrument text').forEach(el=>{el.setAttribute('fill','#1e293b');el.setAttribute('font-size','10')})
  return new XMLSerializer().serializeToString(copy)
}
export const evidenceURL=(svg:string)=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
export async function exportPNG(svg:string,name:string){
  const img=new Image()
  img.src=evidenceURL(svg)
  await img.decode()
  const canvas=document.createElement('canvas')
  canvas.width=1800;canvas.height=1200
  const ctx=canvas.getContext('2d')
  if(!ctx)throw Error('Canvas unavailable')
  ctx.drawImage(img,0,0,1800,1200)
  const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve))
  if(!blob)throw Error('PNG unavailable')
  download(name+'.png',blob)
}
export function printReport(work:Investigation, problem:string, current:string){
  const win=window.open('','_blank')
  if(!win)throw Error('Allow pop-ups to open the print report.')
  win.opener=null
  const doc=win.document
  doc.title=work.title
  const style=doc.createElement('style')
  style.textContent='body{font:16px system-ui;color:#1e293b;max-width:900px;margin:30px auto;padding:20px}p{white-space:pre-wrap}img{max-width:100%;display:block;margin:15px 0;break-inside:avoid}table{border-collapse:collapse;width:100%}th,td{border:1px solid #bbb;padding:7px;text-align:left}@media print{button{display:none}}'
  doc.head.append(style)
  const add=(tag:string,value:string,parent:HTMLElement=doc.body)=>{const el=doc.createElement(tag);el.textContent=value;parent.append(el);return el}
  const button=add('button','Print or save as PDF');button.onclick=()=>win.print()
  add('p','POLYFLEX DIGITAL')
  add('h1',work.title)
  if(problem)add('p',problem)
  for(const [i,prompt] of prompts.entries()){add('h2',prompt);add('p',work.notes[i])}
  if(work.rows.length){
    add('h2','Measurements')
    const table=add('table','')
    const head=add('tr','',table);columns.forEach(c=>add('th',c,head))
    work.rows.forEach(row=>{const tr=add('tr','',table);row.forEach(value=>add('td',value,tr))})
  }
  add('h2','Construction evidence')
  for(const src of [current,...work.evidence]){const img=doc.createElement('img');img.src=src;img.alt='Polygon construction';doc.body.append(img)}
}
