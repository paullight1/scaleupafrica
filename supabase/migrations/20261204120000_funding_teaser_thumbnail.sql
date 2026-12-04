-- Postgres requires recreation when adding an output column. Keep the same
-- limits, ordering, execution grants and member-only application details.
BEGIN;
DROP FUNCTION public.funding_teaser(INT);
CREATE OR REPLACE FUNCTION public.funding_teaser(_limit INT DEFAULT 3)
RETURNS TABLE (
  id UUID,
  title TEXT,
  funder TEXT,
  type TEXT,
  deadline TEXT,
  total_published BIGINT,
  thumbnail_url TEXT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH published AS (
    SELECT o.id, o.title, o.funder, o.type, o.deadline, o.featured, o.created_at,
      CASE WHEN o.details->>'thumbnail_url' ~* '^https://[^/?#@[:space:]]+/[^?#[:space:]]+[.](jpg|jpeg|png|webp|avif)([?][^[:space:]]*)?$'
        THEN o.details->>'thumbnail_url' END AS thumbnail_url
    FROM public.funding_opportunities o
    WHERE o.status = 'published'
  ),
  total AS (
    SELECT count(*) AS n FROM published
  )
  SELECT p.id, p.title, p.funder, p.type, p.deadline, t.n, p.thumbnail_url
  FROM published p
  CROSS JOIN total t
  -- `deadline` is TEXT (free-form, e.g. "31 March 2026" or "Rolling"), so it
  -- cannot be ordered chronologically in SQL without lying. Order by editorial
  -- priority then recency — both total orders — and let the client compute
  -- "closing soon" from the deadlines it can actually parse.
  ORDER BY p.featured DESC, p.created_at DESC
  -- Clamped: a caller passing 10000 still gets at most 5 rows, and a caller
  -- passing 0 or a negative still gets a usable teaser rather than an empty one.
  LIMIT LEAST(GREATEST(COALESCE(_limit, 3), 1), 5);
$$;

REVOKE ALL ON FUNCTION public.funding_teaser(INT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.funding_teaser(INT) TO authenticated, service_role;
COMMENT ON FUNCTION public.funding_teaser(INT) IS 'Bounded published preview and publisher thumbnail for signed-in accounts.';
COMMIT;
