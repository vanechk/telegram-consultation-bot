#!/bin/bash

# Безопасный деплой через PM2
SERVER="root@5.35.93.124"
PROJECT_DIR="/root/telegram-bot"

echo "🚀 Безопасный деплой через PM2..."

# Копируем конфигурацию PM2 на сервер
echo "📤 Копируем конфигурацию PM2..."
scp ecosystem.config.js $SERVER:$PROJECT_DIR/

# Выполняем настройку на сервере
ssh $SERVER << 'EOF'
cd /root/telegram-bot

echo "📦 Устанавливаем зависимости..."
npm install

echo "🔨 Собираем проект..."
npm run build

echo "📁 Создаем директорию для логов..."
mkdir -p logs

echo "🔧 Устанавливаем PM2 глобально если не установлен..."
if ! command -v pm2 &> /dev/null; then
    npm install -g pm2
fi

echo "📝 Создаем .env файл если не существует..."
if [ ! -f .env ]; then
    cat > .env << 'ENVEOF'
BOT_TOKEN=
ADMIN_ID=0
LOG_CHAT_ID=0
TIMEZONE=Europe/Moscow
LOCALE=ru-RU
CURRENCY=RUB
ENVEOF
    echo "⚠️ Не забудьте заполнить .env файл с вашими данными!"
fi

echo "🔄 Останавливаем предыдущую версию бота (если запущена)..."
pm2 stop telegram-consultation-bot 2>/dev/null || echo "Бот не был запущен"

echo "🚀 Запускаем новую версию бота..."
pm2 start ecosystem.config.js

echo "💾 Сохраняем конфигурацию PM2..."
pm2 save

echo "🔧 Настраиваем автозапуск PM2..."
pm2 startup

echo "📊 Статус приложений:"
pm2 status

echo "📝 Логи бота:"
pm2 logs telegram-consultation-bot --lines 20
EOF

echo "✅ Деплой завершен!"
echo "📋 Для управления ботом используйте:"
echo "   pm2 status"
echo "   pm2 logs telegram-consultation-bot"
echo "   pm2 restart telegram-consultation-bot"
echo "   pm2 stop telegram-consultation-bot"
