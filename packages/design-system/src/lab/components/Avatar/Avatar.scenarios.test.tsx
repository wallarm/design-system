// The scenarios of components/Avatar/Avatar.e2e.ts on the lab stories, under the same titles
// (R364). The ones that load a photo run in `lab:a11y`.
import { describe, expect, it } from '@rstest/core';
import { fireEvent, screen } from '@testing-library/react';

import { renderStory } from '../../testing/labStory';
import { makeFile } from '../FileUpload/FileUpload.test.helpers';
import * as Stories from './Avatar.stories';

describe('Interactions', () => {
  it('Should show an error when a file that is too large is chosen', async () => {
    renderStory(Stories.ClickToUpload);
    fireEvent.input(screen.getByTestId('avatar-upload--hidden-input'), {
      target: { files: [makeFile('huge.png', 600 * 1024, 'image/png')] },
    });
    expect(await screen.findByTestId('avatar-upload--rejections')).toBeVisible();
  });
});
