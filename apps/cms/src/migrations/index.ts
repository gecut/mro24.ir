import * as migration_20261231_135942_baseline from './20261231_135942_baseline';
import * as migration_20261231_154206_mro_storefront_features from './20261231_154206_mro_storefront_features';

export const migrations = [
  {
    up: migration_20261231_135942_baseline.up,
    down: migration_20261231_135942_baseline.down,
    name: '20261231_135942_baseline',
  },
  {
    up: migration_20261231_154206_mro_storefront_features.up,
    down: migration_20261231_154206_mro_storefront_features.down,
    name: '20261231_154206_mro_storefront_features'
  },
];
