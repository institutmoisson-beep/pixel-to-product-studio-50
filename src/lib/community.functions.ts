import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { Database } from '@/integrations/supabase/types';

export const publicFoundation = createServerFn({ method: 'GET' }).handler(async () => {
  const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  const url = process.env['SUPABASE_URL'];
  if (!key || !url) throw new Error('La connexion aux données est indisponible.');
  const db = createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: (input, init) => {
    const headers = new Headers(init?.headers);
    if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
    headers.set('apikey', key);
    return fetch(input, { ...init, headers });
  } } });
  const results = await Promise.all([
    db.from('foyers').select('*,countries(name),regions(name),cities(name),localities(name)').eq('status','active').order('created_at', { ascending: false }).limit(100),
    db.rpc('community_stats'),
    db.from('countries').select('*').order('name').limit(200),
    db.from('regions').select('*').order('name').limit(500),
    db.from('cities').select('*').order('name').limit(500),
    db.from('localities').select('*').order('name').limit(500),
    db.rpc('public_foyer_summaries'),
    db.from('annual_themes').select('*').order('year', { ascending: false }).order('month', { ascending: true }).limit(48),
    db.from('theme_resources').select('*').order('created_at', { ascending: false }).limit(200),
  ]);
  for (const result of results) if (result.error) throw new Error(result.error.message);
  const [foyers, stats, countries, regions, cities, localities, summaries, themes, themeResources] = results;
  return { foyers: foyers?.data ?? [], stats: stats?.data as { countries: number; foyers: number; members: number; demo_foyers: number }, countries: countries?.data ?? [], regions: regions?.data ?? [], cities: cities?.data ?? [], localities: localities?.data ?? [], summaries: summaries?.data ?? [], themes: themes?.data ?? [], themeResources: themeResources?.data ?? [] };
});
export const phaseTwoMemberData = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const db = context.supabase;
  const results = await Promise.all([
    db.from('meetings').select('*,foyers(name,country_id,region_id),annual_themes(month,title)').order('meeting_date', { ascending: false }).limit(200),
    db.from('meeting_reports').select('*,foyers(name),meetings(title,meeting_date,facilitator_name,location)').order('created_at', { ascending: false }).limit(200),
    db.from('meeting_attendance').select('*').order('recorded_at', { ascending: false }).limit(500),
  ]);
  for (const result of results) if (result.error) throw new Error(result.error.message);
  const [meetings, reports, attendance] = results;
  return { meetings: meetings?.data ?? [], reports: reports?.data ?? [], attendance: attendance?.data ?? [] };
});
export const phaseThreeMemberData = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const db = context.supabase;
  const results = await Promise.all([
    db.from('solidarity_requests').select('*,foyers(name)').order('created_at', { ascending: false }).limit(200),
    db.from('solidarity_offers').select('*,foyers(name)').order('created_at', { ascending: false }).limit(200),
    db.from('solidarity_followups').select('*').order('created_at', { ascending: false }).limit(300),
    db.from('member_skills').select('*,foyers(name)').order('created_at', { ascending: false }).limit(300),
    db.from('opportunities').select('*,foyers(name)').order('created_at', { ascending: false }).limit(300),
    db.from('opportunity_reports').select('*').order('created_at', { ascending: false }).limit(200),
    db.from('projects').select('*,foyers(name)').order('updated_at', { ascending: false }).limit(200),
    db.from('project_updates').select('*').order('created_at', { ascending: false }).limit(400),
    db.from('project_documents').select('*').order('created_at', { ascending: false }).limit(400),
  ]);
  for (const result of results) if (result.error) throw new Error(result.error.message);
  const [solidarityRequests, solidarityOffers, solidarityFollowups, memberSkills, opportunities, opportunityReports, projects, projectUpdates, projectDocuments] = results;
  return {
    solidarityRequests: solidarityRequests?.data ?? [],
    solidarityOffers: solidarityOffers?.data ?? [],
    solidarityFollowups: solidarityFollowups?.data ?? [],
    memberSkills: memberSkills?.data ?? [],
    opportunities: opportunities?.data ?? [],
    opportunityReports: opportunityReports?.data ?? [],
    projects: projects?.data ?? [],
    projectUpdates: projectUpdates?.data ?? [],
    projectDocuments: projectDocuments?.data ?? [],
  };
});
export const memberFoundation = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const db = context.supabase;
  const results = await Promise.all([
    db.from('profiles').select('*').eq('id',context.userId).single(),
    db.from('membership_requests').select('*,foyers(name)').order('created_at',{ ascending:false }).limit(100),
    db.from('foyer_creation_requests').select('*').order('created_at',{ ascending:false }).limit(100),
    db.from('organizational_assignments').select('*').order('id').limit(100),
    db.from('foyer_members').select('*,foyers(name)').order('joined_at',{ ascending:false }).limit(100),
    db.from('foyers').select('*,countries(name),regions(name),cities(name),localities(name)').order('created_at',{ ascending:false }).limit(100),
    db.from('user_roles').select('*').eq('user_id',context.userId).limit(10),
    db.rpc('scoped_stats'),
    db.from('foyer_members').select('id',{count:'exact',head:true}).eq('user_id',context.userId),
    db.from('membership_requests').select('id',{count:'exact',head:true}).eq('user_id',context.userId).eq('status','pending'),
  ]);
  for (const result of results) if (result.error) throw new Error(result.error.message);
  const [profile,requests,creations,assignments,members,foyers,roles,stats,membershipCount,requestCount] = results;
  return { userId:context.userId, profile:profile?.data, requests:requests?.data ?? [], creations:creations?.data ?? [], assignments:assignments?.data ?? [], members:members?.data ?? [], foyers:foyers?.data ?? [], roles:roles?.data ?? [], stats:stats?.data as {foyers:number;requests:number;creations:number}, membershipCount:membershipCount?.count ?? 0, requestCount:requestCount?.count ?? 0 };
});
