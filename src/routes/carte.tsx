import { createFileRoute, Link, ClientOnly } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { lazy, Suspense, useMemo, useState } from 'react';
import { MapPin, Users, CalendarDays, ArrowRight, Plus, List } from 'lucide-react';
import { publicQuery } from '@/lib/community-queries';
import { pageHead } from '@/lib/metadata';
import { statusLabels } from '@/lib/community-validation';
import { Button } from '@/components/ui/button';

const FoyerMap = lazy(() => import('@/components/community/foyer-map'));

export const Route = createFileRoute('/carte')({
  head: () => pageHead('Carte internationale', 'Explorez les Foyers des Moissonneurs par pays, région, ville et quartier sur la carte interactive.'),
  loader: ({ context }) => context.queryClient.ensureQueryData(publicQuery),
  component: CarteInternationale,
});

function CarteInternationale() {
  const { data } = useSuspenseQuery(publicQuery);
  const [countryId, setCountryId] = useState('');
  const [regionId, setRegionId] = useState('');
  const [cityId, setCityId] = useState('');
  const [localityId, setLocalityId] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(data.foyers[0]?.id ?? null);

  const regions = useMemo(() => data.regions.filter((r) => !countryId || r.country_id === countryId), [data.regions, countryId]);
  const cities = useMemo(() => data.cities.filter((c) => !regionId || c.region_id === regionId), [data.cities, regionId]);
  const localities = useMemo(() => data.localities.filter((l) => !cityId || l.city_id === cityId), [data.localities, cityId]);

  const filtered = useMemo(
    () =>
      data.foyers.filter(
        (f) =>
          (!countryId || f.country_id === countryId) &&
          (!regionId || f.region_id === regionId) &&
          (!cityId || f.city_id === cityId) &&
          (!localityId || f.locality_id === localityId),
      ),
    [data.foyers, countryId, regionId, cityId, localityId],
  );

  const selected = filtered.find((f) => f.id === selectedId) ?? filtered[0] ?? null;
  const summary = selected ? data.summaries.find((s) => s.foyer_id === selected.id) : null;
  const mapPoints = useMemo(
    () =>
      filtered.map((f) => ({
        id: f.id,
        name: f.name,
        latitude: f.latitude,
        longitude: f.longitude,
        is_demo: f.is_demo,
        cityName: f.cities?.name ?? '',
        countryName: f.countries?.name ?? '',
      })),
    [filtered],
  );

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">PRÉSENCE INTERNATIONALE</span>
          <h1>Carte internationale des foyers</h1>
          <p>Localisez un foyer près de chez vous et consultez ses rencontres programmées.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link to="/foyers"><List />Vue annuaire</Link>
          </Button>
          <Button asChild>
            <Link to="/creer-foyer"><Plus />Proposer un foyer</Link>
          </Button>
        </div>
      </div>

      <div className="filter-bar flex-wrap">
        <select aria-label="Filtrer par pays" value={countryId} onChange={(e) => { setCountryId(e.target.value); setRegionId(''); setCityId(''); setLocalityId(''); }}>
          <option value="">Tous les pays</option>
          {data.countries.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select aria-label="Filtrer par région" value={regionId} onChange={(e) => { setRegionId(e.target.value); setCityId(''); setLocalityId(''); }}>
          <option value="">Toutes les régions</option>
          {regions.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
        <select aria-label="Filtrer par ville" value={cityId} onChange={(e) => { setCityId(e.target.value); setLocalityId(''); }}>
          <option value="">Toutes les villes</option>
          {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select aria-label="Filtrer par quartier" value={localityId} onChange={(e) => setLocalityId(e.target.value)}>
          <option value="">Tous les quartiers</option>
          {localities.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
        <span>{filtered.length} foyer{filtered.length > 1 ? 's' : ''} actif{filtered.length > 1 ? 's' : ''}</span>
      </div>

      <div className="map-layout">
        <div>
          <ClientOnly fallback={<div className="map-canvas grid place-items-center text-muted-foreground">Chargement de la carte…</div>}>
            <Suspense fallback={<div className="map-canvas grid place-items-center text-muted-foreground">Chargement de la carte…</div>}>
              <FoyerMap foyers={mapPoints} selectedId={selected?.id ?? null} onSelect={setSelectedId} />
            </Suspense>
          </ClientOnly>
        </div>

        <aside className="map-panel">
          {selected ? (
            <>
              <span className="status-tag">{selected.is_demo ? 'Foyer pilote · Démonstration' : statusLabels[selected.status]}</span>
              <h2 className="mt-3 text-lg font-semibold">{selected.name}</h2>
              <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                <MapPin size={14} /> {selected.countries?.name} · {selected.regions?.name} · {selected.cities?.name} · {selected.localities?.name}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{selected.description}</p>
              <dl className="info-list mt-4">
                <div>
                  <dt className="flex items-center gap-1.5"><Users size={14} />Membres rattachés</dt>
                  <dd>{summary?.member_count ?? 0}</dd>
                </div>
                <div>
                  <dt className="flex items-center gap-1.5"><CalendarDays size={14} />Jour de rencontre</dt>
                  <dd>{selected.meeting_day || 'À programmer par le foyer'}</dd>
                </div>
                <div>
                  <dt>Prochaine activité</dt>
                  <dd>
                    {summary?.next_meeting_date
                      ? `${summary.next_meeting_title} — ${new Date(summary.next_meeting_date).toLocaleDateString('fr-FR', { dateStyle: 'medium' })}`
                      : 'Aucune rencontre programmée pour le moment'}
                  </dd>
                </div>
              </dl>
              <div className="mt-5 flex flex-wrap gap-2">
                <Button asChild className="w-full">
                  <Link to="/foyers/$id" params={{ id: selected.id }}>Demander à rejoindre <ArrowRight /></Link>
                </Button>
              </div>
              <p className="fine-print">Aucune coordonnée personnelle privée de membre n’est affichée sur la carte.</p>
            </>
          ) : (
            <div className="empty-state">
              <h3>Aucun foyer dans ce périmètre</h3>
              <p>Élargissez vos filtres ou proposez la création d’un nouveau foyer.</p>
            </div>
          )}
        </aside>
      </div>
    </>
  );
}