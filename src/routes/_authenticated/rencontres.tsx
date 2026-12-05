import { createFileRoute, Link } from '@tanstack/react-router';
import { useSuspenseQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState, type FormEvent } from 'react';
import { CalendarPlus, CalendarDays, MapPin, UserRound, Users, Save, Edit3, FileText, CheckCircle2, XCircle, History } from 'lucide-react';
import { memberQuery, phaseTwoQuery, publicQuery } from '@/lib/community-queries';
import { pageHead } from '@/lib/metadata';
import { meetingSchema, meetingStatusLabels, officialProgramSteps, attendanceStatusLabels } from '@/lib/community-validation';
import { managesFoyer } from '@/lib/community-scope';
import { toDateTimeLocal } from '@/lib/meeting-utils';
import { useSession } from '@/components/community/session';
import { AttendancePanel } from '@/components/community/attendance-panel';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export const Route = createFileRoute('/_authenticated/rencontres')({
  head: () => pageHead('Rencontres hebdomadaires', 'Programmez les rencontres des foyers, suivez le programme officiel et enregistrez les présences.'),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(memberQuery),
      context.queryClient.ensureQueryData(phaseTwoQuery),
      context.queryClient.ensureQueryData(publicQuery),
    ]);
  },
  component: Rencontres,
});

