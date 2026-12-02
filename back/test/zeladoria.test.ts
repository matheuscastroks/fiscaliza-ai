import test from 'node:test';
import assert from 'node:assert/strict';
import { buildApp } from '../src/app.js';
import { database } from '../src/db.js';
import {
  isExcludedZeladoriaSubtype,
  isZeladoriaCall,
  isZeladoriaServiceType,
} from '../../shared/zeladoria.js';
import { ZELADORIA_SERVICE_TYPES } from '../../shared/zeladoria.js';
import { isMacroThemeId, resolveServiceThemeId } from '../../shared/service-themes.js';

test('a lista de zeladoria diz o que entra e tolera espaços e caixa da fonte', () => {
  assert.equal(isZeladoriaServiceType('Iluminação Pública'), true);
  assert.equal(isZeladoriaServiceType('  iluminação   pública '), true);
  assert.equal(isZeladoriaServiceType('Cadastro Único'), false);
  assert.equal(isZeladoriaServiceType('Remoção Gratuita'), false);
  assert.equal(isZeladoriaServiceType('Perturbação do sossego'), false);
  assert.equal(isZeladoriaServiceType('Tipo novo na fonte'), false);
  assert.equal(isZeladoriaServiceType(null), false);
});

test('todo tipo de zeladoria cai numa categoria do filtro', () => {
  for (const type of ZELADORIA_SERVICE_TYPES) {
    assert.ok(isMacroThemeId(resolveServiceThemeId(type, null)), type);
  }
  assert.equal(resolveServiceThemeId('Limpeza e manutenção de praças e parques', null), 'nature');
  assert.equal(resolveServiceThemeId('Recapeamento asfáltico', null), 'road');
  assert.equal(resolveServiceThemeId('Geotecnia', null), 'drainage');
});

test('subtipos administrativos ou informativos saem mesmo em tipos incluídos', () => {
  for (const subtype of [
    'Informações sobre a Contribuição para Custeio do Serviço de Iluminação Pública (COSIP)',
    'Certidão de existência de Iluminação Pública',
    'Homologação de materiais e equipamentos de iluminação pública',
    'Informações sobre concurso da Comlurb',
    'Acidentes com veículos ou equipamentos da COMLURB',
    'Autorização de início de obra de drenagem urbana - AIO',
    'Cadastramento de profissional na Rio-Águas',
    'Declaração de possibilidade de esgotamento pluvial (DPEP)',
    'Informações sobre instalação de quebra-molas (após avaliação favorável da CET-RIO)',
    'Informação sobre Implantação de coleta domiciliar',
    '  INFORMACOES sobre leilão de veículos rebocados',
  ]) assert.equal(isExcludedZeladoriaSubtype(subtype), true, subtype);
  for (const subtype of [
    'Reparo de luminária',
    'Reparo de buraco, deformação ou afundamento na pista',
    'Fiscalização dos serviços em rede de esgoto realizados pela Zona Oeste Mais Saneamento',
    'Requerimento para instalação de sinal de trânsito',
    null,
    '',
  ]) assert.equal(isExcludedZeladoriaSubtype(subtype), false, String(subtype));
  assert.equal(isZeladoriaCall('Iluminação Pública', 'Reparo de luminária'), true);
  assert.equal(isZeladoriaCall('Iluminação Pública', 'Certidão de existência de Iluminação Pública'), false);
  assert.equal(isZeladoriaCall('Cadastro Único', 'Reparo de luminária'), false);
  assert.equal(isZeladoriaCall('Pavimentação', null), true);
});

