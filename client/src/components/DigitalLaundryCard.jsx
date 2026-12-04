import React, { useState, useEffect, useRef } from 'react';
import {
  ShieldCheck,
  Maximize2,
  Minimize2,
  Edit3,
  Check,
  RotateCcw,
  Upload,
  Phone,
  QrCode,
  CreditCard,
  Clock,
  X,
  UserCheck,
  CalendarDays,
  ArrowRight
} from 'lucide-react';
import { fetchLaundryCard, saveLaundryCard } from '../services/api';
import { DROP_DAY_PRESETS, getLaundryScheduleStatus, MAX_CLOTHES_LIMIT, RETURN_AFTER_DAYS } from '../utils/laundrySchedule';

function buildInitialCard(user) {
  const shortHostel = user?.hostelBlock ? user.hostelBlock.split(' ')[0] : 'BH-4';
  const hostelNo = user?.roomNo ? `${shortHostel} - ${user.roomNo}` : shortHostel;

  return {
    vendorName: 'VITAL CLEAN',
    subtitle: 'LPU LAUNDRY',
    session: user?.laundrySession || '2026-2027',
    name: user?.name || 'Rohit Kumar',
    regNo: user?.regNo || '12109842',
    hostelNo,
    laundryNo: user?.laundryNo || 'T-680',
    complaintNo: user?.laundryComplaintNo || '79869-08166',
    issueDate: user?.laundryIssueDate || '07/08/2026',
    dropDays: user?.laundryDropDays || ['Monday', 'Thursday'],
    avatar: user?.avatar || ''
  };
}

function getStorageKey(user) {
  return `lpu_laundry_card_${user?.id || user?.regNo || 'default'}`;
}

/**
 * Resize uploaded passport image in-browser so it fits comfortably in localStorage.
 */
