import { database } from './db.js';
import { SIURB_NEIGHBORHOOD_LAYER } from './integrations/siurb/catalog.js';
import { syncSiurbNeighborhoods } from './integrations/siurb/sync.js';
async function main() {
  const arg = process.argv[2];
  if (!arg) throw new Error('Informe all ou a camada 18 (limites de bairro).');
  if (arg !== 'all' && Number(arg) !== SIURB_NEIGHBORHOOD_LAYER.id)
    throw new Error('Camada fora do produto: somente a camada 18 pode ser sincronizada.');
  const { db, pool } = database();
  try {
    console.log(JSON.stringify(await syncSiurbNeighborhoods(pool, db)));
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
