import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState, type FormEvent } from 'react';
import { HeartHandshake, Plus, ShieldCheck, Lock, Send, Trash2, HandHeart } from 'lucide-react';
import { memberQuery, phaseThreeQuery } from '@/lib/community-queries';
import { pageHead } from '@/lib/metadata';
import {
  solidarityCategoryLabels,
  solidarityOfferTypeLabels,
  solidarityStatusLabels,
  solidarityRequestSchema,
  solidarityOfferSchema,
  solidarityFollowupSchema,
} from '@/lib/phase3-validation';
import { managesFoyer } from '@/lib/community-scope';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const offerStatusLabels = { available: 'Disponible', matched: 'Mise en relation', completed: 'Réalisée', withdrawn: 'Retirée' } as const;

export const Route = createFileRoute('/_authenticated/solidarite')({
  head: () => pageHead('Solidarité Moissonneurs', 'Demandes de soutien, propositions d’entraide et suivi administratif confidentiel de la communauté.'),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(memberQuery),
      context.queryClient.ensureQueryData(phaseThreeQuery),
    ]);
  },
  component: Solidarite,
});

function Solidarite() {
  const { data: memberData } = useSuspenseQuery(memberQuery);
  const { data: phaseThree } = useSuspenseQuery(phaseThreeQuery);
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'requests' | 'offers'>('requests');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [offerTypeFilter, setOfferTypeFilter] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creatingRequest, setCreatingRequest] = useState(false);
  const [creatingOfferFor, setCreatingOfferFor] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const isInternational = memberData.roles.some((r) => r.role === 'international');
  const isAnyCoordinator = memberData.roles.some((r) => r.role !== 'member');
  const displayName = [memberData.profile?.first_name, memberData.profile?.last_name].filter(Boolean).join(' ') || 'Membre Moissonneur';

  function canManageRequest(req: (typeof phaseThree.solidarityRequests)[number]) {
    if (isInternational || req.coordinator_id === memberData.userId) return true;
    if (!req.foyer_id) return isAnyCoordinator;
    const foyer = memberData.foyers.find((f) => f.id === req.foyer_id);
    return foyer ? managesFoyer(memberData.assignments, memberData.userId, foyer) : false;
  }

  const filteredRequests = useMemo(
    () => phaseThree.solidarityRequests.filter((r) => (!categoryFilter || r.category === categoryFilter) && (!statusFilter || r.status === statusFilter)),
    [phaseThree.solidarityRequests, categoryFilter, statusFilter],
  );
  const filteredOffers = useMemo(
    () => phaseThree.solidarityOffers.filter((o) => !offerTypeFilter || o.offer_type === offerTypeFilter),
    [phaseThree.solidarityOffers, offerTypeFilter],
  );
  const selected = filteredRequests.find((r) => r.id === selectedId) ?? filteredRequests[0] ?? null;
  const selectedCanManage = selected ? canManageRequest(selected) : false;
  const selectedIsOwner = selected ? selected.requester_id === memberData.userId : false;
  const selectedFollowups = selected ? phaseThree.solidarityFollowups.filter((f) => f.request_id === selected.id) : [];
  const selectedOffers = selected ? phaseThree.solidarityOffers.filter((o) => o.request_id === selected.id) : [];

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: ['community', 'phase-three'] });
  }

  async function submitRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const parsed = solidarityRequestSchema.safeParse({
      foyer_id: String(values.get('foyer_id') ?? ''),
      category: String(values.get('category') ?? ''),
      title: String(values.get('title') ?? ''),
      description: String(values.get('description') ?? ''),
      country: String(values.get('country') ?? ''),
      city: String(values.get('city') ?? ''),
      allow_public_identity: values.get('allow_public_identity') === 'on',
      confidential_note: String(values.get('confidential_note') ?? ''),
    });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Vérifiez votre demande.'); return; }
    setBusy(true); setError(''); setMessage('');
    const { confidential_note, foyer_id, ...rest } = parsed.data;
    const result = await supabase.from('solidarity_requests').insert({
      ...rest,
      foyer_id: foyer_id || null,
      requester_id: memberData.userId,
      beneficiary_label: parsed.data.allow_public_identity ? displayName : 'Membre Moissonneur (identité protégée)',
    }).select('id').single();
    if (result.error) { setError(result.error.message); setBusy(false); return; }
    if (confidential_note) {
      await supabase.from('solidarity_followups').insert({
        request_id: result.data.id,
        author_id: memberData.userId,
        author_name: displayName,
        note: confidential_note,
        is_confidential: true,
      });
    }
    setSelectedId(result.data.id); setCreatingRequest(false);
    setMessage('Votre demande de solidarité a été transmise en toute confidentialité.');
    await refresh(); setBusy(false);
  }

  async function submitOffer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const parsed = solidarityOfferSchema.safeParse({
      request_id: String(values.get('request_id') ?? ''),
      foyer_id: String(values.get('foyer_id') ?? ''),
      offer_type: String(values.get('offer_type') ?? ''),
      title: String(values.get('title') ?? ''),
      description: String(values.get('description') ?? ''),
      country: String(values.get('country') ?? ''),
      city: String(values.get('city') ?? ''),
    });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Vérifiez votre proposition.'); return; }
    setBusy(true); setError(''); setMessage('');
    const result = await supabase.from('solidarity_offers').insert({
      ...parsed.data,
      request_id: parsed.data.request_id || null,
      foyer_id: parsed.data.foyer_id || null,
      provider_id: memberData.userId,
      provider_name: displayName,
    });
    if (result.error) setError(result.error.message);
    else { setCreatingOfferFor(null); setMessage('Votre proposition d’entraide a été enregistrée.'); await refresh(); }
    setBusy(false);
  }

  async function submitFollowup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    const values = new FormData(event.currentTarget);
    const parsed = solidarityFollowupSchema.safeParse({
      note: String(values.get('note') ?? ''),
      status_after: String(values.get('status_after') ?? ''),
      coordinator_name: String(values.get('coordinator_name') ?? ''),
    });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Ajoutez une note valide.'); return; }
    setBusy(true); setError(''); setMessage('');
    const ins = await supabase.from('solidarity_followups').insert({
      request_id: selected.id,
      author_id: memberData.userId,
      author_name: displayName,
      note: parsed.data.note,
      status_after: parsed.data.status_after || null,
      is_confidential: true,
    });
    if (ins.error) { setError(ins.error.message); setBusy(false); return; }
    if (selectedCanManage && (parsed.data.status_after || parsed.data.coordinator_name)) {
      const patch: { status?: string; coordinator_name?: string; coordinator_id?: string | null } = {};
      if (parsed.data.status_after) patch.status = parsed.data.status_after;
      if (parsed.data.coordinator_name) { patch.coordinator_name = parsed.data.coordinator_name; patch.coordinator_id = memberData.userId; }
      const upd = await supabase.from('solidarity_requests').update(patch).eq('id', selected.id);
      if (upd.error) { setError(upd.error.message); setBusy(false); return; }
    }
    event.currentTarget.reset();
    setMessage('Le suivi confidentiel a été mis à jour.');
    await refresh(); setBusy(false);
  }

  async function updateOfferStatus(id: string, status: keyof typeof offerStatusLabels) {
    setBusy(true); setError(''); setMessage('');
    const { error: err } = await supabase.from('solidarity_offers').update({ status }).eq('id', id);
    if (err) setError(err.message); else { setMessage('Statut de la proposition mis à jour.'); await refresh(); }
    setBusy(false);
  }

  async function deleteRequest(id: string) {
    setBusy(true); setError(''); setMessage('');
    const { error: err } = await supabase.from('solidarity_requests').delete().eq('id', id);
    if (err) setError(err.message); else { setSelectedId(null); setMessage('Demande supprimée.'); await refresh(); }
    setBusy(false);
  }

  return <>
    <section className="page-heading">
      <div>
        <p className="eyebrow"><span className="tiny-dot"/> ENTRAIDE COMMUNAUTAIRE</p>
        <h1>Solidarité Moissonneurs</h1>
        <p>Exprimez un besoin, proposez une aide concrète et suivez les démarches en toute confidentialité.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => { setTab('requests'); setCreatingRequest(true); setCreatingOfferFor(null); setError(''); setMessage(''); }}><Plus/> Soumettre une demande</Button>
        <Button variant="outline" onClick={() => { setTab('offers'); setCreatingOfferFor(''); setCreatingRequest(false); setError(''); setMessage(''); }}><HandHeart/> Proposer une aide</Button>
      </div>
    </section>

    <div className="theme-callout mb-5"><ShieldCheck size={15} className="inline mr-2"/><strong>Cadre administratif uniquement :</strong> cet espace facilite l’entraide humaine, matérielle et professionnelle sans portefeuille ni transfert automatique d’argent. L’identité des bénéficiaires reste protégée par défaut.</div>

    <div className="auth-tabs" role="tablist">
      <Button type="button" variant="ghost" role="tab" aria-selected={tab === 'requests'} className={tab === 'requests' ? 'selected' : ''} onClick={() => setTab('requests')}>Demandes d’entraide ({phaseThree.solidarityRequests.length})</Button>
      <Button type="button" variant="ghost" role="tab" aria-selected={tab === 'offers'} className={tab === 'offers' ? 'selected' : ''} onClick={() => setTab('offers')}>Propositions d’aide ({phaseThree.solidarityOffers.length})</Button>
    </div>

    {message && <p className="form-message">{message}</p>}
    {error && <p className="form-message form-error">{error}</p>}

    {creatingRequest && <form className="meeting-editor mb-6" onSubmit={submitRequest}>
      <h2 className="text-lg font-semibold mb-4">Nouvelle demande de solidarité</h2>
      <div className="form-grid">
        <label className="field">Catégorie<select name="category" required defaultValue="orientation">{Object.entries(solidarityCategoryLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className="field">Foyer concerné (facultatif)<select name="foyer_id" defaultValue=""><option value="">Aucun foyer spécifique</option>{memberData.foyers.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></label>
        <label className="field field-full">Intitulé du besoin<Input name="title" required placeholder="Ex. Accompagnement scolaire ou orientation professionnelle"/></label>
        <label className="field">Pays<Input name="country" defaultValue={memberData.profile?.country ?? ''} placeholder="Ex. Côte d’Ivoire"/></label>
        <label className="field">Ville<Input name="city" defaultValue={memberData.profile?.city ?? ''} placeholder="Ex. Bouaké"/></label>
        <label className="field field-full">Description du besoin<textarea name="description" required placeholder="Expliquez la situation et le soutien souhaité sans publier de coordonnées sensibles."/></label>
        <label className="field field-full">Précision confidentielle réservée à la coordination (facultatif)<textarea name="confidential_note" placeholder="Visible uniquement par vous et les responsables habilités."/></label>
        <label className="field field-full flex-row items-center gap-2 font-normal"><input type="checkbox" name="allow_public_identity" className="h-4 w-4"/> Autoriser l’affichage de mon nom lorsque la demande est ouverte à l’entraide</label>
      </div>
      <div className="form-actions"><Button type="button" variant="outline" onClick={() => setCreatingRequest(false)}>Annuler</Button><Button type="submit" disabled={busy}>Transmettre la demande</Button></div>
    </form>}

    {creatingOfferFor !== null && <form className="meeting-editor mb-6" onSubmit={submitOffer}>
      <h2 className="text-lg font-semibold mb-4">Proposer une aide</h2>
      <input type="hidden" name="request_id" value={creatingOfferFor}/>
      <div className="form-grid">
        <label className="field">Type d’aide<select name="offer_type" required defaultValue="skills">{Object.entries(solidarityOfferTypeLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className="field">Foyer (facultatif)<select name="foyer_id" defaultValue=""><option value="">Toute la communauté</option>{memberData.foyers.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></label>
        <label className="field field-full">Titre de votre proposition<Input name="title" required placeholder="Ex. Parrainage en comptabilité ou don de fournitures"/></label>
        <label className="field">Pays<Input name="country" defaultValue={memberData.profile?.country ?? ''}/></label>
        <label className="field">Ville<Input name="city" defaultValue={memberData.profile?.city ?? ''}/></label>
        <label className="field field-full">Comment vous pouvez aider<textarea name="description" required placeholder="Précisez votre disponibilité et les modalités d’accompagnement."/></label>
      </div>
      <div className="form-actions"><Button type="button" variant="outline" onClick={() => setCreatingOfferFor(null)}>Annuler</Button><Button type="submit" disabled={busy}>Publier la proposition</Button></div>
    </form>}

    {tab === 'requests' ? <>
      <div className="filter-bar">
        <select aria-label="Filtrer par catégorie" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}><option value="">Toutes les catégories</option>{Object.entries(solidarityCategoryLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <select aria-label="Filtrer par statut" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}><option value="">Tous les statuts</option>{Object.entries(solidarityStatusLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <span>{filteredRequests.length} demande{filteredRequests.length > 1 ? 's' : ''}</span>
      </div>
      {filteredRequests.length === 0 ? <section className="empty-state"><HeartHandshake size={32}/><h3>Aucune demande visible</h3><p>Soumettez une demande ou ajustez vos filtres.</p></section> : <section className="meeting-layout">
        <div className="meeting-list">
          {filteredRequests.map((req) => <button key={req.id} type="button" onClick={() => setSelectedId(req.id)} className={`meeting-list-item ${selected?.id === req.id ? 'meeting-list-active' : ''}`}>
            <span className="badge">{solidarityStatusLabels[req.status as keyof typeof solidarityStatusLabels] ?? req.status}</span>
            <strong>{req.title}</strong>
            <span>{solidarityCategoryLabels[req.category as keyof typeof solidarityCategoryLabels] ?? req.category}{req.city ? ` · ${req.city}` : ''}</span>
            {req.foyers?.name && <small>{req.foyers.name}</small>}
          </button>)}
        </div>
        {selected && <article className="report-card meeting-detail">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="badge">{solidarityStatusLabels[selected.status as keyof typeof solidarityStatusLabels] ?? selected.status}</span>
            <span className="text-xs text-muted-foreground">{solidarityCategoryLabels[selected.category as keyof typeof solidarityCategoryLabels] ?? selected.category}</span>
          </div>
          <h2 className="text-xl font-semibold">{selected.title}</h2>
          <div className="report-meta">
            <span>Bénéficiaire : {selected.allow_public_identity || selectedIsOwner || selectedCanManage ? (selected.beneficiary_label || 'Membre Moissonneur') : 'Identité protégée'}</span>
            {(selected.city || selected.country) && <span>{[selected.city, selected.country].filter(Boolean).join(', ')}</span>}
            {selected.foyers?.name && <span>Foyer : {selected.foyers.name}</span>}
            {selected.coordinator_name && <span>Référent : {selected.coordinator_name}</span>}
          </div>
          <p className="text-sm leading-relaxed whitespace-pre-line mb-5">{selected.description}</p>

          <div className="meeting-actions">
            {['open', 'in_progress'].includes(selected.status) && <Button size="sm" onClick={() => { setCreatingOfferFor(selected.id); setCreatingRequest(false); }}><HandHeart/> Proposer mon aide sur ce besoin</Button>}
            {((selectedIsOwner && selected.status === 'submitted') || isInternational) && <Button size="sm" variant="outline" disabled={busy} onClick={() => deleteRequest(selected.id)}><Trash2/> Supprimer</Button>}
          </div>

          {selectedOffers.length > 0 && <div className="form-panel">
            <h3>Aides proposées ({selectedOffers.length})</h3>
            {selectedOffers.map((offer) => <div key={offer.id} className="member-row"><div><strong>{offer.title}</strong><p>{offer.provider_name} · {solidarityOfferTypeLabels[offer.offer_type as keyof typeof solidarityOfferTypeLabels] ?? offer.offer_type} — {offer.description}</p></div><span className="badge">{offerStatusLabels[offer.status as keyof typeof offerStatusLabels] ?? offer.status}</span></div>)}
          </div>}

          {(selectedIsOwner || selectedCanManage) && <div className="form-panel">
            <h3><Lock size={14} className="inline mr-1"/> Suivi administratif confidentiel</h3>
            {selectedFollowups.length === 0 ? <p className="text-xs text-muted-foreground mb-4">Aucune note de suivi pour le moment.</p> : selectedFollowups.map((f) => <div key={f.id} className="member-row"><div><strong>{f.author_name || 'Coordination'}</strong><p>{f.note}</p></div><span className="text-xs text-muted-foreground">{new Date(f.created_at).toLocaleDateString('fr-FR')}</span></div>)}
            <form className="mt-4 grid gap-3" onSubmit={submitFollowup}>
              <label className="field">Ajouter une note confidentielle<textarea name="note" required placeholder="Point d’avancement, orientation ou décision de suivi…"/></label>
              {selectedCanManage && <div className="form-grid">
                <label className="field">Changer le statut<select name="status_after" defaultValue=""><option value="">Conserver le statut actuel</option>{Object.entries(solidarityStatusLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
                <label className="field">Référent chargé du suivi<Input name="coordinator_name" defaultValue={selected.coordinator_name || displayName}/></label>
              </div>}
              <div><Button type="submit" size="sm" disabled={busy}><Send/> Enregistrer le suivi</Button></div>
            </form>
          </div>}
        </article>}
      </section>}
    </> : <>
      <div className="filter-bar">
        <select aria-label="Filtrer par type d’aide" value={offerTypeFilter} onChange={(e) => setOfferTypeFilter(e.target.value)}><option value="">Tous les types d’aide</option>{Object.entries(solidarityOfferTypeLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <span>{filteredOffers.length} proposition{filteredOffers.length > 1 ? 's' : ''}</span>
      </div>
      {filteredOffers.length === 0 ? <section className="empty-state"><HandHeart size={32}/><h3>Aucune proposition d’aide</h3><p>Soyez le premier à proposer une compétence, un mentorat ou un coup de main.</p></section> : <div className="directory-grid">
        {filteredOffers.map((offer) => <article key={offer.id} className="report-card">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="badge">{solidarityOfferTypeLabels[offer.offer_type as keyof typeof solidarityOfferTypeLabels] ?? offer.offer_type}</span>
            <span className="text-xs text-muted-foreground">{offerStatusLabels[offer.status as keyof typeof offerStatusLabels] ?? offer.status}</span>
          </div>
          <h3 className="text-base font-semibold mb-1">{offer.title}</h3>
          <p className="text-xs text-muted-foreground mb-3">{offer.provider_name}{offer.city || offer.country ? ` · ${[offer.city, offer.country].filter(Boolean).join(', ')}` : ''}</p>
          <p className="text-xs leading-relaxed mb-4 whitespace-pre-line">{offer.description}</p>
          {(offer.provider_id === memberData.userId || isAnyCoordinator) && <select aria-label="Statut de la proposition" value={offer.status} disabled={busy} onChange={(e) => updateOfferStatus(offer.id, e.target.value as keyof typeof offerStatusLabels)}>{Object.entries(offerStatusLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>}
        </article>)}
      </div>}
    </>}
  </>;
}