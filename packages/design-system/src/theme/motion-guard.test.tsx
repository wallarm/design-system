import { describe, expect, it } from '@rstest/core';
import { render, screen } from '@testing-library/react';

import { pageTabVariants } from '../components/Page/classes';
import { PieChart, PieChartDonut } from '../components/PieChart';
import { progressRangeVariants } from '../components/Progress/classes';
import { PanelRightAnimated } from '../icons/PanelRightAnimated';

describe('remaining motion recipes', () => {
  it('keeps progress geometry and color feedback on explicit properties', () => {
    expect(progressRangeVariants({ size: 'md', color: 'brand' })).toContain(
      'transition-[width,background-color]',
    );
    expect(progressRangeVariants()).toContain('duration-indicator');
    expect(progressRangeVariants()).toContain('motion-reduce:transition-none');
    expect(progressRangeVariants({ size: 'md' })).toContain('rounded-4');
  });

  it('keeps page tab feedback and active styles without animating layout', () => {
    expect(pageTabVariants({ active: true })).toContain('border-b-border-brand');
    expect(pageTabVariants()).toContain(
      'transition-[color,background-color,border-color,box-shadow,opacity]',
    );
    expect(pageTabVariants()).toContain('duration-hover');
  });

  it('updates panel geometry without an inline timing declaration', () => {
    const { rerender } = render(<PanelRightAnimated data-testid='panel' />);
    const panel = screen.getByTestId('panel').querySelectorAll('rect')[1];
    expect(panel).toHaveAttribute('x', '15');
    expect(panel).toHaveClass(
      'transition-[x,width]',
      'duration-hover',
      'ease-out',
      'motion-reduce:transition-none',
    );
    expect(panel).not.toHaveAttribute('style');
    rerender(<PanelRightAnimated data-testid='panel' active />);
    expect(panel).toHaveAttribute('x', '12');
    expect(panel).toHaveAttribute('width', '6');
  });

  it('keeps chart hover dimming and consumer classes while using the hover token', async () => {
    render(
      <PieChart
        data-testid='pie'
        activeName='A'
        data={[
          { name: 'A', value: 10, className: 'fill-bg-brand' },
          { name: 'B', value: 20 },
        ]}
      >
        <PieChartDonut disableAnimation />
      </PieChart>,
    );
    const slices = await screen.findAllByTestId('pie--slice');
    expect(slices).toHaveLength(2);
    expect(slices[0]).toHaveClass('duration-hover', 'ease-out', 'fill-bg-brand');
    expect(slices[0]).toHaveAttribute('opacity', '1');
    expect(slices[1]).toHaveAttribute('opacity', '0.3');
  });
});
