import {BookHeart, Bell, CalendarDays, House, Settings, Tickets} from 'lucide-react'

import {useEffect,useState} from 'react'
const destinations=[
 ['inicio','Inicio',House],
 ['coleccion','Cupones',Tickets],
 ['calendario','Citas',CalendarDays],
 ['recuerdos','Álbum',BookHeart],
 ['avisos','Avisos',Bell],
 ['ajustes','Ajustes',Settings],
] as const

export function RecipientNav({unread}:{unread:number}){
 const [current,setCurrent]=useState<string>('inicio')
 useEffect(()=>{
  const update=()=>{
   let active='inicio',closest=-Infinity
   for(const [id] of destinations){
    const top=document.getElementById(id)?.getBoundingClientRect().top
    if(top!==undefined&&top<window.innerHeight*.32&&top>closest){active=id;closest=top}
   }
   setCurrent(active)
  }
  update()
  window.addEventListener('scroll',update,{passive:true})
  return ()=>window.removeEventListener('scroll',update)
 },[])
 return <nav className="recipient-nav" aria-label="Mi espacio">
  {destinations.map(([id,label,Icon])=>
    <a key={id} aria-current={id===current?'location':undefined} href={'#'+id} onClick={event=>{
      const section=document.getElementById(id)
      if(!section||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return
      event.preventDefault()
      section.tabIndex=-1
      section.focus({preventScroll:true})
      section.scrollIntoView({block:'start',behavior:'instant'})
    }}>
     <Icon size={19} strokeWidth={1.6} aria-hidden="true"/>
     {label}
     {id==='avisos'&&unread>0&&<sup aria-label={unread+' sin leer'}>{unread}</sup>}
    </a>)}
 </nav>
}
