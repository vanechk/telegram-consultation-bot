import { Markup } from 'telegraf';
import { DateTime } from 'luxon';
export declare function withAdminBtn(ctx: any, keyboard: any[][]): any[][];
export declare function getMainMenuKeyboard(ctx?: any): Markup.Markup<import("@telegraf/types").InlineKeyboardMarkup>;
export declare function getAboutKeyboard(ctx?: any): Markup.Markup<import("@telegraf/types").InlineKeyboardMarkup>;
export declare function getDaySelectionKeyboard(ctx?: any, weekOffset?: number): Markup.Markup<import("@telegraf/types").InlineKeyboardMarkup>;
export declare function getTimeSelectionKeyboard(date: DateTime, ctx?: any): Markup.Markup<import("@telegraf/types").InlineKeyboardMarkup>;
export declare function getContactKeyboard(hasUsername: boolean): Markup.Markup<import("@telegraf/types").InlineKeyboardMarkup>;
export declare function getRequestKeyboard(): Markup.Markup<import("@telegraf/types").InlineKeyboardMarkup>;
export declare function getConfirmationKeyboard(ctx?: any): Markup.Markup<import("@telegraf/types").InlineKeyboardMarkup>;
export declare function getBookingSuccessKeyboard(ctx?: any): Markup.Markup<import("@telegraf/types").InlineKeyboardMarkup>;
export declare function getMyBookingKeyboard(ctx?: any): Markup.Markup<import("@telegraf/types").InlineKeyboardMarkup>;
export declare function getCancelConfirmationKeyboard(): Markup.Markup<import("@telegraf/types").InlineKeyboardMarkup>;
export declare function getPhoneKeyboard(): Markup.Markup<import("@telegraf/types").ReplyKeyboardMarkup>;
//# sourceMappingURL=keyboards.d.ts.map