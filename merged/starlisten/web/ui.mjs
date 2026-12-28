import {shareLine} from './share.mjs'
export const $=id=>document.getElementById(id)
export function el(tag,txt,cls){
 const x=document.createElement(tag)
 if(txt!=null)x.textContent=txt
 if(cls)x.className=cls
 return x
}
export function link(txt,url){
 const x=el('a',txt+' ↗')
 if(!url.startsWith('https://'))throw Error('HTTPS source required')
 x.href=url;x.target='_blank';x.rel='noreferrer';return x
}
export function options(select,rows){
 select.replaceChildren(...rows.map(([value,label])=>new Option(label,value)))
}
export function explorer({data,filters,extra,defaultId,match,summary,describe,render,columns,values,file}){
 const q=$('q'), f=$('filter'),g=$('more'),detail=$('detail'),items=$('items')
 let selected,shown
 options(f,filters);options(g,extra)
 document.addEventListener('mapselect',e=>{
   const row=shown.find(a=>a.id===e.detail)
   if(!row)return
   show(row,true)
   const button=items.children[shown.indexOf(row)]
   items.scrollTop=Math.max(0,button.offsetTop-items.offsetTop-3)
 })
 const hash=()=>new URLSearchParams(location.hash.slice(1)).get('record')
 const show=(row,go=false)=>{
   detail.parentElement.classList.toggle('record-first',go || shown.length<=1 || !!(row && hash()===row.id && !q.value))
   selected=row
   detail.replaceChildren()
   items.querySelector('[aria-current=true]')?.removeAttribute('aria-current')
   if(!row){
     document.dispatchEvent(new CustomEvent('selectionempty'))
     detail.append(el('h2','No matches'),el('p','Try a shorter search or reset the filters.'))
     history.replaceState(null,'','#record=')
     return
   }
   const index=shown.indexOf(row)
   const b=items.children[index]
   b.setAttribute('aria-current','true')
   if(!go)items.scrollTop=Math.max(0,b.offsetTop-items.offsetTop-3)
   const params=new URLSearchParams({record:row.id})
   if(f.value)params.set('band',f.value)
   const prior=new URLSearchParams(location.hash.slice(1))
   if(prior.get('record')===row.id&&/^\d{4}$/.test(prior.get('year')||''))params.set('year',prior.get('year'))
   history.replaceState(null,'','#'+params)
   $('toSky').href='#'+params
   render(detail,row)
   shareLine(detail,()=>location.href)
   const back=el('button','↑ Back to search','back')
   back.onclick=()=>{detail.parentElement.classList.remove('record-first');q.focus()}
   detail.append(back)
   if(go&&matchMedia('(max-width:700px)').matches){
     detail.focus({preventScroll:true});detail.scrollIntoView({block:'start'})
   }
 }
 function refresh(id,go=false){
   const value=q.value.trim().toLowerCase()
   shown=data.filter(r=>match(r,value,f.value,g.value))
   $('status').textContent=summary(shown)
   $('export').disabled=!shown.length
   $('random').disabled=!shown.length
   items.replaceChildren(...shown.map(row=>{
     const [a,b]=describe(row),item=el('button',a)
     item.append(el('small',b));item.onclick=()=>show(row,true)
     return item
   }))
   const wanted=id && shown.find(r=>r.id===id)
   show(wanted || shown[0],go)
   if(id&&!wanted) $('status').textContent='Unknown record. Showing available matches.'
 }
 function reset(id,go=false){
   q.value='';f.selectedIndex=g.selectedIndex=0;refresh(id,go)
 }
 q.oninput=()=>refresh()
 q.onkeydown=e=>{
   if(e.key==='Enter' && !e.isComposing && selected){
     show(selected,true)
     detail.focus({preventScroll:true})
   }
 }
 f.onchange=g.onchange=()=>refresh()
 $('reset').onclick=()=>reset(defaultId)
 $('random').onclick=()=>{
   const other=shown.filter(r=>r!==selected)
   const r=other[Math.floor(Math.random()*other.length)]||selected
   show(r,true);items.scrollTop=Math.max(0,items.children[shown.indexOf(r)].offsetTop-items.offsetTop-40)
 }
 document.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>{reset(b.dataset.id,true);if(innerWidth>700)$('explore').scrollIntoView({block:'start'})})
 $('export').onclick=()=>{
   const escape=x=>'"'+String(x??'').replaceAll('"','""')+'"'
   const csv=[columns,...shown.map(values)].map(a=>a.map(escape).join(',')).join('\r\n')
   const a=el('a');a.download=file+'.csv';a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),2000)
 }
 function openLink(){
   if(!new URLSearchParams(location.hash.slice(1)).has('record'))return
   q.value='';f.selectedIndex=g.selectedIndex=0
   const b=new URLSearchParams(location.hash.slice(1)).get('band')
   if(['1','2','3'].includes(b))f.value=b
   refresh(hash()||defaultId)
 }
 window.addEventListener('hashchange',openLink)
 openLink()
 const marker=el('span');marker.id='ready';document.body.append(marker)
}
