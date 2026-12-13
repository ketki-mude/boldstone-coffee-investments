import type { BrewMethod, Grind } from '@boldstone/shared';

export interface BrewGuide {
  method: BrewMethod;
  title: string;
  /** Which of the two options to suggest: whole beans for espresso machines (grind fresh), ground for the rest. */
  grind: Grind;
  ratio: string;
  water: string;
  time: string;
  steps: string[];
}

export const BREW_GUIDES: Record<BrewMethod, BrewGuide> = {
  espresso: {
    method: 'espresso',
    title: 'Espresso',
    grind: 'whole-bean',
    ratio: '18 g in · 36 g out',
    water: '92–94 °C',
    time: '25–30 s',
    steps: ['Dose 18 g into the basket and tamp level.', 'Pull 36 g of espresso in 25–30 seconds.', 'Too sour? Grind finer. Too bitter? Grind coarser.'],
  },
  'moka-pot': {
    method: 'moka-pot',
    title: 'Moka pot',
    grind: 'ground',
    ratio: '≈16 g · fill the basket',
    water: 'Hot water to the valve',
    time: '4–5 min',
    steps: ['Fill the base with hot water up to the valve.', 'Fill the basket level — don’t press it down.', 'Medium heat, lid open. Take it off when it starts to gurgle.'],
  },
  filter: {
    method: 'filter',
    title: 'Filter / pour-over',
    grind: 'ground',
    ratio: '15 g · 250 ml',
    water: '93 °C, just off the boil',
    time: '3 min',
    steps: ['Rinse the paper filter with hot water.', 'Pour 40 ml, wait 30 seconds for the bloom.', 'Pour the rest slowly in circles; aim to finish by 3 minutes.'],
  },
  'french-press': {
    method: 'french-press',
    title: 'French press',
    grind: 'ground',
    ratio: '30 g · 500 ml',
    water: '94 °C',
    time: '4 min',
    steps: ['Add coffee, pour all the water, stir once.', 'Put the lid on and wait 4 minutes.', 'Press slowly and pour straight away.'],
  },
  'milk-drinks': {
    method: 'milk-drinks',
    title: 'With milk',
    grind: 'ground',
    ratio: '1 shot · 150 ml milk',
    water: 'Espresso or moka pot',
    time: '5 min',
    steps: ['Make a strong shot in an espresso machine or moka pot.', 'Heat 150 ml of milk until steaming — don’t boil it.', 'Pour the milk over the coffee. Sweeten to taste.'],
  },
};
