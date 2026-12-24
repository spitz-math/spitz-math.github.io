-- Undo 20261224180000_studio_crew.sql. Undo 20261224230000 first, it uses studio_crew_plain. Only the current desk signs are lost; tasks and posts are untouched.
-- Redeploy sprite-drop without crew_check_in first. The Office shows the board alone when the table is missing.
begin;
drop function if exists public.studio_crew_check_in(jsonb, text);
drop table if exists public.studio_crew;
drop function if exists public.studio_crew_plain(text);
commit;
