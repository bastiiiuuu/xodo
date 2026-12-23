import { Temporal } from '@js-temporal/polyfill'

// Rejects ambiguous and nonexistent local times around Chilean DST changes.
export function santiagoToInstant(local: string): string {
  const date = Temporal.PlainDateTime.from(local)
  return date.toZonedDateTime('America/Santiago', {disambiguation:'reject'}).toInstant().toString()
}
export function formatSantiago(value: string): string {
  return new Intl.DateTimeFormat('es-CL',{dateStyle:'full',timeStyle:'short',timeZone:'America/Santiago'}).format(new Date(value))
}
