import { z } from 'zod';
export const passwordSchema=z.string().min(8,'Le mot de passe doit contenir au moins 8 caractères.');
export const profileSchema=z.object({first_name:z.string().trim().min(1,'Le prénom est obligatoire.').max(80),last_name:z.string().trim().min(1,'Le nom est obligatoire.').max(80),phone:z.string().trim().min(5,'Le téléphone est obligatoire.').max(30),country:z.string().trim().min(1,'Le pays est obligatoire.').max(120),region:z.string().trim().min(1,'La région est obligatoire.').max(120),city:z.string().trim().min(1,'La ville est obligatoire.').max(120),locality:z.string().trim().min(1,'Le quartier est obligatoire.').max(120),profession:z.string().max(160),skills:z.string().max(1000)});
export const creationSchema=z.object({name:z.string().trim().min(3,'Le nom du foyer est obligatoire.').max(200),country_id:z.string().uuid(),region_id:z.string().uuid(),city_id:z.string().uuid(),locality_id:z.string().uuid(),description:z.string().trim().min(10,'Présentez le foyer en quelques mots.').max(3000),meeting_place:z.string().max(300),meeting_day:z.string().max(80)});
export const statusLabels:Record<string,string>={pending:'En attente',approved:'Approuvée',rejected:'Refusée',active:'Actif',suspended:'Suspendu',archived:'Archivé',new:'Nouvel inscrit',paused:'En pause',former:'Ancien membre'};
export const roleLabels:Record<string,string>={international:'Coordination internationale',national:'Coordination nationale',regional:'Coordination régionale',local:'Responsable local',member:'Membre'};
export const monthNames=['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'] as const;
export const officialProgramSteps=[
  { key: 'step_welcome', number: 1, title: 'Accueil et ancrage fraternel' },
  { key: 'step_theme', number: 2, title: 'Présentation du thème du jour' },
  { key: 'step_solidarity', number: 3, title: 'Table de solidarité et opportunités' },
  { key: 'step_commitments', number: 4, title: 'Engagements et clôture fraternelle' },
] as const;
export const meetingStatusLabels:Record<string,string>={scheduled:'Programmée',completed:'Réalisée',cancelled:'Annulée'};
export const attendanceStatusLabels:Record<string,string>={present:'Présent',absent:'Absent',excused:'Absence excusée'};
export const resourceTypeLabels:Record<string,string>={guide:'Guide',document:'Document',video:'Vidéo',exercise:'Exercice',reference:'Référence'};
export const meetingSchema=z.object({
  foyer_id:z.string().uuid('Choisissez un foyer.'),
  title:z.string().trim().min(3,'Le titre de la rencontre est obligatoire.').max(200),
  meeting_date:z.string().min(1,'La date et l’heure sont obligatoires.').refine((value)=>!Number.isNaN(Date.parse(value)),'La date de la rencontre est invalide.'),
  theme_id:z.union([z.string().uuid(),z.literal('')]).default(''),
  location:z.string().trim().max(300),
  facilitator_name:z.string().trim().max(160),
  status:z.enum(['scheduled','completed','cancelled']).default('scheduled'),
  guests_count:z.coerce.number().int().min(0,'Le nombre d’invités ne peut pas être négatif.').max(5000),
  step_welcome:z.string().trim().max(4000).default(''),
  step_theme:z.string().trim().max(4000).default(''),
  step_solidarity:z.string().trim().max(4000).default(''),
  step_commitments:z.string().trim().max(4000).default(''),
});
export const attendanceSchema=z.object({
  status:z.enum(['present','absent','excused']),
  guest_name:z.string().trim().max(160).default(''),
});
export const reportSchema=z.object({
  summary:z.string().trim().min(10,'Rédigez un compte rendu d’au moins 10 caractères.').max(6000),
  decisions:z.string().trim().max(4000),
  action_items:z.string().trim().max(4000),
  commitments_followup:z.string().trim().max(4000),
  present_members_count:z.coerce.number().int().min(0,'Le nombre de présents ne peut pas être négatif.').max(5000),
  guests_count:z.coerce.number().int().min(0,'Le nombre d’invités ne peut pas être négatif.').max(5000),
});
export const themeSchema=z.object({
  title:z.string().trim().min(3,'Le titre du thème est obligatoire.').max(200),
  presentation:z.string().trim().max(3000),
  objectives:z.string().trim().max(3000),
  discussion_questions:z.string().trim().max(3000),
  exercises:z.string().trim().max(3000),
  practical_actions:z.string().trim().max(3000),
  review_summary:z.string().trim().max(3000),
});
export const resourceSchema=z.object({
  title:z.string().trim().min(2,'Le titre du support est obligatoire.').max(200),
  resource_type:z.enum(['guide','document','video','exercise','reference']),
  url:z.string().trim().max(500),
  summary:z.string().trim().max(1000),
});
