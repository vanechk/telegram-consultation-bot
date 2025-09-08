module.exports = {
  apps: [{
    name: 'telegram-consultation-bot',
    script: 'dist/core/index.js',
    cwd: '/root/telegram-bot',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production'
    },
    error_file: '/root/telegram-bot/logs/err.log',
    out_file: '/root/telegram-bot/logs/out.log',
    log_file: '/root/telegram-bot/logs/combined.log',
    time: true
  }]
};
