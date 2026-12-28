import type { Expect, Locator, Page } from '@playwright/test';

interface ScenarioArgs {
  page: Page;
  expect: Expect;
  /** Opens the twin's lab story of that name. */
  goto: (story: string) => Promise<void>;
}
type Scenario = (args: ScenarioArgs) => Promise<void>;

declare global {
  /** What the scenarios' init scripts leave on the page. */
  interface Window {
    /** How many frames the story requests over 32 browser frames. */
    sampleFrames?: () => Promise<number>;
    /** The chat log's `[scrollTop, max scrollTop, button shown]` at every frame. */
    __frames?: number[][];
  }
}

/**
 * Whether the element is what a press at its center hits. A tooltip takes no pointer events, which
 * `elementFromPoint` skips, so they are on for the test only.
 */
const isTopmost = (locator: Locator) =>
  locator.evaluate(async el => {
    await Promise.all(el.getAnimations().map(animation => animation.finished));
    if (!(el instanceof HTMLElement || el instanceof SVGElement)) {
      throw new Error('no style to set');
    }
    const { pointerEvents } = el.style;
    el.style.pointerEvents = 'auto';
    const rect = el.getBoundingClientRect();
    const top = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    el.style.pointerEvents = pointerEvents;
    return !!top && el.contains(top);
  });

const notPushedBack =
  (outer: 'dialog' | 'drawer', inner: 'dialog' | 'drawer'): Scenario =>
  async ({ page, expect, goto }) => {
    await goto(`With Nested ${inner === 'dialog' ? 'Dialog' : 'Drawer'}`);
    await page.getByRole('button', { name: `Open ${outer} with ${inner} inside` }).click();
    const content = page.getByTestId(`${outer}--content`);
    await expect(content).toBeVisible();

    await page.getByRole('button', { name: `Open ${inner}`, exact: true }).click();
    await expect(page.getByTestId(`${inner}--content`)).toBeVisible();

    await expect(content).not.toHaveAttribute('data-has-nested-same');
    const pushedBack = await content.evaluate(el => {
      const { scale, translate } = getComputedStyle(el);
      return { scale, translate };
    });
    expect(pushedBack).toEqual({ scale: 'none', translate: 'none' });
  };

const openNested = async ({ page, goto }: ScenarioArgs, outer: string, held: string) => {
  await goto(`With Nested ${held}`);
  await page
    .getByRole('button', { name: `Open ${outer} with nested ${held.toLowerCase()}` })
    .click();
  await page.getByRole('button', { name: `Open nested ${outer}` }).click();
};

const selectOnTop =
  (outer: 'dialog' | 'drawer'): Scenario =>
  async args => {
    const { page, expect } = args;
    await openNested(args, outer, 'Select');
    await page.getByTestId('nested-select--button').click();
    const content = page.getByTestId('nested-select--content');
    await expect(content).toBeVisible();
    expect(await isTopmost(content)).toBe(true);

    await page.getByRole('option', { name: 'Vue' }).click();
    await expect(content).toBeHidden();
  };

const menuOnTop =
  (outer: 'dialog' | 'drawer'): Scenario =>
  async args => {
    const { page, expect } = args;
    await openNested(args, outer, 'Select');
    await page.getByRole('button', { name: 'Open menu' }).click();
    const content = page.getByTestId('nested-dropdown--content');
    await expect(content).toBeVisible();
    expect(await isTopmost(content)).toBe(true);

    await page.getByRole('menuitem', { name: 'First action' }).click();
    await expect(content).toBeHidden();
  };

// The hidden DS copy has the same test id.
const breadcrumbTrail = (page: Page) => page.getByTestId('lab').getByTestId('breadcrumbs');
const drawerTrigger = (page: Page) => page.getByTestId('lab').getByTestId('drawer--trigger');

/** The room between the row's bottom edge and its scrolling list's: negative when cut off. */
const bottomGap = async (list: Locator, row: Locator) => {
  const [rowBox, listBox] = await Promise.all([row.boundingBox(), list.boundingBox()]);
  return rowBox && listBox ? listBox.y + listBox.height - rowBox.y - rowBox.height : -Infinity;
};

// The DS delays, which a fake clock steps over.
const CARD_OPEN = 600;
const CARD_CLOSE = 300;
const TOOLTIP_OPEN = 400;

// 1×1 opaque PNG, which the browser can decode.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGPwztkOAAJ0AW9BSzkTAAAAAElFTkSuQmCC',
  'base64',
);

// Colors in a cropped image, as `[red, green, blue, alpha]`.
const RED = [255, 0, 0, 255];
const GREEN = [0, 255, 0, 255];
const BLUE = [0, 0, 255, 255];

const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error(`${locator.toString()} has no box`);
  return box;
};

/** The lab ImageCropper of a story, once its image has loaded. */
const openCropper = async ({ page, expect, goto }: ScenarioArgs, story: string) => {
  await goto(story);
  const part = (id: string) => page.getByTestId('lab').getByTestId(`cropper${id}`);
  const ready = () => expect(part('-save')).toBeEnabled();
  await ready();
  return {
    part,
    ready,
    selection: part('--selection'),
    thumb: part('-zoom--thumb'),
    /** Drags the image by its center. */
    drag: async (dx: number, dy: number) => {
      const box = await boxOf(part('--selection'));
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + dx, y + dy, { steps: 5 });
      await page.mouse.up();
    },
    /** Saves the crop and reads the image: its size, and the middle of three of its quarters. */
    save: async () => {
      await part('-save').click();
      return part('-result').evaluate(async image => {
        if (!(image instanceof HTMLImageElement)) throw new Error('the result is not an image');
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Canvas is unavailable');
        context.drawImage(image, 0, 0);
        const [topLeft, topRight, bottomLeft] = [
          [0.25, 0.25],
          [0.75, 0.25],
          [0.25, 0.75],
        ].map(([x = 0, y = 0]) => [
          ...context.getImageData(Math.floor(canvas.width * x), Math.floor(canvas.height * y), 1, 1)
            .data,
        ]);
        return { width: canvas.width, height: canvas.height, topLeft, topRight, bottomLeft };
      });
    },
  };
};

/**
 * The DS e2e scenarios only a real browser can run (layout, scrolling, hit testing), on the lab
 * stories: by twin, then by DS title. `lab:a11y` runs them.
 */
