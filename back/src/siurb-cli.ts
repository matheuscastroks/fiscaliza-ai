import { database } from './db.js';
import { syncSiurbLayer } from './integrations/siurb/sync.js';
import {
  ACTIVE_SIURB_LAYER_IDS,
  getSiurbLayer,
  type SiurbLayerId,
} from './integrations/siurb/catalog.js';
async function main() {
  const arg = process.argv[2];
  if (!arg) throw new Error('Informe all ou a camada 18 (limites de bairro).');
  const ids: SiurbLayerId[] =
    arg === 'all' ? [...ACTIVE_SIURB_LAYER_IDS] : [Number(arg) as SiurbLayerId];
  for (const id of ids) {
    getSiurbLayer(id);
    if (!ACTIVE_SIURB_LAYER_IDS.includes(id))
      throw new Error('Camada fora do produto: só a 18 (limites de bairro) é sincronizada.');
  }
  const { db, pool } = database();
  try {
    for (const id of ids)
      console.log(JSON.stringify(await syncSiurbLayer(pool, db, id)));
  } finally {
    await pool.end();
  }
}
main().catch((error) => {
  console.error(
    error instanceof Error ? error.message : 'Falha na sincronização.',
  );
  process.exitCode = 1;
});
