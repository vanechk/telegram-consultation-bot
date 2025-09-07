import { createAdminDashboard } from './admin.js';
import { createTextsList } from './text_editor.js';
import { createSlotsList } from './slots_management.js';
export function createMainDashboard() {
    const html = '<b>🎛️ Админ-панель</b>\n\nВыберите раздел для управления:';
    const keyboard = {
        inline_keyboard: [
            [{ text: '📝 Тексты', callback_data: 'admin:section:texts' }],
            [{ text: '📅 Слоты', callback_data: 'admin:section:slots' }],
            [{ text: '📋 Записи', callback_data: 'admin:section:bookings' }],
            [{ text: '⚙️ Настройки', callback_data: 'admin:section:settings' }],
            [{ text: '🏠 Меню', callback_data: 'menu' }]
        ]
    };
    return { html, keyboard };
}
export function createBookingsDashboard() {
    const html = '<b>📋 Управление записями</b>\n\nФункция в разработке.';
    const keyboard = {
        inline_keyboard: [
            [{ text: '◀ Назад', callback_data: 'admin:section:main' }]
        ]
    };
    return { html, keyboard };
}
export function createSettingsDashboard() {
    const html = '<b>⚙️ Настройки</b>\n\nФункция в разработке.';
    const keyboard = {
        inline_keyboard: [
            [{ text: '◀ Назад', callback_data: 'admin:section:main' }]
        ]
    };
    return { html, keyboard };
}
export function getDashboardBySection(section) {
    switch (section) {
        case 'texts':
            return createTextsList();
        case 'slots':
            return createSlotsList();
        case 'bookings':
            return createBookingsDashboard();
        case 'settings':
            return createSettingsDashboard();
        default:
            return createMainDashboard();
    }
}
//# sourceMappingURL=admin_dashboard.js.map