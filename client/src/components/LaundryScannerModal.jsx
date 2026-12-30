import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  X,
  QrCode,
  Shirt,
  CheckCircle2,
  Package,
  Clock,
  ScanLine,
  ArrowRight,
  Plus,
  Minus,
  CreditCard,
  Bell,
  CalendarDays,
  ShieldCheck,
  LayoutGrid,
  AlertTriangle,
  Trash2,
  RefreshCw,
  Database
} from 'lucide-react';
import {
  fetchLaundryReminders,
  saveLaundryReminders
} from '../services/api';
import { supabase } from '../services/supabaseClient';
import {
  LAUNDRY_STATUSES,
  listLaundryLogs,
  createLaundryLog,
  updateLaundryLogStatus,
  deleteLaundryLog
} from '../services/laundryService';
import DigitalLaundryCard from './DigitalLaundryCard';
import LaundryRemindersPanel from './LaundryRemindersPanel';
import LaundryInchargeView from './LaundryInchargeView';
import LaundryComplaintPanel from './LaundryComplaintPanel';
import {
  getLaundryScheduleStatus,
  addDays,
  formatShortDate,
  MAX_CLOTHES_LIMIT,
  RETURN_AFTER_DAYS
} from '../utils/laundrySchedule';

const CLOTHES_CATEGORIES = [
  { id: 'jeans', name: 'Jeans', icon: '👖', defaultQty: 2 },
  { id: 'shirt', name: 'Shirt', icon: '👔', defaultQty: 2 },
  { id: 'tshirt', name: 'T-Shirt', icon: '👕', defaultQty: 2 },
  { id: 'lower', name: 'Lower / Track Pant', icon: '🩳', defaultQty: 1 },
  { id: 'towel', name: 'Towel', icon: '🧖‍♂️', defaultQty: 1 },
  { id: 'undergarments', name: 'Undergarments', icon: '🩲', defaultQty: 0 },
  { id: 'bedsheet', name: 'Bedsheet / Pillow Cover', icon: '🛏️', defaultQty: 0 },
  { id: 'jacket', name: 'Jacket / Hoodie', icon: '🧥', defaultQty: 0 },
  { id: 'other', name: 'Other Garments', icon: '📦', defaultQty: 0 }
];

function getReminderStorageKey(user) {
  return `lpu_laundry_reminders_${user?.id || user?.regNo || 'default'}`;
}

