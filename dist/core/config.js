import { config } from 'dotenv';
import { z } from 'zod';
// Загружаем .env файл
config({ path: '.env' });
const envSchema = z.object({
    BOT_TOKEN: z.string().min(1, 'BOT_TOKEN не задан в .env'),
    ADMIN_ID: z.string().transform(Number),
    LOG_CHAT_ID: z.string().transform(Number),
    TIMEZONE: z.string().default('Europe/Moscow'),
    LOCALE: z.string().default('ru-RU'),
    CURRENCY: z.string().default('RUB'),
});
const parseEnv = () => {
    try {
        return envSchema.parse(process.env);
    }
    catch (error) {
        if (error instanceof z.ZodError) {
            const tokenError = error.errors.find(e => e.path[0] === 'BOT_TOKEN');
            if (tokenError) {
                console.log('BOT_TOKEN не задан в .env');
                process.exit(1);
            }
        }
        throw error;
    }
};
export const env = parseEnv();
export const botConfig = {
    token: env.BOT_TOKEN,
    adminId: env.ADMIN_ID,
    logChatId: env.LOG_CHAT_ID,
    timezone: env.TIMEZONE,
    locale: env.LOCALE,
    currency: env.CURRENCY,
    parseMode: 'HTML',
    throttleMs: 300,
};
//# sourceMappingURL=config.js.map