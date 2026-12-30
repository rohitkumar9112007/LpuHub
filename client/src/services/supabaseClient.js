import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://sgbaxtscnujyvquoztmq.supabase.co';

export const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_UguFju9tQeXKGiSgZ24L1A_TGvSDL6S';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});

/**
 * Maps a Supabase Auth user object into the LPU Campus Hub user profile shape.
 */
export function buildAppUserFromSupabase(supaUser) {
  if (!supaUser) return null;
  const meta = supaUser.user_metadata || {};
  const fallbackName = supaUser.email ? supaUser.email.split('@')[0] : 'LPU Student';

  return {
    id: supaUser.id,
    supabaseUserId: supaUser.id,
    email: supaUser.email || '',
    name: meta.full_name || fallbackName,
    regNo: meta.reg_no || '12109842',
    role: meta.role || 'HOSTELLER',
    avatar:
      meta.avatar_url ||
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80',
    program: meta.program || 'B.Tech Computer Science & Engineering',
    section: meta.section || 'K21KR',
    semester: meta.semester || 6,
    cgpa: meta.cgpa || 8.42,
    hostelBlock: meta.hostel_block || 'BH-4 (Boys Hostel 4)',
    roomNo: meta.room_no || '412-B',
    laundryNo: meta.laundry_no || 'T-680',
    attendanceOverall: meta.attendance_overall ?? null,
    authProvider: 'supabase'
  };
}
