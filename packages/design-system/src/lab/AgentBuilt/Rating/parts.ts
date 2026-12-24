import { createParts } from '@wallarm-org/behaviors/react';

import { rating } from './ratingPrimitive';

export const RatingParts = createParts(rating, { root: 'div', star: 'button' });
