import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  Calculator,
  Plus,
  Trash2,
  Edit3,
  Check,
  RefreshCw,
  Database,
  AlertCircle,
  Sparkles,
  LogIn,
  UserPlus,
  Mail,
  KeyRound,
  CheckCircle2,
  SlidersHorizontal
} from 'lucide-react';
import { supabase, buildAppUserFromSupabase } from '../services/supabaseClient';
import {
  listAttendance,
  createAttendanceSubject,
  updateAttendanceSubject,
  deleteAttendanceSubject,
  seedSampleAttendance
} from '../services/attendanceService';
import { calculateAttendanceMetrics, computeOverallAttendance } from '../utils/attendanceCalc';

export default function AttendanceModal({ isOpen, onClose, user, onSupabaseLogin, onAttendanceSynced }) {
  const [supaUser, setSupaUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);

  // Inline Supabase auth state (shown if user is on Demo ID instead of Supabase session)
  const [inlineAuthMode, setInlineAuthMode] = useState('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authMsg, setAuthMsg] = useState('');

  // CRUD & Calculator states
  const [rows, setRows] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Add subject form
  const [showAddForm, setShowAddForm] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [newAttended, setNewAttended] = useState('0');
  const [newTotal, setNewTotal] = useState('0');

  // Edit subject form
  const [editingId, setEditingId] = useState(null);
  const [editCode, setEditCode] = useState('');
  const [editName, setEditName] = useState('');
  const [editAttended, setEditAttended] = useState('0');
  const [editTotal, setEditTotal] = useState('0');

  // Safe Bunk What-If Simulator
  const [simSkip, setSimSkip] = useState(0);
  const [simAttend, setSimAttend] = useState(0);

  const loadRows = useCallback(async (uid) => {
    if (!uid) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const data = await listAttendance(uid);
      setRows(data);
      setSelectedId((prev) => (prev && data.some((r) => r.id === prev) ? prev : data[0]?.id || null));
      if (onAttendanceSynced) {
        onAttendanceSynced(computeOverallAttendance(data));
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to load attendance records from Supabase.');
    } finally {
      setLoading(false);
    }
  }, [onAttendanceSynced]);

  useEffect(() => {
    if (!isOpen) return;
    let mounted = true;

    const init = async () => {
      setAuthChecking(true);
      const { data } = await supabase.auth.getSession();
      if (!mounted) return;
      const activeUser = data?.session?.user || null;
      setSupaUser(activeUser);
      setAuthChecking(false);
      if (activeUser) {
        loadRows(activeUser.id);
      }
    };

    init();

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      const nextUser = session?.user || null;
      setSupaUser(nextUser);
      if (nextUser) {
        loadRows(nextUser.id);
      } else {
        setRows([]);
      }
    });

    return () => {
      mounted = false;
      listener?.subscription?.unsubscribe();
    };
  }, [isOpen, loadRows]);

  const handleInlineAuth = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setAuthMsg('');
    setAuthLoading(true);

    try {
      if (inlineAuthMode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: authEmail.trim(),
          password: authPassword
        });
        if (error) throw error;
        if (data?.session && data?.user) {
          setSupaUser(data.user);
          if (onSupabaseLogin) onSupabaseLogin(buildAppUserFromSupabase(data.user));
        } else {
          setAuthMsg('Account created! Confirm your email, then sign in.');
          setInlineAuthMode('login');
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: authEmail.trim(),
          password: authPassword
        });
        if (error) throw error;
        if (data?.user) {
          setSupaUser(data.user);
          if (onSupabaseLogin) onSupabaseLogin(buildAppUserFromSupabase(data.user));
        }
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Supabase authentication failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAddSubject = async (e) => {
    e.preventDefault();
    if (!supaUser) return;
    setErrorMsg('');

    const code = newCode.trim().toUpperCase();
    const name = newName.trim();
    const attended = Math.max(0, parseInt(newAttended, 10) || 0);
    const total = Math.max(0, parseInt(newTotal, 10) || 0);

    if (!code || !name) {
      setErrorMsg('Please enter both Subject Code and Subject Name.');
      return;
    }
    if (total < attended) {
      setErrorMsg('Total classes must be greater than or equal to attended classes.');
      return;
    }

    setSavingId('new');
    try {
      const created = await createAttendanceSubject(supaUser.id, {
        subject_code: code,
        subject_name: name,
        classes_attended: attended,
        total_classes: total
      });
      const next = [...rows, created].sort((a, b) => a.subject_code.localeCompare(b.subject_code));
      setRows(next);
      setSelectedId(created.id);
      if (onAttendanceSynced) onAttendanceSynced(computeOverallAttendance(next));
      setNewCode('');
      setNewName('');
      setNewAttended('0');
      setNewTotal('0');
      setShowAddForm(false);
    } catch (err) {
      setErrorMsg(err?.message || 'Could not add subject.');
    } finally {
      setSavingId(null);
    }
  };

  const handleQuickMark = async (row, attendedDelta, totalDelta) => {
    if (!supaUser) return;
    setErrorMsg('');
    setSavingId(row.id);

    const nextAttended = Math.max(0, Number(row.classes_attended) + attendedDelta);
    const nextTotal = Math.max(nextAttended, Number(row.total_classes) + totalDelta);

    try {
      const updated = await updateAttendanceSubject(row.id, supaUser.id, {
        classes_attended: nextAttended,
        total_classes: nextTotal
      });
      const next = rows.map((r) => (r.id === row.id ? updated : r));
      setRows(next);
      if (onAttendanceSynced) onAttendanceSynced(computeOverallAttendance(next));
    } catch (err) {
      setErrorMsg(err?.message || 'Could not update attendance count.');
    } finally {
      setSavingId(null);
    }
  };

  const startEdit = (row) => {
    setEditingId(row.id);
    setEditCode(row.subject_code);
    setEditName(row.subject_name);
    setEditAttended(String(row.classes_attended));
    setEditTotal(String(row.total_classes));
    setErrorMsg('');
  };

  const handleSaveEdit = async (e, rowId) => {
    e.preventDefault();
    if (!supaUser) return;
    setErrorMsg('');

    const attended = Math.max(0, parseInt(editAttended, 10) || 0);
    const total = Math.max(0, parseInt(editTotal, 10) || 0);

    if (!editCode.trim() || !editName.trim()) {
      setErrorMsg('Subject Code and Subject Name cannot be empty.');
      return;
    }
    if (total < attended) {
      setErrorMsg('Total classes cannot be less than classes attended.');
      return;
    }

    setSavingId(rowId);
    try {
      const updated = await updateAttendanceSubject(rowId, supaUser.id, {
        subject_code: editCode,
        subject_name: editName,
        classes_attended: attended,
        total_classes: total
      });
      const next = rows
        .map((r) => (r.id === rowId ? updated : r))
        .sort((a, b) => a.subject_code.localeCompare(b.subject_code));
      setRows(next);
      if (onAttendanceSynced) onAttendanceSynced(computeOverallAttendance(next));
      setEditingId(null);
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to save changes.');
    } finally {
      setSavingId(null);
    }
  };

  const handleDelete = async (rowId) => {
    if (!supaUser) return;
    setErrorMsg('');
    setSavingId(rowId);
    try {
      await deleteAttendanceSubject(rowId, supaUser.id);
      const next = rows.filter((r) => r.id !== rowId);
      setRows(next);
      if (selectedId === rowId) setSelectedId(next[0]?.id || null);
      if (onAttendanceSynced) onAttendanceSynced(computeOverallAttendance(next));
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to delete subject.');
    } finally {
      setSavingId(null);
    }
  };

  const handleSeedSamples = async () => {
    if (!supaUser) return;
    setErrorMsg('');
    setLoading(true);
    try {
      const inserted = await seedSampleAttendance(supaUser.id);
      const sorted = [...inserted].sort((a, b) => a.subject_code.localeCompare(b.subject_code));
      setRows(sorted);
      setSelectedId(sorted[0]?.id || null);
      if (onAttendanceSynced) onAttendanceSynced(computeOverallAttendance(sorted));
    } catch (err) {
      setErrorMsg(err?.message || 'Could not import sample subjects.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const overall = computeOverallAttendance(rows);
  const selectedCourse = rows.find((r) => r.id === selectedId) || rows[0] || null;
  const simAttendedTotal = selectedCourse
    ? Number(selectedCourse.classes_attended) + simAttend
    : 0;
  const simTotalClasses = selectedCourse
    ? Number(selectedCourse.total_classes) + simAttend + simSkip
    : 0;
  const simMetrics = calculateAttendanceMetrics(simAttendedTotal, simTotalClasses);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/85 backdrop-blur-md p-0 sm:p-4 animate-fadeIn">
      <div className="w-full sm:max-w-xl md:max-w-2xl lg:max-w-3xl bg-slate-900 border border-slate-800 rounded-t-3xl sm:rounded-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-orange-500"></span>
              Attendance & Safe Bunk Calculator
            </h3>
            <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
              <Database className="w-3 h-3 text-emerald-400" />
              {supaUser
                ? `Live Supabase Sync • ${supaUser.email}`
                : 'LPU Mandatory Attendance Policy (75%)'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {supaUser && (
              <button
                type="button"
                onClick={() => loadRows(supaUser.id)}
                disabled={loading}
                className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center transition"
                title="Refresh from Supabase"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
            )}
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-4 overflow-y-auto space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div className="leading-snug">{errorMsg}</div>
            </div>
          )}

          {authMsg && (
            <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div className="leading-snug">{authMsg}</div>
            </div>
          )}

          {/* Inline Supabase Auth Prompt if user logged in with offline Demo ID */}
          {!authChecking && !supaUser && (
            <div className="p-4 rounded-2xl bg-slate-800/70 border border-orange-500/30 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold text-white">
                    Sign in with Supabase to Sync Live Attendance
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    You are currently previewing with {user?.name || 'a Demo ID'}. Sign in or create an account with Email & Password to save subjects to your cloud attendance table.
                  </p>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setInlineAuthMode('login')}
                  className={`flex-1 py-1.5 rounded-xl text-xs font-bold border transition flex items-center justify-center gap-1.5 ${
                    inlineAuthMode === 'login'
                      ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                      : 'bg-slate-950 border-slate-700 text-slate-400'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => setInlineAuthMode('signup')}
                  className={`flex-1 py-1.5 rounded-xl text-xs font-bold border transition flex items-center justify-center gap-1.5 ${
                    inlineAuthMode === 'signup'
                      ? 'bg-sky-500/15 border-sky-500/50 text-sky-300'
                      : 'bg-slate-950 border-slate-700 text-slate-400'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Sign Up
                </button>
              </div>

              <form onSubmit={handleInlineAuth} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    required
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="student@lpu.in"
                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div className="relative">
                  <KeyRound className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="Password (6+ chars)"
                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-orange-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={authLoading}
                  className="py-2 px-3 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white text-xs font-bold transition"
                >
                  {authLoading
                    ? 'Connecting...'
                    : inlineAuthMode === 'signup'
                      ? 'Create Account'
                      : 'Sign In'}
                </button>
              </form>
            </div>
          )}

          {/* Overall Attendance Card */}
          {supaUser && (
            <>
              <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-800/60 to-slate-900 border border-slate-700/80 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Overall Attendance ({overall.totalAttended}/{overall.totalClasses})
                  </div>
                  <div className="flex flex-wrap items-baseline gap-2 mt-1">
                    <span className="text-3xl font-extrabold text-white tracking-tight">
                      {overall.percentage}%
                    </span>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                        overall.percentage >= 80
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : overall.percentage >= 75
                            ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                            : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                      }`}
                    >
                      {overall.percentage >= 80
                        ? 'SAFE (>=80%)'
                        : overall.percentage >= 75
                          ? 'WARNING (75-79.9%)'
                          : 'DETAINED RISK (<75%)'}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-300 mt-2 flex items-center gap-1.5">
                    <Calculator className="w-3.5 h-3.5 text-orange-400" />
                    {overall.canSkip > 0 ? (
                      <span>
                        Total Safe Bunks:{' '}
                        <strong className="text-emerald-400 font-bold">
                          Can skip {overall.canSkip} classes
                        </strong>
                      </span>
                    ) : overall.mustAttend > 0 ? (
                      <span>
                        Recovery Needed:{' '}
                        <strong className="text-rose-400 font-bold">
                          Must attend {overall.mustAttend} classes
                        </strong>
                      </span>
                    ) : (
                      <span>On the 75% boundary (0 safe bunks)</span>
                    )}
                  </div>
                </div>

                {/* Circular Donut Gauge */}
                <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                    <path
                      className="text-slate-800"
                      strokeWidth="3.8"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                    <path
                      className={
                        overall.percentage >= 80
                          ? 'text-emerald-500'
                          : overall.percentage >= 75
                            ? 'text-amber-500'
                            : 'text-rose-500'
                      }
                      strokeDasharray={`${Math.min(100, overall.percentage)}, 100`}
                      strokeWidth="3.8"
                      strokeLinecap="round"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-xs font-bold text-white">{overall.percentage}%</span>
                  </div>
                </div>
              </div>

              {/* Toolbar: Subjects Header + Add Subject Button */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Your Subjects ({rows.length})
                </div>
                <div className="flex items-center gap-2">
                  {rows.length === 0 && !loading && (
                    <button
                      type="button"
                      onClick={handleSeedSamples}
                      className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-sky-300 flex items-center gap-1.5 transition"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      Import Sample LPU Subjects
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowAddForm((prev) => !prev)}
                    className="px-3 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold flex items-center gap-1.5 shadow transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {showAddForm ? 'Cancel' : 'Add Subject'}
                  </button>
                </div>
              </div>

              {/* Add Subject Form (CREATE) */}
              {showAddForm && (
                <form
                  onSubmit={handleAddSubject}
                  className="p-3.5 rounded-2xl bg-slate-800/80 border border-orange-500/40 space-y-3 animate-fadeIn"
                >
                  <div className="text-xs font-bold text-white">Add New Course to Attendance</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                        Subject Code
                      </label>
                      <input
                        type="text"
                        required
                        value={newCode}
                        onChange={(e) => setNewCode(e.target.value)}
                        placeholder="e.g. CSE316"
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-orange-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                        Subject Name
                      </label>
                      <input
                        type="text"
                        required
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        placeholder="e.g. Operating Systems"
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-orange-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                        Classes Attended
                      </label>
                      <input
                        type="number"
                        min="0"
                        required
                        value={newAttended}
                        onChange={(e) => setNewAttended(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-orange-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                        Total Classes
                      </label>
                      <input
                        type="number"
                        min="0"
                        required
                        value={newTotal}
                        onChange={(e) => setNewTotal(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-orange-500"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={savingId === 'new'}
                    className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
                  >
                    <Check className="w-4 h-4" />
                    {savingId === 'new' ? 'Saving to Supabase...' : 'Save Subject'}
                  </button>
                </form>
              )}

              {/* Subject List (READ, UPDATE, DELETE) */}
              {loading && rows.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  Loading your attendance from Supabase...
                </div>
              ) : rows.length === 0 ? (
                <div className="p-6 rounded-2xl bg-slate-950/70 border border-slate-800 text-center space-y-2">
                  <div className="text-sm font-bold text-white">No subjects saved yet</div>
                  <p className="text-xs text-slate-400">
                    Click &quot;Add Subject&quot; to add your courses or import sample LPU subjects to start tracking safe bunks.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {rows.map((row) => {
                    const metrics = calculateAttendanceMetrics(row.classes_attended, row.total_classes);
                    const isSelected = selectedCourse?.id === row.id;
                    const isEditing = editingId === row.id;
                    const isBusy = savingId === row.id;

                    return (
                      <div
                        key={row.id}
                        onClick={() => {
                          if (!isEditing) {
                            setSelectedId(row.id);
                            setSimSkip(0);
                            setSimAttend(0);
                          }
                        }}
                        className={`p-3 rounded-2xl border transition ${
                          isSelected
                            ? 'bg-slate-800/90 border-orange-500/60 ring-1 ring-orange-500/30'
                            : 'bg-slate-800/40 border-slate-800 hover:border-slate-700'
                        } ${!isEditing ? 'cursor-pointer' : ''}`}
                      >
                        {isEditing ? (
                          <form
                            onSubmit={(e) => handleSaveEdit(e, row.id)}
                            onClick={(e) => e.stopPropagation()}
                            className="space-y-2.5"
                          >
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <input
                                type="text"
                                value={editCode}
                                onChange={(e) => setEditCode(e.target.value)}
                                className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono text-white"
                                placeholder="Subject Code"
                              />
                              <input
                                type="text"
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                                className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                                placeholder="Subject Name"
                              />
                              <input
                                type="number"
                                min="0"
                                value={editAttended}
                                onChange={(e) => setEditAttended(e.target.value)}
                                className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono text-white"
                                placeholder="Attended"
                              />
                              <input
                                type="number"
                                min="0"
                                value={editTotal}
                                onChange={(e) => setEditTotal(e.target.value)}
                                className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono text-white"
                                placeholder="Total"
                              />
                            </div>
                            <div className="flex gap-2 justify-end">
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className="px-3 py-1 rounded-lg bg-slate-700 text-xs text-slate-200 font-semibold"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                disabled={isBusy}
                                className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs text-white font-bold"
                              >
                                {isBusy ? 'Saving...' : 'Save'}
                              </button>
                            </div>
                          </form>
                        ) : (
                          <>
                            <div className="flex items-center justify-between gap-2 mb-1.5">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-slate-900 text-orange-400 border border-slate-700 shrink-0">
                                  {row.subject_code}
                                </span>
                                <span className="text-xs font-bold text-white truncate">
                                  {row.subject_name}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span
                                  className={`text-xs font-extrabold ${
                                    metrics.percentage >= 80
                                      ? 'text-emerald-400'
                                      : metrics.percentage >= 75
                                        ? 'text-amber-400'
                                        : 'text-rose-400'
                                  }`}
                                >
                                  {metrics.percentage}%
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    startEdit(row);
                                  }}
                                  className="p-1 rounded-lg hover:bg-slate-700 text-slate-400 hover:text-white"
                                  title="Edit subject"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDelete(row.id);
                                  }}
                                  className="p-1 rounded-lg hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 disabled:opacity-40"
                                  title="Delete subject"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {/* Progress bar */}
                            <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden my-2 border border-slate-800">
                              <div
                                className={`h-full transition-all ${
                                  metrics.percentage >= 80
                                    ? 'bg-emerald-500'
                                    : metrics.percentage >= 75
                                      ? 'bg-amber-500'
                                      : 'bg-rose-500'
                                }`}
                                style={{ width: `${Math.min(100, metrics.percentage)}%` }}
                              ></div>
                            </div>

                            {/* Quick Mark + Safe Bunk Status */}
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-slate-300">
                                  {row.classes_attended} / {row.total_classes} classes
                                </span>
                                <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleQuickMark(row, 1, 1)}
                                    className="px-2 py-0.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 font-bold text-[10px] disabled:opacity-40 transition"
                                  >
                                    + Attended
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleQuickMark(row, 0, 1)}
                                    className="px-2 py-0.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 font-bold text-[10px] disabled:opacity-40 transition"
                                  >
                                    + Bunked
                                  </button>
                                </div>
                              </div>

                              <div>
                                {metrics.canSkip > 0 ? (
                                  <span className="text-emerald-400 font-semibold bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                                    Can skip {metrics.canSkip} classes
                                  </span>
                                ) : metrics.mustAttend > 0 ? (
                                  <span className="text-rose-400 font-semibold bg-rose-500/10 px-2 py-0.5 rounded-full border border-rose-500/20">
                                    Must attend {metrics.mustAttend} classes
                                  </span>
                                ) : (
                                  <span className="text-amber-400 font-semibold">
                                    On the boundary (0 skips)
                                  </span>
                                )}
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* What-If Safe Bunk Simulator for Selected Subject */}
              {selectedCourse && (
                <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                      <SlidersHorizontal className="w-4 h-4 text-orange-400" />
                      <span>Safe Bunk Simulator — {selectedCourse.subject_code}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSimSkip(0);
                        setSimAttend(0);
                      }}
                      className="text-[10px] text-slate-400 hover:text-white underline"
                    >
                      Reset Simulator
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
                      <span className="text-slate-300 font-semibold">If I skip next:</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSimSkip((v) => Math.max(0, v - 1))}
                          className="w-6 h-6 rounded-lg bg-slate-800 text-white font-bold"
                        >
                          -
                        </button>
                        <span className="w-6 text-center font-mono font-bold text-rose-400">
                          {simSkip}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSimSkip((v) => v + 1)}
                          className="w-6 h-6 rounded-lg bg-slate-800 text-white font-bold"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
                      <span className="text-slate-300 font-semibold">If I attend next:</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSimAttend((v) => Math.max(0, v - 1))}
                          className="w-6 h-6 rounded-lg bg-slate-800 text-white font-bold"
                        >
                          -
                        </button>
                        <span className="w-6 text-center font-mono font-bold text-emerald-400">
                          {simAttend}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSimAttend((v) => v + 1)}
                          className="w-6 h-6 rounded-lg bg-slate-800 text-white font-bold"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                    <span className="text-slate-300">
                      Projected ({simAttendedTotal}/{simTotalClasses}):{' '}
                      <strong
                        className={
                          simMetrics.percentage >= 80
                            ? 'text-emerald-400'
                            : simMetrics.percentage >= 75
                              ? 'text-amber-400'
                              : 'text-rose-400'
                        }
                      >
                        {simMetrics.percentage}%
                      </strong>
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400">
                      {simMetrics.canSkip > 0
                        ? `Safe! Still ${simMetrics.canSkip} bunks left`
                        : simMetrics.mustAttend > 0
                          ? `Below 75% — attend ${simMetrics.mustAttend} more`
                          : 'Exactly on 75%'}
                    </span>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
