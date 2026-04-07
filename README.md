# Установка всех зависимостей d
npm install

# Установка браузерных бинарников Playwright 
npx playwright install
# Запуск сценария
npx playwright test Regression_sg_stag --project=chromium --ui --workers=1