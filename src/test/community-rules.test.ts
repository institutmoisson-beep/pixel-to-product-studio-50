import { describe,it,expect } from 'vitest';
import { managesFoyer,reviewsCreation,type Assignment } from '@/lib/community-scope';
import { creationSchema, meetingSchema, reportSchema } from '@/lib/community-validation';
import { countPresentAttendees } from '@/lib/meeting-utils';
const foyer={id:'foyer-bouake',country_id:'cote-ivoire',region_id:'gbeke'};
const assignment=(role:string,scope:Partial<Assignment>={}):Assignment=>({user_id:'responsable',role,country_id:null,region_id:null,foyer_id:null,...scope});
describe('Périmètres des Moissonneurs',()=>{
 it('un membre ordinaire ne peut administrer aucun foyer',()=>{expect(managesFoyer([], 'membre',foyer)).toBe(false);});
 it('la coordination internationale supervise tous les pays',()=>{expect(managesFoyer([assignment('international')],'responsable',{...foyer,country_id:'senegal',region_id:'dakar'})).toBe(true);});
 it('la coordination nationale supervise uniquement son pays',()=>{const a=[assignment('national',{country_id:'cote-ivoire'})];expect(managesFoyer(a,'responsable',foyer)).toBe(true);expect(managesFoyer(a,'responsable',{...foyer,country_id:'senegal'})).toBe(false);});
 it('la coordination régionale supervise uniquement sa région',()=>{const a=[assignment('regional',{region_id:'gbeke'})];expect(managesFoyer(a,'responsable',foyer)).toBe(true);expect(managesFoyer(a,'responsable',{...foyer,region_id:'abidjan'})).toBe(false);});
 it('le responsable local ne peut administrer un autre foyer',()=>{const a=[assignment('local',{foyer_id:'foyer-bouake'})];expect(managesFoyer(a,'responsable',foyer)).toBe(true);expect(managesFoyer(a,'responsable',{...foyer,id:'autre-foyer'})).toBe(false);});
 it('les responsabilités d’un autre utilisateur ne donnent aucun droit',()=>{expect(managesFoyer([assignment('international')],'membre',foyer)).toBe(false);});
 it('un responsable local ne peut approuver une création de foyer',()=>{expect(reviewsCreation([assignment('local',{foyer_id:foyer.id})],'responsable',foyer)).toBe(false);});
 it('une proposition de foyer possède les quatre identifiants géographiques',()=>{const base={name:'Foyer des Moissonneurs – Bouaké Djézou 2',country_id:'11111111-1111-4111-8111-111111111111',region_id:'22222222-2222-4222-8222-222222222222',city_id:'33333333-3333-4333-8333-333333333333',locality_id:'44444444-4444-4444-8444-444444444444',description:'Présentation du foyer pilote de Bouaké.',meeting_place:'',meeting_day:''};expect(creationSchema.safeParse(base).success).toBe(true);expect(creationSchema.safeParse({...base,locality_id:''}).success).toBe(false);});
});
describe('Rencontres et rapports',()=>{
 const validMeeting={foyer_id:'11111111-1111-4111-8111-111111111111',title:'Rencontre hebdomadaire',meeting_date:'2026-12-12T16:00',theme_id:'',location:'Bouaké',facilitator_name:'',status:'scheduled',guests_count:3,step_welcome:'',step_theme:'',step_solidarity:'',step_commitments:''};
 it('une rencontre programmée ne peut pas annoncer un nombre négatif d’invités',()=>{expect(meetingSchema.safeParse({...validMeeting,guests_count:-1}).success).toBe(false);expect(meetingSchema.safeParse(validMeeting).success).toBe(true);});
 it('une rencontre refuse une date invalide',()=>{expect(meetingSchema.safeParse({...validMeeting,meeting_date:'date-invalide'}).success).toBe(false);});
 it('un compte rendu refuse des effectifs négatifs et conserve les effectifs saisis',()=>{const report={summary:'Compte rendu complet de la rencontre.',decisions:'',action_items:'',commitments_followup:'',present_members_count:7,guests_count:2};expect(reportSchema.safeParse(report).success).toBe(true);expect(reportSchema.safeParse({...report,present_members_count:-7}).success).toBe(false);});
 it('les effectifs du compte rendu comptent uniquement les présents de la rencontre',()=>{const rows=[{meeting_id:'cible',attendee_type:'member',status:'present'},{meeting_id:'cible',attendee_type:'member',status:'present'},{meeting_id:'cible',attendee_type:'member',status:'absent'},{meeting_id:'cible',attendee_type:'guest',status:'present'},{meeting_id:'autre',attendee_type:'guest',status:'present'}];expect(countPresentAttendees(rows,'cible')).toEqual({presentMembers:2,presentGuests:1});});
});
