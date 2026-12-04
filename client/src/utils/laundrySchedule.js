export const MAX_CLOTHES_LIMIT = 9;
export const RETURN_AFTER_DAYS = 3;

export const DROP_DAY_PRESETS = [
  { id: 'mon-thu', label: 'Mon & Thu', days: ['Monday', 'Thursday'] },
  { id: 'tue-fri', label: 'Tue & Fri', days: ['Tuesday', 'Friday'] },
  { id: 'wed-sat', label: 'Wed & Sat', days: ['Wednesday', 'Saturday'] }
];

const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday'
];

export function formatShortDate(date) {
  return date.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short'
  });
}

export function addDays(date, days) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

/**
 * Computes today's drop status, next drop day, tomorrow flag, and 3-day return date.
 */
export function getLaundryScheduleStatus(dropDays = ['Monday', 'Thursday'], referenceDate = new Date()) {
  const validDays = Array.isArray(dropDays) && dropDays.length > 0 ? dropDays : ['Monday', 'Thursday'];
  const todayIndex = referenceDate.getDay();
  const todayName = WEEKDAYS[todayIndex];
  const isDropDayToday = validDays.includes(todayName);

  const tomorrowDate = addDays(referenceDate, 1);
  const tomorrowName = WEEKDAYS[tomorrowDate.getDay()];
  const isTomorrowDropDay = validDays.includes(tomorrowName);

  // Find next drop day (0 if today is a drop day, otherwise 1..7)
  let offset = 0;
  for (let i = 0; i <= 7; i++) {
    const candidate = addDays(referenceDate, i);
    const candidateName = WEEKDAYS[candidate.getDay()];
    if (validDays.includes(candidateName)) {
      offset = i;
      break;
    }
  }

  const nextDropDate = addDays(referenceDate, offset);
  const nextDropDayName = WEEKDAYS[nextDropDate.getDay()];
  const expectedReturnDate = addDays(nextDropDate, RETURN_AFTER_DAYS);

  // Also compute next upcoming future drop day strictly after today for reminder previews
  let futureOffset = 1;
  for (let i = 1; i <= 7; i++) {
    const candidate = addDays(referenceDate, i);
    if (validDays.includes(WEEKDAYS[candidate.getDay()])) {
      futureOffset = i;
      break;
    }
  }
  const upcomingFutureDropDate = addDays(referenceDate, futureOffset);

  return {
    todayName,
    todayFormatted: formatShortDate(referenceDate),
    dropDays: validDays,
    dropDaysLabel: validDays.map((d) => d.slice(0, 3)).join(' & '),
    isDropDayToday,
    isTomorrowDropDay,
    daysUntilNextDrop: offset,
    nextDropDate,
    nextDropDayName,
    nextDropFormatted: offset === 0 ? `Today (${formatShortDate(nextDropDate)})` : formatShortDate(nextDropDate),
    expectedReturnDate,
    expectedReturnFormatted: formatShortDate(expectedReturnDate),
    upcomingFutureDropFormatted: formatShortDate(upcomingFutureDropDate),
    maxClothesLimit: MAX_CLOTHES_LIMIT,
    returnAfterDays: RETURN_AFTER_DAYS
  };
}
