import React, { useState } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  UserCheck,
  Building2,
  CalendarCheck,
  Shirt,
  Plus,
  Minus,
  ClipboardCheck,
  Clock,
  AlertTriangle
} from 'lucide-react';
import { getLaundryScheduleStatus, MAX_CLOTHES_LIMIT, RETURN_AFTER_DAYS } from '../utils/laundrySchedule';

export default function LaundryInchargeView({
  user,
  card,
  dropDays,
  onIssueSlip,
  loading
}) {
  const schedule = getLaundryScheduleStatus(dropDays);
  const [simulateDropDay, setSimulateDropDay] = useState(schedule.isDropDayToday);
  const [garmentCount, setGarmentCount] = useState(8);
  const [issuedSlip, setIssuedSlip] = useState(null);

  const isHosteller = user?.role === 'HOSTELLER' || Boolean(card?.hostelNo || user?.hostelBlock);
  const blockValid = isHosteller && Boolean((card?.hostelNo || user?.hostelBlock || '').trim());
  const dayValid = simulateDropDay;
  const limitValid = garmentCount >= 1 && garmentCount <= MAX_CLOTHES_LIMIT;
  const allChecksValid = blockValid && dayValid && limitValid;

  const handleIssue = async () => {
    if (!allChecksValid || !onIssueSlip) return;
    const order = await onIssueSlip(garmentCount);
    if (order) {
      setIssuedSlip(order);
    }
  };

  return (
    <div className="space-y-4 animate-fadeIn max-w-2xl mx-auto">
      {/* Staff Counter Header */}
      <div className="p-3.5 rounded-2xl bg-slate-800/90 border border-slate-700 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-xs sm:text-sm font-bold text-white">In-Charge Counter Verification View</h4>
            <p className="text-[11px] text-slate-400">
              Checks verified hosteller block, drop day & 9-clothes limit before counting & slip issue.
            </p>
          </div>
        </div>

        <span
          className={`text-[10px] font-mono font-bold px-2.5 py-1 rounded-full border ${
            allChecksValid
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
              : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
          }`}
        >
          {allChecksValid ? 'PASS VALID • READY FOR SLIP' : 'HOLD • CHECK FAILED'}
        </span>
      </div>

      {/* Verified Hosteller Identity Card */}
      <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-800 border border-slate-700 shrink-0 flex items-center justify-center">
            {card?.avatar || user?.avatar ? (
              <img
                src={card?.avatar || user?.avatar}
                alt={card?.name || user?.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <UserCheck className="w-6 h-6 text-slate-400" />
            )}
          </div>
          <div>
            <div className="text-xs sm:text-sm font-extrabold text-white uppercase">
              {card?.name || user?.name || 'Rohit Kumar'}
            </div>
            <div className="text-[11px] font-mono text-sky-400">
              Reg: {card?.regNo || user?.regNo} • Laundry No: <strong>{card?.laundryNo || 'T-680'}</strong>
            </div>
            <div className="text-[10px] text-emerald-400 font-semibold mt-0.5">
              Verified Hosteller • {card?.hostelNo || user?.hostelBlock || 'BH-4'}
            </div>
          </div>
        </div>
      </div>

      {/* 3-Point In-Charge Verification Checks */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {/* Check 1: Hostel Block */}
        <div
          className={`p-3 rounded-2xl border space-y-1 ${
            blockValid ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-rose-500/10 border-rose-500/30'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase text-slate-300 flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5 text-sky-400" />
              1. Block
            </span>
            {blockValid ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            ) : (
              <XCircle className="w-4 h-4 text-rose-400" />
            )}
          </div>
          <div className="text-xs font-extrabold text-white">
            {card?.hostelNo || user?.hostelBlock || 'BH-4'}
          </div>
          <div className="text-[10px] text-emerald-300 font-semibold">
            {blockValid ? 'Hosteller block verified' : 'Hostel block missing'}
          </div>
        </div>

        {/* Check 2: Drop Day */}
        <div
          className={`p-3 rounded-2xl border space-y-1 ${
            dayValid ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-amber-500/10 border-amber-500/30'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase text-slate-300 flex items-center gap-1">
              <CalendarCheck className="w-3.5 h-3.5 text-amber-400" />
              2. Drop Day
            </span>
            {dayValid ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-400" />
            )}
          </div>
          <div className="text-xs font-extrabold text-white">
            {schedule.dropDaysLabel}
          </div>
          <div className="flex items-center justify-between gap-1 pt-0.5">
            <span className={`text-[10px] font-semibold ${dayValid ? 'text-emerald-300' : 'text-amber-300'}`}>
              {dayValid ? `Drop day valid (${schedule.todayName})` : `Today (${schedule.todayName}) is not drop day`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSimulateDropDay((v) => !v)}
            className="mt-1 text-[10px] underline text-sky-300 hover:text-sky-200"
          >
            {simulateDropDay ? 'Use actual today check' : 'Simulate drop day'}
          </button>
        </div>

        {/* Check 3: 9-Clothes Limit */}
        <div
          className={`p-3 rounded-2xl border space-y-1.5 ${
            limitValid ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-rose-500/10 border-rose-500/30'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase text-slate-300 flex items-center gap-1">
              <Shirt className="w-3.5 h-3.5 text-purple-400" />
              3. Limit (Max {MAX_CLOTHES_LIMIT})
            </span>
            {limitValid ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            ) : (
              <XCircle className="w-4 h-4 text-rose-400" />
            )}
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setGarmentCount((c) => Math.max(1, c - 1))}
              className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center border border-slate-700"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <div className="text-center">
              <span className={`text-sm font-mono font-black ${limitValid ? 'text-white' : 'text-rose-400'}`}>
                {garmentCount} / {MAX_CLOTHES_LIMIT}
              </span>
              <div className="text-[9px] text-slate-400">clothes counted</div>
            </div>
            <button
              type="button"
              onClick={() => setGarmentCount((c) => Math.min(12, c + 1))}
              className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center border border-slate-700"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Staff Instruction & Slip Issuance */}
      <div
        className={`p-4 rounded-2xl border space-y-3 ${
          allChecksValid
            ? 'bg-emerald-500/10 border-emerald-500/40'
            : 'bg-rose-500/10 border-rose-500/40'
        }`}
      >
        <div className="flex items-start gap-2.5">
          {allChecksValid ? (
            <ClipboardCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          )}
          <div className="space-y-1">
            <div className="text-xs sm:text-sm font-bold text-white">
              {allChecksValid
                ? 'Valid Hosteller Pass — Count clothes and issue slip as usual'
                : !dayValid
                  ? `Hold: Today (${schedule.todayName}) is not a scheduled drop day (${schedule.dropDaysLabel})`
                  : `Hold: ${garmentCount} clothes exceeds the ${MAX_CLOTHES_LIMIT}-clothes limit`}
            </div>
            <div className="text-[11px] text-slate-300 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span>
                Clothes returned after <strong>{RETURN_AFTER_DAYS} days</strong> (Expected return:{' '}
                <strong className="text-white">{schedule.expectedReturnFormatted}</strong>).
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleIssue}
          disabled={!allChecksValid || loading}
          className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-40 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md transition active:scale-95"
        >
          <ClipboardCheck className="w-4 h-4" />
          {loading ? 'Issuing Laundry Slip...' : `Count ${garmentCount} Clothes & Issue Slip`}
        </button>
      </div>

      {/* Issued Slip Confirmation */}
      {issuedSlip && (
        <div className="p-3.5 rounded-2xl bg-slate-900 border-2 border-emerald-500/50 space-y-1.5 animate-fadeIn">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500 text-white uppercase">
              LOGGED TO SUPABASE • {issuedSlip.status || 'Dropped'}
            </span>
            <span className="font-mono text-xs font-bold text-emerald-400">
              {issuedSlip.bag_number || issuedSlip.slipNo || issuedSlip.id}
            </span>
          </div>
          <div className="text-xs text-slate-200">
            Logged <strong>{issuedSlip.total_clothes ?? issuedSlip.garmentsCount} clothes</strong> for{' '}
            <strong>{card?.name || user?.name}</strong> ({card?.laundryNo || 'T-680'}).
          </div>
          <div className="text-[11px] text-sky-300 font-semibold">
            Expected Return Date (3 days): {issuedSlip.expectedReturnDate || schedule.expectedReturnFormatted}
          </div>
        </div>
      )}
    </div>
  );
}
