import React, { useState } from 'react';
import {
  Bell,
  BellRing,
  Moon,
  Sun,
  CalendarDays,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  QrCode
} from 'lucide-react';
import { DROP_DAY_PRESETS, getLaundryScheduleStatus } from '../utils/laundrySchedule';

export default function LaundryRemindersPanel({
  reminders,
  onUpdateReminders,
  hostelLabel,
  onTriggerNotification,
  onOpenPass
}) {
  const [browserPermission, setBrowserPermission] = useState(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );
  const [savedToast, setSavedToast] = useState('');

  const dropDays = reminders?.dropDays || ['Monday', 'Thursday'];
  const eveningEnabled = reminders?.eveningBefore8pm ?? true;
  const morningEnabled = reminders?.morningOf8am ?? true;
  const schedule = getLaundryScheduleStatus(dropDays);

  const showSaved = (msg) => {
    setSavedToast(msg);
    setTimeout(() => setSavedToast(''), 2200);
  };

  const handleToggle = (key) => {
    const next = {
      ...reminders,
      [key]: !reminders[key]
    };
    onUpdateReminders(next);
    showSaved('Reminder preference updated');
  };

  const handleSelectDropPreset = (days) => {
    const next = {
      ...reminders,
      dropDays: days
    };
    onUpdateReminders(next);
    showSaved('Block drop schedule updated');
  };

  const handleEnableBrowserNotifications = async () => {
    if (typeof Notification === 'undefined') {
      showSaved('In-app reminders enabled');
      return;
    }
    try {
      const result = await Notification.requestPermission();
      setBrowserPermission(result);
      showSaved(result === 'granted' ? 'Device notifications enabled!' : 'Using in-app notification banner');
    } catch {
      showSaved('Using in-app notification banner');
    }
  };

  const handlePreviewNotification = (slotType) => {
    const isEvening = slotType === 'evening';
    const title = isEvening
      ? 'LPU Campus Hub • Laundry Tomorrow (8:00 PM)'
      : 'LPU Campus Hub • Laundry Drop Day Today (8:00 AM)';
    const body = isEvening
      ? `Your ${hostelLabel} laundry drop is tomorrow (${schedule.upcomingFutureDropFormatted}). Pack up to 9 clothes — tap to open your Laundry Pass.`
      : `Today is your ${hostelLabel} laundry drop day! Up to 9 clothes allowed. Tap to show your Laundry Pass at the counter.`;

    if (onTriggerNotification) {
      onTriggerNotification({
        id: `laundry-rem-${Date.now()}`,
        slotType,
        timeLabel: isEvening ? '8:00 PM • Evening Before' : '8:00 AM • Morning Of',
        title,
        body
      });
    }

    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try {
        const n = new Notification(title, {
          body,
          icon: '/logo.svg'
        });
        n.onclick = () => {
          window.focus();
          if (onOpenPass) onOpenPass();
        };
      } catch {
        // Fallback already handled via in-app banner
      }
    }
  };

  return (
    <div className="space-y-4 animate-fadeIn max-w-2xl mx-auto">
      {/* Header Banner */}
      <div className="p-3.5 rounded-2xl bg-sky-500/10 border border-sky-500/30 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-sky-500/20 text-sky-400 flex items-center justify-center shrink-0">
            <BellRing className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-xs sm:text-sm font-bold text-white">Laundry Drop Reminder Path</h4>
            <p className="text-[11px] text-sky-200/80">
              Never miss your hostel drop day — tap any reminder notification to open your Laundry Pass immediately.
            </p>
          </div>
        </div>

        {browserPermission !== 'granted' && browserPermission !== 'unsupported' && (
          <button
            type="button"
            onClick={handleEnableBrowserNotifications}
            className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold transition shadow"
          >
            Allow Push Alerts
          </button>
        )}
      </div>

      {savedToast && (
        <div className="p-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold text-center flex items-center justify-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5" />
          {savedToast}
        </div>
      )}

      {/* Drop Days Schedule Picker */}
      <div className="p-3.5 rounded-2xl bg-slate-800/70 border border-slate-700 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-bold text-white">
            <CalendarDays className="w-4 h-4 text-emerald-400" />
            <span>{hostelLabel} Drop Days</span>
          </div>
          <span className="text-[10px] font-mono font-bold text-emerald-300 bg-emerald-500/15 px-2 py-0.5 rounded-full border border-emerald-500/30">
            Next: {schedule.nextDropFormatted}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {DROP_DAY_PRESETS.map((preset) => {
            const active =
              preset.days.length === dropDays.length &&
              preset.days.every((d) => dropDays.includes(d));
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectDropPreset(preset.days)}
                className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition ${
                  active
                    ? 'bg-emerald-600/25 border-emerald-500 text-emerald-300 shadow'
                    : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Two Reminder Toggles */}
      <div className="space-y-2.5">
        <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-1">
          Scheduled Reminder Alerts
        </div>

        {/* Toggle 1: Evening Before 8:00 PM */}
        <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700 flex items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/20 text-indigo-300 flex items-center justify-center shrink-0 mt-0.5">
              <Moon className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs sm:text-sm font-bold text-white flex items-center gap-2">
                Evening-Before Reminder
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  8:00 PM
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Alerts you at 8:00 PM the night before drop day so you can separate up to 9 clothes.
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={eveningEnabled}
            onClick={() => handleToggle('eveningBefore8pm')}
            className={`w-12 h-6 rounded-full transition-colors p-0.5 shrink-0 ${
              eveningEnabled ? 'bg-emerald-500' : 'bg-slate-700'
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full bg-white shadow transform transition-transform ${
                eveningEnabled ? 'translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Toggle 2: Morning Of 8:00 AM */}
        <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700 flex items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-300 flex items-center justify-center shrink-0 mt-0.5">
              <Sun className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs sm:text-sm font-bold text-white flex items-center gap-2">
                Morning-Of Reminder
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  8:00 AM
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Alerts you at 8:00 AM on your drop day with a direct 1-tap shortcut to open your Laundry Pass.
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={morningEnabled}
            onClick={() => handleToggle('morningOf8am')}
            className={`w-12 h-6 rounded-full transition-colors p-0.5 shrink-0 ${
              morningEnabled ? 'bg-emerald-500' : 'bg-slate-700'
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full bg-white shadow transform transition-transform ${
                morningEnabled ? 'translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Screen 5: Interactive Notification Preview */}
      <div className="p-4 rounded-2xl bg-slate-950/90 border border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-bold text-white">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>Notification Preview (Tap to Open Pass)</span>
          </div>
          <span className="text-[10px] text-slate-400">Interactive Demo</span>
        </div>

        {/* Example Evening-Before Notification Card */}
        <button
          type="button"
          onClick={() => handlePreviewNotification('evening')}
          className="w-full text-left p-3 rounded-2xl bg-slate-900 hover:bg-slate-800/90 border border-slate-700 hover:border-sky-500/50 transition group space-y-1.5"
        >
          <div className="flex items-center justify-between text-[10px]">
            <span className="flex items-center gap-1.5 font-bold text-sky-400">
              <Bell className="w-3 h-3" />
              LPU Campus Hub • Laundry Reminder
            </span>
            <span className="font-mono text-slate-400">8:00 PM (Evening Before)</span>
          </div>
          <div className="text-xs font-bold text-white">
            Laundry drop is tomorrow ({schedule.upcomingFutureDropFormatted}) for {hostelLabel}
          </div>
          <div className="text-[11px] text-slate-300">
            Pack up to 9 clothes tonight. Tap this notification to open your Laundry Pass and continue hand-in.
          </div>
          <div className="pt-1 flex items-center justify-between text-[10px] font-bold text-emerald-400">
            <span className="flex items-center gap-1">
              <QrCode className="w-3 h-3" />
              Tap to send & open Laundry Pass
            </span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </div>
        </button>

        {/* Quick Trigger Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handlePreviewNotification('evening')}
            disabled={!eveningEnabled}
            className="py-2 px-3 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 disabled:opacity-40 text-indigo-200 text-xs font-bold transition"
          >
            Test 8:00 PM Evening Alert
          </button>
          <button
            type="button"
            onClick={() => handlePreviewNotification('morning')}
            disabled={!morningEnabled}
            className="py-2 px-3 rounded-xl bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/40 disabled:opacity-40 text-amber-200 text-xs font-bold transition"
          >
            Test 8:00 AM Morning Alert
          </button>
        </div>
      </div>
    </div>
  );
}
