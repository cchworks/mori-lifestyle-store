-- =============================================================================
-- service_role privileges on public.profiles
--
-- Newer Supabase projects no longer grant table privileges to the API roles
-- automatically, so the server-only secret key (service_role: seeding,
-- webhooks, cron, admin scripts) could not read profiles at all.
--
-- service_role bypasses RLS by design; it is only used server-side
-- (CLAUDE.md: never in the browser). anon / authenticated are unchanged:
-- members keep select + update(display_name, phone, avatar_url) under RLS.
-- =============================================================================

grant select, insert, update, delete on table public.profiles to service_role;
