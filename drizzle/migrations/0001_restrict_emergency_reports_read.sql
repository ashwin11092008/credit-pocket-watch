DROP POLICY IF EXISTS "Anyone can read emergency reports" ON public.emergency_reports;
REVOKE SELECT ON public.emergency_reports FROM anon, authenticated;