import { DateTime } from 'luxon';
import { readJsonFile, writeJsonFile } from '../utils/files.js';
import { formatContact } from '../utils/html.js';
export function createBooking(data) {
    const booking = {
        id: `booking_${Date.now()}_${data.userId}`,
        state: 'pending',
        userId: data.userId,
        username: data.username,
        chatId: data.chatId,
        contact: formatContact(data.contact),
        slotISO: data.slotISO,
        summary: data.summary,
        ts: Date.now(),
    };
    const bookings = readJsonFile('bookings.json');
    bookings.push(booking);
    writeJsonFile('bookings.json', bookings);
    // Помечаем слот как занятый
    markSlotAsTaken(data.slotISO, data.userId);
    return booking;
}
export function markSlotAsTaken(slotISO, userId) {
    const slots = readJsonFile('slots.json');
    const slot = slots.find(s => s.iso === slotISO);
    if (slot) {
        slot.taken = true;
        slot.takenBy = userId;
        slot.takenAt = Date.now();
        writeJsonFile('slots.json', slots);
    }
}
export function markSlotAsFree(slotISO) {
    const slots = readJsonFile('slots.json');
    const slot = slots.find(s => s.iso === slotISO);
    if (slot) {
        slot.taken = false;
        delete slot.takenBy;
        delete slot.takenAt;
        writeJsonFile('slots.json', slots);
    }
}
export function getUserActiveBooking(userId) {
    const bookings = readJsonFile('bookings.json');
    const now = DateTime.now();
    return bookings.find(booking => booking.userId === userId &&
        !booking.cancelledAt &&
        booking.state !== 'cancelled' &&
        DateTime.fromISO(booking.slotISO) > now) || null;
}
export function cancelBooking(bookingId) {
    const bookings = readJsonFile('bookings.json');
    const booking = bookings.find(b => b.id === bookingId);
    if (booking && !booking.cancelledAt) {
        booking.state = 'cancelled';
        booking.cancelledAt = Date.now();
        // Освобождаем слот
        markSlotAsFree(booking.slotISO);
        writeJsonFile('bookings.json', bookings);
        return true;
    }
    return false;
}
export function getBookingById(bookingId) {
    const bookings = readJsonFile('bookings.json');
    return bookings.find(b => b.id === bookingId) || null;
}
export function isSlotAvailable(slotISO) {
    const slots = readJsonFile('slots.json');
    const slot = slots.find(s => s.iso === slotISO);
    return slot ? !slot.taken : false;
}
export function getAlternativeSlots(slotISO, count = 3) {
    const slots = readJsonFile('slots.json');
    const now = DateTime.now();
    return slots
        .filter(slot => !slot.taken && DateTime.fromISO(slot.iso) > now)
        .sort((a, b) => a.iso.localeCompare(b.iso))
        .slice(0, count)
        .map(slot => slot.iso);
}
// P3: Админские функции для работы с записями
export function loadBookings() {
    return readJsonFile('bookings.json');
}
export function saveBookings(bookings) {
    writeJsonFile('bookings.json', bookings);
}
export function listActiveUpcoming(limit = 10) {
    const bookings = loadBookings();
    const now = DateTime.now();
    return bookings
        .filter(booking => !booking.cancelledAt &&
        (booking.state === 'pending' || booking.state === 'confirmed') &&
        DateTime.fromISO(booking.slotISO) > now)
        .sort((a, b) => a.slotISO.localeCompare(b.slotISO))
        .slice(0, limit);
}
export function findBooking(id) {
    const bookings = loadBookings();
    return bookings.find(b => b.id === id) || null;
}
export function updateBookingState(id, state) {
    const bookings = loadBookings();
    const bookingIndex = bookings.findIndex(b => b.id === id);
    if (bookingIndex === -1)
        return false;
    bookings[bookingIndex].state = state;
    if (state === 'cancelled' || state === 'rejected') {
        bookings[bookingIndex].cancelledAt = Date.now();
    }
    saveBookings(bookings);
    return true;
}
export function moveBooking(bookingId, newSlotISO) {
    const bookings = loadBookings();
    const bookingIndex = bookings.findIndex(b => b.id === bookingId);
    if (bookingIndex === -1)
        return false;
    const booking = bookings[bookingIndex];
    const oldSlotISO = booking.slotISO;
    // Освобождаем старый слот
    markSlotAsFree(oldSlotISO);
    // Занимаем новый слот
    markSlotAsTaken(newSlotISO, booking.userId);
    // Обновляем запись
    booking.slotISO = newSlotISO;
    saveBookings(bookings);
    return true;
}
//# sourceMappingURL=booking.js.map