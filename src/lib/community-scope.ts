export type Assignment={user_id:string;role:string;country_id:string|null;region_id:string|null;foyer_id:string|null};
export type FoyerScope={id:string;country_id:string;region_id:string};
// Presentation helper only: authoritative permissions are enforced by PostgreSQL.
export function managesFoyer(assignments:Assignment[],userId:string,foyer:FoyerScope){return assignments.some(a=>a.user_id===userId&&(a.role==='international'||(a.role==='national'&&a.country_id===foyer.country_id)||(a.role==='regional'&&a.region_id===foyer.region_id)||(a.role==='local'&&a.foyer_id===foyer.id)));}
export function reviewsCreation(assignments:Assignment[],userId:string,creation:{country_id:string;region_id:string}){return assignments.some(a=>a.user_id===userId&&(a.role==='international'||(a.role==='national'&&a.country_id===creation.country_id)||(a.role==='regional'&&a.region_id===creation.region_id)));}
