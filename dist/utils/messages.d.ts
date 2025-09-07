export interface MessagesData {
    welcome_text: string;
    about_text: string;
    next_steps_text: string;
    reminderOneHour: string;
    reminderSoon: string;
    cancelAsk: string;
    cancelDone: string;
}
export declare function getMessages(): MessagesData;
export declare function saveMessages(messages: MessagesData): void;
export declare function updateMessage(key: keyof MessagesData, value: string): boolean;
export declare function getMessage(key: keyof MessagesData): string;
//# sourceMappingURL=messages.d.ts.map