-- Supabase security advisor: functions should not run with a changeable
-- search_path. set_updated_at only sets NEW.updated_at, so it needs none.
alter function public.set_updated_at() set search_path = '';
