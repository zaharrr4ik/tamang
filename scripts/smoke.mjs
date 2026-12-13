// Run against a disposable, local Vite instance. Telegram is not needed.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createServer } from 'vite';
const server = await createServer({ server: { host: '127.0.0.1', port: 0, open: false } });
const b = await chromium.launch();
try {
  await server.listen();
  const p = await b.newPage({ viewport: { width: 320, height: 540 } });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (msg) => {
    if (msg.type() === 'error' && !msg.text().includes('ERR_FAILED'))
      errors.push(msg.text().slice(0, 220));
  });
  p.setDefaultTimeout(3500);
  const tap = (t) => p.getByText(t, { exact: true }).first().click();
  const label = (s) =>
    ['Слой', 'Эмоция', 'При клике', 'Реакция'].includes(s)
      ? p
          .locator('.inspector label')
          .filter({ hasText: new RegExp('^' + s) })
          .locator('select')
          .first()
      : p.getByLabel(s, { exact: true }).first();
  const pet = () => p.evaluate(() => JSON.parse(localStorage.getItem('tamang.pet')).state);
  const current = () =>
    p.evaluate(() => {
      const s = st.useLessonStore.getState();
      return [s.currentTaskIndex, s.attempts, s.status, s.answerRun];
    });
  const scene = () => p.evaluate(() => st.useLessonStore.getState().lessons[0].tasks[0].scene);
  const open = async () => {
    await label('Открыть приложение').click();
    await p.evaluate(async () => {
      window.st = await import('/src/store/index.ts');
    });
  };
  const learn = async () => {
    await tap('На болото');
    await p.evaluate(() => st.useLessonStore.getState().startLesson('lesson-demo-mix'));
    await p.locator('.lesson-board').waitFor();
  };
  await p.route('https://telegram.org/**', (r) =>
    r.fulfill({ contentType: 'application/javascript', body: '' }),
  );
  await p.goto(server.resolvedUrls.local[0], { timeout: 15000 });
  await open();
  const semantic = await p.evaluate(async () => {
    const { directScene } = await import('/src/features/lesson/sceneDirector.ts');
    const { parseLessonsFromJson } = await import('/src/data/lessonJson.ts');
    const { lessons } = await import('/src/data/lessons.ts');
    const task = lessons[0].tasks[0];
    const actor = (t, status = 'assembling', run = 0) =>
      directScene(t, status, run).frogs[0].emotion;
    const manual = { frogs: [], props: [] };
    return [
      actor({ ...task, targetWord: 'coffee' }),
      actor({ ...task, targetWord: 'train' }),
      actor(task, 'wrong'),
      actor(task, 'correct', 3),
      directScene({ ...task, scene: manual }, 'wrong', 0) === manual,
      parseLessonsFromJson(JSON.stringify(lessons)).ok,
    ];
  });
  assert.deepEqual(semantic, ['song', 'dance', 'shock', 'dance', true, true]);
  console.log('OK director priorities and legacy JSON');
  await tap('Лавка');
  await tap('Мухомор');
  assert.equal((await pet()).coins, 120);
  await tap('Купить за 35');
  await tap('Надеть');
  await tap('Гардероб');
  await tap('Шарфик');
  await tap('Надеть');
  assert.equal((await pet()).coins, 85);
  assert.deepEqual(
    await p.evaluate(() => {
      const s = st.usePetStore.getState();
      s.equipItem('item-crown');
      return [
        s.buyItem('item-crown'),
        s.buyItem('item-mushroom'),
        s.buyItem('missing'),
        st.usePetStore.getState().equippedItemIds.includes('item-crown'),
      ];
    }),
    [false, false, false, false],
  );
  await p.reload();
  await open();
  assert.equal(await p.locator('.frog [data-item]').count(), 2);
  await tap('Гардероб');
  await tap('Цилиндр');
  await tap('Надеть');
  assert.deepEqual((await pet()).equippedItemIds, ['item-scarf', 'item-hat']);
  await tap('Снять');
  await tap('Главная');
  await learn();
  assert.equal(await p.locator('.scene-canvas [data-item]').count(), 1);
  console.log('OK shop → outfit → reload → lesson');
  await label('Режиссёр сцены').click();
  assert.equal(await scene(), undefined);
  await label('+ coffee').click();
  const move = async (el, dx, dy) => {
    const r = await el.boundingBox();
    await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
    await p.mouse.down();
    await p.mouse.move(r.x + r.width / 2 + dx, r.y + r.height / 2 + dy, { steps: 4 });
    await p.mouse.up();
    await p.waitForTimeout(100);
  };
  await move(label('coffee'), 65, 22);
  assert.equal((await scene()).props.at(-1).x, 70);
  await label('Слой').selectOption('back');
  await tap('+ Лягушка');
  await move(p.locator('button.picked'), 80, 0);
  assert.equal((await scene()).frogs[1].x, 75);
  await label('Эмоция').selectOption('love');
  await label('При клике').selectOption('emotion');
  await label('Реакция').selectOption('dance');
  await p.locator('input[type=file]').setInputFiles('src/assets/swamp/bus.png');
  await p.locator('[aria-label="bus.png"]').waitFor();
  assert((await scene()).props.at(-1).src.startsWith('data:image/png;base64,'));
  console.log('OK drag both, snap, upload, edit');
  const ev = p.waitForEvent('download');
  await tap('Скачать JSON');
  const raw = fs.readFileSync(await (await ev).path(), 'utf8');
  assert.deepEqual(JSON.parse(raw).lesson.tasks[0].scene, await scene());
  const parsed = await p.evaluate(
    async (raw) => (await import('/src/data/lessonJson.ts')).parseLessonsFromJson(raw),
    raw,
  );
  assert(parsed.ok, JSON.stringify(parsed.errors));
  console.log('OK export/import');
  await tap('Проверить как игрок');
  assert.equal(await p.locator('.stage-object').count(), 5);
  await p.locator('.stage-object[aria-label="Лягушка"]').nth(1).click();
  assert(await p.locator('.scene-canvas .dance').count());
  await tap('Я умираю с голоду');
  await tap('Дальше');
  assert.deepEqual(await current(), [0, 0, 'assembling', 0]);
  await label('Вернуться в редактор').click();
  await label('Шаг').selectOption('0');
  await tap('Сброс к авто');
  assert.equal(await scene(), undefined);
  await tap('Отменить');
  assert.deepEqual(await scene(), JSON.parse(raw).lesson.tasks[0].scene);
  await tap('Сброс к авто');
  await label('Закрыть режиссёра сцены').click();
  console.log('OK isolated preview, reset');
  await tap('Я умираю с голоду');
  await tap('Дальше');
  await tap('Перекусить');
  await tap('Дальше');
  for (const w of ['Я', 'умираю', 'с', 'голоду!', 'Давай', 'перекусим.']) await tap(w);
  await tap('Проверить');
  assert.deepEqual(await current(), [2, 3, 'correct', 3]);
  assert.equal(await p.locator('.scene-canvas .dance').count(), 1);
  await tap('Дальше');
  assert.equal(await p.locator('.stage-object[aria-label="Лягушка"]').count(), 2);
  console.log('OK three-answer combo, fix_error');
  await label('Режиссёр сцены').click();
  for (const size of [
    [320, 480],
    [375, 667],
    [412, 840],
    [1000, 605],
  ]) {
    await p.setViewportSize({ width: size[0], height: size[1] });
    for (let i = 0; i < 5; i++) {
      await label('Шаг').selectOption(String(i));
      assert(await p.locator('.inspector').evaluate((el) => el.scrollWidth <= el.clientWidth));
      await tap('Проверить как игрок');
      const check = await p.evaluate(() => {
        const board = document.querySelector('.lesson-board'),
          view = document.querySelector('.app-viewport');
        return [
          board.scrollWidth - board.clientWidth,
          board.getBoundingClientRect().bottom - view.getBoundingClientRect().bottom,
          document.querySelectorAll('img').length,
          Array.from(document.images).filter((x) => x.complete && !x.naturalWidth).length,
        ];
      });
      assert(check[0] === 0 && check[1] < 1 && check[3] === 0, JSON.stringify([size, i, check]));
      await label('Вернуться в редактор').click();
    }
    console.log('OK layout', size);
  }
  // Original scene data is restored after refresh, independent of the session.
  await label('Шаг').selectOption('0');
  await tap('+ Лягушка');
  const saved = await scene();
  await p.reload();
  await open();
  assert.deepEqual(await scene(), saved);
  await p.evaluate(() =>
    localStorage.setItem(
      'tamang.pet',
      JSON.stringify({ version: 3, state: { coins: 51, equippedItemIds: ['item-glasses'] } }),
    ),
  );
  await p.reload();
  await open();
  assert.equal((await pet()).coins, 51);
  assert((await pet()).ownedItemIds.includes('item-glasses'));
  assert.deepEqual(errors, []);
  console.log('PASS browser');
} finally {
  await b.close();
  await server.close();
}
