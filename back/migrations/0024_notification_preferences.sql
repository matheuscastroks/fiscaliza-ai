-- Escolhas de avisos por conta e município. Sem linha, valem os padrões
-- (toda mudança nos salvos; prazo e bairro desligados), o que mantém quem já
-- recebe avisos exatamente como antes.
CREATE TABLE IF NOT EXISTS notification_preferences (
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  municipality_id text NOT NULL REFERENCES municipalities(id),
  saved_calls text NOT NULL DEFAULT 'all' CHECK (saved_calls IN ('all', 'closed', 'off')),
  deadline boolean NOT NULL DEFAULT false,
  neighborhood_digest boolean NOT NULL DEFAULT false,
  -- Até onde o resumo do bairro já contou chamados importados.
  neighborhood_digest_until timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, municipality_id)
);

-- Último aviso de prazo enviado para o chamado neste aparelho ('soon' ou 'due').
ALTER TABLE call_notification_followers
  ADD COLUMN IF NOT EXISTS deadline_notified text
  CHECK (deadline_notified IN ('soon', 'due'));

-- Guarda encerramentos publicados apenas como data e preserva a situação
-- que os seguidores já tinham quando esta migração foi aplicada.
ALTER TABLE call_notification_followers
  ADD COLUMN IF NOT EXISTS last_notified_closed boolean NOT NULL DEFAULT false;
UPDATE call_notification_followers AS f
SET last_notified_closed = true
FROM official_calls AS c
WHERE c.id = f.call_id AND c.closed_at IS NOT NULL;

ALTER TABLE user_push_tokens
  ADD COLUMN IF NOT EXISTS neighborhood_digest_until timestamptz;

-- Resumo do bairro conta chamados importados desde o último envio.
CREATE INDEX IF NOT EXISTS idx_official_calls_imported_at ON official_calls(municipality_id, imported_at);
