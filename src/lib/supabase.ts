/** Tüübistatud Supabase'i klient; avalik seadistus tuleb kohalikust .env failist. */
import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, processLock, type SupabaseClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';
import type { Database } from '@/types/database';
import { validateSupabaseConfig } from './supabase-config';

let client: SupabaseClient<Database> | undefined;

/**
 * Tagastab ühise kliendi, luues selle alles esimesel kasutamisel.
 * Puudulik seadistus annab arusaadava vea ega katkesta veel ühendamata ekraane.
 * Sessiooni elutsükli ja taustal värskendamise juhtimine lisandub auth-provider'isse.
 */
export function getSupabase(): SupabaseClient<Database> {
  if (client) return client;

  const { url, key } = validateSupabaseConfig(
    process.env.EXPO_PUBLIC_SUPABASE_URL,
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
  );
  const isNative = Platform.OS !== 'web';

  client = createClient<Database>(url, key, {
    auth: {
      ...(isNative ? { storage: AsyncStorage } : {}),
      persistSession: isNative || typeof window !== 'undefined',
      autoRefreshToken: true,
      detectSessionInUrl: false,
      lock: processLock,
    },
  });

  return client;
}
