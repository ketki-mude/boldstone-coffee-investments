import { Injectable, NotFoundException } from '@nestjs/common';
import type { Product } from '@boldstone/shared';
import { InventoryService } from '../inventory/inventory.service.js';
import { type Db, PrismaService } from '../prisma/prisma.service.js';
import { type ProductWithVariants, toSharedProduct } from './product.mapper.js';

/** Everything checkout and renewals need to price and reserve, read in one go. */
export interface CatalogSnapshot {
  products: Product[];
  variantIdBySku: Map<string, string>;
}

@Injectable()
export class CatalogService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly inventory: InventoryService,
  ) {}

  async listProducts(db: Db = this.prisma): Promise<Product[]> {
    const rows = await db.product.findMany({
      where: { isActive: true },
      include: { variants: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
    return this.withStock(rows, db);
  }

  async getProduct(slug: string, db: Db = this.prisma): Promise<Product> {
    const row = await db.product.findFirst({ where: { slug, isActive: true }, include: { variants: true } });
    if (!row) throw new NotFoundException(`No coffee called "${slug}"`);
    const [product] = await this.withStock([row], db);
    return product;
  }

  async snapshot(db: Db = this.prisma): Promise<CatalogSnapshot> {
    const rows = await db.product.findMany({ where: { isActive: true }, include: { variants: true } });
    const variantIdBySku = new Map<string, string>();
    for (const p of rows) for (const v of p.variants) if (v.isActive) variantIdBySku.set(v.sku, v.id);
    return { products: await this.withStock(rows, db), variantIdBySku };
  }

  private async withStock(rows: ProductWithVariants[], db: Db): Promise<Product[]> {
    const ids = rows.flatMap((p) => p.variants.map((v) => v.id));
    const stock = await this.inventory.availableByVariant(ids, db);
    return rows.map((p) => toSharedProduct(p, stock));
  }
}
