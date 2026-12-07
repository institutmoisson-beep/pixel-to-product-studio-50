import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState, type FormEvent } from 'react';
import { Sprout, Plus, Edit3, FileText, Trash2, ExternalLink, CheckCircle2 } from 'lucide-react';
import { memberQuery, phaseThreeQuery } from '@/lib/community-queries';
import { pageHead } from '@/lib/metadata';
import { projectStatusLabels, projectSchema, projectUpdateSchema, projectDocumentSchema } from '@/lib/phase3-validation';
import { managesFoyer } from '@/lib/community-scope';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export const Route = createFileRoute('/_authenticated/projets')({
  head: () => pageHead('Initiatives & projets', 'Portez les initiatives des foyers, suivez leurs objectifs, indicateurs, justificatifs et rapports finaux.'),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(memberQuery),
      context.queryClient.ensureQueryData(phaseThreeQuery),
    ]);
  },
  component: Projets,
});

function Projets() {
  const { data: memberData } = useSuspenseQuery(memberQuery);
  const { data: phaseThree } = useSuspenseQuery(phaseThreeQuery);
  const queryClient = useQueryClient();
  const [foyerFilter, setFoyerFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const isInternational = memberData.roles.some((r) => r.role === 'international');
  const displayName = [memberData.profile?.first_name, memberData.profile?.last_name].filter(Boolean).join(' ') || 'Membre Moissonneur';
  const memberFoyerIds = new Set(memberData.members.filter((m) => m.user_id === memberData.userId).map((m) => m.foyer_id));
  const eligibleFoyers = memberData.foyers.filter((f) => memberFoyerIds.has(f.id) || managesFoyer(memberData.assignments, memberData.userId, f));

  const filteredProjects = useMemo(
    () => phaseThree.projects.filter((p) => (!foyerFilter || p.foyer_id === foyerFilter) && (!statusFilter || p.status === statusFilter)),
    [phaseThree.projects, foyerFilter, statusFilter],
  );
  const selected = filteredProjects.find((p) => p.id === selectedId) ?? filteredProjects[0] ?? null;

  function canManageProject(project: (typeof phaseThree.projects)[number]) {
    if (isInternational || project.owner_id === memberData.userId) return true;
    const foyer = memberData.foyers.find((f) => f.id === project.foyer_id);
    return foyer ? managesFoyer(memberData.assignments, memberData.userId, foyer) : false;
  }

  const selectedCanManage = selected ? canManageProject(selected) : false;
  const selectedUpdates = selected ? phaseThree.projectUpdates.filter((u) => u.project_id === selected.id) : [];
  const selectedDocs = selected ? phaseThree.projectDocuments.filter((d) => d.project_id === selected.id) : [];
  const showForm = creating || (editing && selected && selectedCanManage);

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: ['community', 'phase-three'] });
  }

  async function saveProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const parsed = projectSchema.safeParse({
      foyer_id: String(values.get('foyer_id') ?? ''),
      name: String(values.get('name') ?? ''),
      leader_name: String(values.get('leader_name') ?? ''),
      presentation: String(values.get('presentation') ?? ''),
      problem_statement: String(values.get('problem_statement') ?? ''),
      proposed_solution: String(values.get('proposed_solution') ?? ''),
      objectives: String(values.get('objectives') ?? ''),
      beneficiaries: String(values.get('beneficiaries') ?? ''),
      activities: String(values.get('activities') ?? ''),
      required_resources: String(values.get('required_resources') ?? ''),
      needed_skills: String(values.get('needed_skills') ?? ''),
      partners: String(values.get('partners') ?? ''),
      timeline: String(values.get('timeline') ?? ''),
      expected_results: String(values.get('expected_results') ?? ''),
      indicators: String(values.get('indicators') ?? ''),
      final_report: String(values.get('final_report') ?? ''),
      status: String(values.get('status') ?? 'draft'),
    });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Vérifiez la fiche projet.'); return; }
    setBusy(true); setError(''); setMessage('');
    const result = creating
      ? await supabase.from('projects').insert({ ...parsed.data, owner_id: memberData.userId }).select('id').single()
      : await supabase.from('projects').update(parsed.data).eq('id', selected?.id ?? '').select('id').single();
    if (result.error) setError(result.error.message);
    else {
      setSelectedId(result.data.id); setCreating(false); setEditing(false);
      setMessage(creating ? 'Le projet a été créé.' : 'La fiche projet a été mise à jour.');
      await refresh();
    }
    setBusy(false);
  }

  async function addUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    const values = new FormData(event.currentTarget);
    const parsed = projectUpdateSchema.safeParse({
      title: String(values.get('title') ?? ''),
      content: String(values.get('content') ?? ''),
      indicator_progress: String(values.get('indicator_progress') ?? ''),
    });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Vérifiez la mise à jour.'); return; }
    setBusy(true); setError(''); setMessage('');
    const { error: err } = await supabase.from('project_updates').insert({
      ...parsed.data,
      project_id: selected.id,
      author_id: memberData.userId,
      author_name: displayName,
      status_snapshot: selected.status,
    });
    if (err) setError(err.message); else { event.currentTarget.reset(); setMessage('Mise à jour ajoutée au journal du projet.'); await refresh(); }
    setBusy(false);
  }

  async function addDocument(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    const values = new FormData(event.currentTarget);
    const parsed = projectDocumentSchema.safeParse({
      title: String(values.get('title') ?? ''),
      doc_type: String(values.get('doc_type') ?? 'justificatif'),
      url: String(values.get('url') ?? ''),
      notes: String(values.get('notes') ?? ''),
    });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Vérifiez le document.'); return; }
    setBusy(true); setError(''); setMessage('');
    const { error: err } = await supabase.from('project_documents').insert({ ...parsed.data, project_id: selected.id, uploaded_by: memberData.userId });
    if (err) setError(err.message); else { event.currentTarget.reset(); setMessage('Justificatif enregistré.'); await refresh(); }
    setBusy(false);
  }

  async function deleteDocument(id: string) {
    setBusy(true); setError(''); setMessage('');
    const { error: err } = await supabase.from('project_documents').delete().eq('id', id);
    if (err) setError(err.message); else { setMessage('Document retiré.'); await refresh(); }
    setBusy(false);
  }

  const sections: Array<[string, string | null | undefined]> = selected ? [
    ['Présentation générale', selected.presentation],
    ['Problème identifié', selected.problem_statement],
    ['Solution proposée', selected.proposed_solution],
    ['Objectifs', selected.objectives],
    ['Bénéficiaires', selected.beneficiaries],
    ['Activités prévues', selected.activities],
    ['Ressources nécessaires', selected.required_resources],
    ['Compétences recherchées', selected.needed_skills],
    ['Partenaires', selected.partners],
    ['Calendrier de mise en œuvre', selected.timeline],
    ['Résultats attendus', selected.expected_results],
    ['Indicateurs de suivi', selected.indicators],
    ['Rapport final', selected.final_report],
  ] : [];

  return <>
    <section className="page-heading">
      <div>
        <p className="eyebrow"><span className="tiny-dot"/> DÉVELOPPEMENT DES FOYERS</p>
        <h1>Initiatives & projets</h1>
        <p>Structurez les projets communautaires, suivez les indicateurs et archivez les justificatifs.</p>
      </div>
      {eligibleFoyers.length > 0 && <Button onClick={() => { setCreating(true); setEditing(false); setError(''); setMessage(''); }}><Plus/> Nouveau projet</Button>}
    </section>

    {message && <p className="form-message">{message}</p>}
    {error && <p className="form-message form-error">{error}</p>}

    {showForm && <form className="meeting-editor mb-6" onSubmit={saveProject}>
      <h2 className="text-lg font-semibold mb-4">{creating ? 'Nouvelle initiative de foyer' : `Modifier : ${selected?.name}`}</h2>
      <div className="form-grid">
        <label className="field">Foyer porteur<select name="foyer_id" required defaultValue={creating ? (eligibleFoyers[0]?.id ?? '') : selected?.foyer_id}>{eligibleFoyers.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></label>
        <label className="field">Statut<select name="status" defaultValue={creating ? 'draft' : selected?.status}>{Object.entries(projectStatusLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className="field">Nom du projet<Input name="name" required defaultValue={creating ? '' : selected?.name}/></label>
        <label className="field">Chef de projet / référent<Input name="leader_name" defaultValue={creating ? displayName : selected?.leader_name}/></label>
        <label className="field field-full">Présentation<textarea name="presentation" required defaultValue={creating ? '' : selected?.presentation}/></label>
        <label className="field">Problème identifié<textarea name="problem_statement" defaultValue={creating ? '' : selected?.problem_statement}/></label>
        <label className="field">Solution proposée<textarea name="proposed_solution" defaultValue={creating ? '' : selected?.proposed_solution}/></label>
        <label className="field">Objectifs<textarea name="objectives" defaultValue={creating ? '' : selected?.objectives}/></label>
        <label className="field">Bénéficiaires<textarea name="beneficiaries" defaultValue={creating ? '' : selected?.beneficiaries}/></label>
        <label className="field">Activités<textarea name="activities" defaultValue={creating ? '' : selected?.activities}/></label>
        <label className="field">Ressources nécessaires<textarea name="required_resources" defaultValue={creating ? '' : selected?.required_resources}/></label>
        <label className="field">Compétences recherchées<textarea name="needed_skills" defaultValue={creating ? '' : selected?.needed_skills}/></label>
        <label className="field">Partenaires<textarea name="partners" defaultValue={creating ? '' : selected?.partners}/></label>
        <label className="field">Calendrier<textarea name="timeline" defaultValue={creating ? '' : selected?.timeline}/></label>
        <label className="field">Résultats attendus<textarea name="expected_results" defaultValue={creating ? '' : selected?.expected_results}/></label>
        <label className="field">Indicateurs de suivi<textarea name="indicators" defaultValue={creating ? '' : selected?.indicators}/></label>
        <label className="field field-full">Rapport final<textarea name="final_report" defaultValue={creating ? '' : selected?.final_report}/></label>
      </div>
      <div className="form-actions"><Button type="button" variant="outline" onClick={() => { setCreating(false); setEditing(false); }}>Annuler</Button><Button type="submit" disabled={busy}>Enregistrer le projet</Button></div>
    </form>}

    <div className="filter-bar">
      <select aria-label="Filtrer par foyer" value={foyerFilter} onChange={(e) => setFoyerFilter(e.target.value)}><option value="">Tous les foyers</option>{memberData.foyers.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select>
      <select aria-label="Filtrer par statut" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}><option value="">Tous les statuts</option>{Object.entries(projectStatusLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      <span>{filteredProjects.length} projet{filteredProjects.length > 1 ? 's' : ''}</span>
    </div>

    {filteredProjects.length === 0 ? <section className="empty-state"><Sprout size={32}/><h3>Aucune initiative enregistrée</h3><p>Créez un projet de foyer pour structurer vos actions collectives et suivre leur impact.</p></section> : <section className="meeting-layout">
      <div className="meeting-list">
        {filteredProjects.map((project) => <button key={project.id} type="button" onClick={() => { setSelectedId(project.id); setEditing(false); }} className={`meeting-list-item ${selected?.id === project.id ? 'meeting-list-active' : ''}`}>
          <span className="badge">{projectStatusLabels[project.status as keyof typeof projectStatusLabels] ?? project.status}</span>
          <strong>{project.name}</strong>
          <span>{project.leader_name || 'Équipe du foyer'}</span>
          {project.foyers?.name && <small>{project.foyers.name}</small>}
        </button>)}
      </div>
      {selected && <article className="report-card meeting-detail">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span className="badge">{projectStatusLabels[selected.status as keyof typeof projectStatusLabels] ?? selected.status}</span>
          {selectedCanManage && <Button size="sm" variant="outline" onClick={() => { setEditing(true); setCreating(false); }}><Edit3/> Modifier la fiche</Button>}
        </div>
        <h2 className="text-xl font-semibold">{selected.name}</h2>
        <div className="report-meta">
          {selected.foyers?.name && <span>Foyer : {selected.foyers.name}</span>}
          {selected.leader_name && <span>Référent : {selected.leader_name}</span>}
          <span>Mis à jour le {new Date(selected.updated_at).toLocaleDateString('fr-FR')}</span>
        </div>

        <div className="report-document">
          {sections.filter(([, value]) => Boolean(value && value.trim())).map(([label, value]) => <section key={label}><h3>{label}</h3><p>{value}</p></section>)}
        </div>

        <div className="form-panel">
          <h3><CheckCircle2 size={15} className="inline mr-1"/> Mises à jour & avancement ({selectedUpdates.length})</h3>
          {selectedUpdates.length === 0 ? <p className="text-xs text-muted-foreground mb-4">Aucune mise à jour enregistrée.</p> : selectedUpdates.map((u) => <div key={u.id} className="member-row"><div><strong>{u.title}</strong><p>{u.content}{u.indicator_progress ? ` — Indicateurs : ${u.indicator_progress}` : ''}</p></div><span className="text-xs text-muted-foreground">{u.author_name} · {new Date(u.created_at).toLocaleDateString('fr-FR')}</span></div>)}
          {selectedCanManage && <form className="mt-4 grid gap-3" onSubmit={addUpdate}>
            <div className="form-grid">
              <label className="field">Titre du point d’avancement<Input name="title" required placeholder="Ex. Lancement de la phase 1"/></label>
              <label className="field">Progrès des indicateurs<Input name="indicator_progress" placeholder="Ex. 15 bénéficiaires accompagnés"/></label>
            </div>
            <label className="field">Détails<textarea name="content" required placeholder="Actions réalisées, difficultés rencontrées, prochaines étapes…"/></label>
            <div><Button type="submit" size="sm" disabled={busy}>Publier la mise à jour</Button></div>
          </form>}
        </div>

        <div className="form-panel">
          <h3><FileText size={15} className="inline mr-1"/> Justificatifs & documents ({selectedDocs.length})</h3>
          {selectedDocs.length === 0 ? <p className="text-xs text-muted-foreground mb-4">Aucun document associé.</p> : selectedDocs.map((doc) => <div key={doc.id} className="member-row"><div><strong>{doc.title}</strong><p>{doc.doc_type}{doc.notes ? ` · ${doc.notes}` : ''}</p></div><div className="flex items-center gap-2">{/^https?:\/\//i.test(doc.url) && <a href={doc.url} target="_blank" rel="noreferrer" className="text-xs text-primary underline inline-flex items-center gap-1">Ouvrir <ExternalLink size={12}/></a>}{selectedCanManage && <Button size="sm" variant="ghost" disabled={busy} onClick={() => deleteDocument(doc.id)} aria-label="Supprimer le document"><Trash2 size={14}/></Button>}</div></div>)}
          {selectedCanManage && <form className="mt-4 grid gap-3" onSubmit={addDocument}>
            <div className="form-grid">
              <label className="field">Titre du document<Input name="title" required placeholder="Ex. Budget prévisionnel ou reçu"/></label>
              <label className="field">Type<Input name="doc_type" defaultValue="justificatif"/></label>
              <label className="field">Lien sécurisé (https://…)<Input name="url" placeholder="https://…"/></label>
              <label className="field">Notes<Input name="notes" placeholder="Précision utile"/></label>
            </div>
            <div><Button type="submit" size="sm" disabled={busy}>Ajouter le justificatif</Button></div>
          </form>}
        </div>
      </article>}
    </section>}
  </>;
}