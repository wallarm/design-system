import { addons } from 'storybook/manager-api';

// A story page opens its addon panel on the story's code.
addons.setConfig({ selectedPanel: 'storybook/docs/panel' });
