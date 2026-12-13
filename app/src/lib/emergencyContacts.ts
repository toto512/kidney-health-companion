import AsyncStorage from '@react-native-async-storage/async-storage';
import { ContactValid, MAX_CONTACTS, PhoneEntry, phonesOf, Relationship } from './contactLogic';
import { supabase } from './supabase';

// `phones` has every number, the first one first. It is never empty for a loaded person.
export type Contact = { id: string; name: string; relationship: Relationship; phones: PhoneEntry[] };
const toContact = (r: Record<string, unknown>): Contact | null => {
  const phones = phonesOf(r);
  return typeof r.id === 'string' && typeof r.name === 'string' && phones.length ? { id: r.id, name: r.name, relationship: r.relationship as Relationship, phones } : null;
};

// Owner-only rows (row-level security). null means the list could not be loaded.
// If migration 0020 has not been run yet, the older columns are read and every number counts as Mobile.
export async function loadContacts(): Promise<Contact[] | null> {
  const full = await supabase.from('emergency_contacts').select('id,name,relationship,phone,phone_kind,more_phones').order('created_at', { ascending: true });
  const res = full.error ? await supabase.from('emergency_contacts').select('id,name,relationship,phone').order('created_at', { ascending: true }) : full;
  if (res.error) return null;
  const data = res.data;
  return ((data ?? []) as Record<string, unknown>[]).map(toContact).filter((c): c is Contact => !!c);
}
// A person with one Mobile number is saved with the older columns only, so it also works before migration 0020.
const rowOf = (c: ContactValid) => ({ name: c.name, relationship: c.relationship, phone: c.phone, ...(c.kind === 'mobile' && !c.more.length ? {} : { phone_kind: c.kind, more_phones: c.more }) });
export async function addContact(c: ContactValid): Promise<'ok' | 'limit' | 'error'> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user?.id) return 'error';
  const { error } = await supabase.from('emergency_contacts').insert({ user_id: u.user.id, ...rowOf(c) });
  if (!error) return 'ok';
  return error.code === '23514' && /up to 5/i.test(error.message) ? 'limit' : 'error';
}
export async function updateContact(id: string, c: ContactValid): Promise<boolean> {
  // On an edit the extra columns are always sent, so numbers removed in the form are removed from the database too.
  const { error } = await supabase.from('emergency_contacts').update({ ...rowOf(c), phone_kind: c.kind, more_phones: c.more }).eq('id', id);
  if (!error) return true;
  // Before migration 0020: only a single Mobile number can be saved.
  if (c.kind === 'mobile' && !c.more.length) return !(await supabase.from('emergency_contacts').update(rowOf(c)).eq('id', id)).error;
  return false;
}
export async function deleteContact(id: string): Promise<boolean> {
  const { error } = await supabase.from('emergency_contacts').delete().eq('id', id);
  return !error;
}

// Optional copy on this device so the numbers still show with no connection. OFF by default: names and numbers are
// sensitive and a shared phone or computer would show them without a sign-in. Plain storage, so only for people who choose it.
const copyKey = (uid: string) => `contacts.copy.${uid}`;
const onKey = (uid: string) => `contacts.copy.on.${uid}`;
export async function deviceCopyOn(uid: string): Promise<boolean> {
  try { return (await AsyncStorage.getItem(onKey(uid))) === '1'; } catch { return false; }
}
export async function setDeviceCopy(uid: string, on: boolean, current: Contact[]): Promise<void> {
  try {
    if (on) { await AsyncStorage.setItem(onKey(uid), '1'); await AsyncStorage.setItem(copyKey(uid), JSON.stringify(current)); }
    else { await AsyncStorage.removeItem(onKey(uid)); await AsyncStorage.removeItem(copyKey(uid)); }
  } catch { /* ignore */ }
}
export async function refreshDeviceCopy(uid: string, current: Contact[]): Promise<void> {
  if (await deviceCopyOn(uid)) { try { await AsyncStorage.setItem(copyKey(uid), JSON.stringify(current)); } catch { /* ignore */ } }
}
export async function readDeviceCopy(uid: string): Promise<Contact[] | null> {
  try {
    if (!(await deviceCopyOn(uid))) return null;
    const raw = await AsyncStorage.getItem(copyKey(uid));
    const v = raw ? JSON.parse(raw) : null;
    if (!Array.isArray(v)) return null;
    return (v as Record<string, unknown>[]).filter((c) => c && typeof c === 'object').map(toContact).filter((c): c is Contact => !!c).slice(0, MAX_CONTACTS);
  } catch { return null; }
}
// Online list first; if that fails, the device copy when the person turned it on.
export async function loadContactsOrCopy(uid: string): Promise<{ list: Contact[]; offline: boolean } | null> {
  const online = await loadContacts();
  if (online) { void refreshDeviceCopy(uid, online); return { list: online, offline: false }; }
  const copy = await readDeviceCopy(uid);
  return copy ? { list: copy, offline: true } : null;
}
