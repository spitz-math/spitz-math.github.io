-- 2026-12-13: OpenAI shut down gpt-5 on 2026-12-11. The worker now plans with gpt-6.2-sol
-- (OpenAI's listed replacement, $2 in / $10 out per 1M tokens). Add its rate so run costs still show.
update public.studio_worker_settings
   set rates = jsonb_set(rates, '{text,gpt-6.2-sol}', '{"in":2,"out":10}'::jsonb, true),
       updated_at = now()
 where id = 1;
