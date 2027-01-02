import { describe, it, expect } from 'vitest';
import {
  formatDateIt,
  daysUntil,
  countdownIt,
  formatRuntime,
  formatTimeLeft,
  formatDayHeaderIt,
} from '../src/lib/format';

const NOW = new Date('2026-07-08T12:00:00Z');

describe('formatDateIt', () => {
  it('formats an it-IT date', () => {
    expect(formatDateIt('2013-05-10')).toMatch(/2013/);
    expect(formatDateIt('2013-05-10')).toContain('10');
  });
  it('empty for null', () => {
    expect(formatDateIt(null)).toBe('');
  });
});

describe('daysUntil / countdownIt', () => {
  it('counts calendar days', () => {
    expect(daysUntil('2026-07-11', NOW)).toBe(3);
    expect(daysUntil('2026-07-08', NOW)).toBe(0);
  });
  it('renders italian countdown', () => {
    expect(countdownIt('2026-07-08', NOW)).toBe('oggi');
    expect(countdownIt('2026-07-09', NOW)).toBe('domani');
    expect(countdownIt('2026-07-11', NOW)).toBe('fra 3 giorni');
  });
});

describe('formatDayHeaderIt', () => {
  it('labels today and tomorrow', () => {
    expect(formatDayHeaderIt('2026-07-08', NOW)).toBe('Oggi');
    expect(formatDayHeaderIt('2026-07-09', NOW)).toBe('Domani');
  });
  it('formats a capitalized italian weekday + date otherwise', () => {
    expect(formatDayHeaderIt('2026-07-11', NOW)).toBe('Sabato 11 luglio');
  });
});

describe('formatRuntime', () => {
  it('formats minutes and hours', () => {
    expect(formatRuntime(45)).toBe('45 min');
    expect(formatRuntime(60)).toBe('1 h');
    expect(formatRuntime(65)).toBe('1 h 5 min');
    expect(formatRuntime(null)).toBe('');
  });
});

describe('formatTimeLeft', () => {
  it('rounds more the longer it gets', () => {
    expect([47, 140, 282, 1439, 2879, 2880, 21600].map(formatTimeLeft)).toEqual([
      '47 min', '2 h 20 min', '5 h', '24 h', '48 h', '2 giorni', '15 giorni',
    ]);
  });
});
