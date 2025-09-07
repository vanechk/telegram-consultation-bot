import type { Booking } from './slots.js';
export declare function createBooking(data: {
    userId: number;
    username?: string | null;
    chatId: number;
    contact: string;
    slotISO: string;
    summary: string;
}): Booking;
export declare function markSlotAsTaken(slotISO: string, userId: number): void;
export declare function markSlotAsFree(slotISO: string): void;
export declare function getUserActiveBooking(userId: number): Booking | null;
export declare function cancelBooking(bookingId: string): boolean;
export declare function getBookingById(bookingId: string): Booking | null;
export declare function isSlotAvailable(slotISO: string): boolean;
export declare function getAlternativeSlots(slotISO: string, count?: number): string[];
export declare function loadBookings(): Booking[];
export declare function saveBookings(bookings: Booking[]): void;
export declare function listActiveUpcoming(limit?: number): Booking[];
export declare function findBooking(id: string): Booking | null;
export declare function updateBookingState(id: string, state: 'pending' | 'confirmed' | 'rejected' | 'cancelled'): boolean;
export declare function moveBooking(bookingId: string, newSlotISO: string): boolean;
//# sourceMappingURL=booking.d.ts.map