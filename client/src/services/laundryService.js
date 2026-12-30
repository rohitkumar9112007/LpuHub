import { supabase } from './supabaseClient';

const TABLE_NAME = 'laundry_logs';
const SELECT_COLUMNS = 'id, user_id, bag_number, items_summary, total_clothes, status, created_at';

export const LAUNDRY_STATUSES = ['Dropped', 'Washing', 'Ready'];

export async function listLaundryLogs(userId) {
  if (!userId) return [];
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select(SELECT_COLUMNS)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function createLaundryLog(userId, payload) {
  if (!userId) throw new Error('User ID is required to log a laundry bag.');

  const totalClothes = Math.max(1, Number(payload.total_clothes) || 0);
  const bagNumber = String(payload.bag_number || '').trim() || `BAG-${Date.now().toString().slice(-4)}`;
  const itemsSummary = String(payload.items_summary || '').trim() || `${totalClothes} clothes`;
  const status = LAUNDRY_STATUSES.includes(payload.status) ? payload.status : 'Dropped';

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .insert({
      user_id: userId,
      bag_number: bagNumber,
      items_summary: itemsSummary,
      total_clothes: totalClothes,
      status
    })
    .select(SELECT_COLUMNS)
    .single();

  if (error) throw error;
  return data;
}

export async function updateLaundryLogStatus(id, userId, status) {
  if (!id || !userId) throw new Error('Record ID and User ID are required.');
  if (!LAUNDRY_STATUSES.includes(status)) {
    throw new Error(`Invalid status "${status}". Must be Dropped, Washing, or Ready.`);
  }

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .update({ status })
    .eq('id', id)
    .eq('user_id', userId)
    .select(SELECT_COLUMNS)
    .single();

  if (error) throw error;
  return data;
}

export async function deleteLaundryLog(id, userId) {
  if (!id || !userId) throw new Error('Record ID and User ID are required.');

  const { error } = await supabase
    .from(TABLE_NAME)
    .delete()
    .eq('id', id)
    .eq('user_id', userId);

  if (error) throw error;
  return true;
}
