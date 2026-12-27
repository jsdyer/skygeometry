// Include only a public record and explicitly selected public comparisons.
export function shareLine(container, getURL, label='Copy link to selection'){
  const line=document.createElement('div'), button=document.createElement('button')
  const status=document.createElement('span')
  status.setAttribute('role','status')
  const manual=document.createElement('input')
  manual.readOnly=true
  manual.setAttribute('aria-label','Copy the selected record link')
  manual.hidden=true
  button.textContent=label
  button.onclick=async()=>{
    const next=getURL()
    manual.hidden=true
    try{
      await navigator.clipboard.writeText(next)
      status.textContent='Link copied'
    }catch{
      manual.value=next
      manual.hidden=false
      manual.select()
      status.textContent='Select and copy this link'
    }
  }
  line.className='shareLine'
  line.append(button,status,manual)
  container.append(line)
}
