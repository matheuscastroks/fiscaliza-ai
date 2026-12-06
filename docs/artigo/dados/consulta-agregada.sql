WITH bairros AS (
  SELECT id_bairro, IF(COUNT(*) = 1, ANY_VALUE(NULLIF(TRIM(nome), '')), NULL) AS bairro
  FROM `datario.dados_mestres.bairro` GROUP BY id_bairro
), fonte AS (
  SELECT c.tipo, c.subtipo, c.id_tipo, c.id_subtipo, b.bairro,
    NULLIF(TRIM(c.id_chamado), '') AS id,
    SAFE_CAST(c.latitude AS FLOAT64) BETWEEN -23.15 AND -22.7
      AND SAFE_CAST(c.longitude AS FLOAT64) BETWEEN -43.8 AND -43.1 AS ponto
  FROM `datario.adm_central_atendimento_1746.chamado` c
  LEFT JOIN bairros b ON b.id_bairro = c.id_bairro
  WHERE c.data_particao BETWEEN DATE '2025-09-21' AND DATE '2026-09-20'
)
SELECT tipo, subtipo, id_tipo, id_subtipo, bairro, GROUPING(tipo) AS global,
  GROUPING(bairro) AS agrega_bairro, COUNT(*) AS total,
  COUNT(DISTINCT id) AS ids_distintos, COUNTIF(id IS NULL) AS ids_ausentes,
  COUNTIF(ponto) AS com_ponto
FROM fonte
GROUP BY GROUPING SETS ((), (tipo, subtipo, id_tipo, id_subtipo),
  (tipo, subtipo, id_tipo, id_subtipo, bairro))