function formatLogTimestamp(iso) {
  if (!iso) return 'Just now';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function computeReturnFromCreated(iso) {
  const base = iso ? new Date(iso) : new Date();
  if (Number.isNaN(base.getTime())) return '';
  return formatShortDate(addDays(base, RETURN_AFTER_DAYS));
}

export default function LaundryScannerModal({
  isOpen,
  onClose,
  user,
  initialTab = 'overview',
  onTriggerReminderNotification
}) {
  const userId = user?.id || null;

  const [activeTab, setActiveTab] = useState(initialTab); // 'overview' | 'card' | 'reminders' | 'incharge' | 'scan' | 'orders' | 'report'
  const [quantities, setQuantities] = useState({
    jeans: 2,
    shirt: 2,
    tshirt: 2,
    lower: 1,
    towel: 1,
    undergarments: 0,
    bedsheet: 0,
    jacket: 0,
    other: 0
  });
  const [bagNumber, setBagNumber] = useState(
    () => `BAG-${user?.laundryNo || user?.roomNo || user?.regNo || '01'}`
  );

  const [orders, setOrders] = useState([]);
  const [supaUserId, setSupaUserId] = useState(null);
  const [lastScannedOrder, setLastScannedOrder] = useState(null);
  const [statusFeedback, setStatusFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [busyRowId, setBusyRowId] = useState(null);
  const [cardSnapshot, setCardSnapshot] = useState(null);
  const [reminders, setReminders] = useState(() => {
    const defaults = {
      eveningBefore8pm: true,
      morningOf8am: true,
      dropDays: user?.laundryDropDays || ['Monday', 'Thursday']
    };
    try {
      const saved = localStorage.getItem(getReminderStorageKey(user));
      return saved ? { ...defaults, ...JSON.parse(saved) } : defaults;
    } catch {
      return defaults;
    }
  });

  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const MAX_WASH_CAPACITY = MAX_CLOTHES_LIMIT;

  useEffect(() => {
    if (isOpen && initialTab) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  // Fetch laundry_logs from Supabase once when user.id changes (no re-render loops)
  const loadOrders = useCallback(async (targetUid) => {
    if (!targetUid) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const rows = await listLaundryLogs(targetUid);
      setOrders(rows);
    } catch (err) {
      setErrorMsg(err?.message || 'Could not load laundry logs from Supabase.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const initLaundryLogs = async () => {
      setErrorMsg('');

      setBagNumber(`BAG-${user?.laundryNo || user?.roomNo || user?.regNo || '01'}`);

      try {
        const { data } = await supabase.auth.getSession();
        if (cancelled) return;
        const activeSupaId = data?.session?.user?.id || null;
        setSupaUserId(activeSupaId);

        if (activeSupaId) {
          await loadOrders(activeSupaId);
        } else {
          setOrders([]);
        }
      } catch {
        if (!cancelled) {
          setSupaUserId(null);
          setOrders([]);
        }
      }
    };

    initLaundryLogs();
    return () => {
      cancelled = true;
    };
  }, [userId, isOpen, loadOrders]);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;

    const loadReminders = async () => {
      const res = await fetchLaundryReminders();
      if (!cancelled && res && res.success && res.reminders) {
        setReminders((prev) => {
          let localSaved = null;
          try {
            const raw = localStorage.getItem(getReminderStorageKey(user));
            if (raw) localSaved = JSON.parse(raw);
          } catch {
            localSaved = null;
          }
          return localSaved ? { ...res.reminders, ...localSaved } : { ...prev, ...res.reminders };
        });
      }
    };
    loadReminders();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  useEffect(() => {
    if (isOpen && activeTab === 'scan') {
      startCamera();
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [isOpen, activeTab]);

  const handleUpdateReminders = async (nextReminders) => {
    setReminders(nextReminders);
    try {
      localStorage.setItem(getReminderStorageKey(user), JSON.stringify(nextReminders));
    } catch {
      // Ignore storage quota issues
    }
    await saveLaundryReminders(nextReminders);
  };

  const startCamera = async () => {
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' }
        });
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
      }
    } catch (err) {
      // Graceful fallback to HUD
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  const updateQuantity = (id, delta) => {
    setQuantities((prev) => {
      const current = prev[id] || 0;
      const next = Math.max(0, current + delta);
      return { ...prev, [id]: next };
    });
  };

  const totalCount = Object.values(quantities).reduce((acc, qty) => acc + (qty || 0), 0);

  const buildBreakdownString = () => {
    const parts = [];
    CLOTHES_CATEGORIES.forEach((cat) => {
      const q = quantities[cat.id] || 0;
      if (q > 0) {
        parts.push(`${q} ${cat.name}${q > 1 && !cat.name.endsWith('s') ? 's' : ''}`);
      }
    });
    return parts.join(', ') || 'No clothes selected';
  };

  const handleStandardFill = () => {
    setQuantities({
      jeans: 2,
      shirt: 2,
      tshirt: 2,
      lower: 1,
      towel: 1,
      undergarments: 0,
      bedsheet: 0,
      jacket: 0,
      other: 0
    });
  };

  const handleReset = () => {
    setQuantities({
      jeans: 0,
      shirt: 0,
      tshirt: 0,
      lower: 0,
      towel: 0,
      undergarments: 0,
      bedsheet: 0,
      jacket: 0,
      other: 0
    });
  };

  const handleDropScan = async () => {
    setErrorMsg('');
    setStatusFeedback('');

    if (!supaUserId) {
      setErrorMsg('Please sign in with your Supabase Email & Password account to log laundry bags.');
      return;
    }
    if (totalCount === 0) {
      setErrorMsg('Please add at least 1 clothing item before scanning.');
      return;
    }
    if (totalCount > MAX_WASH_CAPACITY) {
      setErrorMsg(`Maximum ${MAX_WASH_CAPACITY} clothes are allowed per drop.`);
      return;
    }

    setLoading(true);
    try {
      const created = await createLaundryLog(supaUserId, {
        bag_number: bagNumber.trim() || `BAG-${Date.now().toString().slice(-4)}`,
        items_summary: buildBreakdownString(),
        total_clothes: totalCount,
        status: 'Dropped'
      });
      setOrders((prev) => [created, ...prev]);
      setLastScannedOrder(created);
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to save laundry drop to Supabase.');
    } finally {
      setLoading(false);
    }
  };

  const handleInchargeIssueSlip = async (count) => {
    setErrorMsg('');
    if (!supaUserId) {
      setErrorMsg('Please sign in with your Supabase Email & Password account to issue slips.');
      return null;
    }

    setLoading(true);
    try {
      const created = await createLaundryLog(supaUserId, {
        bag_number: bagNumber.trim() || `BAG-${Date.now().toString().slice(-4)}`,
        items_summary: `${count} clothes verified & counted at counter`,
        total_clothes: count,
        status: 'Dropped'
      });
      setOrders((prev) => [created, ...prev]);
      return created;
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to log verified laundry bag.');
      return null;
    } finally {
      setLoading(false);
    }
  };

  const handleCollectScan = async () => {
    setErrorMsg('');
    setStatusFeedback('');

    if (!supaUserId) {
      setErrorMsg('Please sign in with your Supabase Email & Password account.');
      return;
    }

    const target = orders.find((o) => o.status !== 'Ready');
    if (!target) {
      setStatusFeedback('All logged bags are already marked Ready.');
      return;
    }

    setLoading(true);
    try {
      const updated = await updateLaundryLogStatus(target.id, supaUserId, 'Ready');
      setOrders((prev) => prev.map((o) => (o.id === target.id ? updated : o)));
      setStatusFeedback(`Bag ${updated.bag_number} marked Ready for collection!`);
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to update bag status.');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (rowId, nextStatus) => {
    if (!supaUserId) return;
    setErrorMsg('');
    setBusyRowId(rowId);
    try {
      const updated = await updateLaundryLogStatus(rowId, supaUserId, nextStatus);
      setOrders((prev) => prev.map((o) => (o.id === rowId ? updated : o)));
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to update status.');
    } finally {
      setBusyRowId(null);
    }
  };

  const handleDeleteLog = async (rowId) => {
    if (!supaUserId) return;
    setErrorMsg('');
    setBusyRowId(rowId);
    try {
      await deleteLaundryLog(rowId, supaUserId);
      setOrders((prev) => prev.filter((o) => o.id !== rowId));
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to delete laundry log.');
    } finally {
      setBusyRowId(null);
    }
  };

  const shortHostel = cardSnapshot?.hostelNo || (user?.hostelBlock ? user.hostelBlock.split(' ')[0] : 'Hostel');
  const activeDropDays = reminders?.dropDays || cardSnapshot?.dropDays || ['Monday', 'Thursday'];
  const schedule = getLaundryScheduleStatus(activeDropDays);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/90 backdrop-blur-md p-0 sm:p-4 animate-fadeIn">
      <div className="w-full sm:max-w-xl md:max-w-3xl lg:max-w-4xl bg-slate-900 border border-slate-800 rounded-t-3xl sm:rounded-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">

        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between bg-gradient-to-r from-sky-600 to-blue-700 text-white">
          <div className="flex items-center gap-2">
            <QrCode className="w-5 h-5 text-sky-200" />
            <div>
              <h3 className="text-sm font-bold tracking-tight">Hostel Laundry & Digital ID</h3>
              <p className="text-[10px] text-sky-100">
                {shortHostel} • Drop Days: {schedule.dropDaysLabel} • Max {MAX_CLOTHES_LIMIT} Clothes
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {activeTab !== 'card' && (
              <button
                onClick={() => setActiveTab('card')}
                className="px-2.5 py-1 rounded-full bg-emerald-500/25 hover:bg-emerald-500/40 border border-emerald-300/40 text-[10px] font-bold text-white flex items-center gap-1 transition"
              >
                <CreditCard className="w-3 h-3" />
                Show Pass
              </button>
            )}
            <button
              onClick={onClose}
              className="w-7 h-7 rounded-full bg-black/20 hover:bg-black/40 flex items-center justify-center text-white transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex overflow-x-auto border-b border-slate-800 bg-slate-950/60 p-1 gap-1 no-scrollbar">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shrink-0 ${activeTab === 'overview' ? 'bg-sky-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Laundry Page</span>
          </button>

          <button
            onClick={() => setActiveTab('card')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shrink-0 ${activeTab === 'card' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>Laundry Pass</span>
          </button>

          <button
            onClick={() => setActiveTab('reminders')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shrink-0 ${activeTab === 'reminders' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
          >
            <Bell className="w-3.5 h-3.5" />
            <span>Reminders</span>
          </button>

          <button
            onClick={() => setActiveTab('incharge')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shrink-0 ${activeTab === 'incharge' ? 'bg-teal-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>In-Charge View</span>
          </button>

          <button
            onClick={() => { setActiveTab('scan'); setLastScannedOrder(null); }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shrink-0 ${activeTab === 'scan' ? 'bg-sky-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
          >
            <ScanLine className="w-3.5 h-3.5" />
            <span>Count & Scan</span>
          </button>

          <button
            onClick={() => setActiveTab('orders')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shrink-0 ${activeTab === 'orders' ? 'bg-sky-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
          >
            <Shirt className="w-3.5 h-3.5" />
            <span>Logs ({orders.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('report')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shrink-0 ${activeTab === 'report' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Report Issue</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-4 overflow-y-auto flex-1 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {statusFeedback && (
            <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{statusFeedback}</span>
            </div>
          )}

          {!supaUserId && (activeTab === 'scan' || activeTab === 'orders') && (
            <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs flex items-start gap-2.5">
              <Database className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <strong>Supabase Sign-In Required for Cloud Logs:</strong> Sign in with your Email & Password account to save, update, and delete rows in your <code className="font-mono text-amber-300">laundry_logs</code> table.
              </div>
            </div>
          )}

          {/* SCREEN 2: LAUNDRY PAGE (OVERVIEW) */}
          {activeTab === 'overview' && (
            <div className="space-y-4 animate-fadeIn">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-500/15 via-slate-900 to-slate-900 border border-emerald-500/30 space-y-1">
                  <div className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1">
                    <CalendarDays className="w-3.5 h-3.5" />
                    Next Drop Day ({shortHostel})
                  </div>
                  <div className="text-base font-black text-white">{schedule.nextDropFormatted}</div>
                  <div className="text-[11px] text-slate-300">
                    Schedule: <strong>{schedule.dropDaysLabel}</strong>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-gradient-to-br from-sky-500/15 via-slate-900 to-slate-900 border border-sky-500/30 space-y-1">
                  <div className="text-[10px] font-bold text-sky-400 uppercase tracking-wider flex items-center gap-1">
                    <Shirt className="w-3.5 h-3.5" />
                    Clothes Limit
                  </div>
                  <div className="text-base font-black text-white">Up to {MAX_CLOTHES_LIMIT} Clothes</div>
                  <div className="text-[11px] text-slate-300">
                    Counted at counter before slip issue
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-gradient-to-br from-amber-500/15 via-slate-900 to-slate-900 border border-amber-500/30 space-y-1">
                  <div className="text-[10px] font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    Expected Return ({RETURN_AFTER_DAYS} Days)
                  </div>
                  <div className="text-base font-black text-white">{schedule.expectedReturnFormatted}</div>
                  <div className="text-[11px] text-slate-300">
                    Clothes returned after {RETURN_AFTER_DAYS} days
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('card')}
                  className="p-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white text-left shadow-lg transition group flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                      <CreditCard className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <div className="text-sm font-extrabold">Show Laundry Pass</div>
                      <div className="text-[11px] text-emerald-100">
                        Digital ID Card, QR pass & block details for counter
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 shrink-0 group-hover:translate-x-1 transition-transform" />
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('reminders')}
                  className="p-4 rounded-2xl bg-slate-800 hover:bg-slate-750 border border-indigo-500/40 text-white text-left transition group flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-500/20 text-indigo-300 flex items-center justify-center shrink-0">
                      <Bell className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-extrabold flex items-center gap-1.5">
                        Reminder Settings
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300">
                          {reminders.eveningBefore8pm || reminders.morningOf8am ? 'ON' : 'OFF'}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-300">
                        8:00 PM night-before & 8:00 AM morning-of alerts
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('incharge')}
                  className="p-3 rounded-2xl bg-slate-800/70 hover:bg-slate-800 border border-slate-700 text-left transition flex items-center justify-between"
                >
                  <div>
                    <div className="text-xs font-bold text-white flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-teal-400" />
                      In-Charge Scan View
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">Verify block, day & 9-cloth limit</div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('scan')}
                  className="p-3 rounded-2xl bg-slate-800/70 hover:bg-slate-800 border border-slate-700 text-left transition flex items-center justify-between"
                >
                  <div>
                    <div className="text-xs font-bold text-white flex items-center gap-1.5">
                      <ScanLine className="w-4 h-4 text-sky-400" />
                      Count & Scan Bag
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">Itemize clothes (up to 9) & drop</div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className="p-3 rounded-2xl bg-slate-800/70 hover:bg-slate-800 border border-slate-700 text-left transition flex items-center justify-between"
                >
                  <div>
                    <div className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Package className="w-4 h-4 text-amber-400" />
                      Laundry Logs ({orders.length})
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">Update Dropped / Washing / Ready</div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('report')}
                  className="p-3 rounded-2xl bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 text-left transition flex items-center justify-between"
                >
                  <div>
                    <div className="text-xs font-bold text-white flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-blue-400" />
                      Report Clothes Issue
                    </div>
                    <div className="text-[10px] text-blue-200/80 mt-0.5">Missing, mixed-up or damaged item</div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-blue-300" />
                </button>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2.5">
                <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                  Main Hand-In Path at Counter
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                  <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                    <div className="text-[10px] font-mono font-bold text-sky-400">STEP 1</div>
                    <div className="font-bold text-white mt-0.5">Arrive on Drop Day</div>
                    <div className="text-[10px] text-slate-400">Open LPU Campus Hub & tap Laundry</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                    <div className="text-[10px] font-mono font-bold text-emerald-400">STEP 2</div>
                    <div className="font-bold text-white mt-0.5">Show Laundry Pass</div>
                    <div className="text-[10px] text-slate-400">Present Digital ID / QR pass</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                    <div className="text-[10px] font-mono font-bold text-teal-400">STEP 3</div>
                    <div className="font-bold text-white mt-0.5">In-Charge Checks</div>
                    <div className="text-[10px] text-slate-400">Verifies block, day & 9-cloth limit</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                    <div className="text-[10px] font-mono font-bold text-amber-400">STEP 4</div>
                    <div className="font-bold text-white mt-0.5">Slip & 3-Day Return</div>
                    <div className="text-[10px] text-slate-400">Count clothes, issue slip, return in 3d</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SCREEN 3: LAUNDRY PASS / DIGITAL ID CARD */}
          {activeTab === 'card' && (
            <DigitalLaundryCard
              user={user}
              ordersCount={orders.length}
              dropDays={activeDropDays}
              onOpenInchargeView={() => setActiveTab('incharge')}
              onCardUpdated={(updated) => {
                setCardSnapshot(updated);
                if (updated?.dropDays && Array.isArray(updated.dropDays)) {
                  handleUpdateReminders({ ...reminders, dropDays: updated.dropDays });
                }
              }}
            />
          )}

          {/* SCREENS 4 & 5: REMINDER SETTINGS & NOTIFICATION PREVIEW */}
          {activeTab === 'reminders' && (
            <LaundryRemindersPanel
              reminders={reminders}
              onUpdateReminders={handleUpdateReminders}
              hostelLabel={shortHostel}
              onTriggerNotification={onTriggerReminderNotification}
              onOpenPass={() => setActiveTab('card')}
            />
          )}

          {/* SCREEN 6: IN-CHARGE SCAN VIEW */}
          {activeTab === 'incharge' && (
            <LaundryInchargeView
              user={user}
              card={cardSnapshot}
              dropDays={activeDropDays}
              onIssueSlip={handleInchargeIssueSlip}
              loading={loading}
            />
          )}

          {/* LAUNDRY COMPLAINT / REPORT ISSUE SECTION */}
          {activeTab === 'report' && (
            <LaundryComplaintPanel
              user={user}
              card={cardSnapshot}
              orders={orders}
            />
          )}

          {/* COUNT & SCAN CLOTHES (LIVE SUPABASE INSERT) */}
          {activeTab === 'scan' && (
            <>
              {lastScannedOrder ? (
                <div className="p-4 rounded-2xl bg-emerald-500/10 border-2 border-emerald-500/40 text-center animate-fadeIn space-y-3">
                  <div className="w-14 h-14 rounded-full bg-emerald-500/20 text-emerald-400 border-2 border-emerald-500 flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/20">
                    <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500 text-white uppercase tracking-wider">
                      LAUNDRY BAG LOGGED TO SUPABASE ({lastScannedOrder.status})
                    </span>
                    <h4 className="text-base font-black text-white mt-1.5">
                      {lastScannedOrder.bag_number}
                    </h4>
                    <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-200 mt-2 text-left space-y-1">
                      <div className="text-[10px] text-slate-400 font-bold uppercase">Itemized Clothes Logged:</div>
                      <div className="font-semibold text-sky-400">{lastScannedOrder.items_summary}</div>
                      <div className="text-[10px] text-slate-400 pt-1 border-t border-slate-800 flex justify-between">
                        <span>Total Quantity: <strong>{lastScannedOrder.total_clothes} / {MAX_WASH_CAPACITY} clothes</strong></span>
                        <span>{formatLogTimestamp(lastScannedOrder.created_at)}</span>
                      </div>
                    </div>
                    <div className="text-[11px] text-sky-400 font-bold mt-2">
                      Expected Return (3 Days): {computeReturnFromCreated(lastScannedOrder.created_at) || schedule.expectedReturnFormatted}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setLastScannedOrder(null)}
                      className="py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs shadow-md"
                    >
                      Log Another Bag
                    </button>
                    <button
                      onClick={() => {
                        setLastScannedOrder(null);
                        setActiveTab('orders');
                      }}
                      className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-bold text-xs"
                    >
                      View Laundry Logs
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">

                  {/* Left Column: Camera Viewfinder & Bag Tag Input & Actions */}
                  <div className="md:col-span-5 space-y-3">
                    <div className="relative rounded-2xl overflow-hidden bg-slate-950 border-2 border-slate-800 aspect-square max-h-[180px] md:max-h-[200px] flex items-center justify-center shadow-inner">
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="absolute inset-0 w-full h-full object-cover opacity-80"
                      />

                      <div className="relative w-32 h-32 border-2 border-sky-500/40 rounded-2xl z-10 flex items-center justify-center">
                        <div className="absolute top-0 left-0 w-5 h-5 border-t-4 border-l-4 border-sky-400 rounded-tl-lg"></div>
                        <div className="absolute top-0 right-0 w-5 h-5 border-t-4 border-r-4 border-sky-400 rounded-tr-lg"></div>
                        <div className="absolute bottom-0 left-0 w-5 h-5 border-b-4 border-l-4 border-sky-400 rounded-bl-lg"></div>
                        <div className="absolute bottom-0 right-0 w-5 h-5 border-b-4 border-r-4 border-sky-400 rounded-br-lg"></div>
                        <div className="w-full h-0.5 bg-gradient-to-r from-transparent via-sky-400 to-transparent shadow-[0_0_12px_#38bdf8] animate-bounce"></div>
                      </div>

                      <div className="absolute bottom-2 text-[10px] font-mono text-sky-400 bg-slate-950/80 px-2 py-0.5 rounded border border-sky-500/30">
                        POINT CAMERA AT BAG TAG / DESK QR
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                        Bag Number / Tag ID
                      </label>
                      <input
                        type="text"
                        value={bagNumber}
                        onChange={(e) => setBagNumber(e.target.value)}
                        placeholder="e.g. BAG-T-680"
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-sky-500"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={handleDropScan}
                        disabled={loading || totalCount === 0 || totalCount > MAX_WASH_CAPACITY || !supaUserId}
                        className="p-3 rounded-2xl bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 text-white font-bold text-xs flex flex-col items-center justify-center gap-1 shadow-md disabled:opacity-50 transition active:scale-95"
                      >
                        <Package className="w-4 h-4" />
                        Drop Bag ({totalCount})
                      </button>

                      <button
                        onClick={handleCollectScan}
                        disabled={loading || !supaUserId}
                        className="p-3 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-750 text-white font-bold text-xs flex flex-col items-center justify-center gap-1 disabled:opacity-50 transition active:scale-95"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        Mark Latest Ready
                      </button>
                    </div>
                  </div>

                  {/* Right Column: Itemized Clothes Quantity Selection */}
                  <div className="md:col-span-7 space-y-3">
                    <div className="p-3 rounded-2xl bg-slate-800/80 border border-slate-700 space-y-2">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-xs font-bold text-white flex items-center gap-1.5">
                            <Shirt className="w-4 h-4 text-sky-400" />
                            Clothes Quantity (Up to {MAX_WASH_CAPACITY} Clothes)
                          </span>
                          <p className="text-[10px] text-slate-400">
                            Counted at counter • Returned after {RETURN_AFTER_DAYS} days ({schedule.expectedReturnFormatted})
                          </p>
                        </div>

                        <div className="text-right">
                          <span className={`text-xs font-mono font-black px-2 py-0.5 rounded-full ${totalCount > MAX_WASH_CAPACITY
                            ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                            : 'bg-sky-500/20 text-sky-400 border border-sky-500/30'
                            }`}>
                            {totalCount} / {MAX_WASH_CAPACITY} Clothes
                          </span>
                        </div>
                      </div>

                      <div className="w-full bg-slate-950 rounded-full h-1.5 overflow-hidden border border-slate-800">
                        <div
                          className={`h-full transition-all duration-300 ${totalCount > MAX_WASH_CAPACITY ? 'bg-rose-500' : 'bg-gradient-to-r from-sky-500 to-blue-500'
                            }`}
                          style={{ width: `${Math.min(100, (totalCount / MAX_WASH_CAPACITY) * 100)}%` }}
                        ></div>
                      </div>

                      <div className="flex gap-1.5 pt-1">
                        <button
                          onClick={handleStandardFill}
                          className="text-[10px] px-2.5 py-1 rounded-lg bg-sky-500/10 text-sky-300 hover:bg-sky-500/20 border border-sky-500/20 transition"
                        >
                          ⚡ Standard Wash (8 items)
                        </button>
                        <button
                          onClick={handleReset}
                          className="text-[10px] px-2 py-1 rounded-lg bg-slate-700/60 text-slate-300 hover:bg-slate-700 border border-slate-600 transition"
                        >
                          Reset All
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[300px] overflow-y-auto pr-1">
                      {CLOTHES_CATEGORIES.map((cat) => {
                        const qty = quantities[cat.id] || 0;

                        return (
                          <div
                            key={cat.id}
                            className="flex items-center justify-between p-2 rounded-xl bg-slate-800/60 border border-slate-750 hover:border-slate-700"
                          >
                            <div className="flex items-center gap-2">
                              <span className="text-base">{cat.icon}</span>
                              <span className="text-xs font-semibold text-slate-200">{cat.name}</span>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => updateQuantity(cat.id, -1)}
                                disabled={qty <= 0}
                                className="w-6 h-6 rounded-lg bg-slate-700 hover:bg-slate-650 disabled:opacity-30 text-white flex items-center justify-center transition active:scale-95"
                              >
                                <Minus className="w-3 h-3" />
                              </button>

                              <span className="w-5 text-center text-xs font-mono font-bold text-white">
                                {qty}
                              </span>

                              <button
                                onClick={() => updateQuantity(cat.id, 1)}
                                disabled={totalCount >= MAX_WASH_CAPACITY}
                                className="w-6 h-6 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-30 text-white flex items-center justify-center transition active:scale-95"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 text-[11px] text-slate-300">
                      <span className="text-slate-400 font-bold">Selected Breakdown: </span>
                      <strong className="text-sky-300">{buildBreakdownString()}</strong>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* LIVE SUPABASE LAUNDRY LOGS (READ, UPDATE STATUS, DELETE) */}
          {activeTab === 'orders' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Supabase Laundry Logs ({orders.length})</span>
                </div>
                <div className="flex items-center gap-2">
                  {supaUserId && (
                    <button
                      type="button"
                      onClick={() => loadOrders(supaUserId)}
                      disabled={loading}
                      className="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 font-semibold flex items-center gap-1.5"
                    >
                      <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
                      Refresh
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveTab('scan')}
                    className="px-3 py-1 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Log Bag
                  </button>
                </div>
              </div>

              {loading && orders.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  Loading laundry logs from Supabase...
                </div>
              ) : orders.length === 0 ? (
                <div className="p-6 rounded-2xl bg-slate-950/70 border border-slate-800 text-center space-y-2">
                  <div className="text-sm font-bold text-white">No laundry bags logged yet</div>
                  <p className="text-xs text-slate-400">
                    Use &quot;Count &amp; Scan&quot; to itemize your clothes and drop a bag to your Supabase laundry_logs table.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {orders.map((ord) => {
                    const isBusy = busyRowId === ord.id;
                    const expectedReturn = computeReturnFromCreated(ord.created_at);

                    return (
                      <div
                        key={ord.id}
                        className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-750 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold text-sky-400 truncate">
                            {ord.bag_number}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${ord.status === 'Ready'
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                : ord.status === 'Washing'
                                  ? 'bg-sky-500/20 text-sky-400 border border-sky-500/30'
                                  : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                                }`}
                            >
                              {ord.status}
                            </span>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDeleteLog(ord.id)}
                              className="p-1 rounded-lg hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 disabled:opacity-40"
                              title="Delete log"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="text-xs text-slate-300">
                          <strong>{ord.total_clothes} Clothes:</strong> {ord.items_summary}
                        </div>

                        {/* Status Update Controls: Dropped | Washing | Ready */}
                        <div className="flex items-center gap-1.5 pt-1">
                          {LAUNDRY_STATUSES.map((st) => {
                            const active = ord.status === st;
                            return (
                              <button
                                key={st}
                                type="button"
                                disabled={isBusy || active}
                                onClick={() => handleStatusChange(ord.id, st)}
                                className={`flex-1 py-1 rounded-lg text-[10px] font-bold border transition ${active
                                  ? st === 'Ready'
                                    ? 'bg-emerald-600/30 border-emerald-500 text-emerald-200'
                                    : st === 'Washing'
                                      ? 'bg-sky-600/30 border-sky-500 text-sky-200'
                                      : 'bg-amber-600/30 border-amber-500 text-amber-200'
                                  : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                                  } disabled:opacity-70`}
                              >
                                {st}
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-slate-400 pt-1 border-t border-slate-700/60">
                          <span>Logged: {formatLogTimestamp(ord.created_at)}</span>
                          {expectedReturn && (
                            <span className="text-emerald-300 font-semibold">Return (3d): {expectedReturn}</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
