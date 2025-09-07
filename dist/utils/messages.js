import { readJsonFile, writeJsonFile } from './files.js';
export function getMessages() {
    try {
        return readJsonFile('messages.json');
    }
    catch {
        // Возвращаем значения по умолчанию если файл не найден
        return {
            welcome_text: "Привет! Я бот Аникеева Ивана, вайбкодера. Продаю его консультации по созданию ИТ-продуктов. Сайт – kursorai.ru, канал – https://t.me/kursorai",
            about_text: "🔍 Подробнее о консультации\n\nИван Аникеев — вайбкодер, делаю сайты, ботов, быстрые автоматизации, VBA-макросы и прочие сложные ИТ-продукты. Создадим прототип ИТ-продукта прямо на консультации.\n\nНа консультации вы получите:\n1) Понимание, как дальше развивать продукт\n2) Как работать в Cursor\n3) Предложение по формату 1-на-1: от идеи до результата\n\n💡 Формат: 1 час онлайн-встречи\n💰 Стоимость: 7500 ₽",
            next_steps_text: "✅ Запись создана\n\nЧто дальше: мы подтвердим время и пришлём ссылку.",
            reminderOneHour: "⏰ Напоминание: до консультации остался 1 час",
            reminderSoon: "⏰ Скоро начнется ваша консультация",
            cancelAsk: "❓ Вы уверены, что хотите отменить запись?",
            cancelDone: "❌ Ваша запись отменена"
        };
    }
}
export function saveMessages(messages) {
    writeJsonFile('messages.json', messages);
}
export function updateMessage(key, value) {
    try {
        const messages = getMessages();
        messages[key] = value;
        saveMessages(messages);
        return true;
    }
    catch {
        return false;
    }
}
export function getMessage(key) {
    const messages = getMessages();
    return messages[key] || '';
}
//# sourceMappingURL=messages.js.map