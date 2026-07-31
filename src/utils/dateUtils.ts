/**
 * Formats a Date as YYYY-MM-DD in the user's local timezone.
 *
 * This is the only correct way to derive a log key from a Date in this app.
 * `toISOString().slice(0, 10)` looks equivalent but converts to UTC first, so
 * for any positive offset (UTC+8, say) it returns *yesterday* between local
 * midnight and the offset — the calendar would show a stamp that the stats
 * charts could not find.
 */
export const toDateString = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Parses a YYYY-MM-DD log key into local midnight.
 *
 * `new Date('2026-07-30')` is specified to parse as *UTC* midnight, which lands
 * on the previous day for negative offsets. Building the date from parts keeps
 * it in the same calendar day the key names, so date arithmetic on the result
 * round-trips through toDateString().
 */
export const parseDateString = (dateStr: string): Date => {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
};

/**
 * Returns the current date formatted as YYYY-MM-DD
 * Uses local time to ensure the user sees the correct "today"
 */
export const getTodayString = (): string => toDateString(new Date());

/**
 * Generates an array of dates for the current calendar view (month)
 */
export const getCalendarDays = (year: number, month: number): (string | null)[] => {
  const days: (string | null)[] = [];
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);

  const startDayOfWeek = firstDay.getDay(); // 0 (Sun) - 6 (Sat)
  const totalDays = lastDay.getDate();

  // Add empty slots for days before the 1st of the month
  for (let i = 0; i < startDayOfWeek; i++) {
    days.push(null);
  }

  // Add actual days
  for (let i = 1; i <= totalDays; i++) {
    const dayStr = String(i).padStart(2, '0');
    const monthStr = String(month + 1).padStart(2, '0');
    days.push(`${year}-${monthStr}-${dayStr}`);
  }

  return days;
};

/**
 * Basic formatting for display headers (e.g., "2023年 10月")
 */
export const formatMonthYear = (year: number, month: number): string => {
  const date = new Date(year, month, 1);
  return date.toLocaleDateString('zh-TW', { month: 'long', year: 'numeric' });
};
