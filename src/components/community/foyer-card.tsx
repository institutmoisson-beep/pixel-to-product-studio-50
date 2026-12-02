import { Link } from '@tanstack/react-router';
import { MapPin, ArrowUpRight, House, Clock3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { publicFoundation } from '@/lib/community.functions';
type Foyer=Awaited<ReturnType<typeof publicFoundation>>['foyers'][number];
export function FoyerCard({foyer}:{foyer:Foyer}){return <article className="foyer-card"><div className="foyer-cover"><div className="foyer-symbol"><House/></div><span className="status-tag">{foyer.is_demo?'Foyer pilote · Démonstration':'Foyer actif'}</span><span className="country-label">{foyer.countries?.name}</span></div><div className="foyer-card-body"><span className="eyebrow">{foyer.cities?.name} · {foyer.localities?.name}</span><h3>{foyer.name.replace('Foyer des Moissonneurs – ','')}</h3><p>{foyer.description}</p><div className="foyer-meta"><span><MapPin size={14}/>{foyer.regions?.name}</span><span><Clock3 size={14}/>{foyer.meeting_day||'Rencontres à programmer'}</span></div><Button asChild variant="outline" className="w-full"><Link to="/foyers/$id" params={{id:foyer.id}}>Découvrir le foyer<ArrowUpRight/></Link></Button></div></article>}
