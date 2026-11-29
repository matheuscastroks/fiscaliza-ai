-- Datas operacionais separadas de updated_at: consultar/tentar avisar não é
-- uma mudança no conteúdo oficial nem comprovação de entrega.
ALTER TABLE official_calls ADD COLUMN last_tracked_check_at timestamptz;
ALTER TABLE call_notification_followers ADD COLUMN last_notification_attempt_at timestamptz;

CREATE INDEX idx_official_calls_tracked_check ON official_calls
  (last_tracked_check_at ASC NULLS FIRST, opened_at DESC, external_id DESC)
  WHERE closed_at IS NULL AND source_partition_date IS NOT NULL;
CREATE INDEX idx_call_followers_notification_attempt ON call_notification_followers
  (last_notification_attempt_at ASC NULLS FIRST, id);
