import { DateTime } from 'luxon';
export declare function nowTZ(): DateTime;
export declare function formatDate(date: DateTime): string;
export declare function formatTime(date: DateTime): string;
export declare function formatDateTime(date: DateTime): string;
export declare function parseISO(iso: string): DateTime;
export declare function toISO(date: DateTime): string;
export declare function isToday(date: DateTime): boolean;
export declare function isTomorrow(date: DateTime): boolean;
export declare function getDayLabel(date: DateTime): string;
//# sourceMappingURL=time.d.ts.map