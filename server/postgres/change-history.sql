-- Optional migration for a private studio database. Install as the schema owner.
-- Metadata identifies affected invitations without copying any invitation content.
BEGIN;
CREATE TABLE studio.change_history (
  sequence_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  recorded_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  event_id text NOT NULL,
  source_table text NOT NULL,
  operation text NOT NULL,
  prior_revision bigint,
  next_revision bigint
);
REVOKE ALL ON studio.change_history FROM PUBLIC;
CREATE FUNCTION studio.record_change() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
BEGIN
  IF TG_TABLE_NAME='events' THEN
    INSERT INTO studio.change_history(event_id,source_table,operation,prior_revision,next_revision)
    VALUES (COALESCE(NEW.id,OLD.id),TG_TABLE_NAME,TG_OP,OLD.updated,NEW.updated);
  ELSE
    INSERT INTO studio.change_history(event_id,source_table,operation)
    VALUES (COALESCE(NEW.event,OLD.event),TG_TABLE_NAME,TG_OP);
  END IF;
  RETURN NULL;
END
$$;
REVOKE ALL ON FUNCTION studio.record_change() FROM PUBLIC;
CREATE TRIGGER event_history AFTER INSERT OR UPDATE OR DELETE ON studio.events
  FOR EACH ROW EXECUTE FUNCTION studio.record_change();
CREATE TRIGGER queue_history AFTER INSERT OR UPDATE OR DELETE ON studio.publication_queue
  FOR EACH ROW EXECUTE FUNCTION studio.record_change();
CREATE TRIGGER release_history AFTER INSERT OR DELETE ON studio.releases
  FOR EACH ROW EXECUTE FUNCTION studio.record_change();
COMMIT;
