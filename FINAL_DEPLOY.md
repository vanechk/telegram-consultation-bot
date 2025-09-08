# Финальная инструкция по деплою

## Все файлы уже скопированы на сервер!

### Теперь выполните следующие команды на сервере:

```bash
# 1. Подключитесь к серверу
ssh root@5.35.93.124

# 2. Перейдите в директорию проекта
cd /root/telegram-bot

# 3. Установите зависимости и соберите проект
npm install
npm run build

# 4. Установите PM2 (если не установлен)
npm install -g pm2

# 5. Создайте .env файл с вашими данными
nano .env
# Добавьте:
# BOT_TOKEN=ваш_токен_бота
# ADMIN_ID=ваш_telegram_id
# LOG_CHAT_ID=ваш_chat_id_для_логов
# TIMEZONE=Europe/Moscow
# LOCALE=ru-RU
# CURRENCY=RUB

# 6. Создайте директорию для логов
mkdir -p logs

# 7. Остановите предыдущую версию (если запущена)
pm2 stop telegram-consultation-bot

# 8. Запустите новую версию
pm2 start dist/core/index.js --name telegram-consultation-bot

# 9. Сохраните конфигурацию PM2
pm2 save
pm2 startup

# 10. Проверьте статус
pm2 status
pm2 logs telegram-consultation-bot
```

### Полезные команды для управления:
- `pm2 status` - статус всех процессов
- `pm2 logs telegram-consultation-bot` - логи бота
- `pm2 restart telegram-consultation-bot` - перезапуск
- `pm2 stop telegram-consultation-bot` - остановка
- `pm2 delete telegram-consultation-bot` - удаление из PM2

### Если нужно обновить код:
1. Внесите изменения локально
2. Выполните: `rsync -avz --exclude 'node_modules' --exclude '.git' --exclude 'dist' ./ root@5.35.93.124:/root/telegram-bot/`
3. На сервере: `cd /root/telegram-bot && npm run build && pm2 restart telegram-consultation-bot`
