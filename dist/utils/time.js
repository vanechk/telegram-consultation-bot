import { DateTime } from 'luxon';
import { botConfig } from '../core/config.js';
export function nowTZ() {
    return DateTime.now().setZone(botConfig.timezone);
}
export function formatDate(date) {
    return date.setZone(botConfig.timezone).toFormat('dd.MM.yyyy');
}
export function formatTime(date) {
    return date.setZone(botConfig.timezone).toFormat('HH:mm');
}
export function formatDateTime(date) {
    return date.setZone(botConfig.timezone).toFormat('dd.MM.yyyy, HH:mm');
}
export function parseISO(iso) {
    return DateTime.fromISO(iso).setZone(botConfig.timezone);
}
export function toISO(date) {
    return date.toISO();
}
export function isToday(date) {
    const today = nowTZ().startOf('day');
    return date.startOf('day').equals(today);
}
export function isTomorrow(date) {
    const tomorrow = nowTZ().plus({ days: 1 }).startOf('day');
    return date.startOf('day').equals(tomorrow);
}
export function getDayLabel(date) {
    if (isToday(date)) {
        return 'Сегодня';
    }
    if (isTomorrow(date)) {
        return 'Завтра';
    }
    return formatDate(date);
}
//# sourceMappingURL=time.js.map