CREATE TABLE "audit_entries" (
    "id" TEXT NOT NULL,
    "actor_id" TEXT NOT NULL,
    "organization_id" TEXT,
    "record_id" TEXT,
    "action" TEXT NOT NULL,
    "trace_id" TEXT NOT NULL,
    "detail" JSONB NOT NULL,
    "occurred_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "audit_entries_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "audit_entries_record_id_idx" ON "audit_entries"("record_id");

-- Append-only (ADR-002). Retention (ADR-007) will need its own controlled way to delete.
CREATE FUNCTION "refuse_audit_change"() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'audit_entries is append-only';
END;
$$;

CREATE TRIGGER "audit_entries_append_only"
  BEFORE UPDATE OR DELETE OR TRUNCATE ON "audit_entries"
  FOR EACH STATEMENT EXECUTE FUNCTION "refuse_audit_change"();