export const BROWSER_SCENARIOS: Record<string, Record<string, Scenario>> = {
  AgentAvatar: (() => {
    // Sample browser frames instead of assuming CI can render 30 frames per second.
    // The probe uses the original RAF so its own requests never enter the count.
    const countFrames = (page: Page) =>
      page.addInitScript(() => {
        const raf = window.requestAnimationFrame.bind(window);
        let requests = 0;
        window.requestAnimationFrame = cb => {
          requests++;
          return raf(cb);
        };
        window.sampleFrames = async () => {
          const before = requests;
          for (let i = 0; i < 32; i++) await new Promise<number>(resolve => raf(resolve));
          return requests - before;
        };
      });
    const sampleFrames = (page: Page) =>
      page.evaluate(() => {
        if (!window.sampleFrames) throw new Error('no frame probe on the page');
        return window.sampleFrames();
      });
    // The lab half's shown layers are decoded (the DS copy is hidden by lab:a11y).
    const baked = (page: Page) =>
      page.waitForFunction(
        () =>
          [...document.querySelectorAll('[data-testid=lab] [data-slot="agent-avatar"]')].every(
            svg => {
              const ghost = svg.hasAttribute('data-ghosting');
              return [...svg.querySelectorAll('[data-part~="ly"]')]
                .filter(g => ghost || !g.closest('[data-part~="veil"]'))
                .every(g => g.hasAttribute('data-ready'));
            },
          ),
        null,
        { timeout: 30000 },
      );
    return {
      'Should request no animation frames when static via the Team story': async ({
        page,
        expect,
        goto,
      }) => {
        await countFrames(page);
        await goto('Team');
        await baked(page);
        await page.waitForTimeout(500);
        expect(await sampleFrames(page)).toBe(0);
      },
      'Should stop requesting frames when reduced motion is switched on': async ({
        page,
        expect,
        goto,
      }) => {
        await countFrames(page);
        await goto('Live States');
        const avatar = page.getByTestId('lab').getByTestId('agent-avatar-live-radar-idle');
        await expect(avatar).toHaveAttribute('data-live', 'true');
        expect(await sampleFrames(page)).toBeGreaterThan(30);
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await expect(avatar).not.toHaveAttribute('data-live');
        await page.waitForTimeout(200);
        expect(await sampleFrames(page)).toBe(0);
      },
      'Should measure the cold bake of 16 cards via the Team story': async ({
        page,
        expect,
        goto,
      }) => {
        await goto('Team');
        await baked(page);
        const lab = page.getByTestId('lab');
        await expect(lab.locator('[data-testid^="agent-avatar-team-"]')).toHaveCount(16);
        // the DS `perf.layers > 0`: the wait above holds for no layers at all
        expect(await lab.locator('[data-part~="ly"][data-ready]').count()).toBeGreaterThan(0);
      },
      'Should measure the frame rate of 15 live agents via the Many On Screen story': async ({
        page,
        expect,
        goto,
      }) => {
        await countFrames(page);
        await goto('Many On Screen');
        await baked(page);
        await expect(
          page.getByTestId('lab').locator('[data-testid^="agent-avatar-many-"][data-live]'),
        ).toHaveCount(15);
        expect(await sampleFrames(page)).toBeGreaterThan(0);
      },
    };
  })(),
  AgentGlyph: {
    // WDS-198 (C55): the body's optical centre sits within 0.13 px of the row's centre line.
    'Should center each body on its row within 0.13 px via optical alignment': async ({
      page,
      expect,
      goto,
    }) => {
      await goto('Inline With Text');
      const offsets = await page
        .getByTestId('lab')
        .locator('[data-testid^="agent-glyph-inline-optical-"]')
        .evaluateAll(svgs =>
          svgs.map(svg => {
            const r = svg.getBoundingClientRect();
            const parent = svg.parentElement;
            if (!parent) throw new Error('a glyph with no row');
            const row = parent.getBoundingClientRect();
            const s = Math.min(r.width / 136, r.height / 128);
            const top = r.top + (r.height - 128 * s) / 2;
            const optY =
              (-Number.parseFloat(getComputedStyle(svg).getPropertyValue('--oy')) * 136) / r.width;
            const centre = top + (50 + optY + 14) * s;
            return Math.abs(centre - (row.top + row.height / 2));
          }),
        );
      expect(offsets).toHaveLength(10);
      for (const d of offsets) expect(d).toBeLessThanOrEqual(0.13);
    },
  },
  AppShell: (() => {
    interface Box {
      x: number;
      y: number;
      width: number;
      height: number;
    }
    interface Frame {
      remoteBox: Box;
      remoteRadius: string;
      asideBox: Box;
      asideDisplay: string;
      asideInert: boolean;
      asideTrack: number;
    }
    interface Recording {
      before: Frame;
      frames: Frame[];
    }
    const record = async (page: Page): Promise<Recording> => {
      // tsx (esbuild keepNames) wraps the named helpers below in `__name()`, which the page lacks.
      await page.evaluate('window.__name = f => f');
      return page.evaluate(async () => {
        // lab:a11y stills every transition; the slide is what these scenarios measure.
        for (const style of document.querySelectorAll('style')) {
          style.textContent = (style.textContent ?? '').replace(
            /^\* \{ animation-duration: 0s !important; transition-duration: 0s !important; \}$/m,
            '',
          );
        }
        const lab = document.querySelector('[data-testid="lab"]') ?? document;
        const find = <T extends HTMLElement>(selector: string) => {
          const element = lab.querySelector<T>(selector);
          if (!element) throw new Error(`Nothing matches ${selector}`);
          return element;
        };
        const remote = find('[data-testid="app-shell--remote"]');
        const aside = find('[data-testid="app-shell--aside"]');
        const toggle = find<HTMLButtonElement>('button[aria-label="Ask Wally"]');
        const boxOf = (el: HTMLElement) => {
          const { x, y, width, height } = el.getBoundingClientRect();
          return { x, y, width, height };
        };
        const read = () => {
          const style = getComputedStyle(aside);
          const asideBox = boxOf(aside);
          const margins =
            Number.parseFloat(style.marginLeft) + Number.parseFloat(style.marginRight);
          return {
            remoteBox: boxOf(remote),
            remoteRadius: getComputedStyle(remote).borderTopRightRadius,
            asideBox,
            asideDisplay: style.display,
            asideInert: aside.inert,
            asideTrack: style.display === 'none' ? 0 : asideBox.width + margins,
          };
        };
        const before = read();
        toggle.click();
        const frames: ReturnType<typeof read>[] = [];
        const startedAt = performance.now();
        await new Promise<void>(resolve => {
          const onFrame = () => {
            frames.push(read());
            const recent = frames.slice(-10);
            const still =
              recent.length === 10 &&
              recent.every(
                f =>
                  f.remoteBox.width === recent[0]?.remoteBox.width &&
                  f.asideDisplay === recent[0]?.asideDisplay,
              );
            if (still || performance.now() - startedAt > 3000) resolve();
            else requestAnimationFrame(onFrame);
          };
          requestAnimationFrame(onFrame);
        });
        return { before, frames };
      });
    };
    const settled = ({ before, frames }: Recording) => frames.at(-1) ?? before;
    const between = (r: Recording) => {
      const from = r.before.remoteBox.width;
      const to = settled(r).remoteBox.width;
      const [low, high] = [Math.min(from, to), Math.max(from, to)];
      return new Set(r.frames.map(f => f.remoteBox.width).filter(w => w > low && w < high));
    };
    const bigSteps = ({ before, frames }: Recording, travel: number) => {
      const widths = [before, ...frames].map(f => f.remoteBox.width);
      return widths.filter((w, i) => Math.abs(w - (widths[i - 1] ?? w)) >= Math.abs(travel) / 2)
        .length;
    };
    const lab = (page: Page) => page.getByTestId('lab');
    return {
      'Should animate the aside in and narrow the remote when the toggle opens it': async ({
        page,
        expect,
        goto,
      }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await goto('With Aside');
        const docked = (await record(page)).before;
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        const opening = await record(page);
        const end = settled(opening);
        const travel = opening.before.remoteBox.width - end.remoteBox.width;
        expect(travel).toBeCloseTo(docked.asideTrack, 1);
        expect(between(opening).size).toBeGreaterThanOrEqual(2);
        expect(bigSteps(opening, travel)).toBeLessThanOrEqual(1);
        expect(end.remoteBox).toEqual(docked.remoteBox);
        expect(end.asideBox).toEqual(docked.asideBox);
        expect(end.remoteRadius).toBe(docked.remoteRadius);
      },
      'Should animate the aside out and release its space when the toggle closes it': async ({
        page,
        expect,
        goto,
      }) => {
        // The DS beforeEach emulates reduced motion for every test: the story loads settled.
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await goto('With Aside');
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        const closing = await record(page);
        const end = settled(closing);
        const travel = end.remoteBox.width - closing.before.remoteBox.width;
        expect(travel).toBeCloseTo(closing.before.asideTrack, 1);
        expect(between(closing).size).toBeGreaterThanOrEqual(2);
        expect(bigSteps(closing, travel)).toBeLessThanOrEqual(1);
        expect(closing.frames[0]?.asideInert).toBe(true);
        for (const f of closing.frames) {
          if (f.remoteBox.width < end.remoteBox.width) expect(f.asideDisplay).not.toBe('none');
        }
        const remote = lab(page).getByTestId('app-shell--remote');
        await expect(lab(page).getByTestId('app-shell--aside')).toBeHidden();
        await expect(remote).toHaveCSS('border-right-width', '0px');
        await expect(remote).toHaveCSS('border-top-right-radius', '0px');
        const box = await remote.boundingBox();
        expect((box?.x ?? 0) + (box?.width ?? 0)).toBe(page.viewportSize()?.width);
      },
      'Should fit the track to the panel when its width is customised': async ({
        page,
        expect,
        goto,
      }) => {
        // As the DS beforeEach: without it the new width eases the grid track over 400ms.
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await goto('With Aside');
        await lab(page)
          .getByTestId('app-shell')
          .evaluate(shell => shell.style.setProperty('--app-shell-aside-width', '400px'));
        const aside = lab(page).getByTestId('app-shell--aside');
        const [marginLeft, marginRight] = await aside.evaluate(el => {
          const style = getComputedStyle(el);
          return [Number.parseFloat(style.marginLeft), Number.parseFloat(style.marginRight)];
        });
        const asideBox = await aside.boundingBox();
        const remoteBox = await lab(page).getByTestId('app-shell--remote').boundingBox();
        const remoteRight = (remoteBox?.x ?? 0) + (remoteBox?.width ?? 0);
        const asideRight = (asideBox?.x ?? 0) + (asideBox?.width ?? 0);
        expect(asideBox?.width).toBe(400);
        expect((asideBox?.x ?? 0) - remoteRight).toBe(marginLeft);
        expect((page.viewportSize()?.width ?? 0) - asideRight).toBe(marginRight);
      },
      'Should be toggled without animation via the reduced-motion preference': async ({
        page,
        expect,
        goto,
      }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await goto('With Aside');
        const closing = await record(page);
        const opening = await record(page);
        for (const r of [closing, opening]) {
          const end = settled(r);
          expect(end.remoteBox.width).not.toBe(r.before.remoteBox.width);
          for (const f of r.frames) {
            expect(f.remoteBox.width).toBe(end.remoteBox.width);
            expect(f.asideDisplay).toBe(end.asideDisplay);
          }
        }
      },
    } satisfies Record<string, Scenario>;
  })(),
  Avatar: {
    'Should show the picked photo when a file is chosen': async ({ page, expect, goto }) => {
      await goto('Click To Upload');
      const lab = page.getByTestId('lab');
      await lab
        .getByTestId('avatar-upload--hidden-input')
        .setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: PNG });
      await expect(lab.getByTestId('avatar-upload--trigger--image')).toHaveAttribute(
        'data-state',
        'visible',
      );
      await expect(lab.getByTestId('avatar-upload--trigger--fallback')).toBeHidden();
    },
    'Should return to the fallback when remove button is clicked': async ({
      page,
      expect,
      goto,
    }) => {
      await goto('With Actions');
      const lab = page.getByTestId('lab');
      await expect(lab.getByTestId('avatar--image')).toHaveAttribute('data-state', 'visible');
      await lab.getByTestId('avatar-remove').click();
      await expect(lab.getByTestId('avatar--fallback')).toBeVisible();
    },
  },
  Breadcrumbs: {
    'Should list the folded levels in a menu when the ellipsis is clicked': async ({
      page,
      expect,
      goto,
    }) => {
      await goto('Folded');
      const trail = breadcrumbTrail(page);
      await expect(trail.getByTestId('breadcrumbs--item')).toHaveText([
        'Home',
        'Web Development Tools',
        'Frontend Frameworks and Libraries',
      ]);

      await trail.getByRole('button', { name: 'Show more breadcrumbs' }).click();
      await expect(page.getByRole('menuitem')).toHaveText([
        'Products & Services',
        'Technology Category',
        'Software Development',
      ]);
      await expect(page.getByRole('menuitem', { name: 'Technology Category' })).toHaveAttribute(
        'href',
        '#category',
      );
    },

    'Should fold and unfold the trail when the window is resized': async ({
      page,
      expect,
      goto,
    }) => {
      await goto('Long Breadcrumbs');
      const trail = breadcrumbTrail(page);
      const ellipsis = trail.getByTestId('breadcrumbs--ellipsis');

      await page.setViewportSize({ width: 600, height: 600 });
      await expect(ellipsis).toBeVisible();
      await expect(trail.getByTestId('breadcrumbs--item').first()).toHaveText('Home');
      await expect(trail.getByTestId('breadcrumbs--item').last()).toHaveText(
        'Frontend Frameworks and Libraries',
      );

      await page.setViewportSize({ width: 1600, height: 600 });
      await expect(ellipsis).toBeHidden();
      await expect(trail.getByTestId('breadcrumbs--item')).toHaveCount(6);
    },

    'Should keep its height when folded in a page column': async ({ page, expect, goto }) => {
      await goto('Folded');
      const trail = breadcrumbTrail(page);
      // The trail as a page header: a 320px column over a main area that takes the rest.
      await trail.evaluate(nav => {
        const column = nav.parentElement;
        if (!column) throw new Error('the trail has no column');
        column.style.cssText = 'display: flex; flex-direction: column; width: 320px; height: 400px';
        const main = document.createElement('div');
        main.setAttribute('data-testid', 'page-main');
        main.style.flex = '1';
        column.append(main);
      });

      await expect(trail.getByTestId('breadcrumbs--ellipsis')).toBeVisible();
      expect((await trail.boundingBox())?.height).toBeLessThan(32);
      expect((await page.getByTestId('page-main').boundingBox())?.height).toBeGreaterThan(360);
    },

    'Should unfold beside a growing neighbour when the row has room': async ({
      page,
      expect,
      goto,
    }) => {
      await goto('Folded');
      const trail = breadcrumbTrail(page);
      // The trail and a search field that takes the rest of the row, in a row too narrow for it.
      await trail.evaluate(nav => {
        const row = nav.parentElement;
        if (!row) throw new Error('the trail has no row');
        row.style.cssText = 'display: flex; width: 600px';
        const search = document.createElement('div');
        search.setAttribute('data-testid', 'row-search');
        search.style.cssText = 'flex: 1; min-width: 40px';
        row.append(search);
      });
      await expect(trail.getByTestId('breadcrumbs--ellipsis')).toBeVisible();

      // Room for the whole trail: it unfolds, and the search field gets what is left.
      await trail.evaluate(nav => {
        if (!nav.parentElement) throw new Error('the trail has no row');
        nav.parentElement.style.width = '1400px';
      });
      await expect(trail.getByTestId('breadcrumbs--ellipsis')).toBeHidden();
      await expect(trail.getByTestId('breadcrumbs--item')).toHaveCount(6);
      // The trail takes only its own width; the search field gets all the rest of the row (as wide
      // as the window lets it be, not the 1400px asked for).
      const rowWidth = await trail.evaluate(nav => {
        if (!nav.parentElement) throw new Error('the trail has no row');
        return nav.parentElement.clientWidth;
      });
      const trailWidth = (await trail.boundingBox())?.width ?? 0;
      const searchWidth = (await page.getByTestId('row-search').boundingBox())?.width ?? 0;
      // `clientWidth` is whole pixels; the boxes are not.
      expect(Math.abs(trailWidth + searchWidth - rowWidth)).toBeLessThanOrEqual(1);
      expect(searchWidth).toBeGreaterThan(40);
    },

    'Should fold when centred in a column narrower than the trail': async ({
      page,
      expect,
      goto,
    }) => {
      await goto('Folded');
      const trail = breadcrumbTrail(page);
      await trail.evaluate(nav => {
        const column = nav.parentElement;
        if (!column) throw new Error('the trail has no column');
        column.style.cssText =
          'display: flex; flex-direction: column; align-items: center; width: 320px';
      });

      await expect(trail.getByTestId('breadcrumbs--ellipsis')).toBeVisible();
      expect((await trail.boundingBox())?.width).toBeLessThanOrEqual(320);
    },
  },
  CodeEditor: (() => {
    const lab = async (page: Page, expect: Expect) => {
      const half = page.getByTestId('lab');
      await expect(half.locator('[data-testid$="--editor"]').first()).toBeVisible({
        timeout: 15_000,
      });
      await expect(half.getByRole('textbox').first()).toBeVisible();
      await expect(half.locator('[data-testid$="--fallback"]')).toHaveCount(0);
      await expect(half.locator('[aria-busy="true"]')).toHaveCount(0);
      return half;
    };
    return {
      'Should reveal the whole document when show more is clicked': async ({
        page,
        expect,
        goto,
      }) => {
        await goto('Long Document');
        const half = await lab(page, expect);
        const showMore = half.getByTestId('long-document--show-more-button');
        const content = half.getByTestId('long-document--content');
        await expect(showMore).toContainText('Show more (1988 lines)');
        const clamped = await content.boundingBox();
        await showMore.click();
        await expect(showMore).toContainText('Show less');
        expect(clamped).not.toBeNull();
        await expect
          .poll(async () => (await content.boundingBox())?.height ?? 0)
          .toBeGreaterThan((clamped?.height ?? 0) * 10);
        await showMore.click();
        await expect(showMore).toContainText('Show more (1988 lines)');
        await expect.poll(async () => (await content.boundingBox())?.height).toBe(clamped?.height);
      },
      'Should remain unfocused without a caret when read-only': async ({ page, expect, goto }) => {
        await goto('Long Document');
        const half = await lab(page, expect);
        const editor = half.getByTestId('long-document--editor');
        const text = () => editor.evaluate(el => el.textContent ?? '');
        await expect(editor).toHaveAttribute('aria-readonly', 'true');
        await expect(editor).toHaveAttribute('contenteditable', 'false');
        await expect(editor).not.toHaveAttribute('tabindex');
        await editor.click({ position: { x: 4, y: 10 } });
        await expect(editor).not.toBeFocused();
        const before = await text();
        await page.keyboard.type('x');
        await page.evaluate(
          () =>
            new Promise<void>(r => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
        );
        await expect.poll(text, { intervals: [100, 200, 300] }).toBe(before);
        const line = await editor.locator('.cm-line').nth(2).boundingBox();
        if (!line) throw new Error('The read-only line is not visible');
        await page.mouse.move(line.x + 40, line.y + line.height / 2);
        await page.mouse.down();
        await page.mouse.move(line.x + 170, line.y + line.height / 2, { steps: 8 });
        await page.mouse.up();
        await expect
          .poll(() => page.evaluate(() => window.getSelection()?.toString()))
          .not.toBe('');
        await expect(editor).not.toBeFocused();
      },
    };
  })(),
  Conversation: (() => {
    const SEL = '[data-testid="lab"] [data-testid="chat--body"]';
    const BTN = '[data-testid="lab"] [data-testid="chat--scroll-button"]';
    const MAX_FRAME_JUMP = 60;
    const log = (page: Page) => page.getByTestId('lab').getByTestId('chat--body');
    const button = (page: Page) => page.getByTestId('lab').getByTestId('chat--scroll-button');
    const distance = (page: Page) =>
      log(page).evaluate(el => el.scrollHeight - el.scrollTop - el.clientHeight);
    const record = async (page: Page) => {
      // tsx (esbuild keepNames) wraps the named `tick` below in `__name()`, which the page lacks.
      await page.addInitScript('window.__name = f => f');
      await page.addInitScript(
        ({ sel, btn }) => {
          const frames: number[][] = [];
          Object.assign(window, { __frames: frames });
          const tick = () => {
            const el = document.querySelector(sel);
            if (el) {
              frames.push([
                el.scrollTop,
                el.scrollHeight - el.clientHeight,
                document.querySelector(btn) ? 1 : 0,
              ]);
            }
            requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        },
        { sel: SEL, btn: BTN },
      );
    };
    const stats = (page: Page, fromPinned = false) =>
      page.evaluate(pinned => {
        const all = window.__frames;
        if (!all) throw new Error('no frame log on the page');
        const start = pinned ? all.findIndex(([top = 0, end = 0]) => end - top <= 1) : 0;
        const frames = all.slice(Math.max(0, start));
        const deltas = frames.slice(1).map(([top = 0], i) => top - (frames[i]?.[0] ?? 0));
        return {
          count: frames.length,
          backwards: deltas.filter(d => d < -0.5).length,
          maxJump: Math.max(0, ...deltas),
          buttonFrames: frames.filter(([, , b]) => b).length,
        };
      }, fromPinned);
    const reset = (page: Page) =>
      page.evaluate(() => {
        if (!window.__frames) throw new Error('no frame log on the page');
        window.__frames.length = 0;
      });
    const pinnedWhileBusy = (page: Page) =>
      log(page).evaluate(
        el =>
          el.getAttribute('aria-busy') === 'true' &&
          el.scrollHeight - el.scrollTop - el.clientHeight <= 1,
      );
    const scrollUp = async (page: Page, expect: Expect) => {
      await log(page).hover();
      await page.mouse.wheel(0, -600);
      await expect(button(page)).toBeVisible();
    };
    return {
      'Should stay pinned when the answer streams': async ({ page, expect, goto }) => {
        await goto('Streaming');
        await expect.poll(() => pinnedWhileBusy(page)).toBe(true);
        await expect(log(page)).toHaveAttribute('aria-busy', 'false', { timeout: 10_000 });
        await expect.poll(() => distance(page)).toBeLessThanOrEqual(1);
        await expect(button(page)).toBeHidden();
      },
      'Should follow the stream without jerks or a scroll button flash': async ({
        page,
        expect,
        goto,
      }) => {
        await record(page);
        await goto('Streaming');
        await expect(log(page)).toHaveAttribute('aria-busy', 'false', { timeout: 10_000 });
        await expect.poll(() => distance(page)).toBeLessThanOrEqual(1);
        const s = await stats(page, true);
        expect(s.count).toBeGreaterThan(10);
        expect(s.backwards).toBe(0);
        expect(s.maxJump).toBeLessThanOrEqual(MAX_FRAME_JUMP);
        expect(s.buttonFrames).toBe(0);
      },
      'Should follow a chunk taller than the threshold without a scroll button flash': async ({
        page,
        expect,
        goto,
      }) => {
        await record(page);
        await goto('Default');
        await expect.poll(() => distance(page)).toBeLessThanOrEqual(1);
        await reset(page);
        await page
          .getByTestId('lab')
          .getByTestId('chat--end')
          .evaluate(el => {
            const block = document.createElement('div');
            block.style.height = '400px';
            el.previousElementSibling?.append(block);
          });
        await expect.poll(() => distance(page)).toBeLessThanOrEqual(1);
        const s = await stats(page);
        expect(s.backwards).toBe(0);
        expect(s.maxJump).toBeGreaterThan(0);
        expect(s.maxJump).toBeLessThanOrEqual(MAX_FRAME_JUMP);
        expect(s.buttonFrames).toBe(0);
      },
      'Should glide back via the scroll button while the answer still streams': async ({
        page,
        expect,
        goto,
      }) => {
        await record(page);
        await goto('Streaming');
        await expect.poll(() => pinnedWhileBusy(page)).toBe(true);
        await scrollUp(page, expect);
        await reset(page);
        await button(page).click();
        await expect(log(page)).toHaveAttribute('aria-busy', 'false', { timeout: 10_000 });
        await expect.poll(() => distance(page)).toBeLessThanOrEqual(1);
        const s = await stats(page);
        expect(s.backwards).toBe(0);
        expect(s.maxJump).toBeGreaterThan(0);
        expect(s.maxJump).toBeLessThanOrEqual(MAX_FRAME_JUMP);
        await expect(button(page)).toBeHidden();
      },
    } satisfies Record<string, Scenario>;
  })(),
  Dialog: {
    'Should not push the dialog back when a drawer opens inside it': notPushedBack(
      'dialog',
      'drawer',
    ),
    'Should stack the select dropdown above a nested dialog when opened inside it':
      selectOnTop('dialog'),
    'Should stack the dropdown menu above a nested dialog when opened inside it':
      menuOnTop('dialog'),
    'Should stack the calendar above a nested dialog when opened inside it': async args => {
      const { page, expect } = args;
      await openNested(args, 'dialog', 'Calendar');
      await page.getByRole('button', { name: 'Open calendar' }).click();
      const content = page.getByTestId('nested-calendar--content');
      await expect(content).toBeVisible();

      // Most of the calendar is below the dialog: look where the two overlap.
      const dialog = await page.getByTestId('nested-dialog--content').boundingBox();
      const isOnTop = await content.evaluate(async (el, box) => {
        await Promise.all(el.getAnimations().map(animation => animation.finished));
        if (!box) return false;
        const rect = el.getBoundingClientRect();
        const left = Math.max(rect.left, box.x);
        const right = Math.min(rect.right, box.x + box.width);
        const top = Math.max(rect.top, box.y);
        const bottom = Math.min(rect.bottom, box.y + box.height);
        const hit = document.elementFromPoint((left + right) / 2, (top + bottom) / 2);
        return left < right && top < bottom && !!hit && el.contains(hit);
      }, dialog);
      expect(isOnTop).toBe(true);

      await content.locator('[aria-current=date]').click();
      await expect(content).toBeHidden();
    },
  },
  Drawer: {
    'Should not push the drawer back when a dialog opens inside it': notPushedBack(
      'drawer',
      'dialog',
    ),
    'Should stack the select dropdown above a nested drawer when opened inside it':
      selectOnTop('drawer'),
    'Should stack the dropdown menu above a nested drawer when opened inside it':
      menuOnTop('drawer'),
    'Should reflow the OverflowList when the drawer is resized wider': async ({
      page,
      expect,
      goto,
    }) => {
      await goto('Resizable With Overflow List');
      await drawerTrigger(page).click();
      await expect(page.getByTestId('drawer--content')).toBeVisible();
      const countTags = () =>
        page
          .getByTestId('tags-overflow-list')
          .getByTestId('tag')
          .filter({ hasNotText: /^\+\d+$/ })
          .count();
      const before = await countTags();
      expect(before).toBeGreaterThan(0);

      const handle = page.getByTestId('drawer--resize-handle');
      const box = await handle.boundingBox();
      if (!box) throw new Error('Resize handle not found');
      await handle.hover();
      await page.mouse.down();
      await expect(handle).toHaveAttribute('data-resizing', 'true');
      await page.mouse.move(box.x + box.width / 2 - 400, box.y + box.height / 2, { steps: 20 });
      await page.mouse.up();

      await expect.poll(countTags).toBeGreaterThan(before);
    },
    'Should truncate a long value when it is wider than the drawer body': async ({
      page,
      expect,
      goto,
    }) => {
      await goto('Long Values');
      await drawerTrigger(page).click();
      await expect(page.getByTestId('drawer--content')).toBeVisible();

      const content = await page.getByTestId('drawer--content').boundingBox();
      const value = await page.getByTestId('url-attribute--value').boundingBox();
      const input = await page.getByTestId('notes-input').boundingBox();
      if (!content || !value || !input) throw new Error('Drawer content, value or input not found');
      const drawerRight = content.x + content.width;
      expect(value.x + value.width).toBeLessThanOrEqual(drawerRight);
      expect(input.x + input.width).toBeLessThanOrEqual(drawerRight);
      expect(
        await page.getByTestId('url-text').evaluate(el => el.scrollWidth > el.clientWidth),
      ).toBe(true);
    },
    'Should be closed without scrolling the page via the close button': async ({
      page,
      expect,
      goto,
    }) => {
      await goto('Non Modal');
      const trigger = drawerTrigger(page);
      await trigger.focus();
      await page.keyboard.press('Enter');
      await expect(page.getByTestId('drawer--content')).toBeVisible();
      await page.evaluate(() => window.scrollTo(0, 800));
      const scrolled = await page.evaluate(() => window.scrollY);
      expect(scrolled).toBeGreaterThan(0);

      await page.getByTestId('drawer--close').click();

      await expect(page.getByTestId('drawer--content')).toBeHidden();
      await expect(trigger).toBeFocused();
      expect(await page.evaluate(() => window.scrollY)).toBe(scrolled);
    },
    'Should move the edge fade when the body scrolls to the end': async ({
      page,
      expect,
      goto,
    }) => {
      await goto('Scrollable');
      await drawerTrigger(page).click();
      const body = page.getByTestId('drawer--body');
      await expect(body).toHaveAttribute('data-overflow');
      const fade = () =>
        body.evaluate(element => getComputedStyle(element).getPropertyValue('--ds-scroll-fade-b'));
      await expect.poll(fade).toBe('40px');
      await body.evaluate(element => {
        element.scrollTop = element.scrollHeight;
      });
      await expect(body).toHaveAttribute('data-at-end');
      await expect.poll(fade).toBe('0px');
    },
  },
  DropdownMenu: {
    'Should allow selecting text in the context-trigger area with a mouse': async ({
      page,
      expect,
      goto,
    }) => {
      await goto('Context');
      await page.getByTestId('lab').getByText('Right click here').dblclick();
      expect(await page.evaluate(() => window.getSelection()?.toString())).toMatch(/\S/);
    },
    'Should be fully visible via keyboard navigation to the last command': async ({
      page,
      expect,
      goto,
    }) => {
      await goto('Scrollable');
      await page.getByTestId('lab').getByTestId('scrollable-menu--trigger').click();
      await expect(
        page.getByTestId('scrollable-menu--content').filter({ visible: true }),
      ).toBeFocused();
      await page.keyboard.press('End');
      const item = page.getByTestId('command-29').filter({ visible: true });
      await expect(item).toHaveAttribute('data-highlighted');
      const list = page.getByTestId('scrollable-menu--list').filter({ visible: true });
      await expect.poll(() => bottomGap(list, item)).toBeGreaterThanOrEqual(0);
    },
  },
  HoverCard: {
    'Should stack title tooltip above the card when long title is hovered': async ({
      page,
      expect,
      goto,
    }) => {
      await goto('Long Values');
      await page.getByTestId('lab-long-card--trigger').hover();
      await expect(page.getByTestId('lab-long-card--content')).toBeVisible();

      await page.getByTestId('lab-long-card--title').hover();
      const tooltip = page.getByTestId('lab-long-card--title--content');
      await expect(tooltip).toBeVisible();
      expect(await isTopmost(tooltip)).toBe(true);
    },
    'Should stay open when pointer moves onto a tooltip inside the card': async ({
      page,
      expect,
      goto,
    }) => {
      await goto('In Table');
      await page.clock.install();
      await page.getByTestId('lab-user-card-4--trigger').hover();
      await page.clock.runFor(CARD_OPEN);
      const card = page.getByTestId('lab-user-card-4--content');
      await expect(card).toBeVisible();

      // Step onto the card first, then rest on the title.
      await page.getByTestId('lab-user-card-4--header').hover();
      await page.clock.runFor(CARD_CLOSE);
      await page.getByTestId('lab-user-card-4--title').hover();
      await page.clock.runFor(CARD_OPEN);
      const tooltip = page.getByTestId('lab-user-card-4--title--content');
      await expect(tooltip).toBeVisible();

      // The tooltip takes no pointer events, which `force` skips the check for.
      await tooltip.hover({ force: true });
      await page.clock.runFor(CARD_CLOSE * 3);
      await expect(card).toBeVisible();
    },
    'Should show no name tooltip when truncated table name is hovered': async ({
      page,
      expect,
      goto,
    }) => {
      await goto('In Table');
      await page.clock.install();
      const trigger = page.getByTestId('lab-user-card-4--trigger');
      await trigger.hover();
      await page.clock.runFor(TOOLTIP_OPEN);
      await expect(page.getByRole('tooltip')).toHaveCount(0);
      await page.clock.runFor(CARD_OPEN - TOOLTIP_OPEN);
      await expect(page.getByTestId('lab-user-card-4--content')).toBeVisible();
      await expect(page.getByRole('tooltip')).toHaveCount(0);
      await expect(trigger).toHaveCount(1);
    },
    'Should replace trigger tooltip with card when trigger with tooltip is hovered': async ({
      page,
      expect,
      goto,
    }) => {
      await goto('With Tooltip');
      await page.clock.install();
      const trigger = page.getByTestId('lab-tooltip-card--trigger');
      const tooltip = page.getByTestId('lab-tooltip-card-tooltip--content');
      const card = page.getByTestId('lab-tooltip-card--content');

      await trigger.hover();
      await page.clock.runFor(TOOLTIP_OPEN);
      await expect(tooltip).toBeVisible();
      await expect(card).toBeHidden();

      await page.clock.runFor(CARD_OPEN - TOOLTIP_OPEN);
      await expect(card).toBeVisible();
      await expect(tooltip).toBeHidden();

      // The card sits under its trigger.
      const from = await trigger.boundingBox();
      const to = await card.boundingBox();
      if (!from || !to) throw new Error('Trigger or card not found');
      expect(to.y).toBeGreaterThan(from.y + from.height);
      expect(Math.abs(to.x - from.x)).toBeLessThan(2);

      // The tooltip stays off while the card is up.
      await page.getByTestId('lab-tooltip-card--header').hover();
      await trigger.hover();
      await page.clock.runFor(TOOLTIP_OPEN * 2);
      await expect(tooltip).toBeHidden();
      await expect(card).toBeVisible();
    },
  },
  ImageCropper: {
    'Should export the centered landscape crop at exact dimensions without stretching':
      async args => {
        const { expect } = args;
        const { part, save } = await openCropper(args, 'Geometry');
        const image = await boxOf(part('--image'));
        expect(image.width / image.height).toBeCloseTo(2);
        expect(await save()).toEqual({
          width: 64,
          height: 64,
          topLeft: GREEN,
          topRight: BLUE,
          bottomLeft: GREEN,
        });
      },
    'Should export the moved region when the image is dragged': async args => {
      const { drag, save } = await openCropper(args, 'Geometry');
      await drag(40, 0);
      args.expect(await save()).toMatchObject({ topLeft: RED, topRight: GREEN });
    },
    'Should export the zoomed region without empty margins when dragged past the image edge':
      async args => {
        const { page, expect } = args;
        const { thumb, drag, save } = await openCropper(args, 'Geometry');
        await thumb.focus();
        await page.keyboard.press('End');
        await expect(thumb).toHaveAttribute('aria-valuenow', '4');
        await drag(500, 200);
        expect(await save()).toMatchObject({ topLeft: RED, topRight: RED, bottomLeft: RED });
      },
    'Should reset transforms and preserve portrait proportions when the source changes':
      async args => {
        const { page, expect } = args;
        const { part, ready, thumb, save } = await openCropper(args, 'Geometry');
        await thumb.focus();
        await page.keyboard.press('End');
        await expect(thumb).toHaveAttribute('aria-valuenow', '4');
        await part('-replace').click();
        await ready();
        await expect(thumb).toHaveAttribute('aria-valuenow', '1');
        const image = await boxOf(part('--image'));
        expect(image.width / image.height).toBeCloseTo(0.5);
        expect(await save()).toMatchObject({ topLeft: GREEN, bottomLeft: BLUE });
      },
    'Should upscale a crop to the requested output dimensions': async args => {
      const { save } = await openCropper(args, 'Avatar');
      args.expect(await save()).toMatchObject({ width: 256, height: 256 });
    },
    'Should export a rectangular file with the requested aspect ratio': async args => {
      const { save } = await openCropper(args, 'Landscape');
      args.expect(await save()).toMatchObject({ width: 320, height: 180 });
    },
    'Should recover from an unreadable file and crop a new local image': async args => {
      const { page, expect } = args;
      const { part, ready, save } = await openCropper(args, 'With File Upload');
      const alert = page.getByTestId('lab').getByRole('alert');
      const input = part('-upload--hidden-input');
      await input.setInputFiles({
        name: 'broken.png',
        mimeType: 'image/png',
        buffer: Buffer.from('not an image'),
      });
      await expect(alert).toContainText('could not be opened');
      await expect(part('-save')).toBeDisabled();

      const png = await page.evaluate(() => {
        const canvas = document.createElement('canvas');
        canvas.width = 80;
        canvas.height = 40;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Canvas is unavailable');
        context.fillStyle = '#800080';
        context.fillRect(0, 0, 80, 40);
        return canvas.toDataURL('image/png').replace(/^.*,/, '');
      });
      await input.setInputFiles({
        name: 'purple.png',
        mimeType: 'image/png',
        buffer: Buffer.from(png, 'base64'),
      });
      await ready();
      await expect(alert).toHaveCount(0);
      expect(await save()).toMatchObject({
        width: 256,
        height: 256,
        topLeft: [128, 0, 128, 255],
      });
    },
    'Should keep the output aspect ratio when the viewport shrinks': async args => {
      const { page, expect } = args;
      const { ready, selection, save } = await openCropper(args, 'Landscape');
      await page.setViewportSize({ width: 240, height: 600 });
      await ready();
      await expect(async () => {
        const frame = await boxOf(selection);
        expect(frame.width).toBeLessThan(240);
        expect(frame.width / frame.height).toBeCloseTo(320 / 180, 1);
      }).toPass();
      expect(await save()).toMatchObject({ width: 320, height: 180 });
    },
    'Should focus the crop on click and move the image with arrow keys': async args => {
      const { expect } = args;
      const { selection, save } = await openCropper(args, 'Geometry');
      await selection.click();
      await expect(selection).toBeFocused();
      await expect(selection).toHaveAccessibleName('Crop image');
      for (let step = 0; step < 4; step += 1) await selection.press('Shift+ArrowRight');
      expect(await save()).toMatchObject({ topLeft: RED, topRight: GREEN });
    },
    'Should announce the changed image position when panned with the keyboard': async args => {
      const { expect } = args;
      const { selection } = await openCropper(args, 'Geometry');
      await selection.focus();
      const initial = await selection.getAttribute('aria-valuetext');
      expect(initial).toBeTruthy();
      await selection.press('Shift+ArrowRight');
      await expect(selection).not.toHaveAttribute('aria-valuetext', initial ?? '');
    },
    'Should synchronize controlled zoom with keyboard input': async args => {
      const { page, expect } = args;
      const { selection, thumb } = await openCropper(args, 'Controlled');
      await expect(thumb).toHaveAccessibleName('Zoom image');
      await expect(thumb).toHaveAttribute('aria-valuenow', '1.5');
      await thumb.focus();
      await page.keyboard.press('ArrowRight');
      await expect(thumb).toHaveAttribute('aria-valuenow', '1.6');
      await selection.focus();
      await page.keyboard.press('+');
      await expect(thumb).toHaveAttribute('aria-valuenow', '1.7');
    },
    'Should preserve the controlled zoom and position when the consumer rejects changes':
      async args => {
        const { page, expect } = args;
        const { part, selection, thumb } = await openCropper(args, 'Controlled');
        const before = await boxOf(part('--image'));
        await part('-lock-zoom').click();
        await thumb.focus();
        await thumb.press('Home');
        await selection.focus();
        await page.keyboard.press('+');
        const frame = await boxOf(part('--frame'));
        await page.mouse.move(frame.x + frame.width * 0.75, frame.y + frame.height * 0.25);
        await page.mouse.wheel(0, -100);
        // A rejected change must not hide behind a pending React update.
        await page.evaluate(
          () =>
            new Promise<void>(resolve =>
              requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
            ),
        );
        await expect(thumb).toHaveAttribute('aria-valuenow', '1.5');
        expect(await boxOf(part('--image'))).toEqual(before);
      },
  },
  NotificationCenter: {
    'Should keep the header in place when the list scrolls': async ({ page, expect, goto }) => {
      await goto('Many Items');
      await page.getByTestId('lab').getByTestId('notification-center--trigger').click();
      const content = page.getByTestId('notification-center--content');
      await expect(content).toBeVisible();
      await content.evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
      const header = page.getByTestId('notification-center--header');
      const before = await header.boundingBox();
      await page.getByTestId('notification-center--body').hover();
      await page.mouse.wheel(0, 3000);
      await expect(page.getByTestId('notification-center--item').last()).toBeInViewport();
      expect(await header.boundingBox()).toEqual(before);
    },
  },
  NumericBadge: {
    'Should show hover feedback when the pointer enters each appearance': async ({
      page,
      expect,
      goto,
    }) => {
      await goto('Clickable');
      const lab = page.getByTestId('lab');
      for (const appearance of [
        'solid brand',
        'solid danger',
        'secondary neutral',
        'secondary neutral-alt',
        'secondary info',
        'secondary success',
        'secondary danger',
        'secondary brand',
        'outline neutral',
        'outline success',
        'outline danger',
        'outline brand',
      ]) {
        const badge = lab.getByRole('button', { name: appearance, exact: true });
        const initial = await badge.evaluate(
          el => getComputedStyle(el, '::before').backgroundColor,
        );
        await badge.hover();
        await expect(badge).toHaveCSS('cursor', 'pointer');
        await expect
          .poll(() => badge.evaluate(el => getComputedStyle(el, '::before').backgroundColor))
          .not.toBe(initial);
      }
    },
    'Should show a ring when a clickable badge is pressed': async ({ page, expect, goto }) => {
      await goto('Clickable');
      const lab = page.getByTestId('lab');
      const badge = lab.getByRole('button', { name: 'solid brand', exact: true });
      await badge.hover();
      await page.mouse.down();
      await expect(badge).not.toHaveCSS('box-shadow', 'none');
      await page.mouse.up();
      await expect(lab.getByLabel('Activations')).toHaveText('1');
    },
    'Should be focusable with a visible ring via Tab key': async ({ page, expect, goto }) => {
      await goto('Clickable');
      const first = page.getByTestId('lab').getByRole('button').first();
      await page.keyboard.press('Tab');
      await expect(first).toBeFocused();
      await expect(first).not.toHaveCSS('box-shadow', 'none');
    },
  },
  OverflowList: {
    'Should open over the row when placement is cover': async ({ page, expect, goto }) => {
      await goto('Cover Placement');
      const lab = page.getByTestId('lab');
      const row = await lab.getByTestId('attacks').boundingBox();
      await lab.getByTestId('attacks--more--trigger').click();
      const content = page.getByTestId('attacks--more--content');
      await expect(content).toBeVisible();
      await content.evaluate(el =>
        Promise.all(el.getAnimations().map(animation => animation.finished)),
      );
      const popover = await content.boundingBox();
      expect(row && popover).toBeTruthy();
      if (!row || !popover) return;
      expect(Math.abs(popover.x - row.x)).toBeLessThanOrEqual(1);
      expect(Math.abs(popover.y - row.y)).toBeLessThanOrEqual(1);
    },
  },
  Slider: {
    'Should jump the nearest thumb when a tick label is clicked': async ({
      page,
      expect,
      goto,
    }) => {
      await goto('Labeled');
      const lab = page.getByTestId('lab');
      const thumb = lab.getByRole('slider');
      await expect(thumb).toHaveAttribute('aria-valuenow', '50');
      await lab.getByText('High', { exact: true }).click();
      await expect(thumb).toHaveAttribute('aria-valuenow', '100');
      await expect(thumb).toHaveAttribute('aria-valuetext', 'High');
    },
  },
  Stepper: {
    'Should not show focus ring via mouse click': async ({ page, expect, goto }) => {
      await goto('Basic');
      const step = page.getByTestId('lab').getByTestId('stepper--item-1--trigger');
      await step.click();
      await expect(step).toHaveAttribute('aria-current', 'step');
      await expect(step).toBeFocused();
      await expect(step).toHaveCSS('box-shadow', 'none');
    },
  },
  TableOfContents: (() => {
    const lab = (page: Page) => page.getByTestId('lab');
    const item = (page: Page, name: string) =>
      lab(page).getByTestId('toc--item').filter({ hasText: name });
    return {
      'Should scroll to the section and activate it when an item is clicked': async ({
        page,
        expect,
        goto,
      }) => {
        await goto('With Scroll Spy');
        const content = lab(page).getByTestId('toc-content');
        await item(page, 'Remediation').click();
        await expect(item(page, 'Remediation')).toHaveAttribute('aria-current', 'location');
        await expect(lab(page).getByTestId('toc-section-remediation')).toBeInViewport();
        await expect.poll(() => content.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
      },
      'Should activate the section when the content is scrolled': async ({
        page,
        expect,
        goto,
      }) => {
        await goto('With Scroll Spy');
        await expect(item(page, 'TL;DR')).toHaveAttribute('aria-current', 'location');
        await lab(page)
          .getByTestId('toc-content')
          .evaluate(el => el.scrollTo({ top: el.scrollHeight }));
        await expect(item(page, 'Appendix')).toHaveAttribute('aria-current', 'location');
      },
      'Should drive segmented tabs when the content is scrolled': async ({
        page,
        expect,
        goto,
      }) => {
        await goto('With Segmented Tabs');
        await lab(page)
          .getByTestId('toc-content')
          .evaluate(el => el.scrollTo({ top: el.scrollHeight }));
        await expect(
          lab(page).getByTestId('toc-tabs--trigger').filter({ hasText: 'Appendix' }),
        ).toHaveAttribute('aria-selected', 'true');
      },
    };
  })(),
  Tag: {
    'Should allow selecting tag text with a mouse': async ({ page, expect, goto }) => {
      await goto('Basic');
      await page.getByTestId('lab').getByText('Tag', { exact: true }).dblclick();
      expect(await page.evaluate(() => window.getSelection()?.toString() ?? '')).toMatch(/\S/);
    },
  },
  Toast: {
    'Should stack the toast above open drawer and nested dialog overlays': async ({
      page,
      expect,
      goto,
    }) => {
      const toasts = page.getByText('Saved', { exact: true });
      // Polled: the toast slides in.
      const frontOnTop = async () => {
        await expect(toasts.first()).toBeVisible();
        await expect.poll(() => isTopmost(toasts.first())).toBe(true);
      };
      await goto('With Nested Overlays');
      await page.getByRole('button', { name: 'Open drawer' }).click();
      await page.getByRole('button', { name: 'Show toast from drawer' }).click();
      await frontOnTop();

      await page.getByRole('button', { name: 'Open nested dialog' }).click();
      await page.getByRole('button', { name: 'Show toast from nested dialog' }).click();
      await expect(toasts).toHaveCount(2);
      await frontOnTop();
    },
  },
  Select: {
    'Should be fully visible via keyboard navigation to the last option': async ({
      page,
      expect,
      goto,
    }) => {
      await goto('Menu Width');
      const lab = page.getByTestId('lab');
      await lab.getByTestId('wide-select--button').click();
      await page.keyboard.press('End');
      const item = page.getByTestId('wide-select--option').filter({ visible: true }).last();
      await expect(item).toHaveAttribute('data-highlighted');
      const list = page.getByTestId('wide-select--content').filter({ visible: true });
      await expect.poll(() => bottomGap(list, item)).toBeGreaterThanOrEqual(0);
    },
    'Should size the menu to at least the trigger width when the trigger is wide': async ({
      page,
      expect,
      goto,
    }) => {
      await goto('Menu Width');
      const trigger = page.getByTestId('lab').getByTestId('wide-select--button');
      await trigger.click();
      const panel = page.getByTestId('wide-panel').filter({ visible: true });
      await expect
        .poll(async () => {
          const [box, button] = await Promise.all([panel.boundingBox(), trigger.boundingBox()]);
          return box && button ? box.width - button.width : -Infinity;
        })
        .toBeGreaterThanOrEqual(-1);
    },
    'Should keep the 240px floor when className restores it': async ({ page, expect, goto }) => {
      await goto('Menu Width');
      await page.getByTestId('lab').getByTestId('fixed-select--button').click();
      const panel = page.getByTestId('fixed-panel').filter({ visible: true });
      await expect.poll(async () => (await panel.boundingBox())?.width).toBe(240);
    },
  },
  Tooltip: {
    'Should stack the tooltip above a nested dialog when hovered inside it': async ({
      page,
      expect,
      goto,
    }) => {
      await goto('With Nested Dialog');
      await page.getByRole('button', { name: 'Open dialog with nested tooltip' }).click();
      await page.getByRole('button', { name: 'Open nested dialog' }).click();
      await page.getByTestId('nested-tooltip--trigger').hover();

      const content = page.getByTestId('nested-tooltip--content');
      await expect(content).toBeVisible();
      expect(await isTopmost(content)).toBe(true);
    },
  },
};
