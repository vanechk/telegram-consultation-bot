import { DateTime } from 'luxon';
import { botConfig } from '../core/config.js';
import { loadSlots, slotsByDateTZ, safeLabelDate, daySummary, addSlot } from './slots.js';
export function getSlotsList(filterFreeOnly, weekOffset = 0) {
    const now = DateTime.now().setZone(botConfig.timezone);
    const startOfWeek = now.startOf('week').plus({ weeks: weekOffset });
    const endOfWeek = startOfWeek.plus({ days: 6 });
    let html = '<b>📅 Управление слотами</b>\n\n';
    html += `<b>Неделя ${startOfWeek.toFormat('dd.MM')}–${endOfWeek.toFormat('dd.MM')}</b>\n\n`;
    const slots = loadSlots();
    const slotsByDate = slotsByDateTZ(slots, botConfig.timezone);
    for (let i = 0; i < 7; i++) {
        const date = startOfWeek.plus({ days: i });
        const dateISO = date.toISODate();
        const daySlots = slotsByDate.get(dateISO) || [];
        const summary = daySummary(daySlots, botConfig.timezone, now);
        if (!filterFreeOnly || summary.free > 0) {
            const label = safeLabelDate(dateISO, botConfig.timezone);
            html += `${label} — свободно ${summary.free} / всего ${summary.total}\n`;
        }
    }
    return html;
}
export function getDaySlots(dateISO) {
    const slots = loadSlots();
    const slotsByDate = slotsByDateTZ(slots, botConfig.timezone);
    const daySlots = slotsByDate.get(dateISO) || [];
    const now = DateTime.now().setZone(botConfig.timezone);
    const summary = daySummary(daySlots, botConfig.timezone, now);
    const label = safeLabelDate(dateISO, botConfig.timezone);
    let html = `<b>📅 ${label}</b>\n`;
    html += `Свободно: ${summary.free} / всего: ${summary.total}\n\n`;
    html += '<i>Чтобы добавить новые слоты — вернитесь в «Слоты» → «➕ Добавить текстом».</i>\n\n';
    daySlots.forEach(slot => {
        const slotTime = DateTime.fromISO(slot.iso, { zone: botConfig.timezone });
        const timeStr = slotTime.toFormat('HH:mm');
        if (slot.taken) {
            html += `🔒 Занят — ${timeStr}\n`;
        }
        else if (slot.closed) {
            html += `× Закрыт — ${timeStr}\n`;
        }
        else {
            html += `• Свободен — ${timeStr}\n`;
        }
    });
    return html;
}
export function parseSlotInput(input) {
    const lines = input.trim().split('\n').filter(line => line.trim());
    const slots = [];
    let added = 0, duplicates = 0, past = 0, invalid = 0;
    for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed)
            continue;
        try {
            // Формат 1: ДД.ММ.ГГГГ ЧЧ:ММ
            const singleMatch = trimmed.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})\s+(\d{1,2}):(\d{2})$/);
            if (singleMatch) {
                const [, day, month, year, hour, minute] = singleMatch;
                const date = DateTime.fromObject({
                    day: parseInt(day),
                    month: parseInt(month),
                    year: parseInt(year),
                    hour: parseInt(hour),
                    minute: parseInt(minute)
                }, { zone: botConfig.timezone });
                if (date.isValid) {
                    const result = addSlot(date.toISODate(), `${hour.padStart(2, '0')}:${minute}`, botConfig.timezone);
                    if (result.ok) {
                        added++;
                        slots.push({ dateISO: date.toISODate(), hhmm: `${hour.padStart(2, '0')}:${minute}` });
                    }
                    else if (result.reason === 'duplicate') {
                        duplicates++;
                    }
                    else if (result.reason === 'past') {
                        past++;
                    }
                    else {
                        invalid++;
                    }
                }
                else {
                    invalid++;
                }
                continue;
            }
            // Формат 2: ДД.ММ.ГГГГ ЧЧ:ММ, ЧЧ:ММ, ...
            const multiMatch = trimmed.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})\s+([\d:, ]+)$/);
            if (multiMatch) {
                const [, day, month, year, timesStr] = multiMatch;
                const times = timesStr.split(',').map(t => t.trim());
                const date = DateTime.fromObject({
                    day: parseInt(day),
                    month: parseInt(month),
                    year: parseInt(year)
                }, { zone: botConfig.timezone });
                if (date.isValid) {
                    for (const timeStr of times) {
                        const timeMatch = timeStr.match(/^(\d{1,2}):(\d{2})$/);
                        if (timeMatch) {
                            const [, hour, minute] = timeMatch;
                            const result = addSlot(date.toISODate(), `${hour.padStart(2, '0')}:${minute}`, botConfig.timezone);
                            if (result.ok) {
                                added++;
                                slots.push({ dateISO: date.toISODate(), hhmm: `${hour.padStart(2, '0')}:${minute}` });
                            }
                            else if (result.reason === 'duplicate') {
                                duplicates++;
                            }
                            else if (result.reason === 'past') {
                                past++;
                            }
                            else {
                                invalid++;
                            }
                        }
                        else {
                            invalid++;
                        }
                    }
                }
                else {
                    invalid++;
                }
                continue;
            }
            // Формат 3: ДД.ММ.ГГГГ-ДД.ММ.ГГГГ ЧЧ:ММ
            const rangeMatch = trimmed.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})-(\d{1,2})\.(\d{1,2})\.(\d{4})\s+(\d{1,2}):(\d{2})$/);
            if (rangeMatch) {
                const [, startDay, startMonth, startYear, endDay, endMonth, endYear, hour, minute] = rangeMatch;
                const startDate = DateTime.fromObject({
                    day: parseInt(startDay),
                    month: parseInt(startMonth),
                    year: parseInt(startYear)
                }, { zone: botConfig.timezone });
                const endDate = DateTime.fromObject({
                    day: parseInt(endDay),
                    month: parseInt(endMonth),
                    year: parseInt(endYear)
                }, { zone: botConfig.timezone });
                if (startDate.isValid && endDate.isValid) {
                    let currentDate = startDate;
                    while (currentDate <= endDate) {
                        const result = addSlot(currentDate.toISODate(), `${hour.padStart(2, '0')}:${minute}`, botConfig.timezone);
                        if (result.ok) {
                            added++;
                            slots.push({ dateISO: currentDate.toISODate(), hhmm: `${hour.padStart(2, '0')}:${minute}` });
                        }
                        else if (result.reason === 'duplicate') {
                            duplicates++;
                        }
                        else if (result.reason === 'past') {
                            past++;
                        }
                        else {
                            invalid++;
                        }
                        currentDate = currentDate.plus({ days: 1 });
                    }
                }
                else {
                    invalid++;
                }
                continue;
            }
            // Формат 4: ДД.ММ.ГГГГ-ДД.ММ.ГГГГ ЧЧ:ММ, ЧЧ:ММ, ...
            const rangeMultiMatch = trimmed.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})-(\d{1,2})\.(\d{1,2})\.(\d{4})\s+([\d:, ]+)$/);
            if (rangeMultiMatch) {
                const [, startDay, startMonth, startYear, endDay, endMonth, endYear, timesStr] = rangeMultiMatch;
                const times = timesStr.split(',').map(t => t.trim());
                const startDate = DateTime.fromObject({
                    day: parseInt(startDay),
                    month: parseInt(startMonth),
                    year: parseInt(startYear)
                }, { zone: botConfig.timezone });
                const endDate = DateTime.fromObject({
                    day: parseInt(endDay),
                    month: parseInt(endMonth),
                    year: parseInt(endYear)
                }, { zone: botConfig.timezone });
                if (startDate.isValid && endDate.isValid) {
                    let currentDate = startDate;
                    while (currentDate <= endDate) {
                        for (const timeStr of times) {
                            const timeMatch = timeStr.match(/^(\d{1,2}):(\d{2})$/);
                            if (timeMatch) {
                                const [, hour, minute] = timeMatch;
                                const result = addSlot(currentDate.toISODate(), `${hour.padStart(2, '0')}:${minute}`, botConfig.timezone);
                                if (result.ok) {
                                    added++;
                                    slots.push({ dateISO: currentDate.toISODate(), hhmm: `${hour.padStart(2, '0')}:${minute}` });
                                }
                                else if (result.reason === 'duplicate') {
                                    duplicates++;
                                }
                                else if (result.reason === 'past') {
                                    past++;
                                }
                                else {
                                    invalid++;
                                }
                            }
                            else {
                                invalid++;
                            }
                        }
                        currentDate = currentDate.plus({ days: 1 });
                    }
                }
                else {
                    invalid++;
                }
                continue;
            }
            // Если не подошел ни один формат
            invalid++;
        }
        catch {
            invalid++;
        }
    }
    return { success: true, added, duplicates, past, invalid, slots };
}
//# sourceMappingURL=slots_management.js.map