/**
 * One-off: load PM's spreadsheet of coffees (retail) and green lots (B2B).
 * After this first load, coffees and lots are added and edited in the admin.
 *
 *   npm run import:catalog -w @boldstone/api -- --template boldstone-catalog.xlsx   # write a blank template
 *   npm run import:catalog -w @boldstone/api -- boldstone-catalog.xlsx --check      # check only, import nothing
 *   npm run import:catalog -w @boldstone/api -- boldstone-catalog.xlsx              # check, then import
 *
 * Every row is checked first. If any row has a problem, NOTHING is imported and each problem
 * is listed with its sheet and row number.
 */
import { HttpException } from '@nestjs/common';
import ExcelJS from 'exceljs';
import {
  BAG_LABEL_PRESETS,
  type LotInput,
  type ProductInput,
} from '@boldstone/shared';
import { SYSTEM_ACTORS } from '../src/common/actor.js';
import { AdminCatalogService } from '../src/admin/admin-catalog.service.js';
import { parseLotInput, parseProductInput } from '../src/admin/input-parsers.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { argValue, createScriptContext } from './script-module.js';

const COFFEE_COLUMNS = [
  'Name', 'Tagline', 'Description', 'Species', 'Process', 'Roast level', 'Region', 'Farm', 'Green lot code',
  'Varieties', 'Tasting notes', 'Acidity (1-5)', 'Body (1-5)', 'Sweetness (1-5)', 'Intensity (1-5)', 'Best for',
  'Bag colour', 'Price 250 g', 'Price 500 g', 'Price 1 kg', 'Bags 250 g', 'Bags 500 g', 'Bags 1 kg', 'Show on shop',
];
const LOT_COLUMNS = [
  'Lot code', 'Name', 'Species', 'Process', 'Producer type', 'Varieties', 'Grade', 'Region', 'Farm',
  'Harvest season', 'Harvest months', 'Bag size (kg)', 'Bag type', 'Total bags', 'Minimum bags', 'Warehouse',
  'Incoterms', 'Shipment window', 'Price type', 'Price per kg (USD)', 'Price basis', 'Cup score', 'Cup notes',
  'Moisture %', 'Screen', 'Altitude min (m)', 'Altitude max (m)', 'Summary', 'Status',
];

const lower = (v: unknown) => String(v ?? '').trim().toLowerCase();
const slugish = (v: unknown) => lower(v).replace(/\s+/g, '-');

async function writeTemplate(path: string): Promise<void> {
  const wb = new ExcelJS.Workbook();
  const help = wb.addWorksheet('Read me');
  help.addRows([
    ['How to fill this in'],
    ['One row per coffee on the "Coffees" sheet and one row per green lot on the "Lots" sheet. Leave the header row as it is.'],
    ['Lists (Varieties, Tasting notes, Best for, Incoterms, Cup notes): separate with commas.'],
    ['Species: Arabica, Robusta or Both.  Process: Washed, Natural or Honey.  Roast level: Light, Medium, Medium-dark or Dark.'],
    ['Best for: Espresso, Moka pot, Filter, French press, With milk.'],
    [`Bag colour: ${BAG_LABEL_PRESETS.map((p) => p.name).join(', ')}.`],
    ['Prices in Australian dollars, e.g. 18 or 18.50. Leave a size blank if you don’t sell it.'],
    ['Region and Farm: the names as they appear on the website (Our Story / Origins).'],
    ['Producer type: Estate, Smallholder network or Co-operative.  Price type: On request or Indicative.'],
    ['Status: Available, Pre-shipment, Reserved or Contracted.  Show on shop: Yes or No.'],
  ]);
  help.getColumn(1).width = 120;
  const coffees = wb.addWorksheet('Coffees');
  coffees.addRow(COFFEE_COLUMNS).font = { bold: true };
  coffees.addRow([
    'Example Estate', 'Chocolatey and smooth', 'A sentence or two about the coffee.', 'Robusta', 'Natural', 'Medium',
    'Kyenjojo', 'Legacy Coffee Estate', '', 'Nganda', 'Cocoa, Molasses', 2, 4, 3, 4, 'Espresso, With milk',
    'Forest', 18, 32, 58, 50, 30, 20, 'No',
  ]);
  const lots = wb.addWorksheet('Lots');
  lots.addRow(LOT_COLUMNS).font = { bold: true };
  lots.addRow([
    'BSL-27-EXA-01', 'Example Natural', 'Robusta', 'Natural', 'Estate', 'Nganda', 'Screen 15+', 'Kyenjojo', '',
    '2026/27 main crop', 'Oct–Jan', 60, 'GrainPro-lined jute', 300, 5, 'Kampala', 'FOB Mombasa, FCA Kampala',
    'Mar–Apr 2027', 'On request', '', '', '', 'Cocoa, Dried fruit', '', '', '', '', 'Short summary for buyers.', 'Available',
  ]);
  for (const ws of [coffees, lots]) ws.columns.forEach((c) => (c.width = 18));
  await wb.xlsx.writeFile(path);
  console.log(`Template written to ${path}`);
}

