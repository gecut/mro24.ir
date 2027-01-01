import * as migration_20261231_135942_baseline from './20261231_135942_baseline';
import * as migration_20261231_154206_mro_storefront_features from './20261231_154206_mro_storefront_features';
import * as migration_20261231_181046_mro_pickup_and_delivery_area from './20261231_181046_mro_pickup_and_delivery_area';
import * as migration_20261231_195911_courier_zones from './20261231_195911_courier_zones';
import * as migration_20261231_230519_demo_parity from './20261231_230519_demo_parity';
import * as migration_20270101_004617_data_exchange from './20270101_004617_data_exchange';

export const migrations = [
  {
    up: migration_20261231_135942_baseline.up,
    down: migration_20261231_135942_baseline.down,
    name: '20261231_135942_baseline',
  },
  {
    up: migration_20261231_154206_mro_storefront_features.up,
    down: migration_20261231_154206_mro_storefront_features.down,
    name: '20261231_154206_mro_storefront_features',
  },
  {
    up: migration_20261231_181046_mro_pickup_and_delivery_area.up,
    down: migration_20261231_181046_mro_pickup_and_delivery_area.down,
    name: '20261231_181046_mro_pickup_and_delivery_area',
  },
  {
    up: migration_20261231_195911_courier_zones.up,
    down: migration_20261231_195911_courier_zones.down,
    name: '20261231_195911_courier_zones',
  },
  {
    up: migration_20261231_230519_demo_parity.up,
    down: migration_20261231_230519_demo_parity.down,
    name: '20261231_230519_demo_parity',
  },
  {
    up: migration_20270101_004617_data_exchange.up,
    down: migration_20270101_004617_data_exchange.down,
    name: '20270101_004617_data_exchange'
  },
];
