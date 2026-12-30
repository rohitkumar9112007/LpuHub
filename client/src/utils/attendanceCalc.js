/**
 * Calculates LPU 75% mandatory attendance rule metrics and Safe Bunk / Must Attend counts.
 */
export function calculateAttendanceMetrics(attended, total) {
  const safeAttended = Math.max(0, Number(attended) || 0);
  const safeTotal = Math.max(0, Number(total) || 0);

  if (safeTotal <= 0) {
    return {
      percentage: 100,
      status: 'safe',
      canSkip: 0,
      mustAttend: 0,
      isDetainedRisk: false
    };
  }

  const rawPercent = (safeAttended / safeTotal) * 100;
  const percentage = Math.round(rawPercent * 10) / 10;

  let status = 'safe';
  let canSkip = 0;
  let mustAttend = 0;

  if (percentage >= 80) {
    status = 'safe';
    canSkip = Math.max(0, Math.floor((safeAttended - 0.75 * safeTotal) / 0.75));
  } else if (percentage >= 75) {
    status = 'warning';
    canSkip = Math.max(0, Math.floor((safeAttended - 0.75 * safeTotal) / 0.75));
  } else {
    status = 'danger';
    mustAttend = Math.max(0, Math.ceil((0.75 * safeTotal - safeAttended) / 0.25));
  }

  return {
    percentage,
    status,
    canSkip,
    mustAttend,
    isDetainedRisk: percentage < 75
  };
}

/**
 * Computes combined overall metrics across a list of Supabase attendance records.
 */
export function computeOverallAttendance(rows = []) {
  const totalAttended = rows.reduce((sum, r) => sum + Math.max(0, Number(r.classes_attended) || 0), 0);
  const totalClasses = rows.reduce((sum, r) => sum + Math.max(0, Number(r.total_classes) || 0), 0);
  return {
    totalAttended,
    totalClasses,
    ...calculateAttendanceMetrics(totalAttended, totalClasses)
  };
}
