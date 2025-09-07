import type { Booking } from './slots.js';
export declare function getBookingById(bookingId: string): Booking | null;
export declare function updateBookingState(bookingId: string, newState: 'pending' | 'confirmed' | 'rejected'): boolean;
export declare function getAdminStats(): {
    freeSlots: number;
    totalSlots: number;
    activeToday: number;
    activeWeek: number;
    totalActive: number;
};
export declare function createAdminDashboard(): string;
export declare function createUserConfirmationMessage(booking: Booking): string;
export declare function createUserRejectionMessage(booking: Booking): string;
//# sourceMappingURL=admin.d.ts.map