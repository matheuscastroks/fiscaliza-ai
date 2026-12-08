-- Unidade: linha da fonte original. Campos de identificação são usados só em agregação.
WITH chamados AS (
  SELECT NULLIF(TRIM(CAST(id_chamado AS STRING)), '') AS protocolo, id_bairro
  FROM `datario.adm_central_atendimento_1746.chamado`
  WHERE data_particao BETWEEN DATE '2025-09-21' AND DATE '2026-09-20'
),
protocolos AS (
  SELECT protocolo, COUNT(*) AS linhas
  FROM chamados
  WHERE protocolo IS NOT NULL
  GROUP BY protocolo
),
bairros AS (
  SELECT id_bairro, COUNT(*) AS linhas
  FROM `datario.dados_mestres.bairro`
  GROUP BY id_bairro
)
SELECT
  (SELECT COUNT(*) FROM chamados) AS linhas_fonte,
  (SELECT COUNT(*) FROM protocolos) AS protocolos_distintos,
  (SELECT COUNTIF(protocolo IS NULL) FROM chamados) AS linhas_sem_protocolo,
  (SELECT COUNTIF(linhas > 1) FROM protocolos) AS protocolos_repetidos,
  (SELECT COALESCE(SUM(linhas - 1), 0) FROM protocolos) AS linhas_excedentes_por_protocolo,
  (SELECT COALESCE(SUM(linhas), 0) FROM bairros) AS linhas_cadastro_bairros,
  (SELECT COUNTIF(id_bairro IS NOT NULL) FROM bairros) AS chaves_bairro_distintas,
  (SELECT COALESCE(SUM(IF(id_bairro IS NULL, linhas, 0)), 0) FROM bairros) AS linhas_cadastro_sem_chave,
  (SELECT COUNTIF(id_bairro IS NOT NULL AND linhas > 1) FROM bairros) AS chaves_bairro_repetidas,
  COUNTIF(c.id_bairro IS NOT NULL AND b.linhas IS NULL) AS linhas_com_bairro_sem_correspondencia,
  COUNTIF(b.linhas > 1) AS linhas_com_chave_bairro_repetida,
  COALESCE(SUM(GREATEST(IFNULL(b.linhas, 0), 1)), 0) AS linhas_apos_join,
  COALESCE(SUM(GREATEST(IFNULL(b.linhas, 0), 1) - 1), 0) AS linhas_acrescidas_pelo_join
FROM chamados c
LEFT JOIN bairros b USING (id_bairro);