function rowObject(ws: ExcelJS.Worksheet, columns: string[]): { row: number; get: (name: string) => unknown }[] {
  const header = (ws.getRow(1).values as unknown[]).slice(1).map((v) => String(v ?? '').trim());
  const missing = columns.filter((c) => !header.includes(c));
  if (missing.length) throw new Error(`Sheet "${ws.name}" is missing columns: ${missing.join(', ')}`);
  const out: { row: number; get: (name: string) => unknown }[] = [];
  ws.eachRow((r, n) => {
    if (n === 1) return;
    const values = (r.values as unknown[]).slice(1).map((v) => (v && typeof v === 'object' && 'result' in v ? (v as { result: unknown }).result : v));
    if (values.every((v) => v === null || v === undefined || String(v).trim() === '')) return;
    out.push({ row: n, get: (name: string) => values[header.indexOf(name)] });
  });
  return out;
}

const app = await createScriptContext();
try {
  const template = argValue('template');
  if (template) {
    await writeTemplate(template);
  } else {
    const file = process.argv.slice(2).find((a) => !a.startsWith('--') && a !== argValue('template'));
    if (!file) throw new Error('Give the spreadsheet: npm run import:catalog -- <file.xlsx>');
    const checkOnly = process.argv.includes('--check');
    const prisma = app.get(PrismaService);
    const catalog = app.get(AdminCatalogService);

    const [regions, farms, lotCodes] = await Promise.all([
      prisma.region.findMany(),
      prisma.farm.findMany(),
      prisma.greenLot.findMany({ select: { code: true } }),
    ]);
    const regionId = (v: unknown) => regions.find((r) => lower(r.name) === lower(v) || r.id === slugish(v))?.id;
    const farmId = (v: unknown) => farms.find((f) => lower(f.name) === lower(v) || f.id === slugish(v))?.id;
    const existingLots = new Set(lotCodes.map((l) => l.code));

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.readFile(file);
    const problems: string[] = [];
    const coffees: ProductInput[] = [];
    const lots: LotInput[] = [];

    const coffeeSheet = wb.getWorksheet('Coffees');
    for (const r of coffeeSheet ? rowObject(coffeeSheet, COFFEE_COLUMNS) : []) {
      const where = `Coffees row ${r.row}`;
      try {
        const species = lower(r.get('Species'));
        const preset = BAG_LABEL_PRESETS.find((p) => lower(p.name) === lower(r.get('Bag colour'))) ?? BAG_LABEL_PRESETS[0];
        const region = regionId(r.get('Region'));
        if (!region) throw new Error(`Region "${String(r.get('Region') ?? '')}" isn’t on the website.`);
        const farmName = String(r.get('Farm') ?? '').trim();
        const farm = farmName ? farmId(farmName) : undefined;
        if (farmName && !farm) throw new Error(`Farm "${farmName}" isn’t on the website.`);
        const variants = ([[250, 'Price 250 g', 'Bags 250 g'], [500, 'Price 500 g', 'Bags 500 g'], [1000, 'Price 1 kg', 'Bags 1 kg']] as const)
          .filter(([, price]) => String(r.get(price) ?? '').trim() !== '')
          .map(([weightGrams, price, bags]) => ({
            weightGrams,
            price: Math.round(Number(r.get(price)) * 100),
            isActive: true,
            initialStock: Number(r.get(bags) ?? 0) || 0,
          }));
        const input = parseProductInput({
          name: r.get('Name'),
          tagline: r.get('Tagline'),
          description: r.get('Description'),
          species: species === 'both' ? ['arabica', 'robusta'] : [species],
          process: lower(r.get('Process')),
          roastLevel: slugish(r.get('Roast level')),
          regionId: region,
          farmId: farm,
          lotCode: String(r.get('Green lot code') ?? '').trim().toUpperCase() || undefined,
          varieties: String(r.get('Varieties') ?? ''),
          tastingNotes: String(r.get('Tasting notes') ?? ''),
          profile: {
            acidity: r.get('Acidity (1-5)'),
            body: r.get('Body (1-5)'),
            sweetness: r.get('Sweetness (1-5)'),
            intensity: r.get('Intensity (1-5)'),
          },
          bestFor: String(r.get('Best for') ?? '')
            .split(',')
            .map((b) => (lower(b) === 'with milk' ? 'milk-drinks' : slugish(b))),
          label: preset.label,
          isActive: lower(r.get('Show on shop')) === 'yes',
          variants,
        });
        catalog.checkProduct(input, true);
        coffees.push(input);
      } catch (err) {
        problems.push(`${where}: ${describe(err)}`);
      }
    }

    const lotSheet = wb.getWorksheet('Lots');
    const seen = new Set<string>();
    for (const r of lotSheet ? rowObject(lotSheet, LOT_COLUMNS) : []) {
      const where = `Lots row ${r.row}`;
      try {
        const region = regionId(r.get('Region'));
        if (!region) throw new Error(`Region "${String(r.get('Region') ?? '')}" isn’t on the website.`);
        const farmName = String(r.get('Farm') ?? '').trim();
        const farm = farmName ? farmId(farmName) : undefined;
        if (farmName && !farm) throw new Error(`Farm "${farmName}" isn’t on the website.`);
        const price = String(r.get('Price per kg (USD)') ?? '').trim();
        const input = parseLotInput({
          code: r.get('Lot code'),
          name: r.get('Name'),
          species: lower(r.get('Species')),
          process: lower(r.get('Process')),
          producerType: lower(r.get('Producer type')).replace('co-operative', 'cooperative').replace(/\s+/g, '-'),
          varieties: String(r.get('Varieties') ?? ''),
          grade: r.get('Grade'),
          regionId: region,
          farmId: farm,
          harvestSeason: r.get('Harvest season'),
          harvestMonths: r.get('Harvest months'),
          bagKg: r.get('Bag size (kg)'),
          bagType: r.get('Bag type'),
          bagsTotal: r.get('Total bags'),
          minBags: r.get('Minimum bags'),
          warehouse: r.get('Warehouse'),
          incoterms: String(r.get('Incoterms') ?? ''),
          shipmentWindow: r.get('Shipment window'),
          priceType: lower(r.get('Price type')) === 'indicative' ? 'indicative' : 'on-request',
          pricePerKg: price ? Math.round(Number(price) * 100) : undefined,
          priceBasis: r.get('Price basis'),
          cupScore: r.get('Cup score'),
          cupNotes: String(r.get('Cup notes') ?? ''),
          moisturePct: r.get('Moisture %'),
          screen: r.get('Screen'),
          altitudeMin: r.get('Altitude min (m)'),
          altitudeMax: r.get('Altitude max (m)'),
          summary: r.get('Summary'),
          status: slugish(r.get('Status')),
        });
        catalog.checkLot(input);
        if (existingLots.has(input.code)) throw new Error(`Lot ${input.code} already exists. Edit it in the admin instead.`);
        if (seen.has(input.code)) throw new Error(`Lot ${input.code} is in the sheet twice.`);
        seen.add(input.code);
        lots.push(input);
      } catch (err) {
        problems.push(`${where}: ${describe(err)}`);
      }
    }

    if (problems.length) {
      console.error(`\nNothing was imported. Fix these ${problems.length} problem(s) and run it again:\n`);
      for (const p of problems) console.error(`  • ${p}`);
      process.exitCode = 1;
    } else if (checkOnly) {
      console.log(`All good: ${coffees.length} coffee(s) and ${lots.length} lot(s) ready to import. Run again without --check.`);
    } else {
      for (const lot of lots) await catalog.createLot(lot, SYSTEM_ACTORS.cli);
      for (const coffee of coffees) await catalog.createProduct(coffee, SYSTEM_ACTORS.cli);
      console.log(`Imported ${coffees.length} coffee(s) and ${lots.length} lot(s). New coffees stay hidden until "Show on shop" is on.`);
    }
  }
} finally {
  await app.close();
}

function describe(err: unknown): string {
  if (err instanceof HttpException) {
    const body = err.getResponse() as { message?: string | string[] } | string;
    const msg = typeof body === 'string' ? body : body.message;
    return Array.isArray(msg) ? msg.join(' ') : String(msg ?? err.message);
  }
  return (err as Error).message;
}
