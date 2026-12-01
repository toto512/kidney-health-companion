import type { SaltDraft, SaltRow } from './saltLog';
import { supabase } from './supabase';

// Owner-only rows (row-level security, migration 0019). null means the list could not be loaded. Never log what is in a row.
const COLS = 'id,logged_on,sodium_mg,foods_counted,foods_total';
export async function loadSalt(): Promise<SaltRow[] | null> {
  const { data, error } = await supabase.from('salt_log').select(COLS).order('logged_on', { ascending: true }).order('created_at', { ascending: true });
  if (error) return null;
  return (data ?? []) as SaltRow[];
}
export type AddSaltResult = { status: 'ok'; id: string } | { status: 'limit' | 'error' };
/** Saves one plate and returns its row id so the screen can offer Undo (a delete of exactly that row). */
export async function addSalt(d: SaltDraft): Promise<AddSaltResult> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user?.id) return { status: 'error' };
  const { data, error } = await supabase.from('salt_log').insert({ user_id: u.user.id, ...d }).select('id').single();
  if (!error && data?.id) return { status: 'ok', id: String(data.id) };
  return { status: error && error.code === '23514' && /up to \d+ plates/i.test(error.message) ? 'limit' : 'error' };
}
export async function deleteSalt(id: string): Promise<boolean> {
  const { error } = await supabase.from('salt_log').delete().eq('id', id);
  return !error;
}