function resizeImageToDataUrl(file, maxSize = 360) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function VitalCleanCardFace({ card, liveTime, compact = false }) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [card.avatar]);

  return (
    <div
      className={`relative w-full mx-auto rounded-2xl overflow-hidden shadow-2xl border-2 border-[#68a385] select-none text-slate-900 ${
        compact ? 'max-w-md' : 'max-w-lg'
      }`}
      style={{
        background: 'linear-gradient(135deg, #a7d9bf 0%, #93cca9 48%, #84bf9e 100%)'
      }}
    >
      {/* Subtle laminated sheen */}
      <div
        className="absolute inset-0 pointer-events-none opacity-30"
        style={{
          background:
            'linear-gradient(120deg, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0) 35%, rgba(255,255,255,0.22) 65%, rgba(255,255,255,0) 100%)'
        }}
      />

      {/* Watermark pattern */}
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-[0.06]">
        <div className="text-4xl sm:text-5xl font-black tracking-widest -rotate-12 text-emerald-950">
          LPU LAUNDRY
        </div>
      </div>

      <div className="relative p-3.5 sm:p-5 space-y-3">
        {/* Top Row: Brand & Session */}
        <div className="flex items-start justify-between gap-2">
          <div className="w-16 hidden sm:block" />
          <div className="flex flex-col items-center text-center mx-auto">
            <div className="bg-[#d32f2f] text-white font-black tracking-wider text-sm sm:text-base px-3.5 py-0.5 rounded-[3px] shadow-sm leading-tight uppercase">
              {card.vendorName || 'VITAL CLEAN'}
            </div>
            <div className="text-[11px] sm:text-xs font-extrabold tracking-widest text-slate-900 mt-0.5 uppercase">
              {card.subtitle || 'LPU LAUNDRY'}
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-xs sm:text-sm font-extrabold text-slate-900 tracking-tight font-mono">
              {card.session || '2026-2027'}
            </div>
          </div>
        </div>

        {/* Middle Row: Photo + Student Details */}
        <div className="grid grid-cols-12 gap-3 sm:gap-4 items-stretch">
          {/* Left: Passport Photo + Circular Office Stamp */}
          <div className="col-span-4 flex flex-col items-center justify-center relative">
            <div className="w-full aspect-[3/4] max-w-[118px] bg-white p-1 rounded-sm shadow-md border border-slate-700/40 relative overflow-hidden flex items-center justify-center">
              {card.avatar && !imgError ? (
                <img
                  src={card.avatar}
                  alt={card.name}
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-slate-200 flex flex-col items-center justify-center text-slate-500 p-1 text-center">
                  <UserCheck className="w-7 h-7 mb-1" />
                  <span className="text-[9px] font-bold uppercase leading-tight">
                    Student Photo
                  </span>
                </div>
              )}
            </div>

            {/* Overlapping Circular Stamp Seal (matching physical card) */}
            <svg
              viewBox="0 0 100 100"
              className="w-14 h-14 sm:w-16 sm:h-16 absolute -bottom-2 -right-1 sm:right-0 pointer-events-none opacity-80 -rotate-12"
              aria-hidden="true"
            >
              <circle cx="50" cy="50" r="44" fill="none" stroke="#312e81" strokeWidth="3" />
              <circle cx="50" cy="50" r="35" fill="none" stroke="#312e81" strokeWidth="1.5" strokeDasharray="3 2" />
              <defs>
                <path id="stampTopArc" d="M 16,50 A 34,34 0 1,1 84,50" />
                <path id="stampBotArc" d="M 84,52 A 34,34 0 1,1 16,52" />
              </defs>
              <text fill="#312e81" fontSize="8.5" fontWeight="bold" letterSpacing="1.2">
                <textPath href="#stampTopArc" startOffset="50%" textAnchor="middle">
                  VITAL CLEAN • LPU
                </textPath>
              </text>
              <text fill="#312e81" fontSize="7.5" fontWeight="bold" letterSpacing="1">
                <textPath href="#stampBotArc" startOffset="50%" textAnchor="middle">
                  VERIFIED PASS
                </textPath>
              </text>
              <text x="50" y="48" textAnchor="middle" fill="#312e81" fontSize="8" fontWeight="900">
                LAUNDRY
              </text>
              <text x="50" y="59" textAnchor="middle" fill="#312e81" fontSize="7" fontWeight="800">
                APPROVED
              </text>
            </svg>
          </div>

          {/* Right: Underlined Fields */}
          <div className="col-span-8 flex flex-col justify-center space-y-2 text-xs sm:text-sm">
            <div className="flex items-baseline gap-1.5">
              <span className="font-bold text-slate-900 shrink-0 text-[11px] sm:text-xs">Name</span>
              <span className="flex-1 border-b border-slate-800/80 px-1 pb-0.5 font-extrabold uppercase tracking-wide text-slate-950 truncate">
                {card.name || 'ROHIT KUMAR'}
              </span>
            </div>

            <div className="flex items-baseline gap-1.5">
              <span className="font-bold text-slate-900 shrink-0 text-[11px] sm:text-xs">Reg. No</span>
              <span className="flex-1 border-b border-slate-800/80 px-1 pb-0.5 font-mono font-extrabold text-slate-950 tracking-wider truncate">
                {card.regNo || '12109842'}
              </span>
            </div>

            <div className="flex items-baseline gap-1.5">
              <span className="font-bold text-slate-900 shrink-0 text-[11px] sm:text-xs">Hostel No.</span>
              <span className="flex-1 border-b border-slate-800/80 px-1 pb-0.5 font-extrabold uppercase text-slate-950 tracking-wide truncate">
                {card.hostelNo || 'BH-4 - 412-B'}
              </span>
            </div>

            <div className="flex items-baseline gap-1.5">
              <span className="font-bold text-slate-900 shrink-0 text-[11px] sm:text-xs">Laundry No.</span>
              <span className="flex-1 border-b border-slate-800/80 px-1 pb-0.5 font-mono font-black text-base sm:text-lg text-slate-950 tracking-wider truncate">
                {card.laundryNo || 'T-680'}
              </span>
            </div>
          </div>
        </div>

        {/* Complaint Number */}
        <div className="text-center pt-0.5">
          <span className="text-[11px] sm:text-xs font-extrabold text-slate-900">
            Complaint No.{' '}
            <a
              href={`tel:${(card.complaintNo || '79869-08166').replace(/[^0-9+]/g, '')}`}
              className="underline decoration-slate-700/50 hover:text-red-800 font-mono"
            >
              {card.complaintNo || '79869-08166'}
            </a>
          </span>
        </div>

        {/* Bottom Footer: Issue Date & Manager Signature */}
        <div className="flex items-end justify-between gap-3 pt-1">
          <div className="flex items-baseline gap-1.5 min-w-[130px]">
            <span className="text-[11px] sm:text-xs font-bold text-slate-900">Date</span>
            <span className="border-b border-slate-800/80 px-2 pb-0.5 font-mono font-extrabold text-xs text-slate-950">
              {card.issueDate || '07/08/2026'}
            </span>
          </div>

          <div className="flex flex-col items-end">
            {/* Handwritten-style Manager Signature SVG */}
            <svg
              viewBox="0 0 120 34"
              className="w-20 h-7 -mb-1.5 text-slate-900"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M12 24 C20 10, 26 28, 34 14 C38 8, 42 26, 52 17 C60 11, 65 24, 78 15 C88 9, 95 20, 108 13"
                stroke="#0f172a"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M18 27 L98 22"
                stroke="#0f172a"
                strokeWidth="1.4"
                strokeLinecap="round"
                opacity="0.7"
              />
            </svg>
            <span className="text-[11px] sm:text-xs font-extrabold text-slate-900 border-t border-slate-800/60 pt-0.5 px-1">
              Manager Sign.
            </span>
          </div>
        </div>

        {/* Live Anti-Screenshot Bar inside bottom edge */}
        <div className="flex items-center justify-between text-[9px] font-mono font-bold text-emerald-950/80 pt-1 border-t border-emerald-900/20">
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-700 animate-pulse" />
            DIGITAL PASS • LIVE VERIFIED
          </span>
          <span>{liveTime}</span>
        </div>
      </div>
    </div>
  );
}

