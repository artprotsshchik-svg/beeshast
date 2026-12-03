import type { BeeSpeciesId } from '../game/types';

import beeBasicImg from './images/bee_basic_portrait_1796296961986.jpg';
import beeBomberImg from './images/bee_bomber_portrait_1796296962614.jpg';
import beeHoneyImg from './images/bee_honey_portrait_1796296964420.jpg';
import beeShockedImg from './images/bee_shocked_portrait_1796296963887.jpg';
import beeRoyalImg from './images/bee_royal_portrait_1796296966870.jpg';
import titleMeadowImg from './images/title_meadow_backdrop_1796296965372.jpg';

export const BEE_PORTRAIT_IMAGES: Partial<Record<BeeSpeciesId, string>> = {
  basic: beeBasicImg,
  bomber: beeBomberImg,
  honey: beeHoneyImg,
  shocked: beeShockedImg,
  royal: beeRoyalImg,
};

export const TITLE_MEADOW_IMAGE = titleMeadowImg;
