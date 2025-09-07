import { DateTime } from 'luxon';
export declare function parseDate(input: string): DateTime | null;
export declare function parseTime(input: string): DateTime | null;
export declare function parseTimeRange(input: string): DateTime[];
export declare function parseDateRange(input: string): {
    start: DateTime;
    end: DateTime;
} | null;
export declare function sanitizeAllowedHtml(text: string): string;
//# sourceMappingURL=date_parser.d.ts.map