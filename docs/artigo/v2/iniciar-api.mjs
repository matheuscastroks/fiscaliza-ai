import { createRequire } from 'node:module';
import { buildApp } from '../../../back/dist/back/src/app.js';

const connection = new URL(process.env.ARTIGO_DATABASE_URL);
if (connection.hostname !== '127.0.0.1' || connection.pathname !== '/fiscaliza_artigo')
  throw new Error('Banco de avaliação local obrigatório.');

const extendedTimeout = process.argv[2] === '--prazo-ampliado';
if (extendedTimeout) {
  // Opção exclusiva da verificação municipal. A configuração normal tem 10 s.
  const require = createRequire(new URL('../../../back/package.json', import.meta.url));
  const { Client } = require('pg');
  const original = Client.prototype.getStartupConf;
  Client.prototype.getStartupConf = function () {
    const config = original.call(this);
    if (config.database === 'fiscaliza_artigo') config.statement_timeout = '90000';
    return config;
  };
}
const app = await buildApp({ logger: false, databaseUrl: connection.href });
const port = extendedTimeout ? 43137 : 43136;
await app.listen({ host: '127.0.0.1', port });
console.log(`API isolada em ${port}.`);
