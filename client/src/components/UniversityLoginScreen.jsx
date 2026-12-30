import React, { useState } from 'react';
import {
  Mail,
  User,
  KeyRound,
  ArrowRight,
  ShieldCheck,
  Eye,
  EyeOff,
  Sparkles,
  AlertCircle,
  GraduationCap,
  Award,
  CheckCircle2,
  ScanLine,
  Download,
  UserPlus,
  LogIn,
  Database
} from 'lucide-react';
import { loginUser } from '../services/api';
import { supabase, buildAppUserFromSupabase } from '../services/supabaseClient';
import { fetchStudentProfile, upsertStudentProfile } from '../services/profileService';

export default function UniversityLoginScreen({ onLoginSuccess, onInstallApp, isInstalled }) {
  const [authPortal, setAuthPortal] = useState('supabase'); // 'supabase' | 'demo'
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'signup'

  // Supabase Email/Password states
  const [email, setEmail] = useState('');
  const [supaPassword, setSupaPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [regNoInput, setRegNoInput] = useState('');
  const [showSupaPassword, setShowSupaPassword] = useState(false);

  // Legacy Campus Demo ID states
  const [universityId, setUniversityId] = useState('12109842');
  const [password, setPassword] = useState('lpu@123');
  const [captchaInput, setCaptchaInput] = useState('7K9P');
  const [captchaCode] = useState('7K9P');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  const handleSupabaseSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    if (!supaPassword || supaPassword.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      if (authMode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password: supaPassword,
          options: {
            data: {
              full_name: fullName.trim() || trimmedEmail.split('@')[0],
              reg_no: regNoInput.trim(),
              role: 'HOSTELLER'
            }
          }
        });

        if (error) {
          setErrorMessage(error.message || 'Could not create account.');
          setLoading(false);
          return;
        }

        if (data?.session && data?.user) {
          let profileRow = null;
          try {
            profileRow = await upsertStudentProfile(data.user.id, {
              full_name: fullName.trim() || trimmedEmail.split('@')[0],
              reg_no: regNoInput.trim(),
              section: '',
              hostel_block: ''
            });
          } catch {
            // Profile can be completed after login
          }
          const mappedUser = buildAppUserFromSupabase(data.user, profileRow);
          localStorage.setItem('lpu_hub_user', JSON.stringify(mappedUser));
          onLoginSuccess(mappedUser);
        } else {
          setInfoMessage(
            'Account created! Check your email inbox to confirm your address, then sign in below.'
          );
          setAuthMode('login');
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password: supaPassword
        });

        if (error) {
          setErrorMessage(error.message || 'Invalid email or password.');
          setLoading(false);
          return;
        }

        if (data?.user) {
          let profileRow = null;
          try {
            profileRow = await fetchStudentProfile(data.user.id);
          } catch {
            // Allow login even if profile row hasn't been created yet
          }
          const mappedUser = buildAppUserFromSupabase(data.user, profileRow);
          localStorage.setItem('lpu_hub_user', JSON.stringify(mappedUser));
          onLoginSuccess(mappedUser);
        }
      }
    } catch (err) {
      setErrorMessage(err?.message || 'Authentication request failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (e) => {
    if (e) e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');

    if (!universityId.trim()) {
      setErrorMessage('Please enter your University ID (Registration Number or Employee ID).');
      return;
    }

    if (!password.trim()) {
      setErrorMessage('Please enter your UMS password.');
      return;
    }

    if (captchaInput.toUpperCase() !== captchaCode) {
      setErrorMessage(`Invalid captcha code. Please enter "${captchaCode}".`);
      return;
    }

    setLoading(true);
    const res = await loginUser(universityId.trim(), password.trim());
    setLoading(false);

    if (res && res.success && res.user) {
      localStorage.setItem('lpu_hub_user', JSON.stringify(res.user));
      onLoginSuccess(res.user);
    } else {
      setErrorMessage(
        res?.error || 'Authentication failed. Please verify your University ID and password.'
      );
    }
  };

  const handleQuickFill = (id, pass) => {
    setUniversityId(id);
    setPassword(pass);
    setCaptchaInput(captchaCode);
    setErrorMessage('');
    setInfoMessage('');
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-3 sm:p-6 selection:bg-orange-500 selection:text-white">
      {/* Container: Mobile (max-w-sm) & PC Desktop (max-w-4xl grid-cols-12) */}
      <div className="w-full max-w-sm lg:max-w-4xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden relative animate-fadeIn lg:grid lg:grid-cols-12">

        {/* LEFT COLUMN (DESKTOP) / TOP BANNER (MOBILE) */}
        <div className="lg:col-span-5 bg-gradient-to-br from-orange-600 via-amber-600 to-orange-700 p-6 lg:p-8 text-white relative overflow-hidden flex flex-col justify-between">
          <div className="absolute -right-10 -bottom-10 w-44 h-44 rounded-full border-4 border-white/10 pointer-events-none"></div>
          <div className="absolute -left-10 -top-10 w-36 h-36 rounded-full border-4 border-white/10 pointer-events-none"></div>

          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-14 h-14 rounded-2xl bg-white p-1.5 shadow-xl flex items-center justify-center">
                <img src="/logo.svg" alt="LPU" className="w-full h-full rounded-xl" />
              </div>
              <div>
                <span className="text-[10px] font-mono font-bold tracking-widest text-orange-200 uppercase bg-black/25 px-2 py-0.5 rounded-full inline-block">
                  UMS & CLOUD SYNC
                </span>
                <h2 className="text-lg font-black tracking-tight uppercase leading-tight mt-0.5">
                  LOVELY PROFESSIONAL UNIVERSITY
                </h2>
              </div>
            </div>

            <p className="text-xs text-orange-100 font-medium leading-relaxed mb-6">
              LPU Campus Hub with live Supabase Auth & Attendance Safe Bunk Calculator cloud sync.
            </p>

            {/* Desktop-exclusive institutional highlights */}
            <div className="hidden lg:flex flex-col space-y-3.5 mb-6">
              <div className="flex items-start gap-3 p-3 rounded-2xl bg-black/15 border border-white/15">
                <Database className="w-5 h-5 text-amber-200 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-white">Live Attendance Cloud Sync</h4>
                  <p className="text-[11px] text-orange-100">
                    Your subjects, attended classes, and safe bunk limits saved per account in Supabase.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-2xl bg-black/15 border border-white/15">
                <Award className="w-5 h-5 text-amber-200 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-white">75% Rule & Safe Bunk Calculator</h4>
                  <p className="text-[11px] text-orange-100">
                    Instant skip allowance and recovery targets for every course.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-2xl bg-black/15 border border-white/15">
                <ScanLine className="w-5 h-5 text-amber-200 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-white">Digital Smart Campus</h4>
                  <p className="text-[11px] text-orange-100">
                    Mess QR verification, Digital Laundry ID card, timetable, and exam datesheet.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-white/20 flex items-center justify-between text-[11px] text-orange-100">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
              Supabase Cloud Connected
            </span>
            <span className="font-mono text-[10px] bg-black/30 px-2 py-0.5 rounded-full">v2.5 Live</span>
          </div>
        </div>

        {/* RIGHT COLUMN (DESKTOP) / MAIN BODY (MOBILE) */}
        <div className="lg:col-span-7 flex flex-col justify-between p-5 lg:p-8 bg-slate-900">
          <div>
            {/* Portal Selector: Supabase Email/Password vs Quick Demo ID */}
            <div className="flex items-center justify-between mb-4 gap-2">
              <div>
                <h3 className="text-lg font-bold text-white tracking-tight">
                  {authPortal === 'supabase'
                    ? authMode === 'login'
                      ? 'Student Sign In'
                      : 'Create Student Account'
                    : 'Campus Demo ID Sign In'}
                </h3>
                <p className="text-xs text-slate-400">
                  {authPortal === 'supabase'
                    ? 'Sign in or sign up with email & password to sync your live attendance'
                    : 'Preview campus features with offline demo roles'}
                </p>
              </div>
              <ShieldCheck className="w-6 h-6 text-orange-400 hidden sm:block shrink-0" />
            </div>

            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-950 border border-slate-800 mb-4">
              <button
                type="button"
                onClick={() => {
                  setAuthPortal('supabase');
                  setErrorMessage('');
                  setInfoMessage('');
                }}
                className={`py-1.5 px-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                  authPortal === 'supabase'
                    ? 'bg-orange-500 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Email & Password</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthPortal('demo');
                  setErrorMessage('');
                  setInfoMessage('');
                }}
                className={`py-1.5 px-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                  authPortal === 'demo'
                    ? 'bg-slate-800 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Demo IDs</span>
              </button>
            </div>

            {/* Info Banner */}
            {infoMessage && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs flex items-start gap-2 animate-fadeIn">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                <div className="leading-snug">{infoMessage}</div>
              </div>
            )}

            {/* Error Alert Banner */}
            {errorMessage && (
              <div className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs flex items-start gap-2 animate-fadeIn">
                <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
                <div className="leading-snug">{errorMessage}</div>
              </div>
            )}

            {authPortal === 'supabase' ? (
              <div className="space-y-4">
                {/* Sign In / Sign Up Mode Toggle */}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('login');
                      setErrorMessage('');
                    }}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold border transition flex items-center justify-center gap-1.5 ${
                      authMode === 'login'
                        ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                        : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Login</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('signup');
                      setErrorMessage('');
                    }}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold border transition flex items-center justify-center gap-1.5 ${
                      authMode === 'signup'
                        ? 'bg-sky-500/15 border-sky-500/50 text-sky-300'
                        : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Sign Up</span>
                  </button>
                </div>

                <form onSubmit={handleSupabaseSubmit} className="space-y-3">
                  {authMode === 'signup' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1">
                          Full Name
                        </label>
                        <input
                          type="text"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Rohit Kumar"
                          className="w-full text-xs px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-orange-500 transition"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1">
                          Reg. No (Optional)
                        </label>
                        <input
                          type="text"
                          value={regNoInput}
                          onChange={(e) => setRegNoInput(e.target.value)}
                          placeholder="12109842"
                          className="w-full text-xs px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-orange-500 transition font-mono"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type="email"
                        required
                        id="input-supabase-email"
                        placeholder="student@lpu.in"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full text-xs pl-9 pr-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-orange-500 transition"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                      Password
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type={showSupaPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        id="input-supabase-password"
                        placeholder="Minimum 6 characters"
                        value={supaPassword}
                        onChange={(e) => setSupaPassword(e.target.value)}
                        className="w-full text-xs pl-9 pr-10 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-orange-500 transition"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSupaPassword(!showSupaPassword)}
                        className="absolute right-3 top-2.5 text-slate-400 hover:text-white"
                        title={showSupaPassword ? 'Hide password' : 'Show password'}
                      >
                        {showSupaPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    id="btn-supabase-auth"
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 disabled:opacity-60 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-orange-500/25 transition active:scale-98 mt-2"
                  >
                    {loading ? (
                      <span>
                        {authMode === 'signup' ? 'Creating Supabase Account...' : 'Signing In...'}
                      </span>
                    ) : (
                      <>
                        <span>
                          {authMode === 'signup' ? 'Create Account with Email' : 'Sign In with Email'}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              </div>
            ) : (
              <>
                <form onSubmit={handleDemoLogin} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                      University ID
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type="text"
                        required
                        id="input-university-id"
                        placeholder="e.g. 12109842 or F18902"
                        value={universityId}
                        onChange={(e) => setUniversityId(e.target.value)}
                        className="w-full text-xs pl-9 pr-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-orange-500 transition font-mono font-medium"
                      />
                    </div>
                    <span className="text-[10px] text-slate-500 mt-1 block">
                      Student Registration No. or Employee ID
                    </span>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                      Password
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        id="input-university-password"
                        placeholder="Enter your UMS password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full text-xs pl-9 pr-10 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-orange-500 transition"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-2.5 text-slate-400 hover:text-white"
                        title={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1">
                      Security Captcha
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        required
                        value={captchaInput}
                        onChange={(e) => setCaptchaInput(e.target.value)}
                        className="flex-1 text-xs px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white uppercase tracking-widest font-mono font-bold"
                        placeholder="Enter captcha"
                      />
                      <div className="px-3.5 py-1.5 rounded-xl bg-orange-500/20 border border-orange-500/40 text-orange-400 font-mono font-black text-sm tracking-widest select-none shadow-inner">
                        {captchaCode}
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    id="btn-university-login"
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-orange-500/25 transition active:scale-98 mt-2"
                  >
                    {loading ? (
                      <span>Authenticating ID & Password...</span>
                    ) : (
                      <>
                        <span>Sign In with Demo ID</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>

                {/* Quick Demo Credentials Autofill Helper */}
                <div className="mt-4 pt-3 border-t border-slate-800 bg-slate-950/40 rounded-2xl p-3">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      <Sparkles className="w-3 h-3 text-orange-400" />
                      Quick Demo Accounts (1-Tap Test)
                    </div>
                    <span className="text-[10px] font-mono text-slate-500">Password: lpu@123</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-left">
                    <button
                      type="button"
                      onClick={() => handleQuickFill('12109842', 'lpu@123')}
                      className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-750 border border-slate-700/80 text-[11px] text-slate-200 transition"
                    >
                      <div className="font-bold text-orange-400">🏨 Hosteller Student</div>
                      <div className="text-[10px] font-mono text-slate-400">ID: 12109842</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleQuickFill('12104521', 'lpu@123')}
                      className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-750 border border-slate-700/80 text-[11px] text-slate-200 transition"
                    >
                      <div className="font-bold text-blue-400">🚌 Day Scholar</div>
                      <div className="text-[10px] font-mono text-slate-400">ID: 12104521</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleQuickFill('F18902', 'lpu@123')}
                      className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-750 border border-slate-700/80 text-[11px] text-slate-200 transition"
                    >
                      <div className="font-bold text-emerald-400">👨‍🏫 Faculty Member</div>
                      <div className="text-[10px] font-mono text-slate-400">ID: F18902</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleQuickFill('A10001', 'lpu@123')}
                      className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-750 border border-slate-700/80 text-[11px] text-slate-200 transition"
                    >
                      <div className="font-bold text-purple-400">🏛️ University Admin</div>
                      <div className="text-[10px] font-mono text-slate-400">ID: A10001</div>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* PWA Install Button on Login Screen */}
          {!isInstalled && onInstallApp && (
            <button
              type="button"
              onClick={onInstallApp}
              className="mt-4 w-full py-2.5 px-3.5 rounded-2xl bg-gradient-to-r from-orange-600 via-orange-500 to-amber-500 hover:from-orange-500 hover:to-amber-400 text-white font-bold text-xs flex items-center justify-between shadow-lg shadow-orange-500/25 active:scale-98 transition cursor-pointer"
            >
              <div className="flex items-center gap-2.5 text-left">
                <div className="w-7 h-7 rounded-lg bg-white/20 flex items-center justify-center">
                  <Download className="w-4 h-4 text-white" />
                </div>
                <div>
                  <div className="text-xs font-extrabold leading-tight">Install LPU Campus Hub App</div>
                  <div className="text-[10px] text-white/80">Add to Home Screen for fast offline access</div>
                </div>
              </div>
              <span className="text-[10px] uppercase tracking-wider bg-white/20 px-2.5 py-1 rounded-lg font-extrabold hover:bg-white/30 transition">
                Install
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
