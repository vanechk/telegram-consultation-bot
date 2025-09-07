import { Markup } from 'telegraf';
export declare function getAdminRootKeyboard(): Markup.Markup<import("@telegraf/types").InlineKeyboardMarkup>;
export declare function getTextsListKeyboard(): Markup.Markup<import("@telegraf/types").InlineKeyboardMarkup>;
export declare function getTextPreviewKeyboard(key: string): Markup.Markup<import("@telegraf/types").InlineKeyboardMarkup>;
export declare function getTextEditKeyboard(key: string): Markup.Markup<import("@telegraf/types").InlineKeyboardMarkup>;
export declare function getSlotsListKeyboard(filterFreeOnly: boolean, weekOffset?: number): Markup.Markup<import("@telegraf/types").InlineKeyboardMarkup>;
export declare function getDaySlotsKeyboard(dateISO: string): Markup.Markup<import("@telegraf/types").InlineKeyboardMarkup>;
export declare function getSettingsKeyboard(): Markup.Markup<import("@telegraf/types").InlineKeyboardMarkup>;
export declare function getBookingsListKeyboard(): Markup.Markup<import("@telegraf/types").InlineKeyboardMarkup>;
export declare function getBookingViewKeyboard(bookingId: string): Markup.Markup<import("@telegraf/types").InlineKeyboardMarkup>;
export declare function getMoveDaySelectionKeyboard(bookingId: string): Markup.Markup<import("@telegraf/types").InlineKeyboardMarkup>;
export declare function getMoveTimeSelectionKeyboard(bookingId: string, dateISO: string): Markup.Markup<import("@telegraf/types").InlineKeyboardMarkup>;
//# sourceMappingURL=admin_keyboards.d.ts.map