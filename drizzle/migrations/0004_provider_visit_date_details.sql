CREATE OR REPLACE FUNCTION public.get_top_providers_by_date(p_from timestamptz DEFAULT NULL, p_to timestamptz DEFAULT NULL)
RETURNS TABLE(provider_id uuid, name text, subscribers bigint, views bigint, last_view timestamptz)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public
AS $$
 SELECT p.id, p.name, count(DISTINCT v.user_id), count(*), max(v.created_at)
 FROM public.provider_views v JOIN public.providers p ON p.id = v.provider_id
 WHERE public.has_role(auth.uid(), 'admin')
 AND (p_from IS NULL OR v.created_at >= p_from)
 AND (p_to IS NULL OR v.created_at < p_to)
 AND NOT public.has_role(v.user_id, 'admin')
 GROUP BY p.id, p.name ORDER BY 3 DESC, 4 DESC, p.name, p.id
$$;
REVOKE ALL ON FUNCTION public.get_top_providers_by_date(timestamptz, timestamptz) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_top_providers_by_date(timestamptz, timestamptz) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_provider_visit_details(p_provider_id uuid, p_from timestamptz DEFAULT NULL, p_to timestamptz DEFAULT NULL, p_offset integer DEFAULT 0)
RETURNS TABLE(visit_id uuid, user_id uuid, full_name text, email text, phone text, visited_at timestamptz, total_count bigint)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public
AS $$
 SELECT v.id, v.user_id, p.full_name, p.email, p.phone, v.created_at, count(*) OVER ()
 FROM public.provider_views v LEFT JOIN public.profiles p ON p.id = v.user_id
 WHERE public.has_role(auth.uid(), 'admin') AND v.provider_id = p_provider_id
 AND (p_from IS NULL OR v.created_at >= p_from)
 AND (p_to IS NULL OR v.created_at < p_to)
 AND NOT public.has_role(v.user_id, 'admin')
 ORDER BY v.created_at DESC, v.id LIMIT 50 OFFSET greatest(p_offset, 0)
$$;
REVOKE ALL ON FUNCTION public.get_provider_visit_details(uuid, timestamptz, timestamptz, integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_provider_visit_details(uuid, timestamptz, timestamptz, integer) TO authenticated;