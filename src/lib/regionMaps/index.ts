import { AMERICA } from './america';
import { GREECE } from './greece';
import type { RegionSpec } from './types';

export const REGION_SPECS: Record<RegionSpec['id'], RegionSpec> = { america: AMERICA, greece: GREECE };
export type { RegionSpec, RegionSite, RegionPolity, RegionDeity, RegionField, RegionLayer, SiteModel, Sure } from './types';
