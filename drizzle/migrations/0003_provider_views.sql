CREATE TABLE public.provider_views (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id uuid NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX provider_views_provider_id_idx ON public.provider_views (provider_id);
CREATE INDEX provider_views_created_at_idx ON public.provider_views (created_at);

GRANT SELECT, INSERT ON public.provider_views TO authenticated;
GRANT ALL ON public.provider_views TO service_role;

ALTER TABLE public.provider_views ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Subscribers record their own views"
ON public.provider_views FOR INSERT TO authenticated
WITH CHECK (user_id = auth.uid() AND NOT public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins read views"
ON public.provider_views FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.get_top_providers(p_days integer DEFAULT NULL, p_limit integer DEFAULT 50)
RETURNS TABLE(provider_id uuid, name text, logo_url text, subscribers bigint, views bigint, last_view timestamptz)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public
AS $$
  SELECT p.id, p.name, p.logo_url,
         count(DISTINCT v.user_id), count(*), max(v.created_at)
  FROM public.provider_views v
  JOIN public.providers p ON p.id = v.provider_id
  WHERE (p_days IS NULL OR v.created_at >= now() - make_interval(days => p_days))
    AND NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = v.user_id AND r.role = 'admin')
  GROUP BY p.id, p.name, p.logo_url
  ORDER BY 4 DESC, 5 DESC
  LIMIT p_limit
$$;
REVOKE EXECUTE ON FUNCTION public.get_top_providers(integer, integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_top_providers(integer, integer) TO authenticated, service_role;