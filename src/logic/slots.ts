import { DateTime } from 'luxon';
import { nowTZ, toISO as timeToISO } from '../utils/time.js';
import { readJsonFile, writeJsonFile } from '../utils/files.js';
import { botConfig } from '../core/config.js';

export interface Slot {
  iso: string;
  taken?: boolean;
  closed?: boolean;
  takenBy?: number;
  takenAt?: number;
}

export interface Booking {
  id: string;
  state: 'pending' | 'confirmed' | 'cancelled' | 'rejected';
  userId: number;
  username?: string | null;
  chatId: number;
  contact: string;
  slotISO: string;
  summary: string;
  ts: number;
  cancelledAt?: number;
}

export function ensureSlots(options: {
  minFree?: number;
  seedDays?: number;
  maxDays?: number;
  hours?: number[];
} = {}): void {
  const {
    minFree = 10, // 5 дней * 2 слота = 10 слотов
    seedDays = 7, // Только неделя вперед
    maxDays = 7,  // Максимум неделя
    hours = [20, 22] // 20:00 и 22:00
  } = options;

  const now = nowTZ();
  const existingSlots = readJsonFile<Slot[]>('slots.json');
  const bookings = readJsonFile<Booking[]>('bookings.json');

  // Создаем множество занятых слотов
  const takenSlots = new Set(
    bookings
      .filter(b => !b.cancelledAt && b.state !== 'cancelled')
      .map(b => b.slotISO)
  );

  // Создаем Map существующих слотов для быстрого поиска
  const existingSlotsMap = new Map<string, Slot>();
  existingSlots.forEach(slot => {
    existingSlotsMap.set(slot.iso, slot);
  });

  // Генерируем слоты на seedDays вперед (только рабочие дни)
  let slots: Slot[] = [...existingSlots]; // Начинаем с существующих слотов
  let currentDate = now.startOf('day');
  
  for (let day = 0; day < seedDays; day++) {
    const date = currentDate.plus({ days: day });
    const weekday = date.weekday; // 1 = понедельник, 7 = воскресенье
    
    // Пропускаем субботу (6) и воскресенье (7)
    if (weekday === 6 || weekday === 7) {
      continue;
    }
    
    for (const hour of hours) {
      const slotTime = date.set({ hour, minute: 0, second: 0, millisecond: 0 });
      if (slotTime > now) {
        const iso = timeToISO(slotTime);
        // Добавляем слот только если его еще нет
        if (!existingSlotsMap.has(iso)) {
          slots.push({
            iso,
            taken: takenSlots.has(iso),
            takenBy: takenSlots.has(iso) ? undefined : undefined,
            takenAt: takenSlots.has(iso) ? Date.now() : undefined,
          });
        } else {
          // Обновляем статус существующего слота
          const existingSlot = existingSlotsMap.get(iso)!;
          existingSlot.taken = takenSlots.has(iso) || existingSlot.taken;
          if (takenSlots.has(iso) && !existingSlot.takenBy) {
            existingSlot.takenBy = undefined;
            existingSlot.takenAt = Date.now();
          }
        }
      }
    }
  }

  // Удаляем дубликаты и сортируем
  const uniqueSlots = new Map<string, Slot>();
  slots.forEach(slot => {
    if (!uniqueSlots.has(slot.iso)) {
      uniqueSlots.set(slot.iso, slot);
    }
  });
  slots = Array.from(uniqueSlots.values()).sort((a, b) => a.iso.localeCompare(b.iso));

  // Подсчитываем свободные слоты
  let freeSlots = slots.filter(s => !s.taken);

  // Если свободных слотов меньше minFree, добавляем дни (только рабочие)
  let daysAdded = seedDays;
  while (freeSlots.length < minFree && daysAdded < maxDays) {
    const additionalDays = Math.min(7, maxDays - daysAdded);
    for (let day = daysAdded; day < daysAdded + additionalDays; day++) {
      const date = currentDate.plus({ days: day });
      const weekday = date.weekday; // 1 = понедельник, 7 = воскресенье
      
      // Пропускаем субботу (6) и воскресенье (7)
      if (weekday === 6 || weekday === 7) {
        continue;
      }
      
      for (const hour of hours) {
        const slotTime = date.set({ hour, minute: 0, second: 0, millisecond: 0 });
        const iso = timeToISO(slotTime);
        if (!slots.find(s => s.iso === iso)) {
          slots.push({
            iso,
            taken: takenSlots.has(iso),
          });
        }
      }
    }
    daysAdded += additionalDays;
    freeSlots = slots.filter(s => !s.taken);
  }

  // Fallback: если все еще нет свободных слотов, добавляем следующий рабочий день
  if (freeSlots.length === 0) {
    let nextWorkDay = now.plus({ days: 1 }).startOf('day');
    
    // Ищем следующий рабочий день (понедельник-пятница)
    while (nextWorkDay.weekday === 6 || nextWorkDay.weekday === 7) {
      nextWorkDay = nextWorkDay.plus({ days: 1 });
    }
    
    for (const hour of hours) {
      const slotTime = nextWorkDay.set({ hour, minute: 0, second: 0, millisecond: 0 });
      const iso = timeToISO(slotTime);
      if (!slots.find(s => s.iso === iso)) {
        slots.push({
          iso,
          taken: false,
        });
      }
    }
    freeSlots = slots.filter(s => !s.taken);
  }

  // Сортируем финальный список
  slots.sort((a, b) => a.iso.localeCompare(b.iso));

  // Сохраняем слоты
  writeJsonFile('slots.json', slots);

  // Выводим лог
  const firstDate = slots.length > 0 ? DateTime.fromISO(slots[0].iso).toFormat('dd.MM') : 'N/A';
  const lastDate = slots.length > 0 ? DateTime.fromISO(slots[slots.length - 1].iso).toFormat('dd.MM') : 'N/A';
  
  console.log(`📅 Slots ready: free=${freeSlots.length} total=${slots.length} window=${firstDate}…${lastDate}`);
}

