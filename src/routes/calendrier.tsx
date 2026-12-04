import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery, useQueryClient } from '@tanstack/react-query';
import { useState, useEffect, type FormEvent } from 'react';
import { CalendarDays, BookOpen, Plus, Trash2, Save, Edit3 } from 'lucide-react';
import { publicQuery } from '@/lib/community-queries';
import { pageHead } from '@/lib/metadata';
import { monthNames, resourceTypeLabels, themeSchema, resourceSchema } from '@/lib/community-validation';
import { useSession } from '@/components/community/session';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export const Route = createFileRoute('/calendrier')({
  head: () => pageHead('Calendrier annuel', 'Le calendrier annuel commun des 12 thèmes des Foyers des Moissonneurs et leurs supports pédagogiques.'),
  loader: ({ context }) => context.queryClient.ensureQueryData(publicQuery),
  component: CalendrierAnnuel,
});

function CalendrierAnnuel() {
  const { data } = useSuspenseQuery(publicQuery);
  const { user } = useSession();
  const client = useQueryClient();
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [isInternational, setIsInternational] = useState(false);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) { setIsInternational(false); return; }
    void supabase.from('user_roles').select('role').eq('user_id', user.id).eq('role', 'international').then(({ data: rows }) => {
      setIsInternational((rows?.length ?? 0) > 0);
    });
  }, [user]);

  const themes = data.themes.filter((t) => t.year === 2026);
  const current = themes.find((t) => t.month === selectedMonth) ?? themes[0];
  const resources = current ? data.themeResources.filter((r) => r.theme_id === current.id) : [];

  async function saveTheme(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!current || !user) return;
    const fd = new FormData(e.currentTarget);
    const parsed = themeSchema.safeParse({
      title: String(fd.get('title') ?? ''),
      presentation: String(fd.get('presentation') ?? ''),
      objectives: String(fd.get('objectives') ?? ''),
      discussion_questions: String(fd.get('discussion_questions') ?? ''),
      exercises: String(fd.get('exercises') ?? ''),
      practical_actions: String(fd.get('practical_actions') ?? ''),
      review_summary: String(fd.get('review_summary') ?? ''),
    });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Vérifiez les champs.'); return; }
    setBusy(true); setError(''); setMessage('');
    const res = await supabase.from('annual_themes').update({ ...parsed.data, updated_by: user.id }).eq('id', current.id).select('id').single();
    if (res.error) setError(res.error.message);
    else { setMessage('Le thème mensuel a été mis à jour.'); setEditing(false); await client.invalidateQueries({ queryKey: ['community', 'public'] }); }
    setBusy(false);
  }

  async function addResource(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!current || !user) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const parsed = resourceSchema.safeParse({
      title: String(fd.get('title') ?? ''),
      resource_type: String(fd.get('resource_type') ?? 'guide'),
      url: String(fd.get('url') ?? ''),
      summary: String(fd.get('summary') ?? ''),
    });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Vérifiez le support.'); return; }
    setBusy(true); setError(''); setMessage('');
    const res = await supabase.from('theme_resources').insert({ ...parsed.data, theme_id: current.id, created_by: user.id }).select('id').single();
    if (res.error) setError(res.error.message);
    else { form.reset(); setMessage('Le support pédagogique a été ajouté.'); await client.invalidateQueries({ queryKey: ['community', 'public'] }); }
    setBusy(false);
  }

  async function removeResource(id: string) {
    setBusy(true); setError('');
    const res = await supabase.from('theme_resources').delete().eq('id', id);
    if (res.error) setError(res.error.message);
    else { setMessage('Support supprimé.'); await client.invalidateQueries({ queryKey: ['community', 'public'] }); }
    setBusy(false);
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">RYTHME COMMUN DES MOISSONNEURS</span>
          <h1>Calendrier annuel 2026</h1>
          <p>Douze thèmes partagés par tous les foyers pour grandir ensemble tout au long de l’année.</p>
        </div>
        <CalendarDays size={28} className="text-primary" />
      </div>

      {message && <p role="status" className="form-message">{message}</p>}
      {error && <p role="alert" className="form-message form-error">{error}</p>}

      <div className="calendar-grid">
        {themes.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => { setSelectedMonth(t.month); setEditing(false); setMessage(''); setError(''); }}
            className={`month-card ${current?.id === t.id ? 'month-card-active' : ''}`}
          >
            <span className="month-card-num">{monthNames[t.month - 1]}</span>
            <h3>{t.title}</h3>
            <p>{t.presentation}</p>
          </button>
        ))}
      </div>

      {current && (
        <section className="form-panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">{monthNames[current.month - 1]?.toUpperCase()} {current.year}</span>
              <h2>{current.title}</h2>
            </div>
            {isInternational && (
              <Button variant="outline" size="sm" onClick={() => setEditing((v) => !v)}>
                <Edit3 /> {editing ? 'Fermer l’édition' : 'Modifier ce mois'}
              </Button>
            )}
          </div>

          {editing && isInternational ? (
            <form onSubmit={saveTheme} className="form-grid" key={current.id}>
              <label className="field field-full">Titre<Input name="title" required defaultValue={current.title} /></label>
              <label className="field field-full">Présentation<textarea name="presentation" defaultValue={current.presentation} /></label>
              <label className="field">Objectifs<textarea name="objectives" defaultValue={current.objectives} /></label>
              <label className="field">Questions de discussion<textarea name="discussion_questions" defaultValue={current.discussion_questions} /></label>
              <label className="field">Exercices<textarea name="exercises" defaultValue={current.exercises} /></label>
              <label className="field">Actions pratiques<textarea name="practical_actions" defaultValue={current.practical_actions} /></label>
              <label className="field field-full">Bilan du mois<textarea name="review_summary" defaultValue={current.review_summary} /></label>
              <div className="field-full form-actions">
                <Button type="button" variant="ghost" onClick={() => setEditing(false)}>Annuler</Button>
                <Button disabled={busy}><Save />Enregistrer le thème</Button>
              </div>
            </form>
          ) : (
            <div className="report-grid mt-2">
              <div><h3 className="text-sm font-semibold text-primary">Présentation</h3><p className="mt-1 text-sm text-muted-foreground">{current.presentation || 'Non renseignée.'}</p></div>
              <div><h3 className="text-sm font-semibold text-primary">Objectifs</h3><p className="mt-1 text-sm text-muted-foreground">{current.objectives || 'Non renseignés.'}</p></div>
              <div><h3 className="text-sm font-semibold text-primary">Questions de discussion</h3><p className="mt-1 text-sm text-muted-foreground">{current.discussion_questions || 'Non renseignées.'}</p></div>
              <div><h3 className="text-sm font-semibold text-primary">Exercices</h3><p className="mt-1 text-sm text-muted-foreground">{current.exercises || 'Non renseignés.'}</p></div>
              <div><h3 className="text-sm font-semibold text-primary">Actions pratiques</h3><p className="mt-1 text-sm text-muted-foreground">{current.practical_actions || 'Non renseignées.'}</p></div>
              <div><h3 className="text-sm font-semibold text-primary">Bilan</h3><p className="mt-1 text-sm text-muted-foreground">{current.review_summary || 'Le bilan sera complété en fin de mois par la coordination internationale.'}</p></div>
            </div>
          )}

          <div className="mt-8 border-t pt-6">
            <h3 className="flex items-center gap-2 text-base font-semibold"><BookOpen size={18} className="text-primary" /> Supports pédagogiques</h3>
            {resources.length > 0 ? (
              <div className="mt-3 space-y-2">
                {resources.map((r) => (
                  <div className="member-row" key={r.id}>
                    <div>
                      <strong>{r.title}</strong>
                      <p>{resourceTypeLabels[r.resource_type]} {r.summary ? `· ${r.summary}` : ''}</p>
                      {r.url && <a href={r.url} target="_blank" rel="noreferrer" className="text-xs text-primary underline">Consulter le support</a>}
                    </div>
                    {isInternational && (
                      <Button size="icon" variant="ghost" aria-label="Supprimer le support" disabled={busy} onClick={() => void removeResource(r.id)}><Trash2 /></Button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="fine-print">Aucun support pédagogique publié pour ce mois pour le moment.</p>
            )}

            {isInternational && (
              <form onSubmit={addResource} className="form-grid mt-5">
                <label className="field">Titre du support<Input name="title" required placeholder="Ex. Fiche d’animation de séance" /></label>
                <label className="field">Type<select name="resource_type" defaultValue="guide">{Object.entries(resourceTypeLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
                <label className="field">Lien (facultatif)<Input name="url" type="url" placeholder="https://..." /></label>
                <label className="field">Résumé<Input name="summary" placeholder="Points clés du support" /></label>
                <div className="field-full form-actions"><Button size="sm" disabled={busy}><Plus />Ajouter un support</Button></div>
              </form>
            )}
          </div>
        </section>
      )}
    </>
  );
}