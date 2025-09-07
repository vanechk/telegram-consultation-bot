import { DateTime } from 'luxon';
import { nowTZ } from './time.js';
import { botConfig } from '../core/config.js';
export function parseDate(input) {
    const now = nowTZ();
    const inputLower = input.toLowerCase().trim();
    // Специальные случаи
    if (inputLower === 'сегодня') {
        return now.startOf('day');
    }
    if (inputLower === 'завтра') {
        return now.plus({ days: 1 }).startOf('day');
    }
    // Дни недели (ближайший)
    const weekDays = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];
    const weekDayIndex = weekDays.findIndex(day => inputLower.includes(day));
    if (weekDayIndex !== -1) {
        const targetDay = now.startOf('week').plus({ days: weekDayIndex });
        return targetDay < now ? targetDay.plus({ weeks: 1 }) : targetDay;
    }
    // ДД.ММ
    const ddmmMatch = input.match(/^(\d{1,2})\.(\d{1,2})$/);
    if (ddmmMatch) {
        const day = parseInt(ddmmMatch[1]);
        const month = parseInt(ddmmMatch[2]);
        const year = now.year;
        return DateTime.fromObject({ year, month, day }, { zone: botConfig.timezone });
    }
    // ДД.ММ ЧЧ:ММ
    const ddmmhhmmMatch = input.match(/^(\d{1,2})\.(\d{1,2})\s+(\d{1,2}):(\d{2})$/);
    if (ddmmhhmmMatch) {
        const day = parseInt(ddmmhhmmMatch[1]);
        const month = parseInt(ddmmhhmmMatch[2]);
        const hour = parseInt(ddmmhhmmMatch[3]);
        const minute = parseInt(ddmmhhmmMatch[4]);
        const year = now.year;
        return DateTime.fromObject({ year, month, day, hour, minute }, { zone: botConfig.timezone });
    }
    // YYYY-MM-DD
    const isoMatch = input.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (isoMatch) {
        const year = parseInt(isoMatch[1]);
        const month = parseInt(isoMatch[2]);
        const day = parseInt(isoMatch[3]);
        return DateTime.fromObject({ year, month, day }, { zone: botConfig.timezone });
    }
    return null;
}
export function parseTime(input) {
    const now = nowTZ();
    const inputLower = input.toLowerCase().trim();
    // ЧЧ:ММ
    const hhmmMatch = input.match(/^(\d{1,2}):(\d{2})$/);
    if (hhmmMatch) {
        const hour = parseInt(hhmmMatch[1]);
        const minute = parseInt(hhmmMatch[2]);
        return now.set({ hour, minute, second: 0, millisecond: 0 });
    }
    // ЧЧ (округлить до :00)
    const hhMatch = input.match(/^(\d{1,2})$/);
    if (hhMatch) {
        const hour = parseInt(hhMatch[1]);
        return now.set({ hour, minute: 0, second: 0, millisecond: 0 });
    }
    return null;
}
export function parseTimeRange(input) {
    const now = nowTZ();
    const times = [];
    // Поддержка диапазонов с шагом: "10-18 step 2h", "11–19 step 2h"
    const rangeStepMatch = input.match(/^(\d{1,2})[–-](\d{1,2})\s+step\s+(\d+)h?$/);
    if (rangeStepMatch) {
        const startHour = parseInt(rangeStepMatch[1]);
        const endHour = parseInt(rangeStepMatch[2]);
        const stepHours = parseInt(rangeStepMatch[3]);
        for (let hour = startHour; hour <= endHour; hour += stepHours) {
            const time = now.set({ hour, minute: 0, second: 0, millisecond: 0 });
            if (time > now) {
                times.push(time);
            }
        }
        return times;
    }
    // Простые времена через пробел/запятую
    const timeStrings = input.split(/[\s,]+/).filter(s => s.trim());
    for (const timeStr of timeStrings) {
        const time = parseTime(timeStr.trim());
        if (time && time > now) {
            times.push(time);
        }
    }
    return times;
}
export function parseDateRange(input) {
    const now = nowTZ();
    const inputLower = input.toLowerCase().trim();
    // Диапазон: ДД.ММ–ДД.ММ
    const rangeMatch = input.match(/^(\d{1,2})\.(\d{1,2})[–-](\d{1,2})\.(\d{1,2})$/);
    if (rangeMatch) {
        const startDay = parseInt(rangeMatch[1]);
        const startMonth = parseInt(rangeMatch[2]);
        const endDay = parseInt(rangeMatch[3]);
        const endMonth = parseInt(rangeMatch[4]);
        const year = now.year;
        const start = DateTime.fromObject({ year, month: startMonth, day: startDay }, { zone: botConfig.timezone });
        const end = DateTime.fromObject({ year, month: endMonth, day: endDay }, { zone: botConfig.timezone });
        return { start, end };
    }
    // Одна дата (7 дней от неё)
    const singleDate = parseDate(input);
    if (singleDate) {
        return { start: singleDate, end: singleDate.plus({ days: 6 }) };
    }
    return null;
}
export function sanitizeAllowedHtml(text) {
    // Разрешенные теги: b, i, u, s, code, a href, br
    const allowedTags = ['b', 'i', 'u', 's', 'code', 'a', 'br'];
    // Простая санитизация - убираем все теги кроме разрешенных
    let sanitized = text;
    // Убираем все теги кроме разрешенных
    sanitized = sanitized.replace(/<\/?([^>]+)>/g, (match, tagName) => {
        const tag = tagName.split(' ')[0].toLowerCase();
        if (allowedTags.includes(tag)) {
            return match;
        }
        return '';
    });
    // Экранируем HTML символы в тексте
    sanitized = sanitized
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    // Восстанавливаем разрешенные теги
    sanitized = sanitized
        .replace(/&lt;(\/?)(b|i|u|s|code|br)&gt;/g, '<$1$2>')
        .replace(/&lt;a\s+href="([^"]*)"&gt;/g, '<a href="$1">')
        .replace(/&lt;\/a&gt;/g, '</a>');
    return sanitized;
}
//# sourceMappingURL=date_parser.js.map