function Rencontres() {
  const { data: memberData } = useSuspenseQuery(memberQuery);
  const { data: phaseTwo } = useSuspenseQuery(phaseTwoQuery);
  const { data: publicData } = useSuspenseQuery(publicQuery);
  const { user } = useSession();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [foyerFilter, setFoyerFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(false);
  const [showAttendance, setShowAttendance] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const managedFoyers = memberData.foyers.filter((foyer) => managesFoyer(memberData.assignments, memberData.userId, foyer));
  const filteredMeetings = useMemo(() => phaseTwo.meetings.filter((meeting) =>
    (!foyerFilter || meeting.foyer_id === foyerFilter) &&
    (statusFilter === 'all' || meeting.status === statusFilter),
  ), [phaseTwo.meetings, foyerFilter, statusFilter]);
  const selected = filteredMeetings.find((meeting) => meeting.id === selectedId) ?? filteredMeetings[0] ?? null;
  const canManageSelected = selected ? managedFoyers.some((foyer) => foyer.id === selected.foyer_id) : false;
  const upcomingCount = phaseTwo.meetings.filter((meeting) => meeting.status === 'scheduled' && new Date(meeting.meeting_date).getTime() >= Date.now()).length;
  const completedCount = phaseTwo.meetings.filter((meeting) => meeting.status === 'completed').length;
  const foyerOptions = Array.from(new Map(phaseTwo.meetings.map((meeting) => [meeting.foyer_id, { id: meeting.foyer_id, name: meeting.foyers?.name ?? 'Foyer' }])).values());
  const ownAttendance = user && selected ? phaseTwo.attendance.find((row) => row.meeting_id === selected.id && row.user_id === user.id) : undefined;
  const formMeeting = creating ? null : editing ? selected : null;

  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['community', 'phase-two'] }),
      queryClient.invalidateQueries({ queryKey: ['community', 'public'] }),
    ]);
  }

  function selectMeeting(id: string) {
    setSelectedId(id); setCreating(false); setEditing(false); setShowAttendance(false); setMessage(''); setError('');
  }

  async function saveMeeting(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const parsed = meetingSchema.safeParse({
      foyer_id: String(values.get('foyer_id') ?? ''),
      title: String(values.get('title') ?? ''),
      meeting_date: String(values.get('meeting_date') ?? ''),
      theme_id: String(values.get('theme_id') ?? ''),
      location: String(values.get('location') ?? ''),
      facilitator_name: String(values.get('facilitator_name') ?? ''),
      status: String(values.get('status') ?? 'scheduled'),
      guests_count: String(values.get('guests_count') ?? '0'),
      step_welcome: String(values.get('step_welcome') ?? ''),
      step_theme: String(values.get('step_theme') ?? ''),
      step_solidarity: String(values.get('step_solidarity') ?? ''),
      step_commitments: String(values.get('step_commitments') ?? ''),
    });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Vérifiez les champs de la rencontre.'); return; }
    setBusy(true); setError(''); setMessage('');
    const payload = {
      ...parsed.data,
      meeting_date: new Date(parsed.data.meeting_date).toISOString(),
      theme_id: parsed.data.theme_id || null,
    };
    const result = formMeeting
      ? await supabase.from('meetings').update(payload).eq('id', formMeeting.id).select('id').single()
      : await supabase.from('meetings').insert({ ...payload, created_by: user?.id ?? null }).select('id').single();
    if (result.error) setError(result.error.message);
    else {
      setSelectedId(result.data.id);
      setMessage(formMeeting ? 'La rencontre et son programme ont été mis à jour.' : 'La rencontre a été programmée.');
      setCreating(false); setEditing(false);
      await refresh();
    }
    setBusy(false);
  }

  async function changeStatus(status: 'completed' | 'cancelled') {
    if (!selected) return;
    if (status === 'cancelled' && !window.confirm('Confirmez-vous l’annulation de cette rencontre ? Elle restera visible dans l’historique.')) return;
    setBusy(true); setError(''); setMessage('');
    const result = await supabase.from('meetings').update({ status }).eq('id', selected.id);
    if (result.error) setError(result.error.message);
    else { setMessage(status === 'completed' ? 'La rencontre est marquée comme réalisée.' : 'La rencontre a été annulée.'); await refresh(); }
    setBusy(false);
  }

  return (
    <>
      <div className="page-heading">
        <div><span className="eyebrow">LA FRATERNITÉ EN ACTION</span><h1>Rencontres hebdomadaires</h1><p>Programmez les rencontres, animez les quatre temps officiels et conservez l’historique de votre foyer.</p></div>
        {managedFoyers.length > 0 && <Button onClick={() => { setCreating((value) => !value); setEditing(false); setShowAttendance(false); setError(''); }}><CalendarPlus />{creating ? 'Fermer le formulaire' : 'Programmer une rencontre'}</Button>}
      </div>

      {message && <p role="status" className="form-message">{message}</p>}
      {error && <p role="alert" className="form-message form-error">{error}</p>}

      <div className="stats-grid">
        <article className="stat-item"><div className="stat-top">Rencontres à venir<CalendarDays size={19} /></div><strong>{upcomingCount}</strong><span className="stat-note">Dans les foyers accessibles</span></article>
        <article className="stat-item"><div className="stat-top">Rencontres réalisées<CheckCircle2 size={19} /></div><strong>{completedCount}</strong><span className="stat-note">Historique confirmé</span></article>
        <article className="stat-item"><div className="stat-top">Comptes rendus<FileText size={19} /></div><strong>{phaseTwo.reports.length}</strong><span className="stat-note">Documents disponibles</span></article>
      </div>

      {(creating || editing) && (creating || selected) && (
        <section className="form-panel meeting-editor no-print">
          <div className="section-heading"><div><span className="eyebrow">{formMeeting ? 'MODIFIER LA RENCONTRE' : 'NOUVELLE RENCONTRE'}</span><h2>{formMeeting ? formMeeting.title : 'Programmer un temps fraternel'}</h2></div></div>
          <form onSubmit={saveMeeting} className="form-grid" key={formMeeting?.id ?? 'new-meeting'}>
            {formMeeting ? <input type="hidden" name="foyer_id" value={formMeeting.foyer_id} /> : (
              <label className="field field-full">Foyer<select name="foyer_id" required defaultValue=""><option value="" disabled>Choisissez un foyer de votre périmètre</option>{managedFoyers.map((foyer) => <option key={foyer.id} value={foyer.id}>{foyer.name}</option>)}</select></label>
            )}
            <label className="field field-full">Titre<Input name="title" required maxLength={200} defaultValue={formMeeting?.title ?? ''} placeholder="Ex. Rencontre hebdomadaire du foyer" /></label>
            <label className="field">Date et heure<Input name="meeting_date" type="datetime-local" required defaultValue={formMeeting ? toDateTimeLocal(formMeeting.meeting_date) : ''} /></label>
            <label className="field">Thème annuel<select name="theme_id" defaultValue={formMeeting?.theme_id ?? ''}><option value="">Aucun thème associé</option>{publicData.themes.map((theme) => <option key={theme.id} value={theme.id}>{theme.year} · {theme.title}</option>)}</select></label>
            <label className="field">Lieu<Input name="location" maxLength={300} defaultValue={formMeeting?.location ?? ''} placeholder="Lieu ou lien de la rencontre" /></label>
            <label className="field">Animateur<Input name="facilitator_name" maxLength={160} defaultValue={formMeeting?.facilitator_name ?? ''} placeholder="Nom de l’animateur" /></label>
            <label className="field">Nombre d’invités annoncé<Input name="guests_count" type="number" min="0" max="5000" defaultValue={formMeeting?.guests_count ?? 0} /></label>
            {formMeeting && <label className="field">Statut<select name="status" defaultValue={formMeeting.status}>{Object.entries(meetingStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>}
            <div className="field-full"><h3>Programme officiel de la rencontre</h3><p className="fine-print">Précisez les points d’animation prévus pour chacun des quatre temps.</p></div>
            {officialProgramSteps.map((step) => <label className="field" key={step.key}>{step.number}. {step.title}<textarea name={step.key} maxLength={4000} defaultValue={formMeeting?.[step.key] ?? ''} /></label>)}
            <div className="field-full form-actions"><Button type="button" variant="ghost" onClick={() => { setCreating(false); setEditing(false); }}>Annuler</Button><Button disabled={busy}><Save />{formMeeting ? 'Enregistrer les modifications' : 'Programmer la rencontre'}</Button></div>
          </form>
        </section>
      )}

      <div className="filter-bar flex-wrap no-print">
        <select aria-label="Filtrer les rencontres par foyer" value={foyerFilter} onChange={(event) => { setFoyerFilter(event.target.value); setSelectedId(null); }}><option value="">Tous les foyers</option>{foyerOptions.map((foyer) => <option key={foyer.id} value={foyer.id}>{foyer.name}</option>)}</select>
        <select aria-label="Filtrer les rencontres par statut" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setSelectedId(null); }}><option value="all">Tous les statuts</option>{Object.entries(meetingStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
        <span>{filteredMeetings.length} rencontre{filteredMeetings.length > 1 ? 's' : ''}</span>
      </div>

      {filteredMeetings.length === 0 ? (
        <div className="empty-state"><History size={34} /><h3>Aucune rencontre dans cette vue</h3><p>{managedFoyers.length > 0 ? 'Programmez la première rencontre ou modifiez vos filtres.' : 'Les rencontres de votre foyer apparaîtront ici après votre adhésion et leur programmation.'}</p>{managedFoyers.length > 0 && <Button onClick={() => setCreating(true)}><CalendarPlus />Programmer une rencontre</Button>}</div>
      ) : (
        <div className="meeting-layout">
          <section className="meeting-list no-print" aria-label="Historique des rencontres">
            {filteredMeetings.map((meeting) => (
              <button type="button" key={meeting.id} className={`meeting-list-item ${selected?.id === meeting.id ? 'meeting-list-active' : ''}`} onClick={() => selectMeeting(meeting.id)}>
                <span className="badge">{meetingStatusLabels[meeting.status]}</span>
                <strong>{meeting.title}</strong>
                <span>{new Date(meeting.meeting_date).toLocaleDateString('fr-FR', { dateStyle: 'long' })} · {new Date(meeting.meeting_date).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span>
                <small>{meeting.foyers?.name}</small>
              </button>
            ))}
          </section>

          {selected && (
            <article className="report-card meeting-detail">
              <div className="section-heading">
                <div><span className="eyebrow">{selected.foyers?.name}</span><h2>{selected.title}</h2></div>
                <span className="badge">{meetingStatusLabels[selected.status]}</span>
              </div>
              <div className="report-meta">
                <span className="flex items-center gap-1.5"><CalendarDays size={14} />{new Date(selected.meeting_date).toLocaleString('fr-FR', { dateStyle: 'full', timeStyle: 'short' })}</span>
                {selected.location && <span className="flex items-center gap-1.5"><MapPin size={14} />{selected.location}</span>}
                {selected.facilitator_name && <span className="flex items-center gap-1.5"><UserRound size={14} />Animée par {selected.facilitator_name}</span>}
                <span className="flex items-center gap-1.5"><Users size={14} />{selected.guests_count} invité{selected.guests_count > 1 ? 's' : ''} annoncé{selected.guests_count > 1 ? 's' : ''}</span>
              </div>
              {selected.annual_themes && <p className="theme-callout"><strong>Thème :</strong> {selected.annual_themes.title}</p>}
              {ownAttendance && <p className="fine-print">Votre présence enregistrée : <strong>{attendanceStatusLabels[ownAttendance.status]}</strong></p>}

              <div className="program-steps">
                {officialProgramSteps.map((step) => <div className="program-step" key={step.key}><strong>{step.number}. {step.title}</strong><p>{selected[step.key] || 'Le détail de ce temps sera précisé par le responsable.'}</p></div>)}
              </div>

              {canManageSelected && (
                <div className="meeting-actions no-print">
                  <Button variant="outline" size="sm" onClick={() => { setEditing((value) => !value); setCreating(false); }}><Edit3 />{editing ? 'Fermer la modification' : 'Modifier'}</Button>
                  <Button variant="outline" size="sm" onClick={() => setShowAttendance((value) => !value)}><Users />{showAttendance ? 'Fermer les présences' : 'Enregistrer les présences'}</Button>
                  <Button asChild variant="outline" size="sm"><Link to="/rapports"><FileText />Compte rendu</Link></Button>
                  {selected.status === 'scheduled' && <Button variant="outline" size="sm" disabled={busy} onClick={() => void changeStatus('completed')}><CheckCircle2 />Marquer comme réalisée</Button>}
                  {selected.status !== 'cancelled' && <Button variant="ghost" size="sm" disabled={busy} onClick={() => void changeStatus('cancelled')}><XCircle />Annuler</Button>}
                </div>
              )}
              {canManageSelected && showAttendance && <AttendancePanel key={selected.id} meetingId={selected.id} foyerId={selected.foyer_id} attendance={phaseTwo.attendance} onChanged={refresh} />}
              {!canManageSelected && phaseTwo.reports.some((report) => report.meeting_id === selected.id) && <Button asChild variant="outline" size="sm"><Link to="/rapports"><FileText />Lire le compte rendu</Link></Button>}
            </article>
          )}
        </div>
      )}
    </>
  );
}