function VitalCleanCardBack({ card, ordersCount }) {
  const passCode = `VITAL-${(card.regNo || '12109842').replace(/\s+/g, '')}-${(card.laundryNo || 'T-680').replace(/\s+/g, '')}`;

  return (
    <div
      className="relative w-full max-w-lg mx-auto rounded-2xl overflow-hidden shadow-2xl border-2 border-[#68a385] text-slate-900 p-4 sm:p-5 space-y-3"
      style={{
        background: 'linear-gradient(135deg, #a7d9bf 0%, #93cca9 48%, #84bf9e 100%)'
      }}
    >
      <div className="flex items-center justify-between border-b border-emerald-900/25 pb-2">
        <div>
          <div className="text-xs font-black uppercase tracking-wider text-slate-900">
            Incharge Verification Pass
          </div>
          <div className="text-[10px] font-bold text-emerald-950/80">
            Scan or verify Laundry No. & Reg. No.
          </div>
        </div>
        <span className="px-2 py-0.5 rounded bg-[#d32f2f] text-white text-[10px] font-black tracking-wider">
          {card.session || '2026-2027'}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-4 bg-white/85 rounded-xl p-3 border border-emerald-900/20">
        {/* High-contrast deterministic QR representation */}
        <div className="w-28 h-28 bg-white p-2 rounded-lg border-2 border-slate-900 shrink-0 relative">
          <svg viewBox="0 0 100 100" className="w-full h-full">
            <rect x="4" y="4" width="26" height="26" rx="3" fill="#0f172a" />
            <rect x="9" y="9" width="16" height="16" rx="1" fill="#ffffff" />
            <rect x="13" y="13" width="8" height="8" fill="#d32f2f" />

            <rect x="70" y="4" width="26" height="26" rx="3" fill="#0f172a" />
            <rect x="75" y="9" width="16" height="16" rx="1" fill="#ffffff" />
            <rect x="79" y="13" width="8" height="8" fill="#d32f2f" />

            <rect x="4" y="70" width="26" height="26" rx="3" fill="#0f172a" />
            <rect x="9" y="75" width="16" height="16" rx="1" fill="#ffffff" />
            <rect x="13" y="79" width="8" height="8" fill="#d32f2f" />

            <rect x="36" y="8" width="6" height="14" fill="#0f172a" />
            <rect x="48" y="8" width="14" height="6" fill="#0f172a" />
            <rect x="38" y="28" width="10" height="10" fill="#0f172a" />
            <rect x="54" y="34" width="10" height="10" fill="#d32f2f" />
            <rect x="8" y="38" width="20" height="6" fill="#0f172a" />
            <rect x="10" y="50" width="14" height="12" fill="#0f172a" />
            <rect x="34" y="48" width="14" height="14" fill="#0f172a" />
            <rect x="56" y="52" width="12" height="16" fill="#0f172a" />
            <rect x="74" y="40" width="18" height="8" fill="#0f172a" />
            <rect x="74" y="56" width="18" height="10" fill="#0f172a" />
            <rect x="40" y="72" width="18" height="8" fill="#0f172a" />
            <rect x="64" y="74" width="12" height="18" fill="#0f172a" />
            <rect x="82" y="72" width="12" height="18" fill="#0f172a" />
            <rect x="38" y="86" width="20" height="8" fill="#0f172a" />
          </svg>
        </div>

        <div className="flex-1 text-center sm:text-left space-y-1.5 text-xs">
          <div className="font-mono font-black text-slate-900 text-sm">{passCode}</div>
          <div className="text-slate-700 font-semibold">
            Holder: <strong className="text-slate-950 uppercase">{card.name}</strong>
          </div>
          <div className="text-slate-700 font-semibold">
            Hostel & Tag: <strong className="text-slate-950">{card.hostelNo}</strong> •{' '}
            <strong className="text-slate-950 font-mono">{card.laundryNo}</strong>
          </div>
          <div className="text-[11px] text-emerald-800 font-bold">
            Active Wash Orders Logged: {ordersCount}
          </div>
        </div>
      </div>

      <div className="text-[10px] font-semibold text-emerald-950/85 space-y-0.5 leading-relaxed">
        <div>• Present this Digital Laundry ID Card at the hostel laundry counter during drop-off & collection.</div>
        <div>• Helpline / Complaint Desk: {card.complaintNo || '79869-08166'}</div>
      </div>
    </div>
  );
}

