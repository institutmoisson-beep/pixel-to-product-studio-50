import { useEffect, useState, type FormEvent } from 'react';
import { Save, UserPlus, Trash2, Users } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { attendanceSchema, attendanceStatusLabels } from '@/lib/community-validation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { Database } from '@/integrations/supabase/types';

type Attendance = Database['public']['Tables']['meeting_attendance']['Row'];
type RosterMember = { user_id: string; first_name: string; last_name: string };
type AttendanceStatus = 'present' | 'absent' | 'excused';

export function AttendancePanel({
  meetingId,
  foyerId,
  attendance,
  onChanged,
}: {
  meetingId: string;
  foyerId: string;
  attendance: Attendance[];
  onChanged: () => Promise<void>;
}) {
  const [roster, setRoster] = useState<RosterMember[]>([]);
  const [draft, setDraft] = useState<Record<string, AttendanceStatus | ''>>({});
  const [guestName, setGuestName] = useState('');
  const [guestStatus, setGuestStatus] = useState<AttendanceStatus>('present');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const meetingAttendance = attendance.filter((row) => row.meeting_id === meetingId);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    void supabase.rpc('foyer_member_roster', { _foyer_id: foyerId }).then((result) => {
      if (!active) return;
      if (result.error) setError(result.error.message);
      else setRoster(result.data ?? []);
      setLoading(false);
    });
    return () => { active = false; };
  }, [foyerId]);

  useEffect(() => {
    const next: Record<string, AttendanceStatus | ''> = {};
    for (const member of roster) {
      const row = meetingAttendance.find((item) => item.user_id === member.user_id);
      next[member.user_id] = row && row.status in attendanceStatusLabels ? row.status as AttendanceStatus : '';
    }
    setDraft(next);
    // The draft resets only when the selected meeting or its roster changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meetingId, roster]);

  async function saveMembers(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const rows = Object.entries(draft).flatMap(([userId, status]) => {
      if (!status) return [];
      const parsed = attendanceSchema.safeParse({ status });
      if (!parsed.success) return [];
      return [{ meeting_id: meetingId, user_id: userId, attendee_type: 'member', guest_name: '', status: parsed.data.status }];
    });
    if (rows.length === 0) { setError('Choisissez au moins un statut de présence.'); return; }
    setBusy(true); setError(''); setMessage('');
    const result = await supabase.from('meeting_attendance').upsert(rows, { onConflict: 'meeting_id,user_id' });
    if (result.error) setError(result.error.message);
    else { setMessage('Les présences des membres ont été enregistrées.'); await onChanged(); }
    setBusy(false);
  }

  async function addGuest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = attendanceSchema.safeParse({ status: guestStatus, guest_name: guestName });
    if (!parsed.success || !parsed.data.guest_name) { setError('Indiquez le nom de l’invité.'); return; }
    setBusy(true); setError(''); setMessage('');
    const result = await supabase.from('meeting_attendance').insert({ meeting_id: meetingId, attendee_type: 'guest', guest_name: parsed.data.guest_name, status: parsed.data.status });
    if (result.error) setError(result.error.message);
    else { setGuestName(''); setMessage('L’invité a été ajouté à la feuille de présence.'); await onChanged(); }
    setBusy(false);
  }

  async function updateGuest(id: string, status: AttendanceStatus) {
    setBusy(true); setError('');
    const result = await supabase.from('meeting_attendance').update({ status }).eq('id', id);
    if (result.error) setError(result.error.message);
    else await onChanged();
    setBusy(false);
  }

  async function removeRow(id: string) {
    setBusy(true); setError('');
    const result = await supabase.from('meeting_attendance').delete().eq('id', id);
    if (result.error) setError(result.error.message);
    else { setMessage('La ligne de présence a été retirée.'); await onChanged(); }
    setBusy(false);
  }

  const guests = meetingAttendance.filter((row) => row.attendee_type === 'guest');

  return (
    <section className="form-panel attendance-panel">
      <div className="section-heading">
        <div><span className="eyebrow">FEUILLE DE PRÉSENCE</span><h3>Membres et invités</h3></div>
        <Users size={22} className="text-primary" />
      </div>
      <p className="fine-print">Cette liste nominative est réservée aux responsables du périmètre. Elle n’apparaît ni sur la carte ni dans l’annuaire public.</p>
      {message && <p role="status" className="form-message">{message}</p>}
      {error && <p role="alert" className="form-message form-error">{error}</p>}
      {loading ? <p className="fine-print">Chargement des membres du foyer…</p> : (
        <form onSubmit={saveMembers} className="mt-5">
          {roster.length > 0 ? roster.map((member) => (
            <div className="attendance-row" key={member.user_id}>
              <strong>{member.first_name} {member.last_name}</strong>
              <select
                aria-label={`Présence de ${member.first_name} ${member.last_name}`}
                value={draft[member.user_id] ?? ''}
                onChange={(event) => setDraft((current) => ({ ...current, [member.user_id]: event.target.value as AttendanceStatus | '' }))}
              >
                <option value="">Non renseigné</option>
                {Object.entries(attendanceStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
          )) : <p className="fine-print">Aucun membre rattaché à ce foyer pour le moment.</p>}
          {roster.length > 0 && <div className="form-actions"><Button size="sm" disabled={busy}><Save />Enregistrer les présences</Button></div>}
        </form>
      )}

      <div className="guest-section">
        <h3>Invités enregistrés</h3>
        {guests.map((guest) => (
          <div className="attendance-row" key={guest.id}>
            <strong>{guest.guest_name}</strong>
            <div className="flex items-center gap-2">
              <select aria-label={`Statut de ${guest.guest_name}`} value={guest.status} disabled={busy} onChange={(event) => void updateGuest(guest.id, event.target.value as AttendanceStatus)}>
                {Object.entries(attendanceStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
              <Button type="button" variant="ghost" size="icon" aria-label={`Retirer ${guest.guest_name}`} disabled={busy} onClick={() => void removeRow(guest.id)}><Trash2 /></Button>
            </div>
          </div>
        ))}
        {guests.length === 0 && <p className="fine-print">Aucun invité enregistré individuellement.</p>}
        <form onSubmit={addGuest} className="guest-form">
          <label className="field">Nom de l’invité<Input value={guestName} onChange={(event) => setGuestName(event.target.value)} maxLength={160} required placeholder="Nom et prénom" /></label>
          <label className="field">Statut<select value={guestStatus} onChange={(event) => setGuestStatus(event.target.value as AttendanceStatus)}>{Object.entries(attendanceStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <Button size="sm" disabled={busy}><UserPlus />Ajouter l’invité</Button>
        </form>
      </div>
    </section>
  );
}