export function getAvailableSlots(): Slot[] {
  const slots = readJsonFile<Slot[]>('slots.json');
  const now = nowTZ();
  return slots.filter(slot => !slot.taken && DateTime.fromISO(slot.iso) > now);
}

export function getSlotsForDate(date: DateTime): Slot[] {
  const slots = readJsonFile<Slot[]>('slots.json');
  const targetDate = date.startOf('day');
  return slots.filter(slot => {
    const slotDate = DateTime.fromISO(slot.iso).startOf('day');
    return slotDate.toISODate() === targetDate.toISODate() && !slot.taken;
  });
}

export function getNextAvailableDays(count: number = 7, weekOffset: number = 0): DateTime[] {
  const slots = getAvailableSlots();
  const now = nowTZ();
  
  // Начинаем с текущего дня + смещение недели
  const startDate = now.startOf('day').plus({ weeks: weekOffset });
  
  const days = new Set<string>();
  
  // Получаем дни с доступными слотами, начиная с startDate
  for (let i = 0; i < 7; i++) {
    const date = startDate.plus({ days: i });
    const dateISO = date.toISODate()!;
    
    // Проверяем, есть ли свободные слоты в этот день
    const daySlots = slots.filter(slot => {
      const slotDate = DateTime.fromISO(slot.iso).startOf('day');
      return slotDate.toISODate() === date.toISODate() && !slot.taken && !slot.closed;
    });
    
    if (daySlots.length > 0) {
      days.add(dateISO);
    }
  }
  
  return Array.from(days)
    .map(iso => DateTime.fromISO(iso!))
    .sort((a, b) => a.toMillis() - b.toMillis())
    .slice(0, count);
}

// P3: Хелперы для админки
export function loadSlots(): Slot[] {
  return readJsonFile<Slot[]>('slots.json');
}

export function saveSlots(slots: Slot[]): void {
  // Сортируем по ISO перед сохранением
  const sortedSlots = [...slots].sort((a, b) => a.iso.localeCompare(b.iso));
  writeJsonFile('slots.json', sortedSlots);
}

