import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState, type FormEvent } from 'react';
import { BriefcaseBusiness, Plus, Search, Flag, CheckCircle2, XCircle, Archive, Trash2, Users } from 'lucide-react';
import { memberQuery, phaseThreeQuery } from '@/lib/community-queries';
import { pageHead } from '@/lib/metadata';
import {
  skillCategoryLabels,
  skillAvailabilityLabels,
  opportunityTypeLabels,
  moderationStatusLabels,
  memberSkillSchema,
  opportunitySchema,
  opportunityReportSchema,
} from '@/lib/phase3-validation';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export const Route = createFileRoute('/_authenticated/opportunites')({
  head: () => pageHead('Compétences & opportunités', 'Annuaire des métiers des Moissonneurs, offres d’emploi, formations et partenariats modérés.'),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(memberQuery),
      context.queryClient.ensureQueryData(phaseThreeQuery),
    ]);
  },
  component: Opportunites,
});

function Opportunites() {
  const { data: memberData } = useSuspenseQuery(memberQuery);
  const { data: phaseThree } = useSuspenseQuery(phaseThreeQuery);
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'opportunities' | 'skills'>('opportunities');
  const [search, setSearch] = useState('');
  const [countryFilter, setCountryFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [creatingOpp, setCreatingOpp] = useState(false);
  const [creatingSkill, setCreatingSkill] = useState(false);
  const [reportingId, setReportingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const isAnyCoordinator = memberData.roles.some((r) => r.role !== 'member');
  const isInternational = memberData.roles.some((r) => r.role === 'international');
  const displayName = [memberData.profile?.first_name, memberData.profile?.last_name].filter(Boolean).join(' ') || 'Membre Moissonneur';
  const query = search.trim().toLowerCase();

  const filteredOpportunities = useMemo(() => phaseThree.opportunities.filter((o) => {
    if (categoryFilter && o.category !== categoryFilter) return false;
    if (countryFilter && !o.country.toLowerCase().includes(countryFilter.toLowerCase())) return false;
    if (statusFilter && o.moderation_status !== statusFilter) return false;
    if (!query) return true;
    return [o.title, o.organization, o.description, o.city, o.country].some((v) => v.toLowerCase().includes(query));
  }), [phaseThree.opportunities, categoryFilter, countryFilter, statusFilter, query]);

  const filteredSkills = useMemo(() => phaseThree.memberSkills.filter((s) => {
    if (categoryFilter && s.category !== categoryFilter) return false;
    if (countryFilter && !s.country.toLowerCase().includes(countryFilter.toLowerCase())) return false;
    if (!query) return true;
    return [s.headline, s.description, s.display_name, s.city, s.country].some((v) => v.toLowerCase().includes(query));
  }), [phaseThree.memberSkills, categoryFilter, countryFilter, query]);

  const openReports = phaseThree.opportunityReports.filter((r) => r.status === 'open');

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: ['community', 'phase-three'] });
  }

  async function submitOpportunity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const parsed = opportunitySchema.safeParse({
      opportunity_type: String(values.get('opportunity_type') ?? ''),
      category: String(values.get('category') ?? ''),
      title: String(values.get('title') ?? ''),
      organization: String(values.get('organization') ?? ''),
      description: String(values.get('description') ?? ''),
      country: String(values.get('country') ?? ''),
      city: String(values.get('city') ?? ''),
      application_instructions: String(values.get('application_instructions') ?? ''),
      deadline: String(values.get('deadline') ?? ''),
      foyer_id: String(values.get('foyer_id') ?? ''),
    });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Vérifiez les champs de l’annonce.'); return; }
    setBusy(true); setError(''); setMessage('');
    const result = await supabase.from('opportunities').insert({
      ...parsed.data,
      deadline: parsed.data.deadline || null,
      foyer_id: parsed.data.foyer_id || null,
      author_id: memberData.userId,
      author_name: displayName,
      moderation_status: isAnyCoordinator ? 'approved' : 'pending',
    });
    if (result.error) setError(result.error.message);
    else {
      setCreatingOpp(false);
      setMessage(isAnyCoordinator ? 'L’opportunité a été publiée.' : 'Votre annonce a été soumise à la modération.');
      await refresh();
    }
    setBusy(false);
  }

  async function submitSkill(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const parsed = memberSkillSchema.safeParse({
      category: String(values.get('category') ?? ''),
      headline: String(values.get('headline') ?? ''),
      description: String(values.get('description') ?? ''),
      country: String(values.get('country') ?? ''),
      city: String(values.get('city') ?? ''),
      availability: String(values.get('availability') ?? 'available'),
      foyer_id: String(values.get('foyer_id') ?? ''),
    });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Vérifiez votre compétence.'); return; }
    setBusy(true); setError(''); setMessage('');
    const result = await supabase.from('member_skills').insert({
      ...parsed.data,
      foyer_id: parsed.data.foyer_id || null,
      user_id: memberData.userId,
      display_name: displayName,
    });
    if (result.error) setError(result.error.message);
    else { setCreatingSkill(false); setMessage('Votre compétence a été ajoutée à l’annuaire.'); await refresh(); }
    setBusy(false);
  }

  async function moderate(id: string, status: 'approved' | 'rejected' | 'archived') {
    setBusy(true); setError(''); setMessage('');
    const { error: err } = await supabase.from('opportunities').update({ moderation_status: status, moderated_by: memberData.userId, moderated_at: new Date().toISOString() }).eq('id', id);
    if (err) setError(err.message); else { setMessage('Décision de modération enregistrée.'); await refresh(); }
    setBusy(false);
  }

  async function submitReport(event: FormEvent<HTMLFormElement>, opportunityId: string) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const parsed = opportunityReportSchema.safeParse({ reason: String(values.get('reason') ?? '') });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Indiquez un motif.'); return; }
    setBusy(true); setError(''); setMessage('');
    const { error: err } = await supabase.from('opportunity_reports').insert({ opportunity_id: opportunityId, reporter_id: memberData.userId, reason: parsed.data.reason });
    if (err) setError(err.message); else { setReportingId(null); setMessage('Signalement transmis à la coordination.'); await refresh(); }
    setBusy(false);
  }

  async function resolveReport(id: string, status: 'reviewed' | 'dismissed') {
    setBusy(true); setError(''); setMessage('');
    const { error: err } = await supabase.from('opportunity_reports').update({ status }).eq('id', id);
    if (err) setError(err.message); else { setMessage('Signalement traité.'); await refresh(); }
    setBusy(false);
  }

  async function deleteSkill(id: string) {
    setBusy(true); setError(''); setMessage('');
    const { error: err } = await supabase.from('member_skills').delete().eq('id', id);
    if (err) setError(err.message); else { setMessage('Compétence retirée de l’annuaire.'); await refresh(); }
    setBusy(false);
  }

  return <>
    <section className="page-heading">
      <div>
        <p className="eyebrow"><span className="tiny-dot"/> RÉSEAU PROFESSIONNEL</p>
        <h1>Compétences & opportunités</h1>
        <p>Trouvez des savoir-faire au sein des foyers et partagez des offres vérifiées par la coordination.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => { setTab('opportunities'); setCreatingOpp(true); setCreatingSkill(false); setError(''); setMessage(''); }}><Plus/> Publier une opportunité</Button>
        <Button variant="outline" onClick={() => { setTab('skills'); setCreatingSkill(true); setCreatingOpp(false); setError(''); setMessage(''); }}><Users/> Ajouter ma compétence</Button>
      </div>
    </section>

    <div className="auth-tabs" role="tablist">
      <Button type="button" variant="ghost" role="tab" aria-selected={tab === 'opportunities'} className={tab === 'opportunities' ? 'selected' : ''} onClick={() => setTab('opportunities')}>Opportunités ({phaseThree.opportunities.length})</Button>
      <Button type="button" variant="ghost" role="tab" aria-selected={tab === 'skills'} className={tab === 'skills' ? 'selected' : ''} onClick={() => setTab('skills')}>Annuaire des compétences ({phaseThree.memberSkills.length})</Button>
    </div>

    {message && <p className="form-message">{message}</p>}
    {error && <p className="form-message form-error">{error}</p>}

    {creatingOpp && <form className="meeting-editor mb-6" onSubmit={submitOpportunity}>
      <h2 className="text-lg font-semibold mb-4">Nouvelle opportunité</h2>
      <div className="form-grid">
        <label className="field">Type<select name="opportunity_type" required defaultValue="job">{Object.entries(opportunityTypeLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className="field">Catégorie<select name="category" required defaultValue="commerce">{Object.entries(skillCategoryLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className="field">Titre<Input name="title" required placeholder="Ex. Responsable logistique ou formation en agro-écologie"/></label>
        <label className="field">Organisation / entreprise<Input name="organization" placeholder="Nom de la structure"/></label>
        <label className="field">Pays<Input name="country" required defaultValue={memberData.profile?.country ?? ''}/></label>
        <label className="field">Ville<Input name="city" required defaultValue={memberData.profile?.city ?? ''}/></label>
        <label className="field">Date limite (facultatif)<Input name="deadline" type="date"/></label>
        <label className="field">Foyer lié (facultatif)<select name="foyer_id" defaultValue=""><option value="">Toute la communauté</option>{memberData.foyers.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></label>
        <label className="field field-full">Description<textarea name="description" required placeholder="Missions, profil recherché ou détails du partenariat."/></label>
        <label className="field field-full">Modalités pour postuler<Input name="application_instructions" placeholder="Lien officiel ou procédure de candidature"/></label>
      </div>
      <div className="form-actions"><Button type="button" variant="outline" onClick={() => setCreatingOpp(false)}>Annuler</Button><Button type="submit" disabled={busy}>Soumettre l’opportunité</Button></div>
    </form>}

    {creatingSkill && <form className="meeting-editor mb-6" onSubmit={submitSkill}>
      <h2 className="text-lg font-semibold mb-4">Ajouter une compétence à l’annuaire</h2>
      <div className="form-grid">
        <label className="field">Catégorie<select name="category" required defaultValue="services">{Object.entries(skillCategoryLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className="field">Disponibilité<select name="availability" defaultValue="available">{Object.entries(skillAvailabilityLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className="field field-full">Métier ou domaine d’expertise<Input name="headline" required placeholder="Ex. Ingénieur agronome, menuisier, comptable"/></label>
        <label className="field">Pays<Input name="country" required defaultValue={memberData.profile?.country ?? ''}/></label>
        <label className="field">Ville<Input name="city" required defaultValue={memberData.profile?.city ?? ''}/></label>
        <label className="field field-full">Foyer (facultatif)<select name="foyer_id" defaultValue=""><option value="">Aucun foyer précisé</option>{memberData.foyers.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></label>
        <label className="field field-full">Présentation (sans coordonnées personnelles privées)<textarea name="description" placeholder="Expérience, types de projets ou conseils proposés."/></label>
      </div>
      <div className="form-actions"><Button type="button" variant="outline" onClick={() => setCreatingSkill(false)}>Annuler</Button><Button type="submit" disabled={busy}>Enregistrer</Button></div>
    </form>}

    <div className="filter-bar">
      <div className="search-field"><Search size={16}/><Input aria-label="Rechercher" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher par métier, ville, titre…"/></div>
      <Input aria-label="Filtrer par pays" className="max-w-[180px]" value={countryFilter} onChange={(e) => setCountryFilter(e.target.value)} placeholder="Pays"/>
      <select aria-label="Filtrer par catégorie" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}><option value="">Toutes catégories</option>{Object.entries(skillCategoryLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      {tab === 'opportunities' && isAnyCoordinator && <select aria-label="Filtrer par modération" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}><option value="">Tous statuts</option>{Object.entries(moderationStatusLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>}
    </div>

    {tab === 'opportunities' ? <>
      {isAnyCoordinator && openReports.length > 0 && <section className="pending-panel">
        <h3>Signalements ouverts ({openReports.length})</h3>
        {openReports.map((rep) => {
          const opp = phaseThree.opportunities.find((o) => o.id === rep.opportunity_id);
          return <div key={rep.id} className="member-row"><div><strong>{opp?.title ?? 'Annonce'}</strong><p>Motif : {rep.reason}</p></div><div className="flex gap-2"><Button size="sm" variant="outline" disabled={busy} onClick={() => resolveReport(rep.id, 'reviewed')}>Traité</Button><Button size="sm" variant="ghost" disabled={busy} onClick={() => resolveReport(rep.id, 'dismissed')}>Écarter</Button></div></div>;
        })}
      </section>}
      {filteredOpportunities.length === 0 ? <section className="empty-state"><BriefcaseBusiness size={32}/><h3>Aucune opportunité</h3><p>Partagez une offre d’emploi, un stage, une formation ou un appel à projets.</p></section> : <div className="directory-grid">
        {filteredOpportunities.map((opp) => <article key={opp.id} className="report-card">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="badge">{opportunityTypeLabels[opp.opportunity_type as keyof typeof opportunityTypeLabels] ?? opp.opportunity_type}</span>
            <span className="text-xs text-muted-foreground">{moderationStatusLabels[opp.moderation_status as keyof typeof moderationStatusLabels] ?? opp.moderation_status}</span>
          </div>
          <h3 className="text-base font-semibold mb-1">{opp.title}</h3>
          <p className="text-xs text-muted-foreground mb-2">{[opp.organization, opp.city, opp.country].filter(Boolean).join(' · ')}{opp.deadline ? ` · Avant le ${new Date(opp.deadline).toLocaleDateString('fr-FR')}` : ''}</p>
          <p className="text-xs leading-relaxed mb-3 whitespace-pre-line">{opp.description}</p>
          {opp.application_instructions && <p className="text-xs text-primary mb-3"><strong>Candidature :</strong> {opp.application_instructions}</p>}
          <div className="flex flex-wrap gap-2 mt-3">
            {isAnyCoordinator && opp.moderation_status !== 'approved' && <Button size="sm" disabled={busy} onClick={() => moderate(opp.id, 'approved')}><CheckCircle2/> Approuver</Button>}
            {isAnyCoordinator && opp.moderation_status === 'pending' && <Button size="sm" variant="outline" disabled={busy} onClick={() => moderate(opp.id, 'rejected')}><XCircle/> Refuser</Button>}
            {isAnyCoordinator && opp.moderation_status === 'approved' && <Button size="sm" variant="outline" disabled={busy} onClick={() => moderate(opp.id, 'archived')}><Archive/> Archiver</Button>}
            {opp.moderation_status === 'approved' && <Button size="sm" variant="ghost" onClick={() => setReportingId(reportingId === opp.id ? null : opp.id)}><Flag/> Signaler</Button>}
          </div>
          {reportingId === opp.id && <form className="mt-3 grid gap-2" onSubmit={(e) => submitReport(e, opp.id)}><Input name="reason" required placeholder="Motif du signalement…"/><Button type="submit" size="sm" disabled={busy}>Envoyer le signalement</Button></form>}
        </article>)}
      </div>}
    </> : <>
      {filteredSkills.length === 0 ? <section className="empty-state"><Users size={32}/><h3>Aucune compétence répertoriée</h3><p>Ajoutez votre métier pour faciliter la mise en relation entre Moissonneurs.</p></section> : <div className="directory-grid">
        {filteredSkills.map((skill) => <article key={skill.id} className="report-card">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="badge">{skillCategoryLabels[skill.category as keyof typeof skillCategoryLabels] ?? skill.category}</span>
            <span className="text-xs text-muted-foreground">{skillAvailabilityLabels[skill.availability as keyof typeof skillAvailabilityLabels] ?? skill.availability}</span>
          </div>
          <h3 className="text-base font-semibold mb-1">{skill.headline}</h3>
          <p className="text-xs text-muted-foreground mb-2">{skill.display_name} · {[skill.city, skill.country].filter(Boolean).join(', ')}{skill.foyers?.name ? ` · ${skill.foyers.name}` : ''}</p>
          {skill.description && <p className="text-xs leading-relaxed mb-3 whitespace-pre-line">{skill.description}</p>}
          {(skill.user_id === memberData.userId || isInternational) && <Button size="sm" variant="ghost" disabled={busy} onClick={() => deleteSkill(skill.id)}><Trash2/> Retirer</Button>}
        </article>)}
      </div>}
    </>}
  </>;
}