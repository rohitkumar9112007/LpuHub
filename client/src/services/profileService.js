import { supabase } from './supabaseClient';

const TABLE_NAME = 'profiles';
const SELECT_COLUMNS = 'id, full_name, reg_no, section, hostel_block';

export async function fetchStudentProfile(userId) {
  if (!userId) return null;
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select(SELECT_COLUMNS)
    .eq('id', userId)
    .maybeSingle();

  if (error) throw error;
  return data || null;
}

export async function upsertStudentProfile(userId, profileInput) {
  if (!userId) throw new Error('User ID is required to save profile.');

  const payload = {
    id: userId,
    full_name: String(profileInput.full_name || '').trim(),
    reg_no: String(profileInput.reg_no || '').trim(),
    section: String(profileInput.section || '').trim().toUpperCase(),
    hostel_block: String(profileInput.hostel_block || '').trim()
  };

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .upsert(payload, { onConflict: 'id' })
    .select(SELECT_COLUMNS)
    .single();

  if (error) throw error;
  return data;
}
