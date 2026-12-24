import {BookHeart, Bell, CalendarDays, House, Settings, Tickets} from 'lucide-react'

const destinations=[
 ['inicio','Inicio',House],
 ['coleccion','Cupones',Tickets],
 ['calendario','Citas',CalendarDays],
 ['recuerdos','Álbum',BookHeart],
 ['avisos','Avisos',Bell],
 ['ajustes','Ajustes',Settings],
] as const

export function RecipientNav({unread}:{unread:number}){
 return <nav className="recipient-nav" aria-label="Mi espacio">
  {destinations.map(([id,label,Icon])=>
    <a key={id} href={'#'+id} onClick={event=>{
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
