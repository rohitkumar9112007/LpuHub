import { supabase } from './supabaseClient';

const TABLE_NAME = 'attendance';
const SELECT_COLUMNS = 'id, user_id, subject_code, subject_name, classes_attended, total_classes';

export const SAMPLE_SUBJECTS = [
  { subject_code: 'MTH165', subject_name: 'Engineering Mathematics-II', classes_attended: 35, total_classes: 40 },
  { subject_code: 'MEC136', subject_name: 'Engineering Graphics & CAD', classes_attended: 26, total_classes: 34 },
  { subject_code: 'CSE316', subject_name: 'Operating Systems & Concurrency', classes_attended: 38, total_classes: 42 },
  { subject_code: 'INT219', subject_name: 'Full Stack Web Development', classes_attended: 22, total_classes: 31 }
];

export async function listAttendance(userId) {
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select(SELECT_COLUMNS)
    .eq('user_id', userId)
    .order('subject_code', { ascending: true });

  if (error) throw error;
  return data || [];
}

export async function createAttendanceSubject(userId, payload) {
  const attended = Math.max(0, Number(payload.classes_attended) || 0);
  const total = Math.max(attended, Number(payload.total_classes) || 0);

  const row = {
    user_id: userId,
    subject_code: String(payload.subject_code || '').trim().toUpperCase(),
    subject_name: String(payload.subject_name || '').trim(),
    classes_attended: attended,
    total_classes: total
  };

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .insert(row)
    .select(SELECT_COLUMNS)
    .single();

  if (error) throw error;
  return data;
}

export async function updateAttendanceSubject(id, userId, updates) {
  const cleanUpdates = {};

  if (typeof updates.subject_code === 'string') {
    cleanUpdates.subject_code = updates.subject_code.trim().toUpperCase();
  }
  if (typeof updates.subject_name === 'string') {
    cleanUpdates.subject_name = updates.subject_name.trim();
  }
  if (updates.classes_attended !== undefined) {
    cleanUpdates.classes_attended = Math.max(0, Number(updates.classes_attended) || 0);
  }
  if (updates.total_classes !== undefined) {
    const minTotal = cleanUpdates.classes_attended ?? 0;
    cleanUpdates.total_classes = Math.max(minTotal, Number(updates.total_classes) || 0);
  }

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .update(cleanUpdates)
    .eq('id', id)
    .eq('user_id', userId)
    .select(SELECT_COLUMNS)
    .single();

  if (error) throw error;
  return data;
}

export async function deleteAttendanceSubject(id, userId) {
  const { error } = await supabase
    .from(TABLE_NAME)
    .delete()
    .eq('id', id)
    .eq('user_id', userId);

  if (error) throw error;
  return true;
}

export async function seedSampleAttendance(userId) {
  const rows = SAMPLE_SUBJECTS.map((s) => ({
    user_id: userId,
    ...s
  }));

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .insert(rows)
    .select(SELECT_COLUMNS);

  if (error) throw error;
  return data || [];
}
