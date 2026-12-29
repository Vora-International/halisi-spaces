-- Supabase makes this helper itself. Nobody outside needs to call it.
revoke all on function public.rls_auto_enable() from public, anon, authenticated;
