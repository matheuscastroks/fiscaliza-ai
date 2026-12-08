WITH bairros AS (
  SELECT id_bairro, IF(COUNT(*) = 1, ANY_VALUE(NULLIF(TRIM(nome), '')), NULL) AS nome
  FROM `datario.dados_mestres.bairro`
  GROUP BY id_bairro
), fonte AS (
  SELECT c.data_particao, c.data_inicio, c.data_fim, c.id_bairro, b.nome AS nome_bairro,
    c.categoria, c.tipo, c.subtipo, c.id_tipo, c.id_subtipo, c.status, c.situacao,
    c.tipo_situacao, SAFE_CAST(c.latitude AS FLOAT64) AS lat,
    SAFE_CAST(c.longitude AS FLOAT64) AS lng,
    CONCAT(COALESCE(c.tipo, ''), '\u001f', COALESCE(c.subtipo, '')) IN UNNEST(@pares) AS conhecido,
    REGEXP_REPLACE(NORMALIZE(LOWER(TRIM(COALESCE(c.subtipo, ''))), NFD), r'\p{M}', '')
      IN UNNEST(@protegidos) AS protegido
  FROM `datario.adm_central_atendimento_1746.chamado` AS c
  LEFT JOIN bairros AS b USING (id_bairro)
  WHERE c.data_particao BETWEEN DATE '2025-09-21' AND DATE '2026-09-20'
), localizacao AS (
  SELECT *, COALESCE(lat BETWEEN -23.15 AND -22.7 AND lng BETWEEN -43.8 AND -43.1, FALSE) AS plausivel
  FROM fonte
)
SELECT CAST(900000000 + ROW_NUMBER() OVER () AS STRING) AS id_chamado,
  data_particao, DATE(data_inicio) AS data_inicio, DATE(data_fim) AS data_fim,
  id_bairro, nome_bairro, categoria, tipo, subtipo, id_tipo, id_subtipo, status, situacao, tipo_situacao,
  IF(plausivel, 'plausible', IF(lat IS NULL OR lng IS NULL, 'missing', 'invalid')) AS classe_coordenada,
  IF(plausivel AND conhecido AND NOT protegido, ROUND(lat, 3), NULL) AS latitude,
  IF(plausivel AND conhecido AND NOT protegido, ROUND(lng, 3), NULL) AS longitude
FROM localizacao
