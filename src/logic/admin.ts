import { DateTime } from 'luxon';
import { readJsonFile, writeJsonFile } from '../utils/files.js';
import { formatDateTime } from '../utils/time.js';
import { escapeHtml } from '../utils/html.js';
import { botConfig } from '../core/config.js';
// markSlotAsFree будет импортирован в bot.ts
import type { Booking } from './slots.js';

export function getBookingById(bookingId: string): Booking | null {
  const bookings = readJsonFile<Booking[]>('bookings.json');
  return bookings.find(b => b.id === bookingId) || null;
}

export function updateBookingState(bookingId: string, newState: 'pending' | 'confirmed' | 'rejected'): boolean {
  const bookings = readJsonFile<Booking[]>('bookings.json');
  const booking = bookings.find(b => b.id === bookingId);
  
  if (!booking) return false;
  
  booking.state = newState;
  writeJsonFile('bookings.json', bookings);
  return true;
}

export function getAdminStats(): {
  freeSlots: number;
  totalSlots: number;
  activeToday: number;
  activeWeek: number;
  totalActive: number;
} {
  const slots = readJsonFile<any[]>('slots.json');
  const bookings = readJsonFile<Booking[]>('bookings.json');
  
  const now = DateTime.now();
  const today = now.startOf('day');
  const weekStart = now.startOf('week');
  
  // Свободные слоты на 7 дней
  const weekSlots = slots.filter(slot => {
    const slotTime = DateTime.fromISO(slot.iso);
    return slotTime >= today && slotTime < today.plus({ days: 7 }) && !slot.taken;
  });
  
  // Активные записи
  const activeBookings = bookings.filter(b => 
    !b.cancelledAt && 
    b.state !== 'cancelled' && 
    DateTime.fromISO(b.slotISO) > now
  );
  
  const activeToday = activeBookings.filter(b => {
    const slotTime = DateTime.fromISO(b.slotISO);
    return slotTime.startOf('day').equals(today);
  }).length;
  
  const activeWeek = activeBookings.filter(b => {
    const slotTime = DateTime.fromISO(b.slotISO);
    return slotTime >= weekStart && slotTime < weekStart.plus({ weeks: 1 });
  }).length;
  
  return {
    freeSlots: weekSlots.length,
    totalSlots: slots.filter(slot => {
      const slotTime = DateTime.fromISO(slot.iso);
      return slotTime >= today && slotTime < today.plus({ days: 7 });
    }).length,
    activeToday,
    activeWeek,
    totalActive: activeBookings.length,
  };
}

export function createAdminDashboard(): string {
  const stats = getAdminStats();
  
  return `<b>≡ Админ-панель</b>\n\n` +
    `<b>📅 Слоты (7 дней):</b>\n` +
    `• Свободные: ${stats.freeSlots}\n` +
    `• Всего: ${stats.totalSlots}\n\n` +
    `<b>📋 Активные записи:</b>\n` +
    `• Сегодня: ${stats.activeToday}\n` +
    `• Неделя: ${stats.activeWeek}\n` +
    `• Всего: ${stats.totalActive}`;
}

export function createUserConfirmationMessage(booking: Booking): string {
  const slotTime = DateTime.fromISO(booking.slotISO);
  return `<b>✅ Ваша запись подтверждена</b>\n` +
    `${formatDateTime(slotTime)}`;
}

export function createUserRejectionMessage(booking: Booking): string {
  const slotTime = DateTime.fromISO(booking.slotISO, { zone: botConfig.timezone });
  return `<b>❌ Запись отклонена</b>\n` +
    `${slotTime.toFormat('dd.MM HH:mm')}\n` +
    `Выберите другое время`;
}
