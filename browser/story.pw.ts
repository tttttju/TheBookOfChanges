import { expect, test, type Page } from '@playwright/test';
import { granary } from '../src/cases/granary';
import { merchant, merchantOutcome } from '../src/cases/merchant';

async function castAndLookUp(page: Page) {
  const press = (name: string) => page.getByRole('button', { name, exact: true }).click();
  await press('亲手分草查卦');
  for (const [round, left] of [20, 17, 17].entries()) {
    await page.getByRole('spinbutton', { name: '左堆根数' }).fill(String(left));
    await press('分二');
    await press('右堆挂一');
    await press('揲四归奇');
    await expect(page.getByRole('status')).toContainText(`剩 ${[40, 36, 32][round]} 根`);
    await press(round === 2 ? '画卦查名' : '收拢入下一变');
  }
  await page.getByText('展开六爻的旧筮录').click();
  await expect(page.getByText(/上爻 · 7/)).toBeVisible();
  await press('乾');
  await expect(page.getByRole('status')).toContainText('下卦 巽');
  await press('姤');
  await press('遁');
  await press('遁六二');
  await expect(page.getByRole('status')).toContainText('回到本卦');
  await press('姤九二');
}

const paths = [
  { merchantAction: 'refuse', granaryAction: 'direct', pressure: undefined, manual: true },
  { merchantAction: 'admit', granaryAction: 'delay', pressure: undefined, manual: false },
  { merchantAction: 'freight', granaryAction: 'shared', pressure: 'keep', manual: false },
  { merchantAction: 'admit', granaryAction: 'shared', pressure: 'remove', manual: false },
] as const;

for (const { merchantAction, granaryAction, pressure, manual } of paths) {
  test(`两案一回访：${merchantAction} / ${pressure ?? granaryAction}`, async ({ page }) => {
    const press = (name: string) => page.getByRole('button', { name, exact: true }).click();
    const outcome = merchantOutcome(merchantAction);
    const width = manual ? 1440 : 360;
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    if (manual) {
      await castAndLookUp(page);
      await page.getByLabel('指的是').selectOption(merchant.subjects[0]);
    } else {
      await press('用旧筮录，帮他拿主意');
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.locator(`input[name="action"][value="${merchantAction}"]`).check();
    await press('定稿盖印');
    await expect(page.getByText('船主案已归档')).toHaveCount(0);
    await page.locator('input[name="evidence"][value="ship"]').check();
    const preview = await page.locator('.opinion-preview .transcript').innerText();
    await press('定稿盖印');
    await page.reload();
    await page.getByText('翻看盖印原话').click();
    await expect(page.locator('.transcript')).toHaveText(preview);
    await expect(page.getByText(outcome.letter)).toHaveCount(0);
    await press('接下一封拜帖');
    await page.reload();
    await page.getByLabel('指的是').selectOption(granary.subjects[0]);
    await page.locator('input[name="evidence"][value="key"]').check();
    await page.locator(`input[name="action"][value="${granaryAction}"]`).check();
    const original = await page.locator('.opinion-preview .transcript').innerText();
    await expect(page.getByRole('button', { name: '拆阅沈砚来信' })).toHaveCount(0);
    await press('定稿盖印');
    if (pressure) await press(pressure === 'keep' ? '坚持共锁，盖印' : '删去条款，盖印');
    await page.reload();
    await page.getByText('翻看盖印原话').click();
    const finalAction = pressure === 'remove' ? 'direct' : granaryAction;
    const final = granary.actions.find(option => option.id === finalAction)!;
    await expect(page.locator('.transcript:visible')).toContainText(final.wording);
    if (pressure) {
      await page.getByText('翻看施压前的原稿').click();
      await expect(page.getByText(original, { exact: true }).last()).toBeVisible();
    }
    await press('拆阅沈砚来信');
    await page.reload();
    await expect(page.getByRole('article', { name: '沈砚的回信' })).toContainText(outcome.letter);
    await press('打开案簿');
    const entries = page.locator('.journal-entry');
    await expect(entries).toHaveCount(2);
    const first = entries.filter({ has: page.getByRole('heading', { name: merchant.title }) });
    await expect(first).toContainText(outcome.evidence);
    await first.getByText('翻看盖印原话').click();
    await expect(first.locator('.transcript')).toHaveText(preview);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}
