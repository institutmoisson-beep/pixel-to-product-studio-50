-- Helper functions (created before policies that call them)
CREATE OR REPLACE FUNCTION public.is_any_coordinator(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role IN ('international', 'national', 'regional', 'local')
  )
$$;

REVOKE EXECUTE ON FUNCTION public.is_any_coordinator(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_any_coordinator(uuid) TO authenticated, service_role;

-- 1. SOLIDARITÉ MOISSONNEURS
CREATE TABLE public.solidarity_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id uuid NOT NULL,
  foyer_id uuid REFERENCES public.foyers(id) ON DELETE SET NULL,
  category text NOT NULL CHECK (category IN ('food','school','professional','material','administrative','training','mentoring','orientation')),
  title text NOT NULL,
  description text NOT NULL,
  country text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted','in_review','open','in_progress','resolved','closed')),
  coordinator_id uuid,
  coordinator_name text NOT NULL DEFAULT '',
  allow_public_identity boolean NOT NULL DEFAULT false,
  beneficiary_label text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX solidarity_requests_requester_idx ON public.solidarity_requests (requester_id);
CREATE INDEX solidarity_requests_foyer_idx ON public.solidarity_requests (foyer_id);
CREATE INDEX solidarity_requests_status_idx ON public.solidarity_requests (status);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.solidarity_requests TO authenticated;
GRANT ALL ON public.solidarity_requests TO service_role;

CREATE OR REPLACE FUNCTION public.can_manage_solidarity_request(_request_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.solidarity_requests sr
    WHERE sr.id = _request_id
      AND (
        sr.coordinator_id = auth.uid()
        OR public.has_role(auth.uid(), 'international')
        OR (sr.foyer_id IS NOT NULL AND public.can_manage_foyer(sr.foyer_id))
        OR (sr.foyer_id IS NULL AND public.is_any_coordinator(auth.uid()))
      )
  )
$$;

REVOKE EXECUTE ON FUNCTION public.can_manage_solidarity_request(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.can_manage_solidarity_request(uuid) TO authenticated, service_role;

ALTER TABLE public.solidarity_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members see open solidarity requests and managers see scope"
ON public.solidarity_requests FOR SELECT TO authenticated
USING (
  status IN ('open', 'in_progress', 'resolved')
  OR (SELECT auth.uid()) = requester_id
  OR (SELECT auth.uid()) = coordinator_id
  OR (SELECT public.can_manage_solidarity_request(id))
);

CREATE POLICY "Authenticated members can submit solidarity requests"
ON public.solidarity_requests FOR INSERT TO authenticated
WITH CHECK ((SELECT auth.uid()) = requester_id);

CREATE POLICY "Requester or scope manager can update solidarity requests"
ON public.solidarity_requests FOR UPDATE TO authenticated
USING (
  ((SELECT auth.uid()) = requester_id AND status = 'submitted')
  OR (SELECT public.can_manage_solidarity_request(id))
)
WITH CHECK (
  ((SELECT auth.uid()) = requester_id AND status = 'submitted')
  OR (SELECT public.can_manage_solidarity_request(id))
);

CREATE POLICY "Requester or international coordinator can delete solidarity requests"
ON public.solidarity_requests FOR DELETE TO authenticated
USING (
  ((SELECT auth.uid()) = requester_id AND status = 'submitted')
  OR (SELECT public.has_role((SELECT auth.uid()), 'international'))
);

CREATE TRIGGER touch_solidarity_requests_updated_at
BEFORE UPDATE ON public.solidarity_requests
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE public.solidarity_followups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES public.solidarity_requests(id) ON DELETE CASCADE,
  author_id uuid NOT NULL,
  author_name text NOT NULL DEFAULT '',
  note text NOT NULL,
  status_after text,
  is_confidential boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX solidarity_followups_request_idx ON public.solidarity_followups (request_id);
CREATE INDEX solidarity_followups_author_idx ON public.solidarity_followups (author_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.solidarity_followups TO authenticated;
GRANT ALL ON public.solidarity_followups TO service_role;

ALTER TABLE public.solidarity_followups ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Only requester and scope managers can read solidarity followups"
ON public.solidarity_followups FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.solidarity_requests sr
    WHERE sr.id = request_id AND sr.requester_id = (SELECT auth.uid())
  )
  OR (SELECT public.can_manage_solidarity_request(request_id))
);

CREATE POLICY "Only requester and scope managers can add solidarity followups"
ON public.solidarity_followups FOR INSERT TO authenticated
WITH CHECK (
  (SELECT auth.uid()) = author_id
  AND (
    EXISTS (
      SELECT 1 FROM public.solidarity_requests sr
      WHERE sr.id = request_id AND sr.requester_id = (SELECT auth.uid())
    )
    OR (SELECT public.can_manage_solidarity_request(request_id))
  )
);

CREATE TABLE public.solidarity_offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid REFERENCES public.solidarity_requests(id) ON DELETE CASCADE,
  provider_id uuid NOT NULL,
  provider_name text NOT NULL DEFAULT '',
  foyer_id uuid REFERENCES public.foyers(id) ON DELETE SET NULL,
  offer_type text NOT NULL CHECK (offer_type IN ('skills','volunteering','training','material','networking','job_offer')),
  title text NOT NULL,
  description text NOT NULL,
  country text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'available' CHECK (status IN ('available','matched','completed','withdrawn')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX solidarity_offers_request_idx ON public.solidarity_offers (request_id);
CREATE INDEX solidarity_offers_provider_idx ON public.solidarity_offers (provider_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.solidarity_offers TO authenticated;
GRANT ALL ON public.solidarity_offers TO service_role;

ALTER TABLE public.solidarity_offers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can read solidarity offers"
ON public.solidarity_offers FOR SELECT TO authenticated
USING (
  status IN ('available', 'matched', 'completed')
  OR (SELECT auth.uid()) = provider_id
  OR (SELECT public.is_any_coordinator((SELECT auth.uid())))
);

CREATE POLICY "Members can create solidarity offers"
ON public.solidarity_offers FOR INSERT TO authenticated
WITH CHECK ((SELECT auth.uid()) = provider_id);

CREATE POLICY "Provider or coordinator can update solidarity offers"
ON public.solidarity_offers FOR UPDATE TO authenticated
USING (
  (SELECT auth.uid()) = provider_id
  OR (SELECT public.is_any_coordinator((SELECT auth.uid())))
)
WITH CHECK (
  (SELECT auth.uid()) = provider_id
  OR (SELECT public.is_any_coordinator((SELECT auth.uid())))
);

CREATE POLICY "Provider or international coordinator can delete solidarity offers"
ON public.solidarity_offers FOR DELETE TO authenticated
USING (
  (SELECT auth.uid()) = provider_id
  OR (SELECT public.has_role((SELECT auth.uid()), 'international'))
);

CREATE TRIGGER touch_solidarity_offers_updated_at
BEFORE UPDATE ON public.solidarity_offers
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- 2. ANNUAIRE DES COMPÉTENCES ET OPPORTUNITÉS
CREATE TABLE public.member_skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  display_name text NOT NULL,
  category text NOT NULL CHECK (category IN ('commerce','agriculture','transport','construction','industry','it','communication','education','crafts','services','entrepreneurship','other')),
  headline text NOT NULL,
  description text NOT NULL DEFAULT '',
  country text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT '',
  availability text NOT NULL DEFAULT 'available' CHECK (availability IN ('available','mentoring','project','unavailable')),
  foyer_id uuid REFERENCES public.foyers(id) ON DELETE SET NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX member_skills_user_idx ON public.member_skills (user_id);
CREATE INDEX member_skills_category_idx ON public.member_skills (category);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.member_skills TO authenticated;
GRANT ALL ON public.member_skills TO service_role;

ALTER TABLE public.member_skills ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can read active skills directory entries"
ON public.member_skills FOR SELECT TO authenticated
USING (
  is_active = true
  OR (SELECT auth.uid()) = user_id
  OR (SELECT public.is_any_coordinator((SELECT auth.uid())))
);

CREATE POLICY "Members can create their own skills"
ON public.member_skills FOR INSERT TO authenticated
WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Members can update their own skills"
ON public.member_skills FOR UPDATE TO authenticated
USING ((SELECT auth.uid()) = user_id)
WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Members or international coordinators can delete skills"
ON public.member_skills FOR DELETE TO authenticated
USING (
  (SELECT auth.uid()) = user_id
  OR (SELECT public.has_role((SELECT auth.uid()), 'international'))
);

CREATE TRIGGER touch_member_skills_updated_at
BEFORE UPDATE ON public.member_skills
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE public.opportunities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL,
  author_name text NOT NULL DEFAULT '',
  foyer_id uuid REFERENCES public.foyers(id) ON DELETE SET NULL,
  opportunity_type text NOT NULL CHECK (opportunity_type IN ('job','internship','training','business','partnership','call_for_projects','volunteering')),
  category text NOT NULL CHECK (category IN ('commerce','agriculture','transport','construction','industry','it','communication','education','crafts','services','entrepreneurship','other')),
  title text NOT NULL,
  organization text NOT NULL DEFAULT '',
  description text NOT NULL,
  country text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT '',
  application_instructions text NOT NULL DEFAULT '',
  deadline date,
  moderation_status text NOT NULL DEFAULT 'pending' CHECK (moderation_status IN ('pending','approved','rejected','archived')),
  moderation_note text NOT NULL DEFAULT '',
  moderated_by uuid,
  moderated_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX opportunities_author_idx ON public.opportunities (author_id);
CREATE INDEX opportunities_status_idx ON public.opportunities (moderation_status);
CREATE INDEX opportunities_category_idx ON public.opportunities (category);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.opportunities TO authenticated;
GRANT ALL ON public.opportunities TO service_role;

ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members see approved opportunities and own submissions"
ON public.opportunities FOR SELECT TO authenticated
USING (
  moderation_status = 'approved'
  OR (SELECT auth.uid()) = author_id
  OR (SELECT public.is_any_coordinator((SELECT auth.uid())))
);

CREATE POLICY "Members can submit opportunities for moderation"
ON public.opportunities FOR INSERT TO authenticated
WITH CHECK (
  (SELECT auth.uid()) = author_id
  AND (
    moderation_status = 'pending'
    OR (SELECT public.is_any_coordinator((SELECT auth.uid())))
  )
);

CREATE POLICY "Author edits pending or coordinator moderates opportunities"
ON public.opportunities FOR UPDATE TO authenticated
USING (
  ((SELECT auth.uid()) = author_id AND moderation_status IN ('pending', 'rejected'))
  OR (SELECT public.is_any_coordinator((SELECT auth.uid())))
)
WITH CHECK (
  ((SELECT auth.uid()) = author_id AND moderation_status = 'pending')
  OR (SELECT public.is_any_coordinator((SELECT auth.uid())))
);

CREATE POLICY "Author or international coordinator can delete opportunities"
ON public.opportunities FOR DELETE TO authenticated
USING (
  (SELECT auth.uid()) = author_id
  OR (SELECT public.has_role((SELECT auth.uid()), 'international'))
);

CREATE TRIGGER touch_opportunities_updated_at
BEFORE UPDATE ON public.opportunities
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE public.opportunity_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id uuid NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  reporter_id uuid NOT NULL,
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','reviewed','dismissed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX opportunity_reports_opp_idx ON public.opportunity_reports (opportunity_id);
CREATE INDEX opportunity_reports_reporter_idx ON public.opportunity_reports (reporter_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.opportunity_reports TO authenticated;
GRANT ALL ON public.opportunity_reports TO service_role;

ALTER TABLE public.opportunity_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Reporter and coordinators can view opportunity reports"
ON public.opportunity_reports FOR SELECT TO authenticated
USING (
  (SELECT auth.uid()) = reporter_id
  OR (SELECT public.is_any_coordinator((SELECT auth.uid())))
);

CREATE POLICY "Members can report opportunities"
ON public.opportunity_reports FOR INSERT TO authenticated
WITH CHECK ((SELECT auth.uid()) = reporter_id);

CREATE POLICY "Coordinators can update opportunity reports"
ON public.opportunity_reports FOR UPDATE TO authenticated
USING ((SELECT public.is_any_coordinator((SELECT auth.uid()))))
WITH CHECK ((SELECT public.is_any_coordinator((SELECT auth.uid()))));

-- 3. INITIATIVES ET PROJETS
CREATE TABLE public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  foyer_id uuid NOT NULL REFERENCES public.foyers(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL,
  leader_name text NOT NULL DEFAULT '',
  name text NOT NULL,
  presentation text NOT NULL,
  problem_statement text NOT NULL DEFAULT '',
  proposed_solution text NOT NULL DEFAULT '',
  objectives text NOT NULL DEFAULT '',
  beneficiaries text NOT NULL DEFAULT '',
  activities text NOT NULL DEFAULT '',
  required_resources text NOT NULL DEFAULT '',
  needed_skills text NOT NULL DEFAULT '',
  partners text NOT NULL DEFAULT '',
  timeline text NOT NULL DEFAULT '',
  expected_results text NOT NULL DEFAULT '',
  indicators text NOT NULL DEFAULT '',
  final_report text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','submitted','under_review','approved','in_progress','suspended','completed','archived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX projects_foyer_idx ON public.projects (foyer_id);
CREATE INDEX projects_owner_idx ON public.projects (owner_id);
CREATE INDEX projects_status_idx ON public.projects (status);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.projects TO authenticated;
GRANT ALL ON public.projects TO service_role;

CREATE OR REPLACE FUNCTION public.can_manage_project(_project_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.projects p
    WHERE p.id = _project_id
      AND (
        p.owner_id = auth.uid()
        OR public.can_manage_foyer(p.foyer_id)
        OR public.has_role(auth.uid(), 'international')
      )
  )
$$;

REVOKE EXECUTE ON FUNCTION public.can_manage_project(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.can_manage_project(uuid) TO authenticated, service_role;

ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members see published projects and foyer members see their foyer projects"
ON public.projects FOR SELECT TO authenticated
USING (
  status IN ('approved', 'in_progress', 'completed')
  OR (SELECT auth.uid()) = owner_id
  OR (SELECT public.is_foyer_member(foyer_id))
  OR (SELECT public.can_manage_foyer(foyer_id))
  OR (SELECT public.is_any_coordinator((SELECT auth.uid())))
);

CREATE POLICY "Foyer members and managers can create projects"
ON public.projects FOR INSERT TO authenticated
WITH CHECK (
  (SELECT auth.uid()) = owner_id
  AND (
    (SELECT public.is_foyer_member(foyer_id))
    OR (SELECT public.can_manage_foyer(foyer_id))
  )
);

CREATE POLICY "Project owners and foyer managers can update projects"
ON public.projects FOR UPDATE TO authenticated
USING ((SELECT public.can_manage_project(id)))
WITH CHECK ((SELECT public.can_manage_project(id)));

CREATE POLICY "Project owners of drafts or managers can delete projects"
ON public.projects FOR DELETE TO authenticated
USING (
  ((SELECT auth.uid()) = owner_id AND status = 'draft')
  OR (SELECT public.can_manage_foyer(foyer_id))
  OR (SELECT public.has_role((SELECT auth.uid()), 'international'))
);

CREATE TRIGGER touch_projects_updated_at
BEFORE UPDATE ON public.projects
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE public.project_updates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  author_id uuid NOT NULL,
  author_name text NOT NULL DEFAULT '',
  title text NOT NULL,
  content text NOT NULL,
  status_snapshot text,
  indicator_progress text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX project_updates_project_idx ON public.project_updates (project_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.project_updates TO authenticated;
GRANT ALL ON public.project_updates TO service_role;

ALTER TABLE public.project_updates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Readable whenever parent project is readable"
ON public.project_updates FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.projects p
    WHERE p.id = project_id
      AND (
        p.status IN ('approved', 'in_progress', 'completed')
        OR p.owner_id = (SELECT auth.uid())
        OR public.is_foyer_member(p.foyer_id)
        OR public.can_manage_foyer(p.foyer_id)
        OR public.is_any_coordinator((SELECT auth.uid()))
      )
  )
);

CREATE POLICY "Project managers can add project updates"
ON public.project_updates FOR INSERT TO authenticated
WITH CHECK (
  (SELECT auth.uid()) = author_id
  AND (SELECT public.can_manage_project(project_id))
);

CREATE TABLE public.project_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  uploaded_by uuid NOT NULL,
  title text NOT NULL,
  doc_type text NOT NULL DEFAULT 'justificatif',
  url text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX project_documents_project_idx ON public.project_documents (project_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.project_documents TO authenticated;
GRANT ALL ON public.project_documents TO service_role;

ALTER TABLE public.project_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Readable whenever parent project is readable"
ON public.project_documents FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.projects p
    WHERE p.id = project_id
      AND (
        p.status IN ('approved', 'in_progress', 'completed')
        OR p.owner_id = (SELECT auth.uid())
        OR public.is_foyer_member(p.foyer_id)
        OR public.can_manage_foyer(p.foyer_id)
        OR public.is_any_coordinator((SELECT auth.uid()))
      )
  )
);

CREATE POLICY "Project managers can add project documents"
ON public.project_documents FOR INSERT TO authenticated
WITH CHECK (
  (SELECT auth.uid()) = uploaded_by
  AND (SELECT public.can_manage_project(project_id))
);

CREATE POLICY "Project managers can delete project documents"
ON public.project_documents FOR DELETE TO authenticated
USING ((SELECT public.can_manage_project(project_id)));