export default function DigitalLaundryCard({
  user,
  ordersCount = 0,
  dropDays: propDropDays,
  onOpenInchargeView,
  onCardUpdated
}) {
  const [card, setCard] = useState(() => {
    const defaults = buildInitialCard(user);
    try {
      const saved = localStorage.getItem(getStorageKey(user));
      return saved ? { ...defaults, ...JSON.parse(saved) } : defaults;
    } catch {
      return defaults;
    }
  });

  const [draft, setDraft] = useState(card);
  const [isEditing, setIsEditing] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showBack, setShowBack] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [liveTime, setLiveTime] = useState(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );
  const fileInputRef = useRef(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setLiveTime(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const syncCard = async () => {
      const defaults = buildInitialCard(user);
      let localData = null;
      try {
        const raw = localStorage.getItem(getStorageKey(user));
        if (raw) localData = JSON.parse(raw);
      } catch {
        localData = null;
      }

      const res = await fetchLaundryCard();
      if (cancelled) return;

      const serverCard = res && res.success && res.card ? res.card : {};
      // Prefer local edits if user already customized on device
      const merged = localData
        ? { ...defaults, ...serverCard, ...localData }
        : { ...defaults, ...serverCard };

      setCard(merged);
      setDraft(merged);
      if (onCardUpdated) onCardUpdated(merged);
    };

    syncCard();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const effectiveDropDays = propDropDays || card.dropDays || ['Monday', 'Thursday'];
  const schedule = getLaundryScheduleStatus(effectiveDropDays);

  const handleSave = async (e) => {
    e.preventDefault();
    const cleaned = {
      ...card,
      name: draft.name.trim() || card.name,
      regNo: draft.regNo.trim() || card.regNo,
      hostelNo: draft.hostelNo.trim() || card.hostelNo,
      laundryNo: draft.laundryNo.trim() || card.laundryNo,
      session: draft.session.trim() || card.session,
      issueDate: draft.issueDate.trim() || card.issueDate,
      complaintNo: draft.complaintNo.trim() || card.complaintNo,
      dropDays: draft.dropDays || effectiveDropDays,
      avatar: draft.avatar
    };

    setCard(cleaned);
    setDraft(cleaned);
    if (onCardUpdated) onCardUpdated(cleaned);
    try {
      localStorage.setItem(getStorageKey(user), JSON.stringify(cleaned));
    } catch {
      // Ignore storage quota issues
    }
    await saveLaundryCard(cleaned);
    setIsEditing(false);
    setSaveMessage('Digital Laundry Card updated!');
    setTimeout(() => setSaveMessage(''), 2500);
  };

  const handleReset = async () => {
    const defaults = buildInitialCard(user);
    setCard(defaults);
    setDraft(defaults);
    try {
      localStorage.removeItem(getStorageKey(user));
    } catch {
      // Ignore
    }
    await saveLaundryCard(defaults);
    setIsEditing(false);
    setSaveMessage('Reset to student profile defaults.');
    setTimeout(() => setSaveMessage(''), 2500);
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageToDataUrl(file, 360);
      setDraft((prev) => ({ ...prev, avatar: dataUrl }));
    } catch {
      alert('Could not process that image. Please choose a valid JPG or PNG photo.');
    }
  };

  return (
    <div className="space-y-4 animate-fadeIn">
      {/* Info Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs font-bold text-white">Laundry Pass • {card.hostelNo}</div>
            <div className="text-[10px] text-emerald-300/90">
              Show this pass at the counter to the in-charge • Drop days: <strong>{schedule.dropDaysLabel}</strong>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-slate-800 text-sky-300 border border-slate-700">
            Max {MAX_CLOTHES_LIMIT} Clothes • {RETURN_AFTER_DAYS}d Return
          </span>
          <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
            {card.laundryNo} • ACTIVE
          </span>
        </div>
      </div>

      {saveMessage && (
        <div className="p-2.5 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-300 text-xs font-semibold text-center">
          {saveMessage}
        </div>
      )}

      {/* Card Display (Front or Back) */}
      {!showBack ? (
        <VitalCleanCardFace card={card} liveTime={liveTime} />
      ) : (
        <VitalCleanCardBack card={card} ordersCount={ordersCount} />
      )}

      {/* Action Buttons */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-w-lg mx-auto">
        <button
          type="button"
          onClick={() => setIsFullscreen(true)}
          className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md transition active:scale-95"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          Show Fullscreen
        </button>

        <button
          type="button"
          onClick={() => setShowBack((prev) => !prev)}
          className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-95"
        >
          {showBack ? <CreditCard className="w-3.5 h-3.5 text-emerald-400" /> : <QrCode className="w-3.5 h-3.5 text-sky-400" />}
          {showBack ? 'Front Card' : 'Verify QR'}
        </button>

        <button
          type="button"
          onClick={() => {
            setDraft(card);
            setIsEditing((prev) => !prev);
          }}
          className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-95"
        >
          <Edit3 className="w-3.5 h-3.5 text-amber-400" />
          {isEditing ? 'Cancel Edit' : 'Edit Details'}
        </button>

        <a
          href={`tel:${(card.complaintNo || '79869-08166').replace(/[^0-9+]/g, '')}`}
          className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-95"
        >
          <Phone className="w-3.5 h-3.5 text-rose-400" />
          Helpline
        </a>
      </div>

      {/* Counter In-Charge Next Step */}
      {onOpenInchargeView && (
        <div className="max-w-lg mx-auto">
          <button
            type="button"
            onClick={onOpenInchargeView}
            className="w-full py-2.5 px-4 rounded-xl bg-sky-600/20 hover:bg-sky-600/30 border border-sky-500/40 text-sky-200 text-xs font-bold flex items-center justify-between transition"
          >
            <span className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-sky-400" />
              At the counter? Open In-Charge Scan View (Verify Block, Day & 9-Clothes Limit)
            </span>
            <ArrowRight className="w-4 h-4 text-sky-400 shrink-0" />
          </button>
        </div>
      )}

      {/* Edit Card Details Form */}
      {isEditing && (
        <form
          onSubmit={handleSave}
          className="max-w-lg mx-auto p-4 rounded-2xl bg-slate-800/70 border border-slate-700 space-y-3 animate-fadeIn"
        >
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">
              Update Physical Laundry Card Details
            </h4>
            <button
              type="button"
              onClick={handleReset}
              className="text-[11px] text-slate-400 hover:text-white flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              Reset Defaults
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Student Name</label>
              <input
                type="text"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-sky-500"
                placeholder="ROHIT KUMAR"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Reg. No</label>
              <input
                type="text"
                value={draft.regNo}
                onChange={(e) => setDraft({ ...draft, regNo: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-sky-500"
                placeholder="12522939"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Hostel No.</label>
              <input
                type="text"
                value={draft.hostelNo}
                onChange={(e) => setDraft({ ...draft, hostelNo: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-sky-500"
                placeholder="BH2 - B405"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Laundry No.</label>
              <input
                type="text"
                value={draft.laundryNo}
                onChange={(e) => setDraft({ ...draft, laundryNo: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-sky-500"
                placeholder="T-680"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Session Year</label>
              <input
                type="text"
                value={draft.session}
                onChange={(e) => setDraft({ ...draft, session: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-sky-500"
                placeholder="2026-2027"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Issue Date</label>
              <input
                type="text"
                value={draft.issueDate}
                onChange={(e) => setDraft({ ...draft, issueDate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-sky-500"
                placeholder="07/08/2026"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Complaint No.</label>
              <input
                type="text"
                value={draft.complaintNo}
                onChange={(e) => setDraft({ ...draft, complaintNo: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-sky-500"
                placeholder="79869-08166"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Student Photo</label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-900 border border-slate-700 text-xs text-sky-300 font-semibold flex items-center justify-center gap-1.5 transition"
              >
                <Upload className="w-3.5 h-3.5" />
                Upload Passport Photo
              </button>
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Block Drop Days</label>
            <div className="grid grid-cols-3 gap-2">
              {DROP_DAY_PRESETS.map((preset) => {
                const currentDays = draft.dropDays || effectiveDropDays;
                const active =
                  preset.days.length === currentDays.length &&
                  preset.days.every((d) => currentDays.includes(d));
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setDraft({ ...draft, dropDays: preset.days })}
                    className={`py-1.5 px-2 rounded-xl text-xs font-bold border transition ${
                      active
                        ? 'bg-emerald-600/25 border-emerald-500 text-emerald-300'
                        : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow"
          >
            <Check className="w-4 h-4" />
            Save Digital Laundry ID Card
          </button>
        </form>
      )}

      {/* Fullscreen High-Contrast Show Mode */}
      {isFullscreen && (
        <div className="fixed inset-0 z-[60] bg-slate-950/95 backdrop-blur-md flex flex-col items-center justify-center p-4 animate-fadeIn">
          <div className="w-full max-w-xl space-y-4">
            <div className="flex items-center justify-between text-white">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-mono font-bold text-emerald-300">
                  LIVE DIGITAL CARD • {liveTime}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsFullscreen(false)}
                className="px-3 py-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-xs font-bold flex items-center gap-1.5 text-white border border-slate-700"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                Close Fullscreen
              </button>
            </div>

            <div className="p-3 rounded-3xl bg-white shadow-2xl">
              <VitalCleanCardFace card={card} liveTime={liveTime} />
            </div>

            <div className="text-center text-xs text-slate-300">
              Show this screen directly to the hostel laundry incharge for bag drop-off or pickup.
            </div>

            <button
              type="button"
              onClick={() => setIsFullscreen(false)}
              className="w-full py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 border border-slate-700"
            >
              <X className="w-4 h-4" />
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
