import test from 'node:test';
import assert from 'node:assert/strict';
import { buildApp } from '../src/app.js';
import { database } from '../src/db.js';
import {
  isExcludedZeladoriaSubtype,
  isZeladoriaCall,
  isZeladoriaServiceType,
} from '../../shared/zeladoria.js';
import { isBaselineZeladoriaCall, ZELADORIA_APPROVED_PAIRS, ZELADORIA_SERVICE_TYPES } from '../../shared/zeladoria.js';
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
    const ids = ['zel-street', 'zel-individual', 'zel-home', 'zel-info', 'zel-nopoint', 'zel-spell', 'zel-sensitive', 'zel-animal-other', 'zel-approved-info', 'zel-variant'];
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
    await pool.query(
      `INSERT INTO official_calls(id,external_id,service_type,service_subtype,opened_at,latitude,longitude,
         neighborhood_name,street_name,status_justification)
       VALUES ('zel-sensitive','zel-sensitive','Proteção de animais',
               'Vistoria técnica em local onde há maus-tratos de animais domésticos',
               '2026-11-05',-22.9,-43.2,'ZelPrivado','Rua reservada','detalhe-oculto-zelsegredo'),
              ('zel-animal-other','zel-animal-other','Proteção de animais','Adoção de animais',
               '2026-11-06',-22.9,-43.2,'ZelPrivado',NULL,NULL),
              ('zel-approved-info','zel-approved-info','Coleta Seletiva','Informações sobre Implantação de coleta seletiva',
               '2026-11-07',NULL,NULL,'ZelColeta',NULL,NULL),
              ('zel-variant','zel-variant','Arboviroses',
               'Vistoria em foco de Aēdes Aegypti (Dengue, Chikungunya e Zika)',
               '2026-11-07',-22.9,-43.2,'ZelPrivado','Rua reservada','detalhe-oculto-zelsegredo')`,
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

    const sensitiveList = await app.inject('/api/rio1746/calls?bairro=ZelPrivado&tema=animals');
    assert.equal(sensitiveList.statusCode, 200, sensitiveList.body);
    assert.deepEqual(sensitiveList.json().data.calls.map((call: { id: string }) => call.id), ['zel-sensitive']);
    for (const url of ['/api/rio1746/calls/zel-sensitive', '/api/rio1746/calls?search=zel-sensitive']) {
      const response = await app.inject(url);
      assert.equal(response.statusCode, 200, response.body);
      const data = response.json().data;
      const call = data.calls ? data.calls[0] : data;
      assert.equal(call.id, 'zel-sensitive');
      for (const field of ['latitude', 'longitude', 'streetName', 'statusJustification']) {
        assert.equal(call[field], null, field);
      }
    }
    for (const url of [
      '/api/rio1746/calls?search=detalhe-oculto-zelsegredo',
      '/api/rio1746/calls?bairro=ZelPrivado&hasCoordinates=true',
      '/api/rio1746/calls?bairro=ZelPrivado&north=-22&south=-23&east=-43&west=-44',
    ]) assert.equal((await app.inject(url)).json().data.total, 0, url);

    const variantMap = await app.inject('/api/rio1746/map?search=zel-variant' + viewport);
    assert.equal(variantMap.statusCode, 200, variantMap.body);
    assert.equal(variantMap.json().data.total, 1);
    assert.equal(variantMap.json().data.locatedTotal, 0);
    assert.deepEqual(variantMap.json().data.cells, []);

    const protectedMap = (await app.inject('/api/rio1746/map?bairro=ZelPrivado' + viewport)).json().data;
    assert.equal(protectedMap.total, 1);
    assert.equal(protectedMap.locatedTotal, 0);
    assert.equal(protectedMap.unlocatedTotal, 1);
    assert.equal(protectedMap.bounds, null);
    assert.deepEqual(protectedMap.cells, []);
    assert.equal((await app.inject('/api/rio1746/overview?bairro=ZelPrivado')).json().data.callsWithCoordinates, 0);
    assert.ok(filters.tipos.includes('Proteção de animais'));
    assert.ok(filters.subtipos.includes('Informações sobre Implantação de coleta seletiva'));
    assert.equal(filters.subtipos.includes('Adoção de animais'), false);

    const overview = (await app.inject('/api/rio1746/overview?bairro=ZelBairro')).json().data;
    assert.equal(overview.totalCalls, 2);
    assert.deepEqual(
      [...overview.topServices].sort((a: { type: string }, b: { type: string }) => a.type.localeCompare(b.type)),
      [{ type: 'Iluminação Pública', count: 1 }, { type: 'Pavimentação', count: 1 }],
    );
  },
);


test('a revisão acrescenta apenas os doze pares e mantém as exclusões provisórias', () => {
  assert.equal(ZELADORIA_APPROVED_PAIRS.length, 12);
  for (const [, , type, subtype] of ZELADORIA_APPROVED_PAIRS) {
    assert.equal(isBaselineZeladoriaCall(type, subtype), false, subtype);
    assert.equal(isZeladoriaCall(type, subtype), true, subtype);
    assert.equal(isZeladoriaCall('Cadastro Único', subtype), false, subtype);
    assert.equal(resolveServiceThemeId(type, subtype), resolveServiceThemeId(type, null), subtype);
    assert.ok(isMacroThemeId(resolveServiceThemeId(type, null)), type);
  }
  assert.equal(isZeladoriaCall('Arborização', 'Arborização para liberação de habite-se'), false);
  assert.equal(isZeladoriaCall('Arborização', 'Autorização de poda ou remoção de árvore em área particular'), false);
  assert.equal(isZeladoriaCall('Arborização', 'Solicitação de plantio de árvore (Planta+Rio)'), true);
});
