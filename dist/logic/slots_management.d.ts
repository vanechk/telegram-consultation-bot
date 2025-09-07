export declare function getSlotsList(filterFreeOnly: boolean, weekOffset?: number): string;
export declare function getDaySlots(dateISO: string): string;
export declare function parseSlotInput(input: string): {
    success: boolean;
    added: number;
    duplicates: number;
    past: number;
    invalid: number;
    slots: Array<{
        dateISO: string;
        hhmm: string;
    }>;
};
//# sourceMappingURL=slots_management.d.ts.map