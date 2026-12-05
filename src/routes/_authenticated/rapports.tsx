import { createFileRoute, Link } from '@tanstack/react-router';
import { useSuspenseQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState, type FormEvent } from 'react';
import { FileText, Plus, Save, Edit3, Printer, CalendarDays, Users, ArrowLeft, ClipboardCheck } from 'lucide-react';
import { memberQuery, phaseTwoQuery } from '@/lib/community-queries';
import { pageHead } from '@/lib/metadata';
import { reportSchema, meetingStatusLabels } from '@/lib/community-validation';
import { managesFoyer } from '@/lib/community-scope';
import { countPresentAttendees } from '@/lib/meeting-utils';
import { useSession } from '@/components/community/session';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export const Route = createFileRoute('/_authenticated/rapports')({
  head: () => pageHead('Rapports d’activité', 'Rédigez les comptes rendus des rencontres, suivez les décisions, les actions et les engagements des foyers.'),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(memberQuery),
      context.queryClient.ensureQueryData(phaseTwoQuery),
    ]);
  },
  component: Rapports,
});

function Rapports() {
  const { data: memberData } = useSuspenseQuery(memberQuery);
  const { data: phaseTwo } = useSuspenseQuery(phaseTwoQuery);
  const { user } = useSession();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [foyerFilter, setFoyerFilter] = useState('');
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(false);
  const [createMeetingId, setCreateMeetingId] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const managedFoyers = memberData.foyers.filter((foyer) => managesFoyer(memberData.assignments, memberData.userId, foyer));
  const filteredReports = useMemo(() => phaseTwo.reports.filter((report) => !foyerFilter || report.foyer_id === foyerFilter), [phaseTwo.reports, foyerFilter]);
  const selected = filteredReports.find((report) => report.id === selectedId) ?? filteredReports[0] ?? null;
  const canManageSelected = selected ? managedFoyers.some((foyer) => foyer.id === selected.foyer_id) : false;
  const availableMeetings = phaseTwo.meetings.filter((meeting) => managedFoyers.some((foyer) => foyer.id === meeting.foyer_id) && !phaseTwo.reports.some((report) => report.meeting_id === meeting.id));
  const createMeeting = availableMeetings.find((meeting) => meeting.id === createMeetingId) ?? availableMeetings[0] ?? null;
  const attendanceCounts = createMeeting ? countPresentAttendees(phaseTwo.attendance, createMeeting.id) : { presentMembers: 0, presentGuests: 0 };
  const showForm = creating || (editing && selected && canManageSelected);
  const foyerOptions = Array.from(new Map(phaseTwo.reports.map((report) => [report.foyer_id, { id: report.foyer_id, name: report.foyers?.name ?? 'Foyer' }])).values());

  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['community', 'phase-two'] }),
      queryClient.invalidateQueries({ queryKey: ['community', 'public'] }),
    ]);
  }

  async function saveReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const parsed = reportSchema.safeParse({
      summary: String(values.get('summary') ?? ''),
      decisions: String(values.get('decisions') ?? ''),
      action_items: String(values.get('action_items') ?? ''),
      commitments_followup: String(values.get('commitments_followup') ?? ''),
      present_members_count: String(values.get('present_members_count') ?? '0'),
      guests_count: String(values.get('guests_count') ?? '0'),
    });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Vérifiez les champs du compte rendu.'); return; }
    const meetingId = creating ? String(values.get('meeting_id') ?? '') : selected?.meeting_id ?? '';
    const meeting = phaseTwo.meetings.find((item) => item.id === meetingId);
    if (!meeting || !managedFoyers.some((foyer) => foyer.id === meeting.foyer_id)) { setError('Choisissez une rencontre de votre périmètre.'); return; }
    setBusy(true); setError(''); setMessage('');
    const result = creating
      ? await supabase.from('meeting_reports').insert({ ...parsed.data, meeting_id: meeting.id, foyer_id: meeting.foyer_id, author_id: user?.id ?? null }).select('id').single()
      : await supabase.from('meeting_reports').update(parsed.data).eq('id', selected?.id ?? '').select('id').single();
    if (result.error) setError(result.error.code === '23505' ? 'Un compte rendu existe déjà pour cette rencontre.' : result.error.message);
    else {
      setSelectedId(result.data.id); setCreating(false); setEditing(false); setCreateMeetingId('');
      setMessage(creating ? 'Le compte rendu a été enregistré.' : 'Le compte rendu a été mis à jour.');
      await refresh();
    }
    setBusy(false);
  }

  return (
    <>
      <div className="page-heading no-print">
        <div><span className="eyebrow">TRACER, DÉCIDER, FAIRE PROGRESSER</span><h1>Rapports d’activité</h1><p>Conservez les comptes rendus et assurez le suivi des décisions, actions et engagements de chaque rencontre.</p></div>
        {availableMeetings.length > 0 && <Button onClick={() => { setCreating((value) => !value); setEditing(false); setError(''); }}><Plus />{creating ? 'Fermer le formulaire' : 'Nouveau compte rendu'}</Button>}
      </div>

      {message && <p role="status" className="form-message no-print">{message}</p>}
      {error && <p role="alert" className="form-message form-error no-print">{error}</p>}

      {showForm && (
        <section className="form-panel meeting-editor no-print">
          <div className="section-heading"><div><span className="eyebrow">{creating ? 'NOUVEAU COMPTE RENDU' : 'MODIFIER LE COMPTE RENDU'}</span><h2>{creating ? 'Rendre compte de la rencontre' : selected?.meetings?.title}</h2></div><ClipboardCheck size={25} className="text-primary" /></div>
          <form onSubmit={saveReport} className="form-grid" key={creating ? `new-${createMeeting?.id ?? 'none'}` : selected?.id}>
            {creating && <label className="field field-full">Rencontre<select name="meeting_id" required value={createMeeting?.id ?? ''} onChange={(event) => setCreateMeetingId(event.target.value)}>{availableMeetings.map((meeting) => <option key={meeting.id} value={meeting.id}>{meeting.foyers?.name} · {new Date(meeting.meeting_date).toLocaleDateString('fr-FR')} · {meeting.title}</option>)}</select></label>}
            <label className="field field-full">Compte rendu<textarea name="summary" required minLength={10} maxLength={6000} defaultValue={creating ? '' : selected?.summary} placeholder="Déroulé de la rencontre, points abordés et moments marquants" /></label>
            <label className="field">Décisions<textarea name="decisions" maxLength={4000} defaultValue={creating ? '' : selected?.decisions} placeholder="Décisions prises collectivement" /></label>
            <label className="field">Actions et responsables<textarea name="action_items" maxLength={4000} defaultValue={creating ? '' : selected?.action_items} placeholder="Action, personne responsable et échéance" /></label>
            <label className="field field-full">Suivi des engagements<textarea name="commitments_followup" maxLength={4000} defaultValue={creating ? '' : selected?.commitments_followup} placeholder="Engagements précédents, état d’avancement et prochaine vérification" /></label>
            <label className="field">Membres présents<Input name="present_members_count" type="number" min="0" max="5000" defaultValue={creating ? attendanceCounts.presentMembers : selected?.present_members_count} /></label>
            <label className="field">Invités présents<Input name="guests_count" type="number" min="0" max="5000" defaultValue={creating ? attendanceCounts.presentGuests : selected?.guests_count} /></label>
            {creating && createMeeting && <p className="field-full fine-print">Les effectifs sont préremplis à partir des présences enregistrées ; vous pouvez les corriger avant l’enregistrement.</p>}
            <div className="field-full form-actions"><Button type="button" variant="ghost" onClick={() => { setCreating(false); setEditing(false); }}>Annuler</Button><Button disabled={busy || (creating && !createMeeting)}><Save />Enregistrer le compte rendu</Button></div>
          </form>
        </section>
      )}

      <div className="filter-bar no-print">
        <select aria-label="Filtrer les rapports par foyer" value={foyerFilter} onChange={(event) => { setFoyerFilter(event.target.value); setSelectedId(null); }}><option value="">Tous les foyers</option>{foyerOptions.map((foyer) => <option key={foyer.id} value={foyer.id}>{foyer.name}</option>)}</select>
        <span>{filteredReports.length} compte{filteredReports.length > 1 ? 's' : ''} rendu{filteredReports.length > 1 ? 's' : ''}</span>
      </div>

      {filteredReports.length === 0 && !creating ? (
        <div className="empty-state no-print"><FileText size={34} /><h3>Aucun compte rendu dans cette vue</h3><p>{availableMeetings.length > 0 ? 'Rédigez le premier compte rendu d’une rencontre de votre périmètre.' : 'Les comptes rendus des rencontres de votre foyer seront disponibles ici.'}</p>{availableMeetings.length > 0 && <Button onClick={() => setCreating(true)}><Plus />Rédiger un compte rendu</Button>}</div>
      ) : filteredReports.length > 0 ? (
        <div className="report-layout">
          <section className="meeting-list no-print" aria-label="Historique des comptes rendus">
            {filteredReports.map((report) => (
              <button type="button" key={report.id} className={`meeting-list-item ${selected?.id === report.id ? 'meeting-list-active' : ''}`} onClick={() => { setSelectedId(report.id); setEditing(false); setCreating(false); setMessage(''); setError(''); }}>
                <span className="badge">{report.meetings ? meetingStatusLabels[phaseTwo.meetings.find((meeting) => meeting.id === report.meeting_id)?.status ?? 'completed'] : 'Compte rendu'}</span>
                <strong>{report.meetings?.title ?? 'Rencontre du foyer'}</strong>
                <span>{report.meetings?.meeting_date ? new Date(report.meetings.meeting_date).toLocaleDateString('fr-FR', { dateStyle: 'long' }) : new Date(report.created_at).toLocaleDateString('fr-FR')}</span>
                <small>{report.foyers?.name}</small>
              </button>
            ))}
          </section>

          {selected && (
            <article className="report-card printable-report">
              <div className="section-heading">
                <div><span className="eyebrow">COMPTE RENDU · {selected.foyers?.name}</span><h2>{selected.meetings?.title ?? 'Rencontre du foyer'}</h2></div>
                <FileText size={27} className="text-primary" />
              </div>
              <div className="report-meta">
                {selected.meetings?.meeting_date && <span className="flex items-center gap-1.5"><CalendarDays size={14} />{new Date(selected.meetings.meeting_date).toLocaleString('fr-FR', { dateStyle: 'full', timeStyle: 'short' })}</span>}
                <span className="flex items-center gap-1.5"><Users size={14} />{selected.present_members_count} membre{selected.present_members_count > 1 ? 's' : ''} présent{selected.present_members_count > 1 ? 's' : ''} · {selected.guests_count} invité{selected.guests_count > 1 ? 's' : ''}</span>
                {selected.meetings?.facilitator_name && <span>Animateur : {selected.meetings.facilitator_name}</span>}
                {selected.meetings?.location && <span>Lieu : {selected.meetings.location}</span>}
              </div>
              <div className="report-document">
                <section><h3>Compte rendu</h3><p>{selected.summary}</p></section>
                <section><h3>Décisions</h3><p>{selected.decisions || 'Aucune décision consignée.'}</p></section>
                <section><h3>Actions et responsables</h3><p>{selected.action_items || 'Aucune action consignée.'}</p></section>
                <section><h3>Suivi des engagements</h3><p>{selected.commitments_followup || 'Aucun suivi consigné.'}</p></section>
              </div>
              <p className="fine-print">Dernière mise à jour le {new Date(selected.updated_at).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })}.</p>
              <div className="meeting-actions no-print">
                {canManageSelected && <Button variant="outline" size="sm" onClick={() => { setEditing((value) => !value); setCreating(false); }}><Edit3 />{editing ? 'Fermer la modification' : 'Modifier'}</Button>}
                <Button variant="outline" size="sm" onClick={() => window.print()}><Printer />Imprimer / enregistrer en PDF</Button>
                <Button asChild variant="ghost" size="sm"><Link to="/rencontres"><ArrowLeft />Retour aux rencontres</Link></Button>
              </div>
            </article>
          )}
        </div>
      ) : null}
    </>
  );
}
