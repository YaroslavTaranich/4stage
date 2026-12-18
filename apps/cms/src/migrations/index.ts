import * as migration_20261217_231435_baseline from './20261217_231435_baseline';

export const migrations = [
  {
    up: migration_20261217_231435_baseline.up,
    down: migration_20261217_231435_baseline.down,
    name: '20261217_231435_baseline'
  },
];