export function slotsByDateTZ(slots: Slot[], tz: string): Map<string, Slot[]> {
  const map = new Map<string, Slot[]>();
  
  slots.forEach(slot => {
    const slotTime = DateTime.fromISO(slot.iso, { zone: tz });
    if (slotTime.isValid) {
      const dateKey = slotTime.toISODate()!;
      if (!map.has(dateKey)) {
        map.set(dateKey, []);
      }
      map.get(dateKey)!.push(slot);
    }
  });
  
  // Сортируем слоты по времени внутри каждого дня
  map.forEach(daySlots => {
    daySlots.sort((a, b) => a.iso.localeCompare(b.iso));
  });
  
  return map;
}

export function safeLabelDate(dateISO: string, tz: string): string {
  try {
    const dt = DateTime.fromISO(dateISO, { zone: tz });
    if (!dt.isValid) return 'Invalid Date';
    return dt.setLocale('ru').toFormat('dd.MM (EEE)');
  } catch {
    return 'Invalid Date';
  }
}

export function daySummary(daySlots: Slot[], tz: string, nowTZ = DateTime.now().setZone(tz)): { free: number; total: number } {
  const free = daySlots.filter(slot => {
    const slotTime = DateTime.fromISO(slot.iso, { zone: tz });
    return !slot.taken && !slot.closed && slotTime > nowTZ;
  }).length;
  
  return { free, total: daySlots.length };
}

export function toISO(dateISO: string, hhmm: string, tz: string): string {
  const [hours, minutes] = hhmm.split(':').map(Number);
  const date = DateTime.fromISO(dateISO, { zone: tz }).startOf('day');
  return date.set({ hour: hours, minute: minutes, second: 0, millisecond: 0 }).toISO()!;
}

export function isFuture(iso: string, tz: string): boolean {
  const slotTime = DateTime.fromISO(iso, { zone: tz });
  return slotTime.isValid && slotTime > DateTime.now().setZone(tz);
}

export function addSlot(dateISO: string, hhmm: string, tz: string): { ok: true } | { ok: false; reason: 'duplicate' | 'past' | 'invalid' } {
  try {
    const slotISO = toISO(dateISO, hhmm, tz);
    const slotTime = DateTime.fromISO(slotISO, { zone: tz });
    
    if (!slotTime.isValid) {
      return { ok: false, reason: 'invalid' };
    }
    
    if (!isFuture(slotISO, tz)) {
      return { ok: false, reason: 'past' };
    }
    
    const slots = loadSlots();
    if (slots.find(s => s.iso === slotISO)) {
      return { ok: false, reason: 'duplicate' };
    }
    
    slots.push({ iso: slotISO });
    saveSlots(slots);
    return { ok: true };
  } catch {
    return { ok: false, reason: 'invalid' };
  }
}

export function toggleSlot(dateISO: string, hhmm: string, tz: string, toClosed: boolean): { ok: true } | { ok: false; reason: 'notfound' } {
  try {
    const slotISO = toISO(dateISO, hhmm, tz);
    const slots = loadSlots();
    const slotIndex = slots.findIndex(s => s.iso === slotISO);
    
    if (slotIndex === -1) {
      return { ok: false, reason: 'notfound' };
    }
    
    slots[slotIndex].closed = toClosed;
    saveSlots(slots);
    return { ok: true };
  } catch {
    return { ok: false, reason: 'notfound' };
  }
}

export function deleteSlot(dateISO: string, hhmm: string, tz: string): { ok: true } | { ok: false; reason: 'taken' | 'notfound' } {
  try {
    const slotISO = toISO(dateISO, hhmm, tz);
    const slots = loadSlots();
    const slotIndex = slots.findIndex(s => s.iso === slotISO);
    
    if (slotIndex === -1) {
      return { ok: false, reason: 'notfound' };
    }
    
    const slot = slots[slotIndex];
    if (slot.taken) {
      return { ok: false, reason: 'taken' };
    }
    
    slots.splice(slotIndex, 1);
    saveSlots(slots);
    return { ok: true };
  } catch {
    return { ok: false, reason: 'notfound' };
  }
}
