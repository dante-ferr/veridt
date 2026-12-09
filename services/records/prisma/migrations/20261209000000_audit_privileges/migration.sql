-- The service role may add audit entries but not change or delete them (ADR-002).
-- Tables made by the owner already carry the default privileges set in infra/postgres/records-roles.sql.
REVOKE UPDATE, DELETE, TRUNCATE ON "audit_entries" FROM "records";
