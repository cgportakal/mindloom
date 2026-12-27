-- ============================================================================
-- Test: supabase/tests/production_table_grants_test.sql
-- Aciklama: Production tablo yetkileri, servis rolu DML ve health_ping RPC'si.
-- ============================================================================

BEGIN;

SELECT plan(12);

SELECT ok(
  has_table_privilege('authenticated', 'public.attachment_highlights', 'SELECT')
  AND has_table_privilege('authenticated', 'public.attachment_highlights', 'INSERT')
  AND has_table_privilege('authenticated', 'public.attachment_highlights', 'UPDATE')
  AND has_table_privilege('authenticated', 'public.attachment_highlights', 'DELETE'),
  'authenticated has full DML on attachment_highlights'
);

SELECT ok(
  has_table_privilege('authenticated', 'public.push_tokens', 'SELECT')
  AND has_table_privilege('authenticated', 'public.push_tokens', 'INSERT')
  AND has_table_privilege('authenticated', 'public.push_tokens', 'UPDATE')
  AND has_table_privilege('authenticated', 'public.push_tokens', 'DELETE'),
  'authenticated has full DML on push_tokens'
);

SELECT ok(
  has_table_privilege('authenticated', 'public.serendipity_offers', 'SELECT')
  AND has_table_privilege('authenticated', 'public.serendipity_offers', 'INSERT')
  AND has_table_privilege('authenticated', 'public.serendipity_offers', 'UPDATE')
  AND has_table_privilege('authenticated', 'public.serendipity_offers', 'DELETE'),
  'authenticated has full DML on serendipity_offers'
);

SELECT is_empty(
  $$
  SELECT c.relname
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND c.relkind IN ('r', 'p')
    AND NOT (
      has_table_privilege('service_role', c.oid, 'SELECT')
      AND has_table_privilege('service_role', c.oid, 'INSERT')
      AND has_table_privilege('service_role', c.oid, 'UPDATE')
      AND has_table_privilege('service_role', c.oid, 'DELETE')
    )
  $$,
  'service_role has full DML on every public table'
);

SELECT is_empty(
  $$
  SELECT c.relname
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public'
    AND c.relkind = 'S'
    AND NOT (
      has_sequence_privilege('service_role', c.oid, 'USAGE')
      AND has_sequence_privilege('service_role', c.oid, 'SELECT')
    )
  $$,
  'service_role can use every public sequence'
);

SELECT ok(
  has_function_privilege('anon', 'public.health_ping()', 'EXECUTE')
  AND has_function_privilege('authenticated', 'public.health_ping()', 'EXECUTE')
  AND has_function_privilege('service_role', 'public.health_ping()', 'EXECUTE'),
  'health_ping execute is granted to anon, authenticated and service_role'
);

SELECT ok(
  NOT EXISTS (
    SELECT 1
    FROM pg_proc p
    CROSS JOIN LATERAL aclexplode(p.proacl) AS a
    WHERE p.oid = 'public.health_ping()'::regprocedure
      AND a.grantee = 0
  )
  AND (
    SELECT p.proacl IS NOT NULL
    FROM pg_proc p
    WHERE p.oid = 'public.health_ping()'::regprocedure
  ),
  'health_ping execute is revoked from PUBLIC'
);

SELECT is(
  (SELECT prosecdef FROM pg_proc WHERE oid = 'public.health_ping()'::regprocedure),
  false,
  'health_ping runs as security invoker'
);

SELECT results_eq(
  $$SELECT public.health_ping()$$,
  ARRAY[1],
  'health_ping returns 1'
);

SELECT ok(
  NOT has_column_privilege('authenticated', 'public.profiles', 'vault_pin_hash', 'SELECT')
  AND NOT has_column_privilege('authenticated', 'public.profiles', 'vault_pin_failed_attempts', 'SELECT')
  AND NOT has_column_privilege('authenticated', 'public.profiles', 'vault_pin_locked_until', 'SELECT'),
  'vault PIN columns remain hidden from authenticated clients'
);

SELECT ok(
  NOT has_table_privilege('authenticated', 'public.ai_analyses', 'INSERT')
  AND NOT has_table_privilege('authenticated', 'public.timeline_entry_revisions', 'UPDATE')
  AND NOT has_table_privilege('authenticated', 'public.timeline_entry_revisions', 'DELETE'),
  'intentional authenticated restrictions remain in place'
);

SELECT is_empty(
  $$
  SELECT d.defaclobjtype::text || ':' || a.privilege_type
  FROM pg_default_acl d
  CROSS JOIN LATERAL aclexplode(d.defaclacl) AS a
  WHERE d.defaclnamespace = 'public'::regnamespace
    AND d.defaclrole = 'postgres'::regrole
    AND d.defaclobjtype IN ('r', 'S')
    AND a.grantee = 'authenticated'::regrole
    AND a.privilege_type IN ('INSERT', 'UPDATE', 'DELETE', 'USAGE', 'SELECT')
  $$,
  'postgres default privileges grant no implicit table or sequence access to authenticated'
);

SELECT * FROM finish();
ROLLBACK;
