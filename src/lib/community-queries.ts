import { queryOptions } from '@tanstack/react-query';
import { publicFoundation, memberFoundation, phaseTwoMemberData, phaseThreeMemberData } from './community.functions';
export const publicQuery = queryOptions({ queryKey:['community','public'], queryFn: () => publicFoundation(), staleTime:30_000 });
export const memberQuery = queryOptions({ queryKey:['community','member'], queryFn: () => memberFoundation(), staleTime:10_000 });
export const phaseTwoQuery = queryOptions({ queryKey:['community','phase-two'], queryFn: () => phaseTwoMemberData(), staleTime:10_000 });
export const phaseThreeQuery = queryOptions({ queryKey:['community','phase-three'], queryFn: () => phaseThreeMemberData(), staleTime:10_000 });
