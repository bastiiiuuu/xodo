import {useMemo,useState} from 'react'
import {Temporal} from '@js-temporal/polyfill'
import {ChevronLeft,ChevronRight,Heart} from 'lucide-react'
import {calendarEvents,monthDays,type CalendarRequest} from './calendar'
import {formatSantiago} from './dates'
type Coupon={id:number;name:string}
export function AppointmentCalendar({requests,coupons}:{requests:CalendarRequest[];coupons:Coupon[]}){
 const [selected,setSelected]=useState(()=>Temporal.Now.zonedDateTimeISO('America/Santiago').toPlainDate())
 const [month,setMonth]=useState(()=>selected.with({day:1}))
 const days=monthDays(month),events=useMemo(()=>calendarEvents(requests),[requests])
 const selectedEvents=events.filter(event=>event.date===selected.toString())
 const title=new Intl.DateTimeFormat('es-CL',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(month.year,month.month-1,1)))
 return <section id="calendario" className="private-panel appointment-calendar"><div className="calendar-heading"><div><p className="eyebrow">NUESTRO TIEMPO JUNTOS</p><h2>Calendario</h2></div><p>Hora de Santiago</p></div><div className="calendar-nav"><button aria-label="Mes anterior" onClick={()=>setMonth(m=>m.subtract({months:1}))}><ChevronLeft size={18}/></button><h3 aria-live="polite">{title}</h3><button aria-label="Mes siguiente" onClick={()=>setMonth(m=>m.add({months:1}))}><ChevronRight size={18}/></button></div>
 <div className="calendar-weekdays" aria-hidden="true">{['L','M','M','J','V','S','D'].map((day,index)=><span key={index}>{day}</span>)}</div>
 <div className="calendar-days" aria-label={`Días de ${title}`}>{days.map(day=>{const key=day.toString(),todayEvents=events.filter(e=>e.date===key),count=todayEvents.length,inMonth=day.month===month.month&&day.year===month.year
  return <button key={key} data-date={key} className={`${inMonth?'':'outside'} ${key===selected.toString()?'selected':''}`} aria-pressed={key===selected.toString()} aria-label={`${day.toLocaleString('es-CL',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}${count?`, ${count} ${count===1?'evento':'eventos'}`:''}`} onClick={()=>{setSelected(day);setMonth(day.with({day:1}))}}><span>{day.day}</span>{todayEvents.some(event=>event.label==='Cita confirmada')?<Heart size={10} fill="currentColor" aria-hidden="true"/>:count>0&&<i aria-hidden="true"/>}</button>})}</div>
 <div className="calendar-detail" aria-live="polite"><h3>{selected.toLocaleString('es-CL',{weekday:'long',day:'numeric',month:'long'})}</h3>{selectedEvents.length===0?<p>No hay citas para este día.</p>:selectedEvents.map(event=><article key={event.id}><strong>{coupons.find(c=>c.id===event.couponId)?.name??`Momento ${event.couponId}`}</strong><p>{event.label} · {formatSantiago(event.when)}</p></article>)}</div><p className="calendar-hint">Las propuestas no son citas confirmadas hasta que la otra persona las acepte.</p></section>
}
