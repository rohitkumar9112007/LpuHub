import React, { useState, useEffect } from 'react';
import {
  User,
  Hash,
  Layers,
  Building2,
  Save,
  CheckCircle2,
  AlertCircle,
  Database,
  RefreshCw,
  X
} from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import { fetchStudentProfile, upsertStudentProfile } from '../services/profileService';

export default function StudentProfileForm({ user, onProfileSaved, onCancel }) {
  const userId = user?.id || null;

  const [fullName, setFullName] = useState(user?.name || '');
  const [regNo, setRegNo] = useState(user?.regNo || '');
  const [section, setSection] = useState(user?.section || '');
  const [hostelBlock, setHostelBlock] = useState(user?.hostelBlock || '');

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [hasSupabaseSession, setHasSupabaseSession] = useState(
    user?.authProvider === 'supabase'
  );

  // Run only when user.id changes so there are no re-render loops
  useEffect(() => {
    let cancelled = false;

    const loadProfile = async () => {
      setErrorMsg('');
      setSuccessMsg('');

      if (!userId) return;

      const { data } = await supabase.auth.getSession();
      if (cancelled) return;
      const supaUser = data?.session?.user || null;
      setHasSupabaseSession(Boolean(supaUser));

      if (!supaUser) {
        setFullName(user?.name || '');
        setRegNo(user?.regNo || '');
        setSection(user?.section || '');
        setHostelBlock(user?.hostelBlock || '');
        return;
      }

      setLoading(true);
      try {
        const row = await fetchStudentProfile(supaUser.id);
        if (cancelled) return;
        if (row) {
          setFullName(row.full_name || '');
          setRegNo(row.reg_no || '');
          setSection(row.section || '');
          setHostelBlock(row.hostel_block || '');
        } else {
          setFullName(user?.name || '');
          setRegNo(user?.regNo || '');
          setSection(user?.section || '');
          setHostelBlock(user?.hostelBlock || '');
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(err?.message || 'Could not fetch profile from Supabase.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadProfile();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const trimmedName = fullName.trim();
    const trimmedReg = regNo.trim();
    const trimmedSection = section.trim().toUpperCase();
    const trimmedHostel = hostelBlock.trim();

    if (!trimmedName || !trimmedReg) {
      setErrorMsg('Please enter at least your Full Name and LPU Registration Number.');
      return;
    }

    setSaving(true);
    try {
      const { data } = await supabase.auth.getSession();
      const supaUser = data?.session?.user || null;

      if (supaUser) {
        const saved = await upsertStudentProfile(supaUser.id, {
          full_name: trimmedName,
          reg_no: trimmedReg,
          section: trimmedSection,
          hostel_block: trimmedHostel
        });

        if (onProfileSaved) {
          onProfileSaved({
            full_name: saved.full_name,
            reg_no: saved.reg_no,
            section: saved.section,
            hostel_block: saved.hostel_block
          });
        }
        setSuccessMsg('Profile saved to Supabase cloud!');
      } else {
        if (onProfileSaved) {
          onProfileSaved({
            full_name: trimmedName,
            reg_no: trimmedReg,
            section: trimmedSection,
            hostel_block: trimmedHostel
          });
        }
        setSuccessMsg('Profile updated locally for this demo session.');
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to save profile to Supabase.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSaveProfile}
      className="p-4 sm:p-5 rounded-3xl bg-slate-900 border border-slate-800 space-y-3.5 shadow-xl"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            <Database className="w-4 h-4 text-emerald-400" />
            Student Profile Details
          </h4>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {hasSupabaseSession
              ? 'Synced with your Supabase profiles table — updates header & profile card live.'
              : 'Demo session — sign in with Email & Password to sync to Supabase profiles.'}
          </p>
        </div>
        {loading && <RefreshCw className="w-4 h-4 text-orange-400 animate-spin shrink-0" />}
        {!loading && onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="w-7 h-7 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition shrink-0"
            title="Close Edit Form"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {errorMsg && (
        <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
            Full Name
          </label>
          <div className="relative">
            <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Rohit Kumar"
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-orange-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
            LPU Registration Number
          </label>
          <div className="relative">
            <Hash className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              required
              value={regNo}
              onChange={(e) => setRegNo(e.target.value)}
              placeholder="e.g. 12522939"
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-orange-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
            Section
          </label>
          <div className="relative">
            <Layers className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={section}
              onChange={(e) => setSection(e.target.value)}
              placeholder="e.g. K25KR"
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono uppercase text-white placeholder-slate-500 focus:outline-none focus:border-orange-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
            Hostel Block
          </label>
          <div className="relative">
            <Building2 className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={hostelBlock}
              onChange={(e) => setHostelBlock(e.target.value)}
              placeholder="e.g. BH-2 or Day Scholar"
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-orange-500"
            />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-xs font-bold transition"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={saving}
          className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md transition active:scale-[0.99]"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? 'Saving Profile...' : 'Save Student Profile'}</span>
        </button>
      </div>
    </form>
  );
}
