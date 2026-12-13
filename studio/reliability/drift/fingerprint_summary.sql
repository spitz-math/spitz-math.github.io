-- GENERATED from fingerprint.sql (same rows, one line per kind). Run this in production; paste the result
-- into prod_schema.json (see README.md).
-- spitz.dev schema fingerprint. Read-only. Run the SAME file locally (replay) and in production, then compare.
-- One row per object: kind | name | md5 of its normalized definition. Carriage returns are stripped because
-- bodies pasted in the Supabase SQL Editor carry CRLF line endings.
-- Scope: schema public (tables, columns, constraints, indexes, policies, triggers, functions, grants),
-- cron jobs, storage buckets. Platform-owned objects are out of scope.
with
fn as (
  select p.oid, p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')' as sig
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.prokind in ('f','p')
    and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')),
tbl as (
  select c.oid, c.relname, c.relkind from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind in ('r','v','m','p')),
rows as (
  select 'function' kind, sig name, md5(replace(pg_get_functiondef(oid), E'\r', '')) val from fn
  union all
  select 'function_acl', sig, md5(coalesce((select string_agg(distinct coalesce(nullif(r.rolname,''),'PUBLIC') || ':' || a.privilege_type, ',' order by coalesce(nullif(r.rolname,''),'PUBLIC') || ':' || a.privilege_type)
      from pg_proc p, aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a left join pg_roles r on r.oid = a.grantee
      where p.oid = fn.oid and coalesce(r.rolname, 'PUBLIC') in ('PUBLIC','anon','authenticated','service_role')), '')) from fn
  union all
  select 'function_security', sig, md5((select p.prosecdef::text || coalesce(array_to_string(p.proconfig, ','), '') from pg_proc p where p.oid = fn.oid)) from fn
  union all
  select case relkind when 'r' then 'table' when 'p' then 'table' when 'v' then 'view' else 'matview' end, relname,
         md5(case when relkind in ('v','m') then replace(pg_get_viewdef(oid), E'\r', '') else
           (select string_agg(a.attname || ' ' || format_type(a.atttypid, a.atttypmod) || case when a.attnotnull then ' not null' else '' end
              || coalesce(' default ' || pg_get_expr(d.adbin, d.adrelid), ''), ', ' order by a.attname)
            from pg_attribute a left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
            where a.attrelid = tbl.oid and a.attnum > 0 and not a.attisdropped) end) from tbl
  union all
  select 'rls', relname, md5((select c.relrowsecurity::text || c.relforcerowsecurity::text from pg_class c where c.oid = tbl.oid)) from tbl where relkind in ('r','p')
  union all
  select 'table_acl', relname, md5(coalesce((select string_agg(g.grantee || ':' || g.privilege_type, ',' order by g.grantee, g.privilege_type)
      from information_schema.role_table_grants g where g.table_schema = 'public' and g.table_name = tbl.relname
      and g.grantee in ('PUBLIC','anon','authenticated','service_role')), '')) from tbl
  union all
  select 'constraint', conrelid::regclass::text || '.' || conname, md5(pg_get_constraintdef(c.oid))
  from pg_constraint c join tbl on tbl.oid = c.conrelid
  union all
  select 'index', i.indexrelid::regclass::text, md5(pg_get_indexdef(i.indexrelid))
  from pg_index i join tbl on tbl.oid = i.indrelid
  union all
  select 'policy', pol.tablename || '.' || pol.policyname,
         md5(pol.permissive || pol.cmd || array_to_string(pol.roles, ',') || coalesce(pol.qual, '') || '|' || coalesce(pol.with_check, ''))
  from pg_policies pol where pol.schemaname = 'public'
  union all
  select 'trigger', t.tgrelid::regclass::text || '.' || t.tgname, md5(pg_get_triggerdef(t.oid))
  from pg_trigger t join tbl on tbl.oid = t.tgrelid where not t.tgisinternal
  union all
  select 'cron_job', jobname, md5(schedule || '|' || command || '|' || active::text) from cron.job
  union all
  select 'bucket', id, md5(public::text || coalesce(file_size_limit::text, '') || coalesce(array_to_string(allowed_mime_types, ','), '')) from storage.buckets
)
select kind, count(*) n, md5(string_agg(name||'='||val, ',' order by name collate "C", val collate "C")) h from rows group by kind order by kind;
