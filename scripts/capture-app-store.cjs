const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const baseUrl = process.env.APP_URL || 'http://localhost:8081';
const outputRoot = path.resolve(__dirname, '../artifacts/app-store/raw');
const browserExecutable = process.env.CHROMIUM_EXECUTABLE
  || '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser';

const question = {
  question: 'Qual era a profissão de Lucas?',
  options: ['Carpinteiro', 'Médico', 'Pescador', 'Cobrador'],
  correct: 1,
  difficulty: 'easy',
};

function gamePath() {
  const params = new URLSearchParams({
    teams: JSON.stringify([{ id: 0, name: 'Você', score: 0 }]),
    questions: JSON.stringify(Array.from({ length: 10 }, () => question)),
  });
  return `/game?${params}`;
}

function resultPath() {
  const params = new URLSearchParams({
    teams: JSON.stringify([{ id: 0, name: 'Você', score: 90 }]),
    missed: JSON.stringify([question]),
    total: '10',
    daily: '1',
  });
  return `/result?${params}`;
}

const screens = [
  { name: '01-home', route: '/', ready: 'Iniciar batalha' },
  { name: '02-setup', route: '/setup', ready: 'Começar duelo', prepare: async (page) => {
    await page.getByPlaceholder('Seu nome').fill('Você');
    await page.getByText('Prepare seu duelo').click();
  } },
  { name: '03-game', route: gamePath(), ready: question.question },
  { name: '04-result', route: resultPath(), ready: 'DESAFIO CONCLUÍDO', delay: 900 },
  { name: '05-verse', route: '/verse?date=20260929', ready: 'Compartilhar versículo' },
];

async function main() {
  const browser = await chromium.launch({
    executablePath: browserExecutable,
    headless: true,
    args: ['--no-sandbox'],
  });
  try {
    for (const device of [
      { name: 'iphone-6.5', width: 428, height: 926, dpr: 3 },
      { name: 'ipad-13', width: 1032, height: 1376, dpr: 2 },
    ]) {
      const directory = path.join(outputRoot, device.name);
      fs.mkdirSync(directory, { recursive: true });
      const context = await browser.newContext({
        viewport: { width: device.width, height: device.height },
        deviceScaleFactor: device.dpr,
        colorScheme: 'dark',
        locale: 'pt-BR',
      });
      for (const screen of screens) {
        const page = await context.newPage();
        await page.goto(`${baseUrl}${screen.route}`, { waitUntil: 'networkidle' });
        await page.getByText(screen.ready, { exact: false }).first().waitFor();
        if (screen.prepare) await screen.prepare(page);
        await page.evaluate(() => document.fonts.ready);
        if (screen.delay) await page.waitForTimeout(screen.delay);
        const file = path.join(directory, `${screen.name}.png`);
        await page.screenshot({ path: file });
        process.stdout.write(`${file}\n`);
        await page.close();
      }
      await context.close();
    }
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
