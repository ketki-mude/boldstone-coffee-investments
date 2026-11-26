import { regions, type Product } from '@boldstone/shared';
import { altitude } from '@/lib/format';
import { CoffeeBag } from './coffee-bag';

export function ProductBag({
  product,
  weightGrams,
  className,
  shadow,
  idSuffix = '',
}: {
  product: Product;
  weightGrams?: number;
  className?: string;
  shadow?: boolean;
  idSuffix?: string;
}) {
  const region = regions.find((r) => r.id === product.regionId);
  const origin = `${region?.name ?? 'Western'}${region ? '' : ' Uganda'}`;
  return (
    <CoffeeBag
      idKey={`bag-${product.slug}-${weightGrams ?? 250}${idSuffix}`}
      name={product.name}
      label={product.label}
      origin={origin}
      process={product.process}
      altitude={altitude(product.altitudeM)}
      roastLevel={product.roastLevel}
      notes={product.tastingNotes}
      weightGrams={weightGrams}
      className={className}
      shadow={shadow}
    />
  );
}
