import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Phone,
  Clock,
  FileWarning
} from 'lucide-react';
import { fetchLaundryComplaints, submitLaundryComplaint } from '../services/api';

const ISSUE_OPTIONS = [
  'Missing Item',
  'Mixed-up Clothes',
  'Damaged Item',
  'Other'
];

function getComplaintStorageKey(user) {
  return `lpu_laundry_complaints_${user?.id || user?.regNo || 'default'}`;
}

export default function LaundryComplaintPanel({ user, card, orders = [] }) {
  const [issueType, setIssueType] = useState('Missing Item');
  const [selectedOrderId, setSelectedOrderId] = useState(() => orders[0]?.id || 'LPU-BAG-412');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedTicket, setSubmittedTicket] = useState(null);
  const [complaints, setComplaints] = useState(() => {
    try {
      const saved = localStorage.getItem(getComplaintStorageKey(user));
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const shortHostel =
    card?.hostelNo?.split(' ')[0] ||
    (user?.hostelBlock ? user.hostelBlock.split(' ')[0] : 'BH-4');
  const bagLabel =
    orders.find((o) => o.id === selectedOrderId)?.bag_number ||
    selectedOrderId ||
    `BAG LPU-${user?.roomNo || '412'}`;
  const complaintPhone = card?.complaintNo || user?.laundryComplaintNo || '79869-08166';

  useEffect(() => {
    if (orders.length > 0 && !orders.some((o) => o.id === selectedOrderId)) {
      setSelectedOrderId(orders[0].id);
    }
  }, [orders, selectedOrderId]);

  useEffect(() => {
    let cancelled = false;
    const loadComplaints = async () => {
      const res = await fetchLaundryComplaints();
      if (cancelled) return;
      if (res && res.success && Array.isArray(res.complaints)) {
        setComplaints((prev) => {
          const seen = new Set(res.complaints.map((c) => c.id));
          const merged = [...res.complaints, ...prev.filter((p) => !seen.has(p.id))];
          try {
            localStorage.setItem(getComplaintStorageKey(user), JSON.stringify(merged));
          } catch {
            // Ignore storage errors
          }
          return merged;
        });
      }
    };
    loadComplaints();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!details.trim()) {
      setErrorMsg('Please describe the item or mix-up before submitting.');
      return;
    }

    setSubmitting(true);
    const payload = {
      issueType,
      details: details.trim(),
      bagCode: `LPU-${user?.roomNo || '412'}`,
      orderId: selectedOrderId
    };

    const res = await submitLaundryComplaint(payload);
    setSubmitting(false);

    const created = res && res.success && res.complaint
      ? res.complaint
      : {
          id: `LC-2026-${Math.floor(1000 + Math.random() * 9000)}`,
          issueType,
          bagCode: payload.bagCode,
          orderId: payload.orderId,
          details: payload.details,
          hostelBlock: shortHostel,
          laundryNo: card?.laundryNo || user?.laundryNo || 'T-680',
          status: 'OPEN',
          createdAt: new Date().toLocaleString()
        };

    const nextList = [created, ...complaints];
    setComplaints(nextList);
    try {
      localStorage.setItem(getComplaintStorageKey(user), JSON.stringify(nextList));
    } catch {
      // Ignore storage errors
    }
    setSubmittedTicket(created);
    setDetails('');
  };

  const initials = (user?.name || 'RK')
    .split(' ')
    .map((part) => part.charAt(0).toUpperCase())
    .slice(0, 2)
    .join('');

  return (
    <div className="space-y-4 animate-fadeIn max-w-xl mx-auto">
      {/* Clean Card Matching Demo "Report an issue / What went wrong?" Layout */}
      <form
        onSubmit={handleSubmit}
        className="p-4 sm:p-6 rounded-3xl bg-white text-slate-900 border border-slate-200 shadow-xl space-y-4"
      >
        {/* Top Row: Hostel • Bag Ref + Initials Avatar */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-blue-600">
              {shortHostel} • {bagLabel}
            </div>
            <h3 className="text-lg font-extrabold text-slate-900 leading-tight mt-0.5">
              Report an issue
            </h3>
          </div>
          <div className="w-9 h-9 rounded-full bg-blue-50 border border-blue-200 text-blue-700 font-bold text-xs flex items-center justify-center shrink-0">
            {initials}
          </div>
        </div>

        {/* Heading + Subtitle */}
        <div>
          <h4 className="text-xl sm:text-2xl font-black text-slate-950 tracking-tight">
            What went wrong?
          </h4>
          <p className="text-xs text-slate-500 mt-0.5">
            Tell us what happened and we&apos;ll help sort it out.
          </p>
        </div>

        {/* Bag / Order selector if student has wash orders */}
        {orders.length > 0 && (
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Related Laundry Bag / Order
            </label>
            <select
              value={selectedOrderId}
              onChange={(e) => setSelectedOrderId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-500"
            >
              {orders.map((ord) => (
                <option key={ord.id} value={ord.id}>
                  {ord.bag_number || ord.id} — {ord.total_clothes ?? ord.garmentsCount} clothes ({(ord.created_at || '').split('T')[0] || ord.dropDate})
                </option>
              ))}
              <option value={`BAG LPU-${user?.roomNo || '412'}`}>
                General Bag ({card?.laundryNo || 'T-680'} • {shortHostel})
              </option>
            </select>
          </div>
        )}

        {/* Choose an issue (2x2 radio pill grid) */}
        <div>
          <div className="text-xs font-bold text-slate-800 mb-2">Choose an issue</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {ISSUE_OPTIONS.map((option) => {
              const selected = issueType === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setIssueType(option)}
                  className={`px-3.5 py-2.5 rounded-xl border text-left text-xs font-semibold flex items-center gap-2.5 transition ${
                    selected
                      ? 'bg-blue-50 border-blue-500 text-blue-900 shadow-sm'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                      selected ? 'border-blue-600 bg-blue-600' : 'border-slate-300 bg-white'
                    }`}
                  >
                    {selected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                  </span>
                  <span>{option}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Add details textarea */}
        <div>
          <label className="block text-xs font-bold text-slate-800 mb-1.5">
            Add details
          </label>
          <textarea
            rows={4}
            value={details}
            onChange={(e) => {
              setDetails(e.target.value);
              if (errorMsg) setErrorMsg('');
            }}
            placeholder="Describe the item or mix-up..."
            className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 resize-none"
          />
          <p className="text-[11px] text-slate-500 mt-1">
            Include the colour, brand, or size if you can.
          </p>
        </div>

        {errorMsg && (
          <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {submittedTicket && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs space-y-1 animate-fadeIn">
            <div className="flex items-center justify-between font-bold">
              <span className="flex items-center gap-1.5 text-emerald-700">
                <CheckCircle2 className="w-4 h-4" />
                Report Submitted ({submittedTicket.id})
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                {submittedTicket.status}
              </span>
            </div>
            <div className="text-[11px] text-emerald-800">
              Issue: <strong>{submittedTicket.issueType}</strong> • Show this Ticket ID at the{' '}
              {shortHostel} laundry counter if needed.
            </div>
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md transition active:scale-[0.99]"
        >
          <span>{submitting ? 'Submitting Report...' : 'Submit Report'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>

        {/* Footer Counter Note & Helpline */}
        <div className="text-center text-[11px] text-slate-500 leading-relaxed pt-1">
          Logged for your {shortHostel} laundry record. For urgent help, visit the {shortHostel} laundry counter or call{' '}
          <a
            href={`tel:${complaintPhone.replace(/[^0-9+]/g, '')}`}
            className="text-blue-600 font-bold underline inline-flex items-center gap-1"
          >
            <Phone className="w-3 h-3" />
            {complaintPhone}
          </a>
          .
        </div>
      </form>

      {/* Submitted Laundry Complaints History */}
      {complaints.length > 0 && (
        <div className="p-3.5 rounded-2xl bg-slate-800/70 border border-slate-700 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white flex items-center gap-1.5">
              <FileWarning className="w-4 h-4 text-amber-400" />
              Recent Laundry Complaints ({complaints.length})
            </span>
          </div>

          <div className="space-y-2">
            {complaints.map((c) => (
              <div
                key={c.id}
                className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold text-sky-400">
                    {c.id} • {c.issueType}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      c.status === 'RESOLVED'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : c.status === 'IN_REVIEW'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                    }`}
                  >
                    {c.status.replace(/_/g, ' ')}
                  </span>
                </div>
                <p className="text-xs text-slate-200">{c.details}</p>
                <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1">
                  <span>{c.orderId || c.bagCode}</span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {c.createdAt}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
