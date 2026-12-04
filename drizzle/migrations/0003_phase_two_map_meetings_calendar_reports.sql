CREATE FUNCTION public.is_foyer_member(_foyer_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.foyer_members fm
    WHERE fm.foyer_id = _foyer_id AND fm.user_id = auth.uid()
  );
$$;
REVOKE EXECUTE ON FUNCTION public.is_foyer_member(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_foyer_member(uuid) TO authenticated, service_role;

CREATE TABLE public.annual_themes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  year integer NOT NULL DEFAULT 2026 CHECK (year BETWEEN 2024 AND 2100),
  month integer NOT NULL CHECK (month BETWEEN 1 AND 12),
  title text NOT NULL,
  presentation text NOT NULL DEFAULT '',
  objectives text NOT NULL DEFAULT '',
  discussion_questions text NOT NULL DEFAULT '',
  exercises text NOT NULL DEFAULT '',
  practical_actions text NOT NULL DEFAULT '',
  review_summary text NOT NULL DEFAULT '',
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (year, month)
);
GRANT SELECT ON public.annual_themes TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.annual_themes TO authenticated;
GRANT ALL ON public.annual_themes TO service_role;
ALTER TABLE public.annual_themes ENABLE ROW LEVEL SECURITY;

CREATE POLICY annual_themes_read ON public.annual_themes
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY annual_themes_insert ON public.annual_themes
  FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'international')));
CREATE POLICY annual_themes_update ON public.annual_themes
  FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'international')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'international')));
CREATE POLICY annual_themes_delete ON public.annual_themes
  FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'international')));

CREATE TRIGGER annual_themes_touch BEFORE UPDATE ON public.annual_themes
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE public.theme_resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  theme_id uuid NOT NULL REFERENCES public.annual_themes(id) ON DELETE CASCADE,
  title text NOT NULL,
  resource_type text NOT NULL DEFAULT 'guide' CHECK (resource_type IN ('guide','document','video','exercise','reference')),
  url text NOT NULL DEFAULT '',
  summary text NOT NULL DEFAULT '',
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.theme_resources TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.theme_resources TO authenticated;
GRANT ALL ON public.theme_resources TO service_role;
ALTER TABLE public.theme_resources ENABLE ROW LEVEL SECURITY;

CREATE POLICY theme_resources_read ON public.theme_resources
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY theme_resources_insert ON public.theme_resources
  FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'international')));
CREATE POLICY theme_resources_update ON public.theme_resources
  FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'international')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'international')));
CREATE POLICY theme_resources_delete ON public.theme_resources
  FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'international')));

CREATE INDEX theme_resources_theme_idx ON public.theme_resources (theme_id);

CREATE TABLE public.meetings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  foyer_id uuid NOT NULL REFERENCES public.foyers(id) ON DELETE CASCADE,
  theme_id uuid REFERENCES public.annual_themes(id) ON DELETE SET NULL,
  title text NOT NULL,
  meeting_date timestamptz NOT NULL,
  location text NOT NULL DEFAULT '',
  facilitator_name text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','completed','cancelled')),
  step_welcome text NOT NULL DEFAULT '',
  step_theme text NOT NULL DEFAULT '',
  step_solidarity text NOT NULL DEFAULT '',
  step_commitments text NOT NULL DEFAULT '',
  guests_count integer NOT NULL DEFAULT 0 CHECK (guests_count >= 0),
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.meetings TO authenticated;
GRANT ALL ON public.meetings TO service_role;
ALTER TABLE public.meetings ENABLE ROW LEVEL SECURITY;

CREATE POLICY meetings_read ON public.meetings
  FOR SELECT TO authenticated
  USING (public.can_manage_foyer(foyer_id) OR public.is_foyer_member(foyer_id));
CREATE POLICY meetings_insert ON public.meetings
  FOR INSERT TO authenticated
  WITH CHECK (public.can_manage_foyer(foyer_id));
