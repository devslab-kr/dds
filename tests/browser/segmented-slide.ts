import { expect, type Locator } from "@playwright/test";

/**
 * The segmented control's sliding face (D-055), the same in every framework: one indicator
 * in the track, on the chosen item's box; the chosen item draws no face of its own once the
 * indicator is placed; choosing another item moves the indicator there.
 */
export async function expectSlidingFace(group: Locator, otherLabel: string) {
  const indicator = group.locator(".dds-segmented__track > .dds-segmented__indicator");
  await expect(indicator).toHaveCount(1);
  await expect(indicator).toBeVisible();
  const box = async (locator: Locator) => (await locator.boundingBox())!;
  const near = (a: number, b: number) => Math.abs(a - b) <= 1;
  const sameBox = async (item: Locator) => {
    await expect.poll(async () => {
      const [i, c] = [await box(indicator), await box(item)];
      return near(i.x, c.x) && near(i.width, c.width) && near(i.y, c.y) && near(i.height, c.height);
    }).toBe(true);
  };
  const checked = group.locator('.dds-segmented__item[data-state="checked"]');
  await sameBox(checked);
  // One face: the chosen item's own background and edge give way to the indicator.
  expect(await checked.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgba(0, 0, 0, 0)");
  expect(await indicator.evaluate((el) => getComputedStyle(el).boxShadow)).not.toBe("none");
  const other = group.locator(".dds-segmented__item", { hasText: otherLabel });
  // The 200ms transition may already be over when click() returns.
  const slide = await indicator.evaluateHandle((el) => {
    const state = { started: false };
    const onTransition = (event: TransitionEvent) => {
      if (event.target !== el || event.propertyName !== "left") return;
      state.started = true;
      el.removeEventListener("transitionrun", onTransition);
    };
    el.addEventListener("transitionrun", onTransition);
    return state;
  });
  await other.click();
  await expect(other).toHaveAttribute("data-state", "checked");
  await expect.poll(() => slide.evaluate(state => state.started), { timeout: 2_000 }).toBe(true);
  await slide.dispose();
  await sameBox(other);
}
