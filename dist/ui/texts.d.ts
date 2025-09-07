import { DateTime } from 'luxon';
import type { Booking } from '../logic/slots.js';
export declare const messages: {
    welcome: string;
    mainMenu: string;
    about: string;
    contactRequest: string;
    contactReceived: (contact: string) => string;
    requestPrompt: string;
    requestReminder: string;
    requestReceived: string;
    confirmation: (data: {
        date: DateTime;
        time: DateTime;
        contact: string;
        request: string;
    }) => string;
    bookingSuccess: (date: DateTime, time: DateTime) => string;
    myBooking: (booking: Booking) => string;
    noBookings: string;
    slotUnavailable: string;
    alternatives: (alternatives: string[]) => string;
    bookingCancelled: string;
    help: string;
};
//# sourceMappingURL=texts.d.ts.map