CREATE POLICY meetings_update ON public.meetings
  FOR UPDATE TO authenticated
  USING (public.can_manage_foyer(foyer_id))
  WITH CHECK (public.can_manage_foyer(foyer_id));
CREATE POLICY meetings_delete ON public.meetings
  FOR DELETE TO authenticated
  USING (public.can_manage_foyer(foyer_id));

CREATE TRIGGER meetings_touch BEFORE UPDATE ON public.meetings
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE INDEX meetings_foyer_date_idx ON public.meetings (foyer_id, meeting_date DESC);

CREATE FUNCTION public.can_manage_meeting(_meeting_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.meetings m
    WHERE m.id = _meeting_id AND public.can_manage_foyer(m.foyer_id)
  );
$$;
REVOKE EXECUTE ON FUNCTION public.can_manage_meeting(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_manage_meeting(uuid) TO authenticated, service_role;

CREATE TABLE public.meeting_attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id uuid NOT NULL REFERENCES public.meetings(id) ON DELETE CASCADE,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  guest_name text NOT NULL DEFAULT '',
  attendee_type text NOT NULL DEFAULT 'member' CHECK (attendee_type IN ('member','guest')),
  status text NOT NULL DEFAULT 'present' CHECK (status IN ('present','absent','excused')),
  recorded_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((attendee_type = 'member' AND user_id IS NOT NULL) OR (attendee_type = 'guest' AND length(trim(guest_name)) > 0))
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.meeting_attendance TO authenticated;
GRANT ALL ON public.meeting_attendance TO service_role;
ALTER TABLE public.meeting_attendance ENABLE ROW LEVEL SECURITY;

CREATE UNIQUE INDEX meeting_attendance_unique_member ON public.meeting_attendance (meeting_id, user_id) WHERE user_id IS NOT NULL;
CREATE INDEX meeting_attendance_meeting_idx ON public.meeting_attendance (meeting_id);

CREATE POLICY attendance_read ON public.meeting_attendance
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR public.can_manage_meeting(meeting_id));
CREATE POLICY attendance_insert ON public.meeting_attendance
  FOR INSERT TO authenticated
  WITH CHECK (public.can_manage_meeting(meeting_id));
CREATE POLICY attendance_update ON public.meeting_attendance
  FOR UPDATE TO authenticated
  USING (public.can_manage_meeting(meeting_id))
  WITH CHECK (public.can_manage_meeting(meeting_id));
CREATE POLICY attendance_delete ON public.meeting_attendance
  FOR DELETE TO authenticated
  USING (public.can_manage_meeting(meeting_id));

CREATE TABLE public.meeting_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id uuid NOT NULL UNIQUE REFERENCES public.meetings(id) ON DELETE CASCADE,
  foyer_id uuid NOT NULL REFERENCES public.foyers(id) ON DELETE CASCADE,
  summary text NOT NULL DEFAULT '',
  decisions text NOT NULL DEFAULT '',
  action_items text NOT NULL DEFAULT '',
  commitments_followup text NOT NULL DEFAULT '',
  present_members_count integer NOT NULL DEFAULT 0 CHECK (present_members_count >= 0),
  guests_count integer NOT NULL DEFAULT 0 CHECK (guests_count >= 0),
  author_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.meeting_reports TO authenticated;
GRANT ALL ON public.meeting_reports TO service_role;
ALTER TABLE public.meeting_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY reports_read ON public.meeting_reports
  FOR SELECT TO authenticated
  USING (public.can_manage_foyer(foyer_id) OR public.is_foyer_member(foyer_id));
CREATE POLICY reports_insert ON public.meeting_reports
  FOR INSERT TO authenticated
  WITH CHECK (public.can_manage_foyer(foyer_id));
CREATE POLICY reports_update ON public.meeting_reports
  FOR UPDATE TO authenticated
  USING (public.can_manage_foyer(foyer_id))
  WITH CHECK (public.can_manage_foyer(foyer_id));
