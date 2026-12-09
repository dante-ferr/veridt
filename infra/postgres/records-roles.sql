-- Run as the database superuser; safe to repeat.
-- The audit trail (ADR-002) can only be kept append-only if the service that writes it does not own the table.
-- records_owner owns the schema and runs the migrations. records, used by the service, can read and write the
-- tables but never change or delete the audit entries.
SELECT format('CREATE ROLE records_owner LOGIN PASSWORD %L', :'owner_password')
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'records_owner') \gexec
SELECT format('ALTER ROLE records_owner PASSWORD %L', :'owner_password') \gexec
CREATE SCHEMA IF NOT EXISTS records AUTHORIZATION records_owner;
ALTER SCHEMA records OWNER TO records_owner;
ALTER ROLE records_owner SET search_path TO records;
GRANT CONNECT ON DATABASE veridt TO records_owner;
GRANT USAGE ON SCHEMA records TO records;
ALTER DEFAULT PRIVILEGES FOR ROLE records_owner IN SCHEMA records GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO records;
DO $$
DECLARE item record;
BEGIN
  FOR item IN SELECT tablename FROM pg_tables WHERE schemaname = 'records' LOOP
    EXECUTE format('ALTER TABLE records.%I OWNER TO records_owner', item.tablename);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON records.%I TO records', item.tablename);
  END LOOP;
  FOR item IN SELECT p.oid::regprocedure AS name FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'records' LOOP
    EXECUTE format('ALTER FUNCTION %s OWNER TO records_owner', item.name);
  END LOOP;
  IF to_regclass('records.audit_entries') IS NOT NULL THEN
    REVOKE UPDATE, DELETE, TRUNCATE ON records.audit_entries FROM records;
  END IF;
END $$;
