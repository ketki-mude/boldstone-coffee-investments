import type { Farm, Region } from '../types';

/** Real places Boldstone works in (from the company site). Coordinates are approximate town centres. */
export const regions: Region[] = [
  {
    id: 'rwenzori',
    name: 'Rwenzori foothills',
    district: 'Kabarole & Bundibugyo',
    lat: 0.55,
    lon: 30.05,
    altitudeM: [1500, 2300],
    species: ['arabica'],
    summary:
      'Volcanic soils on the eastern slopes of the Mountains of the Moon. Cool nights and two rainy seasons give slow-ripening Arabica cherries.',
  },
  {
    id: 'kabarole',
    name: 'Fort Portal',
    district: 'Kabarole',
    lat: 0.671,
    lon: 30.275,
    altitudeM: [1450, 1650],
    species: ['robusta', 'arabica'],
    summary:
      'Home of Boldstone. Crater-lake country where Robusta and Arabica smallholdings sit side by side with tea and banana.',
  },
  {
    id: 'kyenjojo',
    name: 'Kyenjojo',
    district: 'Kyenjojo',
    lat: 0.633,
    lon: 30.621,
    altitudeM: [1250, 1400],
    species: ['robusta'],
    summary:
      'One of Uganda’s leading Robusta districts: fertile soils, reliable rainfall and the site of the Boldstone agroforestry estate.',
  },
  {
    id: 'kyegegwa',
    name: 'Kyegegwa',
    district: 'Kyegegwa',
    lat: 0.502,
    lon: 31.041,
    altitudeM: [1200, 1350],
    species: ['robusta'],
    summary: 'Rolling hills east of Kyenjojo with a growing community of Robusta smallholders.',
  },
  {
    id: 'kamwenge',
    name: 'Kamwenge',
    district: 'Kamwenge',
    lat: 0.187,
    lon: 30.454,
    altitudeM: [1150, 1450],
    species: ['robusta'],
    summary: 'South of Fort Portal, between Kibale forest and Queen Elizabeth park. Mixed farms with Robusta under shade.',
  },
];

/**
 * The farms and co-operatives Boldstone buys from (named in the manager's review, Dec 2026).
 * Legacy Coffee Estate has a full profile. The others are listed by name until the team sends
 * their details; their regions are a best guess from the place names and must be confirmed.
 * Coordinates are the region's approximate centre.
 */
export const farms: Farm[] = [
  {
    id: 'legacy-coffee-estate',
    name: 'Legacy Coffee Estate',
    type: 'estate',
    regionId: 'kyenjojo',
    lat: 0.633,
    lon: 30.621,
    acres: 32,
    // Altitude was given as "1360–1420 ft" — probably metres. Hidden until confirmed.
    producers: 1,
    grownBy: 'Muhereza Patrick & Family',
    species: ['robusta'],
    shadeTrees: [],
    practices: ['Family farm', 'Hand-picked red cherries', 'Natural process: dried in the cherry'],
    summary: 'A 32-acre Robusta farm in Butiiti, Kyenjojo, run by Muhereza Patrick and his family.',
    story:
      'Muhereza Patrick and his family grow Robusta on 32 acres in Butiiti, Kyenjojo. The cherries are hand-picked when they are red and dried whole in the cherry (the natural process), then shipped to Melbourne for roasting.',
    isSample: false,
  },
  partner('butiiti-cooperative', 'Butiiti Coffee Farmers Co-operative', 'cooperative', 'kyenjojo', ['robusta']),
  partner('kyarusoozi-cooperative', 'Kyarusoozi Coffee Farmers Co-operative', 'cooperative', 'kyenjojo', ['robusta']),
  partner('butunduzi-cooperative', 'Butunduzi Coffee Farmers Co-operative', 'cooperative', 'kyenjojo', ['robusta']),
  partner('kyegegwa-farmers-group', 'Kyegegwa Coffee Farmers Group', 'smallholder-network', 'kyegegwa', ['robusta']),
  partner('mugamba-coffee-farm', 'Mugamba Coffee Farm', 'estate', 'kabarole', []),
  partner('kasenda-coffee-estate', 'Kasenda Coffee Estate', 'estate', 'kabarole', []),
];

/** A partner listed by name only, until the team sends its details. */
function partner(id: string, name: string, type: Farm['type'], regionId: string, species: Farm['species']): Farm {
  const region = regions.find((r) => r.id === regionId)!;
  return {
    id,
    name,
    type,
    regionId,
    lat: region.lat,
    lon: region.lon,
    species,
    shadeTrees: [],
    practices: [],
    summary: 'Full profile coming soon.',
    story: '',
    isSample: true,
  };
}
