import { createClient } from '@supabase/supabase-js'
import { privateBetaEnabled } from './config'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined
// Explicit opt-in: the private flow still requires real-service testing and security review.
export const supabase = privateBetaEnabled && url && key ? createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
}) : null
