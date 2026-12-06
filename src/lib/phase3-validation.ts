import { z } from 'zod';

export const solidarityCategoryLabels = {
  food: 'Alimentaire',
  school: 'Scolaire',
  professional: 'Professionnel',
  material: 'Matériel',
  administrative: 'Administratif',
  training: 'Formation',
  mentoring: 'Accompagnement',
  orientation: 'Orientation',
} as const;

export const solidarityOfferTypeLabels = {
  skills: 'Compétences',
  volunteering: 'Bénévolat',
  training: 'Formation',
  material: 'Matériel',
  networking: 'Mise en relation',
  job_offer: 'Proposition d’emploi',
} as const;

export const solidarityStatusLabels = {
  submitted: 'Soumise',
  in_review: 'En étude',
  open: 'Ouverte à l’entraide',
  in_progress: 'En cours de suivi',
  resolved: 'Résolue',
  closed: 'Clôturée',
} as const;

export const skillCategoryLabels = {
  commerce: 'Commerce',
  agriculture: 'Agriculture',
  transport: 'Transport',
  construction: 'Bâtiment',
  industry: 'Industrie',
  it: 'Informatique',
  communication: 'Communication',
  education: 'Éducation',
  crafts: 'Artisanat',
  services: 'Services',
  entrepreneurship: 'Entrepreneuriat',
  other: 'Autres métiers',
} as const;

export const skillAvailabilityLabels = {
  available: 'Disponible',
  mentoring: 'Mentorat / conseil',
  project: 'Disponible pour projet',
  unavailable: 'Indisponible temporairement',
} as const;

export const opportunityTypeLabels = {
  job: 'Offre d’emploi',
  internship: 'Stage',
  training: 'Formation',
  business: 'Opportunité commerciale',
  partnership: 'Recherche de partenaires',
  call_for_projects: 'Appel à projets',
  volunteering: 'Mission bénévole',
} as const;

export const moderationStatusLabels = {
  pending: 'En attente de modération',
  approved: 'Publiée',
  rejected: 'Refusée',
  archived: 'Archivée',
} as const;

export const projectStatusLabels = {
  draft: 'Brouillon',
  submitted: 'Soumis',
  under_review: 'En étude',
  approved: 'Approuvé',
  in_progress: 'En cours',
  suspended: 'Suspendu',
  completed: 'Terminé',
  archived: 'Archivé',
} as const;

export const solidarityRequestSchema = z.object({
  foyer_id: z.union([z.string().uuid(), z.literal('')]).default(''),
  category: z.enum(['food', 'school', 'professional', 'material', 'administrative', 'training', 'mentoring', 'orientation']),
  title: z.string().trim().min(3, 'Indiquez un intitulé clair.').max(200),
  description: z.string().trim().min(10, 'Décrivez le besoin en quelques phrases.').max(4000),
  country: z.string().trim().max(120).default(''),
  city: z.string().trim().max(120).default(''),
  allow_public_identity: z.boolean().default(false),
  confidential_note: z.string().trim().max(3000).default(''),
});

export const solidarityOfferSchema = z.object({
  request_id: z.union([z.string().uuid(), z.literal('')]).default(''),
  foyer_id: z.union([z.string().uuid(), z.literal('')]).default(''),
  offer_type: z.enum(['skills', 'volunteering', 'training', 'material', 'networking', 'job_offer']),
  title: z.string().trim().min(3, 'Indiquez un titre pour votre proposition.').max(200),
  description: z.string().trim().min(10, 'Précisez comment vous pouvez aider.').max(3000),
  country: z.string().trim().max(120).default(''),
  city: z.string().trim().max(120).default(''),
});

export const solidarityFollowupSchema = z.object({
  note: z.string().trim().min(3, 'Ajoutez une note de suivi.').max(3000),
  status_after: z.union([z.enum(['submitted', 'in_review', 'open', 'in_progress', 'resolved', 'closed']), z.literal('')]).default(''),
  coordinator_name: z.string().trim().max(160).default(''),
});

export const memberSkillSchema = z.object({
  category: z.enum(['commerce', 'agriculture', 'transport', 'construction', 'industry', 'it', 'communication', 'education', 'crafts', 'services', 'entrepreneurship', 'other']),
  headline: z.string().trim().min(3, 'Indiquez votre métier ou compétence.').max(160),
  description: z.string().trim().max(2000).default(''),
  country: z.string().trim().min(1, 'Indiquez votre pays.').max(120),
  city: z.string().trim().min(1, 'Indiquez votre ville.').max(120),
  availability: z.enum(['available', 'mentoring', 'project', 'unavailable']).default('available'),
  foyer_id: z.union([z.string().uuid(), z.literal('')]).default(''),
});

export const opportunitySchema = z.object({
  opportunity_type: z.enum(['job', 'internship', 'training', 'business', 'partnership', 'call_for_projects', 'volunteering']),
  category: z.enum(['commerce', 'agriculture', 'transport', 'construction', 'industry', 'it', 'communication', 'education', 'crafts', 'services', 'entrepreneurship', 'other']),
  title: z.string().trim().min(3, 'Le titre de l’annonce est obligatoire.').max(200),
  organization: z.string().trim().max(160).default(''),
  description: z.string().trim().min(10, 'Décrivez l’opportunité.').max(4000),
  country: z.string().trim().min(1, 'Indiquez le pays.').max(120),
  city: z.string().trim().min(1, 'Indiquez la ville.').max(120),
  application_instructions: z.string().trim().max(1000).default(''),
  deadline: z.union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date limite invalide.'), z.literal('')]).default(''),
  foyer_id: z.union([z.string().uuid(), z.literal('')]).default(''),
});

export const opportunityReportSchema = z.object({
  reason: z.string().trim().min(5, 'Expliquez brièvement le motif du signalement.').max(1000),
});

export const projectSchema = z.object({
  foyer_id: z.string().uuid('Choisissez un foyer.'),
  name: z.string().trim().min(3, 'Le nom du projet est obligatoire.').max(200),
  leader_name: z.string().trim().max(160).default(''),
  presentation: z.string().trim().min(10, 'Présentez le projet.').max(4000),
  problem_statement: z.string().trim().max(3000).default(''),
  proposed_solution: z.string().trim().max(3000).default(''),
  objectives: z.string().trim().max(3000).default(''),
  beneficiaries: z.string().trim().max(2000).default(''),
  activities: z.string().trim().max(3000).default(''),
  required_resources: z.string().trim().max(3000).default(''),
  needed_skills: z.string().trim().max(2000).default(''),
  partners: z.string().trim().max(2000).default(''),
  timeline: z.string().trim().max(2000).default(''),
  expected_results: z.string().trim().max(3000).default(''),
  indicators: z.string().trim().max(3000).default(''),
  final_report: z.string().trim().max(6000).default(''),
  status: z.enum(['draft', 'submitted', 'under_review', 'approved', 'in_progress', 'suspended', 'completed', 'archived']).default('draft'),
});

export const projectUpdateSchema = z.object({
  title: z.string().trim().min(3, 'Le titre de la mise à jour est obligatoire.').max(200),
  content: z.string().trim().min(5, 'Ajoutez le détail de la mise à jour.').max(4000),
  indicator_progress: z.string().trim().max(1000).default(''),
});

export const projectDocumentSchema = z.object({
  title: z.string().trim().min(2, 'Le titre du document est obligatoire.').max(200),
  doc_type: z.string().trim().max(80).default('justificatif'),
  url: z.string().trim().max(500).default(''),
  notes: z.string().trim().max(1000).default(''),
});