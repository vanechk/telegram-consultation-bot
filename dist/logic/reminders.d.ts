import type { Booking } from './slots.js';
export interface BookingWithReminders extends Booking {
    remindedOneHour?: boolean;
    remindedCatchUp?: boolean;
    reminderSuppressed?: boolean;
    lastReminderErrorAt?: number;
}
export declare function startReminderSystem(bot: any): void;
export declare function stopReminderSystem(): void;
export declare function createReminderMessages(): {
    oneHour: string;
    soon: string;
};
//# sourceMappingURL=reminders.d.ts.map