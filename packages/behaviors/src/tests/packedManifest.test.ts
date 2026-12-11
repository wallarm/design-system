import { createElement } from 'react';
import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RatingParts, rating } from '../../scripts/fixtures/consumer-primitive';
import { mount } from '../testing/index';
import { manifestProblems, type PackedManifest } from './packedManifest';

const entry = (dir: string) => ({
  types: `./dist${dir}/index.d.ts`,
  default: `./dist${dir}/index.js`,
});

const manifest = (): PackedManifest => ({
  name: '@wallarm-org/behaviors',
  license: 'MIT AND Apache-2.0',
  exports: { '.': entry(''), './react': entry('/react'), './testing': entry('/testing') },
  files: ['dist', 'docs', 'skills', 'LICENSE', 'THIRD_PARTY_NOTICES.md'],
});

const FILES = [
  'package.json',
  'LICENSE',
  'THIRD_PARTY_NOTICES.md',
  'README.md',
  'docs/llms.txt',
  'docs/README.md',
  'skills/wallarm-ui/SKILL.md',
  'dist/layer.css',
  ...['', '/react', '/testing'].flatMap(dir => [`dist${dir}/index.d.ts`, `dist${dir}/index.js`]),
];

describe('manifestProblems', () => {
  it('accepts a clean packed manifest', () => {
    expect(manifestProblems(manifest(), FILES)).toEqual([]);
  });

  it('flags a development condition and a src target', () => {
    const pkg = manifest();
    (pkg.exports['.'] as Record<string, string>).development = './src/index.ts';
    expect(manifestProblems(pkg, FILES)).toEqual([
      '. development: condition must not ship',
      '. development: ./src/index.ts is outside dist',
    ]);
  });

  it('flags a target missing from the tarball', () => {
    const files = FILES.filter(f => f !== 'dist/react/index.d.ts');
    expect(manifestProblems(manifest(), files)).toEqual([
      './react types: ./dist/react/index.d.ts missing',
    ]);
  });

  it('flags a missing legal file and a wrong license', () => {
    const pkg = { ...manifest(), license: 'MIT' };
    expect(
      manifestProblems(
        pkg,
        FILES.filter(f => f !== 'LICENSE'),
      ),
    ).toEqual(['missing file: LICENSE', 'license: expected "MIT AND Apache-2.0", got "MIT"']);
  });

  it('flags shipped tests or sources', () => {
    expect(manifestProblems(manifest(), [...FILES, 'dist/x.test.js', 'src/a.ts'])).toEqual([
      'shipped: dist/x.test.js',
      'shipped: src/a.ts',
    ]);
  });

  it.each(['docs/llms.txt', 'docs/README.md', 'skills/wallarm-ui/SKILL.md', 'dist/layer.css'])(
    'flags a missing %s',
    file => {
      expect(
        manifestProblems(
          manifest(),
          FILES.filter(f => f !== file),
        ),
      ).toEqual([`missing file: ${file}`]);
    },
  );

  it('flags a workspace or catalog spec in dependencies and peerDependencies', () => {
    const pkg: PackedManifest = {
      ...manifest(),
      dependencies: { '@floating-ui/dom': '^1.8.0', '@wallarm-org/x': 'workspace:*' },
      peerDependencies: { react: 'catalog:' },
    };
    expect(manifestProblems(pkg, FILES)).toEqual([
      'dependency @wallarm-org/x: workspace:* is a workspace or catalog spec',
      'dependency react: catalog: is a workspace or catalog spec',
    ]);
  });
});

describe('consumer-primitive fixture', () => {
  it('the fixture defines a primitive and its parts', async () => {
    const { Root, Star } = RatingParts;
    render(
      createElement(
        Root,
        { defaultValue: 2, 'data-testid': 'rating' },
        ...['1', '2', '3'].map(value =>
          createElement(Star, {
            key: value,
            value,
            'aria-label': value,
            'data-testid': `star-${value}`,
          }),
        ),
      ),
    );
    expect(screen.getByTestId('rating')).toHaveAttribute('role', 'radiogroup');
    expect(screen.getByTestId('star-2')).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(screen.getByTestId('star-3'));
    expect(screen.getByTestId('star-3')).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByTestId('star-2')).toHaveAttribute('aria-checked', 'false');
  });

  it('works once a parent enables it', async () => {
    const ui = (disabled: boolean) =>
      createElement(
        RatingParts.Root,
        { defaultValue: 2, disabled, 'aria-label': 'Rating' },
        ...['1', '2', '3'].map(value =>
          createElement(RatingParts.Star, {
            key: value,
            value,
            'aria-label': value,
            'data-testid': `star-${value}`,
          }),
        ),
      );
    const view = render(ui(true));
    view.rerender(ui(false));
    await userEvent.tab();
    expect(screen.getByTestId('star-2')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByTestId('star-3')).toHaveAttribute('aria-checked', 'true');
  });

  // The guides show this primitive (`docs/snippets.test.ts`), so what they say of it holds here.
  it('refuses a number no star has, returns the tab stop and follows `disabled`', async () => {
    const stars = [1, 2, 3].map(n => `<star value="${n}">${n}</star>`).join('');
    const view = mount(rating, { value: 2 }, `<root aria-label="Rating">${stars}</root>`);
    try {
      view.api.set(9);
      expect(view.changes).toEqual([]);

      // Controlled and refused: focus moves, and the focused star loses the stop once it leaves.
      await view.keys('Tab', 'ArrowRight');
      expect(view.part('star', '3')).toHaveFocus();
      expect(view.part('star', '2')).toHaveAttribute('aria-checked', 'true');
      await view.keys('Tab');
      expect(view.changes).toHaveLength(1);
      expect(view.part('star', '2')).toHaveAttribute('tabindex', '0');
      expect(view.part('star', '3')).toHaveAttribute('tabindex', '-1');

      view.rerender({ value: 2, disabled: true });
      expect(view.part('star', '3')).toBeDisabled();
      view.api.set(3);
      expect(view.changes).toHaveLength(1);
    } finally {
      view.unmount();
    }
  });
});