CREATE POLICY reports_delete ON public.meeting_reports
  FOR DELETE TO authenticated
  USING (public.can_manage_foyer(foyer_id));

CREATE FUNCTION public.sync_report_foyer()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE mf uuid;
BEGIN
  SELECT foyer_id INTO mf FROM public.meetings WHERE id = NEW.meeting_id;
  IF mf IS NULL OR mf <> NEW.foyer_id THEN
    RAISE EXCEPTION 'Le rapport doit correspondre au foyer de la rencontre';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER meeting_reports_foyer_check BEFORE INSERT OR UPDATE ON public.meeting_reports
  FOR EACH ROW EXECUTE FUNCTION public.sync_report_foyer();
CREATE TRIGGER meeting_reports_touch BEFORE UPDATE ON public.meeting_reports
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE INDEX meeting_reports_foyer_idx ON public.meeting_reports (foyer_id, created_at DESC);

CREATE FUNCTION public.public_foyer_summaries()
RETURNS TABLE (foyer_id uuid, member_count bigint, next_meeting_date timestamptz, next_meeting_title text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    f.id AS foyer_id,
    (SELECT count(*) FROM public.foyer_members fm WHERE fm.foyer_id = f.id) AS member_count,
    nm.meeting_date AS next_meeting_date,
    nm.title AS next_meeting_title
  FROM public.foyers f
  LEFT JOIN LATERAL (
    SELECT m.meeting_date, m.title
    FROM public.meetings m
    WHERE m.foyer_id = f.id AND m.status = 'scheduled' AND m.meeting_date >= now() - interval '2 hours'
    ORDER BY m.meeting_date ASC
    LIMIT 1
  ) nm ON true
  WHERE f.status = 'active';
$$;
REVOKE EXECUTE ON FUNCTION public.public_foyer_summaries() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.public_foyer_summaries() TO anon, authenticated, service_role;

CREATE FUNCTION public.foyer_member_roster(_foyer_id uuid)
RETURNS TABLE (user_id uuid, first_name text, last_name text)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.can_manage_foyer(_foyer_id) THEN
    RAISE EXCEPTION 'Accès refusé';
  END IF;
  RETURN QUERY
  SELECT p.id, p.first_name, p.last_name
  FROM public.foyer_members fm
  JOIN public.profiles p ON p.id = fm.user_id
  WHERE fm.foyer_id = _foyer_id
  ORDER BY p.last_name, p.first_name;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.foyer_member_roster(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.foyer_member_roster(uuid) TO authenticated;

INSERT INTO public.annual_themes (year, month, title, presentation, objectives, discussion_questions, exercises, practical_actions) VALUES
(2026, 1, 'Vision, identité et objectifs', 'Poser les fondations de l’année et clarifier l’identité du Moissonneur au sein du foyer.', 'Définir les objectifs personnels et collectifs du foyer pour l’année.', 'Quelle vision portons-nous pour notre quartier et notre foyer cette année ?', 'Rédiger sa feuille de route annuelle en 3 priorités mesurables.', 'Formaliser les engagements du premier trimestre.'),
(2026, 2, 'Fraternité et solidarité', 'Renforcer les liens d’entraide concrète et la présence fraternelle dans chaque foyer.', 'Identifier les besoins d’accompagnement et organiser l’entraide locale.', 'Comment rendre la solidarité plus réactive et plus digne entre membres ?', 'Mettre en binôme deux membres pour un suivi fraternel mensuel.', 'Organiser une action de solidarité locale documentée.'),
(2026, 3, 'Discipline et développement personnel', 'Cultiver la constance, la gestion du temps et l’exemplarité quotidienne.', 'Installer des habitudes durables de rigueur et de progression personnelle.', 'Quels obstacles freinent notre discipline quotidienne et comment les lever ?', 'Tenir un journal de régularité pendant 21 jours.', 'Partager un retour d’expérience lors de la dernière rencontre du mois.'),
(2026, 4, 'Éducation, connaissance et compétences', 'Encourager l’apprentissage continu et le partage de savoirs au sein de la communauté.', 'Recenser les compétences du foyer et organiser des ateliers de transmission.', 'Quelle compétence puis-je transmettre ou acquérir ce trimestre ?', 'Animer un micro-atelier de 15 minutes sur son métier.', 'Mettre à jour sa fiche de compétences sur Moissonneur Connect.'),
(2026, 5, 'Entrepreneuriat et création d’activités', 'Stimuler l’esprit d’initiative, la création de valeur et la structuration de projets économiques.', 'Accompagner les idées entrepreneuriales vers un plan d’action réaliste.', 'Quel besoin local peut devenir une activité économique durable ?', 'Présenter un projet en 3 minutes devant le foyer.', 'Constituer un cercle d’appui entre porteurs d’initiatives.'),
(2026, 6, 'Emploi et autonomisation des jeunes', 'Faciliter l’insertion professionnelle, le mentorat et l’autonomie des plus jeunes.', 'Relier les jeunes membres aux opportunités, stages et mentors du réseau.', 'Comment mieux préparer les jeunes du foyer aux réalités du marché ?', 'Atelier de relecture de parcours et simulation d’entretien.', 'Recenser les opportunités d’insertion accessibles localement.'),
(2026, 7, 'Gestion financière et épargne', 'Développer la maîtrise budgétaire, la prévoyance et la culture de l’épargne responsable.', 'Adopter des règles saines de gestion personnelle et familiale.', 'Quelles pratiques permettent de sécuriser son budget sur la durée ?', 'Établir un budget mensuel équilibré avec un objectif d’épargne.', 'Partager des outils simples de suivi budgétaire.'),
(2026, 8, 'Agriculture, production et transformation', 'Valoriser les filières agricoles, la production locale et la transformation de valeur.', 'Explorer les opportunités productives et coopératives liées à la terre et à la transformation.', 'Quelles chaînes de valeur locales méritent d’être mieux organisées ?', 'Étudier un modèle local de production ou transformation.', 'Identifier un partenariat ou une visite de terrain.'),
(2026, 9, 'Famille, enfants et transmission', 'Soutenir l’équilibre familial, l’éducation des enfants et la transmission des valeurs.', 'Outiller les parents et renforcer la solidarité autour de la rentrée.', 'Quelles valeurs souhaitons-nous transmettre concrètement aux générations suivantes ?', 'Partager une pratique éducative qui porte du fruit.', 'Organiser un appui scolaire ou éducatif au sein du foyer.'),
(2026, 10, 'Innovation, technologie et numérique', 'Maîtriser les outils numériques utiles au travail, à l’organisation et aux projets.', 'Accroître l’aisance numérique des membres et des foyers.', 'Comment le numérique peut-il amplifier l’impact de notre foyer ?', 'Prise en main d’un outil numérique productif en séance.', 'Numériser et structurer les comptes rendus du foyer.'),
(2026, 11, 'Leadership, gouvernance et service', 'Former des responsables intègres, à l’écoute et orientés vers le service commun.', 'Préparer la relève locale et renforcer la qualité de gouvernance.', 'Qu’est-ce qui distingue un leadership de service durable ?', 'Auto-évaluation collective du fonctionnement du foyer.', 'Préparer le bilan annuel et les propositions pour l’année suivante.'),
(2026, 12, 'Bilan, reconnaissance et célébration', 'Évaluer le chemin parcouru, honorer les engagements et célébrer les réussites collectives.', 'Consolider le bilan annuel du foyer et valoriser les initiatives marquantes.', 'De quelles réalisations collectives sommes-nous les plus fiers cette année ?', 'Rédiger le bilan annuel synthétique du foyer.', 'Préparer la participation à la Grande Soirée de la Moisson.');