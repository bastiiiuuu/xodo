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
    <a key={id} href={'#'+id}>
     <Icon size={19} strokeWidth={1.6} aria-hidden="true"/>
     {label}
     {id==='avisos'&&unread>0&&<sup aria-label={unread+' sin leer'}>{unread}</sup>}
    </a>)}
 </nav>
}
