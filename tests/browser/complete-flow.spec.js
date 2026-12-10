import { test, expect } from '@playwright/test';
import { appendFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const artifact = pathToFileURL(fileURLToPath(new URL('../../the mural.html', import.meta.url))).href;
const sandbox = pathToFileURL(fileURLToPath(new URL('../fixtures/no-pointer-lock.html', import.meta.url))).href;

for (const mode of ['keyboard', 'sandbox-click']) {
  test(`${mode}: complete, pause, recover and restart the actual offline HTML twice`, async ({ page, context }, testInfo) => {
    const actions = [];
    const errors = [];
    const consoleMessages = [];
    const externalRequests = [];
    let rendering;
    const started = Date.now();
    let game = page;
    const snapshot = () => game.evaluate(() => window.__muralSnapshot());
    const record = async (label, details = {}) => {
      const entry = { elapsed_ms: Date.now() - started, label, ...details, snapshot: await snapshot() };
      actions.push(entry);
      appendFileSync(testInfo.outputPath('actions.jsonl'), JSON.stringify(entry) + '\n');
    };
    const evidence = async (label) => {
      await record(label);
      await page.screenshot({ path: testInfo.outputPath(`${String(actions.length).padStart(2, '0')}-${label}.png`) });
    };
    page.on('pageerror', (error) => errors.push(String(error)));
    page.on('console', (msg) => consoleMessages.push({ type: msg.type(), text: msg.text() }));
    context.on('request', (request) => {
      if (/^https?:/.test(request.url())) externalRequests.push(request.url());
    });
    // File URLs remain accessible. Network access is disabled for the whole run.
    await context.setOffline(true);

    async function holdUntil(code, predicate, timeout = 7000) {
      const deadline = Date.now() + timeout;
      await page.keyboard.down(code);
      try {
        while (!(await predicate(await snapshot()))) {
          if (Date.now() > deadline) throw new Error(`Timed out holding ${code}: ${JSON.stringify(await snapshot())}`);
          await page.waitForTimeout(25);
        }
      } finally {
        await page.keyboard.up(code);
      }
    }

    async function look(yaw, pitch = 0) {
      // Arrow-key look is part of the player controls. No state is assigned.
      for (const [axis, target, increase, decrease] of [
        ['yaw', yaw, 'ArrowLeft', 'ArrowRight'], ['pitch', pitch, 'ArrowUp', 'ArrowDown'],
      ]) {
        for (let attempt = 0; attempt < 12; attempt += 1) {
          const delta = target - (await snapshot()).camera[axis];
          if (Math.abs(delta) < 0.035) break;
          const sign = Math.sign(delta);
          await holdUntil(sign > 0 ? increase : decrease,
            (state) => sign * (state.camera[axis] - target) >= -0.02, 2500);
        }
        expect(Math.abs((await snapshot()).camera[axis] - target)).toBeLessThan(0.07);
      }
    }

    async function walkTo(x, z) {
      await look(0);
      for (const [axis, target, increase, decrease] of [
        ['z', z, 'KeyS', 'KeyW'], ['x', x, 'KeyD', 'KeyA'],
      ]) {
        const current = (await snapshot()).camera[axis];
        if (Math.abs(current - target) < 0.12) continue;
        const sign = Math.sign(target - current);
        await holdUntil(sign > 0 ? increase : decrease,
          (state) => state.phase === 'complete' || sign * (state.camera[axis] - target) >= -0.1);
      }
      await record('walk', { x, z });
    }

    async function targetFor(kind, value) {
      return (await snapshot()).targets.find((target) => target.type === kind &&
        (kind === 'tile' ? target.index === value : target.glyph === value));
    }

    async function activate(kind, value) {
      let target = await targetFor(kind, value);
      expect(target.distance).toBeLessThan(2.5);
      if (mode === 'keyboard') {
        const { camera } = await snapshot();
        const [x, y, z] = target.position;
        await look(Math.atan2(camera.x - x, camera.z - z),
          Math.atan2(y - camera.y, Math.hypot(x - camera.x, z - camera.z)));
        await page.keyboard.press('KeyE');
      } else {
        target = await targetFor(kind, value);
        expect(target.screen.x).toBeGreaterThan(0);
        expect(target.screen.x).toBeLessThan(1280);
        expect(target.screen.y).toBeGreaterThan(0);
        expect(target.screen.y).toBeLessThan(720);
        await page.mouse.click(target.screen.x, target.screen.y);
      }
      await page.waitForTimeout(60);
      await record('interact', { kind, target: value, input: mode === 'keyboard' ? 'E' : 'click' });
    }

    async function assertFresh() {
      const state = await snapshot();
      expect(state.phase).toBe('playing');
      expect(state.puzzle).toEqual({ turns: [1, 2, 3], route: null, inputs: [], doorOpen: false });
      expect(state.camera.x).toBeCloseTo(-3.5, 5);
      expect(state.camera.z).toBeCloseTo(3.2, 5);
      expect(state.camera.yaw).toBeCloseTo(-0.42, 5);
      expect(state.tomb.doorLift).toBe(0);
      expect(state.tomb.revealActive).toBe(false);
      expect(state.tomb.pulseVisible).toBe(false);
      expect(state.tomb.inputCount).toBe(0);
      expect(state.tomb.wrongTime).toBe(0);
      expect(state.tomb.tileLit).toEqual([false, false, false]);
      expect(state.tomb.plaqueLit).toEqual([false, false]);
      expect(state.tomb.indicators).toEqual(['655449', '655449', '655449']);
      for (let i = 0; i < 3; i += 1) {
        expect(state.tomb.tileRotations[i]).toBeCloseTo(-(i + 1) * Math.PI / 2, 5);
      }
    }

    try {
      await page.goto(mode === 'keyboard' ? `${artifact}#verify` : sandbox);
      if (mode === 'sandbox-click') {
        const element = await page.locator('iframe').elementHandle();
        game = await element.contentFrame();
      }
      await game.waitForFunction(() => typeof window.__muralSnapshot === 'function');
      rendering = await game.evaluate(() => {
        const gl = document.querySelector('#view').getContext('webgl2');
        const debug = gl.getExtension('WEBGL_debug_renderer_info');
        return { version: gl.getParameter(gl.VERSION),
          vendor: debug ? gl.getParameter(debug.UNMASKED_VENDOR_WEBGL) : null,
          renderer: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : null,
          canvas: { width: gl.canvas.width, height: gl.canvas.height } };
      });
      await game.evaluate(() => {
        const copy = window.__muralSnapshot();
        copy.puzzle.turns[0] = 99;
        copy.camera.x = 99;
      });
      expect((await snapshot()).puzzle.turns).toEqual([1, 2, 3]);
      expect((await snapshot()).camera.x).toBe(-3.5);
      await evidence('title');
      await game.locator('#panel-action').click();
      await expect(game.locator('#overlay')).toBeHidden();
      await assertFresh();
      if (mode === 'keyboard') {
        await expect.poll(async () => (await snapshot()).pointerLocked).toBe(true);
      } else {
        await page.waitForTimeout(150);
        expect((await snapshot()).pointerLocked).toBe(false);
        await expect(game.locator('#controls')).toContainText('拖动鼠标或方向键转向');
        const before = await snapshot();
        await page.mouse.move(700, 580);
        await page.mouse.down();
        await page.mouse.move(565, 580, { steps: 10 });
        await page.mouse.up();
        expect((await snapshot()).camera.yaw).toBeGreaterThan(before.camera.yaw + 0.2);
        expect((await snapshot()).puzzle).toEqual(before.puzzle);
        await record('fallback-drag-look');
      }
      await evidence('start');

      for (let cycle = 1; cycle <= 2; cycle += 1) {
        // Reach the buttons using movement keys; the unopened mural blocks input.
        await walkTo(0.88, -2.1);
        await activate('button', 'bird');
        expect((await snapshot()).puzzle.inputs).toEqual([]);
        await expect(game.locator('#message')).toContainText('先接通壁画');
        await evidence(`cycle-${cycle}-locked-button`);

        await walkTo(-2.45, -2.1);
        for (const [index, count] of [[0, 3], [1, 2], [2, 1]]) {
          for (let step = 0; step < count; step += 1) await activate('tile', index);
        }
        expect((await snapshot()).puzzle.turns).toEqual([0, 0, 0]);
        expect((await snapshot()).puzzle.route).not.toBeNull();
        await expect(game.locator('#objective')).toContainText('顺序按石钮');
        await expect.poll(async () => (await snapshot()).tomb.tileLit,
          { timeout: 15_000 }).toEqual([true, true, true]);
        await evidence(`cycle-${cycle}-mural-connected`);
        await activate('tile', 0);
        expect((await snapshot()).puzzle.turns).toEqual([0, 0, 0]);

        await walkTo(0.88, -2.1);
        for (let step = 0; step < 3; step += 1) await activate('button', 'bird');
        expect((await snapshot()).puzzle.inputs).toEqual([]);
        expect((await snapshot()).puzzle.doorOpen).toBe(false);
        expect((await snapshot()).puzzle.route).not.toBeNull();
        await expect(game.locator('#message')).toContainText('顺序不对');
        await evidence(`cycle-${cycle}-wrong-sequence-reset`);

        await activate('button', 'water');
        expect((await snapshot()).puzzle.inputs).toEqual(['water']);
        await page.keyboard.press('Escape');
        await expect(game.locator('#panel-title')).toHaveText('暂停');
        const paused = await snapshot();
        await page.waitForTimeout(350);
        const stillPaused = await snapshot();
        expect(stillPaused.phase).toBe('paused');
        expect(stillPaused.puzzle).toEqual(paused.puzzle);
        expect(stillPaused.camera).toEqual(paused.camera);
        expect(stillPaused.playTime).toBe(paused.playTime);
        expect(stillPaused.tomb).toEqual(paused.tomb);
        await evidence(`cycle-${cycle}-paused`);
        await page.keyboard.press('Enter');
        await expect(game.locator('#overlay')).toBeHidden();
        expect((await snapshot()).puzzle).toEqual(paused.puzzle);
        expect((await snapshot()).camera).toEqual(paused.camera);
        await record('resumed', { cycle });
        await activate('button', 'lamp');
        await activate('button', 'bird');
        expect((await snapshot()).puzzle.doorOpen).toBe(true);
        expect((await snapshot()).phase).toBe('playing');
        await expect(game.locator('#objective')).toHaveText('穿过石门离开');
        await expect.poll(async () => (await snapshot()).tomb.doorLift).toBeGreaterThan(2.03);
        await evidence(`cycle-${cycle}-door-open`);
        await walkTo(3.25, -2.1);
        await walkTo(3.25, -4.65);
        expect((await snapshot()).phase).toBe('complete');
        await expect(game.locator('#panel-title')).toHaveText('走出了古墓');
        await evidence(`cycle-${cycle}-complete`);
        await page.keyboard.press('Enter');
        await expect(game.locator('#overlay')).toBeHidden();
        await assertFresh();
        await evidence(`cycle-${cycle}-restart-clean`);
      }
      expect(errors).toEqual([]);
      expect(externalRequests).toEqual([]);
      await record('verified', { completed_cycles: 2, page_errors: errors, external_requests: externalRequests });
    } finally {
      writeFileSync(testInfo.outputPath('runtime.json'), JSON.stringify({ mode, browser: context.browser().version(),
        rendering, errors, consoleMessages, externalRequests,
        duration_ms: Date.now() - started, completed_cycles: actions.filter((entry) => /^cycle-\d+-complete$/.test(entry.label)).length }, null, 2));
    }
  });
}
