import {Temporal} from '@js-temporal/polyfill'
export type CalendarRequest={id:string;coupon_id:number;status:string;scheduled_for:string;proposed_for:string|null}
export type CalendarEvent={id:string;couponId:number;when:string;date:string;label:string}
export function santiagoDate(value:string):string{return Temporal.Instant.from(value).toZonedDateTimeISO('America/Santiago').toPlainDate().toString()}
export function calendarEvents(requests:CalendarRequest[]):CalendarEvent[]{
 const events:CalendarEvent[]=[]
 for(const request of requests){
  if(request.status==='cancelled')continue
  const label:Record<string,string>={requested:'Solicitud pendiente',confirmed:'Cita confirmada',rescheduled:'Fecha anterior · cambio pendiente',completed:'Experiencia completada'}
  events.push({id:`${request.id}:original`,couponId:request.coupon_id,when:request.scheduled_for,date:santiagoDate(request.scheduled_for),label:label[request.status]??'Solicitud'})
  if(request.status==='rescheduled'&&request.proposed_for)events.push({id:`${request.id}:proposal`,couponId:request.coupon_id,when:request.proposed_for,date:santiagoDate(request.proposed_for),label:'Propuesta · pendiente de aceptación'})
 }
 return events.sort((a,b)=>Temporal.Instant.compare(a.when,b.when))
}
export function monthDays(month:Temporal.PlainDate):Temporal.PlainDate[]{
 const first=month.with({day:1}),start=first.subtract({days:first.dayOfWeek-1})
 return Array.from({length:42},(_,index)=>start.add({days:index}))
}
