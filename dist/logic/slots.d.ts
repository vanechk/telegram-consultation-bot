import { DateTime } from 'luxon';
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
export declare function ensureSlots(options?: {
    minFree?: number;
    seedDays?: number;
    maxDays?: number;
    hours?: number[];
}): void;
export declare function getAvailableSlots(): Slot[];
export declare function getSlotsForDate(date: DateTime): Slot[];
export declare function getNextAvailableDays(count?: number, weekOffset?: number): DateTime[];
export declare function loadSlots(): Slot[];
export declare function saveSlots(slots: Slot[]): void;
export declare function slotsByDateTZ(slots: Slot[], tz: string): Map<string, Slot[]>;
export declare function safeLabelDate(dateISO: string, tz: string): string;
export declare function daySummary(daySlots: Slot[], tz: string, nowTZ?: DateTime<true> | DateTime<false>): {
    free: number;
    total: number;
};
export declare function toISO(dateISO: string, hhmm: string, tz: string): string;
export declare function isFuture(iso: string, tz: string): boolean;
export declare function addSlot(dateISO: string, hhmm: string, tz: string): {
    ok: true;
} | {
    ok: false;
    reason: 'duplicate' | 'past' | 'invalid';
};
export declare function toggleSlot(dateISO: string, hhmm: string, tz: string, toClosed: boolean): {
    ok: true;
} | {
    ok: false;
    reason: 'notfound';
};
export declare function deleteSlot(dateISO: string, hhmm: string, tz: string): {
    ok: true;
} | {
    ok: false;
    reason: 'taken' | 'notfound';
};
//# sourceMappingURL=slots.d.ts.map