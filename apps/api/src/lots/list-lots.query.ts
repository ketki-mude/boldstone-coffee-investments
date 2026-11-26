import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import type { LotStatus, Process, Species } from '@boldstone/shared';

export const SPECIES_VALUES: Species[] = ['arabica', 'robusta'];
export const PROCESS_VALUES: Process[] = ['washed', 'natural', 'honey'];
export const LOT_STATUS_VALUES: LotStatus[] = ['available', 'pre-shipment', 'reserved', 'contracted', 'sold-out'];

export class ListLotsQuery {
  @ApiPropertyOptional({ enum: SPECIES_VALUES })
  @IsOptional()
  @IsIn(SPECIES_VALUES)
  species?: Species;

  @ApiPropertyOptional({ enum: PROCESS_VALUES })
  @IsOptional()
  @IsIn(PROCESS_VALUES)
  process?: Process;

  @ApiPropertyOptional({ enum: LOT_STATUS_VALUES })
  @IsOptional()
  @IsIn(LOT_STATUS_VALUES)
  status?: LotStatus;
}