test(
  'PostgreSQL: o Explorar mostra só zeladoria; protocolo exato, detalhe e salvos alcançam qualquer chamado',
  { skip: !process.env.DATABASE_URL },
  async (t) => {
    const { pool } = database();
    const app = await buildApp();
    const ids = ['zel-street', 'zel-individual', 'zel-home', 'zel-info', 'zel-nopoint', 'zel-spell'];
    t.after(async () => {
      await pool.query('DELETE FROM official_calls WHERE id = ANY($1::text[])', [ids]);
      await app.close();
      await pool.end();
    });
    await pool.query(
      `INSERT INTO official_calls(id,external_id,service_type,service_subtype,opened_at,latitude,longitude,neighborhood_name,official_situation)
       VALUES ('zel-street','zel-street','Pavimentação','zel-fixture','2026-11-01',-22.9,-43.2,'ZelBairro','Não Encerrado'),
              ('zel-individual','zel-individual','Cadastro Único','zel-fixture','2026-11-02',NULL,NULL,'ZelBairro','Não Encerrado'),
              ('zel-home','zel-home','Remoção Gratuita','zel-fixture','2026-11-03',-22.9,-43.2,'ZelBairro','Não Encerrado'),
              ('zel-info','zel-info','Pavimentação','Informações sobre zel-fixture','2026-11-04',-22.9,-43.2,'ZelBairro','Não Encerrado'),
              ('zel-nopoint','zel-nopoint','Iluminação Pública','zel-fixture','2026-10-31',NULL,NULL,'ZelBairro','Não Encerrado'),
              ('zel-spell','zel-spell','pavimentação ','zel-spelling','2026-10-30',-22.9,-43.2,'ZelBairro2','Não Encerrado')`,
    );
    const list = await app.inject('/api/rio1746/calls?search=zel-fixture');
    assert.equal(list.statusCode, 200, list.body);
    // Fica fora o tipo individual, o tipo de porta de casa e o subtipo informativo;
    // o chamado sem coordenada continua na lista.
    assert.deepEqual(list.json().data.calls.map((c: { id: string }) => c.id), ['zel-street', 'zel-nopoint']);
    assert.equal(list.json().data.total, 2);

    // Mapa e lista contam o mesmo conjunto; o mapa separa o que não tem ponto.
    const viewport = '&viewNorth=-22&viewSouth=-23&viewEast=-43&viewWest=-44';
    const map = (await app.inject('/api/rio1746/map?search=zel-fixture' + viewport)).json().data;
    assert.equal(map.total, 2);
    assert.equal(map.locatedTotal, 1);
    assert.equal(map.unlocatedTotal, 1);

    // A paginação por cursor percorre o mesmo conjunto, sem repetir nem vazar chamados.
    const seen: string[] = [];
    let cursor: string | null = null;
    do {
      const page: Awaited<ReturnType<typeof app.inject>> = await app.inject(
        '/api/rio1746/calls?search=zel-fixture&limit=1' + (cursor ? '&cursor=' + encodeURIComponent(cursor) : ''),
      );
      assert.equal(page.statusCode, 200, page.body);
      seen.push(...page.json().data.calls.map((c: { id: string }) => c.id));
      cursor = page.json().data.nextCursor ?? null;
    } while (cursor && seen.length < 10);
    assert.deepEqual(seen, ['zel-street', 'zel-nopoint']);

    // Mudar o filtro de tipo mantém o critério: Iluminação traz só o chamado sem ponto.
    const lighting = await app.inject('/api/rio1746/calls?search=zel-fixture&tipo=' + encodeURIComponent('Iluminação Pública'));
    assert.deepEqual(lighting.json().data.calls.map((c: { id: string }) => c.id), ['zel-nopoint']);

    // Um tipo fora da lista pedido explicitamente não aparece.
    const explicit = await app.inject('/api/rio1746/calls?tipo=' + encodeURIComponent('Cadastro Único') + '&search=zel-fixture');
    assert.equal(explicit.json().data.total, 0);

    // O número exato do protocolo encontra o chamado para ser salvo.
    const protocol = await app.inject('/api/rio1746/calls?search=zel-individual');
    assert.deepEqual(protocol.json().data.calls.map((c: { id: string }) => c.id), ['zel-individual']);
    const infoProtocol = await app.inject('/api/rio1746/calls?search=zel-info');
    assert.deepEqual(infoProtocol.json().data.calls.map((c: { id: string }) => c.id), ['zel-info']);
    // Busca parcial não abre a exceção.
    assert.equal((await app.inject('/api/rio1746/calls?search=zel-indiv')).json().data.total, 0);

    const detail = await app.inject('/api/rio1746/calls/zel-individual');
    assert.equal(detail.statusCode, 200);
    assert.equal(detail.json().data.serviceType, 'Cadastro Único');

    const filters = (await app.inject('/api/rio1746/filters')).json().data;
    assert.ok(filters.tipos.includes('Pavimentação'));
    assert.equal(filters.tipos.includes('Cadastro Único'), false);
    assert.equal(filters.tipos.includes('Remoção Gratuita'), false);
    assert.equal(filters.subtipos.includes('Informações sobre zel-fixture'), false);
    // Grafias variantes do mesmo tipo viram uma opção, e o filtro alcança as duas.
    assert.equal(filters.tipos.filter((t: string) => t.toLocaleLowerCase('pt-BR') === 'pavimentação').length, 1);
    const spelled = await app.inject('/api/rio1746/calls?tipo=' + encodeURIComponent('Pavimentação') + '&bairro=ZelBairro2');
    assert.deepEqual(spelled.json().data.calls.map((c: { id: string }) => c.id), ['zel-spell']);

    const overview = (await app.inject('/api/rio1746/overview?bairro=ZelBairro')).json().data;
    assert.equal(overview.totalCalls, 2);
    assert.deepEqual(
      [...overview.topServices].sort((a: { type: string }, b: { type: string }) => a.type.localeCompare(b.type)),
      [{ type: 'Iluminação Pública', count: 1 }, { type: 'Pavimentação', count: 1 }],
    );
  },
);
