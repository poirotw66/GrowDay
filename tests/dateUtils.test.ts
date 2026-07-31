import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  getTodayString,
  getCalendarDays,
  formatMonthYear,
  toDateString,
  parseDateString,
} from '../src/utils/dateUtils';

describe('dateUtils', () => {
  describe('toDateString', () => {
    it('formats a date in local time, not UTC', () => {
      // 01:30 local on the 30th. Anywhere east of UTC this is still the 29th in
      // UTC, which is exactly the bug toDateString exists to avoid.
      const date = new Date(2026, 6, 30, 1, 30);
      expect(toDateString(date)).toBe('2026-07-30');
    });

    it('pads single-digit months and days', () => {
      expect(toDateString(new Date(2026, 0, 5))).toBe('2026-01-05');
    });

    it('agrees with the calendar grid for the first of a month', () => {
      const days = getCalendarDays(2026, 6).filter(Boolean);
      expect(days[0]).toBe(toDateString(new Date(2026, 6, 1)));
    });
  });

  describe('parseDateString', () => {
    it('parses to local midnight of the named day', () => {
      const date = parseDateString('2026-07-30');
      expect(date.getFullYear()).toBe(2026);
      expect(date.getMonth()).toBe(6);
      expect(date.getDate()).toBe(30);
      expect(date.getHours()).toBe(0);
    });

    it('round-trips through toDateString', () => {
      for (const key of ['2026-01-01', '2026-07-30', '2026-12-31', '2024-02-29']) {
        expect(toDateString(parseDateString(key))).toBe(key);
      }
    });

    it('survives stepping backwards a day at a time', () => {
      const date = parseDateString('2026-03-01');
      const seen: string[] = [];
      for (let i = 0; i < 3; i++) {
        seen.push(toDateString(date));
        date.setDate(date.getDate() - 1);
      }
      expect(seen).toEqual(['2026-03-01', '2026-02-28', '2026-02-27']);
    });
  });

  describe('getTodayString', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    // Seeded with local-time constructors: new Date('2024-03-15') is UTC
    // midnight, which is still the 14th anywhere west of Greenwich, so the
    // string form would make these pass only in some timezones.
    it('should return date in YYYY-MM-DD format', () => {
      vi.setSystemTime(new Date(2024, 2, 15, 12));
      expect(getTodayString()).toBe('2024-03-15');
    });

    it('should pad single digit months and days', () => {
      vi.setSystemTime(new Date(2024, 0, 5, 12));
      expect(getTodayString()).toBe('2024-01-05');
    });

    it('should handle end of year', () => {
      vi.setSystemTime(new Date(2024, 11, 31, 12));
      expect(getTodayString()).toBe('2024-12-31');
    });

    it('returns the local day just after midnight, not the UTC day', () => {
      vi.setSystemTime(new Date(2026, 6, 30, 0, 30));
      expect(getTodayString()).toBe('2026-07-30');
    });
  });

  describe('getCalendarDays', () => {
    it('should return correct number of days for a month', () => {
      // March 2024 has 31 days
      const days = getCalendarDays(2024, 2); // month is 0-indexed
      const actualDays = days.filter(d => d !== null);
      expect(actualDays.length).toBe(31);
    });

    it('should handle February in leap year', () => {
      // 2024 is a leap year
      const days = getCalendarDays(2024, 1); // February
      const actualDays = days.filter(d => d !== null);
      expect(actualDays.length).toBe(29);
    });

    it('should handle February in non-leap year', () => {
      // 2023 is not a leap year
      const days = getCalendarDays(2023, 1); // February
      const actualDays = days.filter(d => d !== null);
      expect(actualDays.length).toBe(28);
    });

    it('should add padding nulls for days before first of month', () => {
      // January 2024 starts on Monday (day index 1)
      const days = getCalendarDays(2024, 0);
      expect(days[0]).toBe(null); // Sunday
      expect(days[1]).toBe('2024-01-01'); // Monday
    });

    it('should format dates correctly', () => {
      const days = getCalendarDays(2024, 0);
      const firstDay = days.find(d => d !== null);
      expect(firstDay).toBe('2024-01-01');
    });
  });

  describe('formatMonthYear', () => {
    it('should format month and year in zh-TW locale', () => {
      const result = formatMonthYear(2024, 0); // January 2024
      expect(result).toContain('2024');
      expect(result).toContain('1月');
    });

    it('should handle December correctly', () => {
      const result = formatMonthYear(2024, 11); // December 2024
      expect(result).toContain('2024');
      expect(result).toContain('12月');
    });
  });
});
