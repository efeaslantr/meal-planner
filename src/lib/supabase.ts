import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/**
 * The Supabase client, or null when the env vars are missing.
 * With null the app runs in "demo mode" on sample data, so previews still work without a database.
 * Both values are public by design: Row Level Security in the database is what protects the data.
 */
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null

export const isDemo = supabase === null
