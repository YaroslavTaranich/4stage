import * as migration_20261217_231435_baseline from './20261217_231435_baseline';
import * as migration_20261221_003606_upgrade_payload from './20261221_003606_upgrade_payload';

export const migrations = [
  {
    up: migration_20261217_231435_baseline.up,
    down: migration_20261217_231435_baseline.down,
    name: '20261217_231435_baseline',
  },
  {
    up: migration_20261221_003606_upgrade_payload.up,
    down: migration_20261221_003606_upgrade_payload.down,
    name: '20261221_003606_upgrade_payload'
  },
];
