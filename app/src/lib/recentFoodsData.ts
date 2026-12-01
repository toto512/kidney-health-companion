import { recentList, rowsForPlate, type RecentRow } from './recentFoods';
import type { ScanEntry } from './plateScan';
import { supabase } from './supabase';

// Owner-only rows (row-level security, migration 0020). Never log what is in a row. A failure is silent: the screen simply shows no recent foods.
export async function loadRecent(): Promise<ScanEntry[]> {
  const { data, error } = await supabase.from('recent_foods').select('food_id,portion,used_at').order('used_at', { ascending: false }).limit(10);
  if (error) return [];
  return recentList((data ?? []) as RecentRow[]);
}
/** Remembers the foods of a finished plate. Returns false when it could not save (the plate itself is not affected). */
export async function saveRecent(items: ScanEntry[]): Promise<boolean> {
  if (items.length === 0) return true;
  const { data: u } = await supabase.auth.getUser();
  if (!u.user?.id) return false;
  const { error } = await supabase.from('recent_foods').upsert(rowsForPlate(items, u.user.id, Date.now()), { onConflict: 'user_id,food_id' });
  return !error;
}
