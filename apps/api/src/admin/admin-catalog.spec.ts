import { describe, expect, it } from 'vitest';
import { can, ROLE_PERMISSIONS } from '@boldstone/shared';
import { lotAvailability, skuStem, slugify } from './admin-catalog.service.js';
import { parseLotInput, parseProductInput, parseSubscriptionAction } from './input-parsers.js';

describe('roles', () => {
  it('match what the owner asked for', () => {
    expect(can(['OWNER'], 'staff')).toBe(true);
    expect(can(['ORDERS'], 'orders')).toBe(true);
    expect(can(['ORDERS'], 'content')).toBe(false);
    expect(can(['CONTENT'], 'content')).toBe(true);
    expect(can(['CONTENT'], 'orders')).toBe(false);
    expect(can(['VIEWER'], 'orders')).toBe(false);
    expect(can(['VIEWER'], 'export')).toBe(false);
    expect(ROLE_PERMISSIONS.VIEWER).toEqual([]);
    // One person, several roles (PM is Orders + Content).
    expect(can(['ORDERS', 'CONTENT'], 'content')).toBe(true);
  });
});

describe('green lot bags', () => {
  it('available = total − active allocations, sold out at 0', () => {
    expect(lotAvailability(300, 40)).toEqual({ available: 260, soldOut: false });
    expect(lotAvailability(300, 300)).toEqual({ available: 0, soldOut: true });
    expect(lotAvailability(10, 12)).toEqual({ available: 0, soldOut: true });
  });
});

describe('new coffee names', () => {
  it('make clean web addresses and SKU stems', () => {
    expect(slugify('Legacy Coffee Estate')).toBe('legacy-coffee-estate');
    expect(slugify('Fort Portal Dark & Bold!')).toBe('fort-portal-dark-and-bold');
    expect(skuStem('Legacy Coffee Estate')).toBe('LCE');
    expect(skuStem('Tooro')).toBe('TOO');
  });
});

describe('form parsing', () => {
  const coffee = {
    name: 'Test', tagline: 'Nice', description: 'A good coffee.', species: ['robusta', 'tea'], process: 'natural',
    roastLevel: 'medium', regionId: 'kyenjojo', varieties: 'Nganda, , Erecta', tastingNotes: ['Cocoa'],
    profile: { acidity: '2', body: 4, sweetness: 3, intensity: 4 }, bestFor: ['espresso', 'nope'],
    label: { base: '#0f2620', ink: '#f4efe6', accent: '#e0a43a' }, isActive: true, hacker: 'dropped',
    variants: [{ weightGrams: '250', price: '1800', initialStock: '50' }],
  };

  it('keeps known fields, drops unknown values', () => {
    const p = parseProductInput(coffee);
    expect(p.species).toEqual(['robusta']);
    expect(p.varieties).toEqual(['Nganda', 'Erecta']);
    expect(p.bestFor).toEqual(['espresso']);
    expect(p.profile.acidity).toBe(2);
    expect(p.variants[0]).toMatchObject({ weightGrams: 250, price: 1800, initialStock: 50, isActive: true });
    expect('hacker' in p).toBe(false);
  });

  it('rejects odd sizes and bad colours', () => {
    expect(() => parseProductInput({ ...coffee, variants: [{ weightGrams: 300, price: 1000 }] })).toThrow(/250 g, 500 g or 1 kg/);
    expect(() => parseProductInput({ ...coffee, label: { base: 'red', ink: '#000000', accent: '#000000' } })).toThrow(/bag colours/);
  });

  it('upper-cases lot codes and checks the status', () => {
    const lot = parseLotInput({
      code: 'bsl-27-kye-02', name: 'Lot', species: 'robusta', process: 'natural', producerType: 'estate', grade: 'S15',
      regionId: 'kyenjojo', harvestSeason: '2026/27', harvestMonths: 'Oct–Jan', bagKg: 60, bagType: 'Jute', bagsTotal: 300,
      minBags: 5, warehouse: 'Kampala', incoterms: 'FOB Mombasa', shipmentWindow: 'Mar', summary: 'Good lot.', status: 'available',
    });
    expect(lot.code).toBe('BSL-27-KYE-02');
    expect(() => parseLotInput({ ...lot, status: 'sold-out' })).toThrow(/status/);
  });

  it('reads subscription changes', () => {
    expect(parseSubscriptionAction({ action: 'skip' })).toEqual({ action: 'skip' });
    expect(parseSubscriptionAction({ action: 'change-item', grind: 'ground', quantity: '2' })).toEqual({ action: 'change-item', grind: 'ground', quantity: 2 });
    expect(() => parseSubscriptionAction({ action: 'change-address', address: { line1: '1 Main St', suburb: 'Carlton', state: 'VIC', postcode: '30' } })).toThrow(/4 digits/);
    expect(() => parseSubscriptionAction({ action: 'explode' })).toThrow(/Unknown/);
  });
});
