// Do not enable until the invitation and PIN requirements are implemented and tested.
export const privateBetaEnabled = import.meta.env.VITE_ENABLE_PRIVATE_BETA === 'true' && !!import.meta.env.VITE_SUPABASE_URL && !!import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
