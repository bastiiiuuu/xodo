import {Temporal} from '@js-temporal/polyfill'
/** Whole calendar days in Santiago; on 25 December the target advances a year. */
export function christmasCountdown(now: string|Date=new Date()){
 const instant=typeof now==='string'?Temporal.Instant.from(now):Temporal.Instant.fromEpochMilliseconds(now.getTime())
 const today=instant.toZonedDateTimeISO('America/Santiago').toPlainDate()
 const year=(today.month===12&&today.day>=25)?today.year+1:today.year
 const target=Temporal.PlainDate.from({year,month:12,day:25})
 return {year,days:today.until(target,{largestUnit:'days'}).days}
}
