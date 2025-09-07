import { DateTime } from 'luxon';
import { botConfig } from '../core/config.js';

export function nowTZ(): DateTime {
  return DateTime.now().setZone(botConfig.timezone);
}

export function formatDate(date: DateTime): string {
  return date.setZone(botConfig.timezone).toFormat('dd.MM.yyyy');
}

export function formatTime(date: DateTime): string {
  return date.setZone(botConfig.timezone).toFormat('HH:mm');
}

export function formatDateTime(date: DateTime): string {
  return date.setZone(botConfig.timezone).toFormat('dd.MM.yyyy, HH:mm');
}

export function parseISO(iso: string): DateTime {
  return DateTime.fromISO(iso).setZone(botConfig.timezone);
}

export function toISO(date: DateTime): string {
  return date.toISO()!;
}

export function isToday(date: DateTime): boolean {
  const today = nowTZ().startOf('day');
  return date.startOf('day').equals(today);
}

export function isTomorrow(date: DateTime): boolean {
  const tomorrow = nowTZ().plus({ days: 1 }).startOf('day');
  return date.startOf('day').equals(tomorrow);
}

export function getDayLabel(date: DateTime): string {
  if (isToday(date)) {
    return 'Сегодня';
  }
  if (isTomorrow(date)) {
    return 'Завтра';
  }
  return formatDate(date);
}
