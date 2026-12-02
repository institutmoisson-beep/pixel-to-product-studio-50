import { queryOptions } from '@tanstack/react-query';
import { publicFoundation, memberFoundation } from './community.functions';
export const publicQuery = queryOptions({ queryKey:['community','public'], queryFn: () => publicFoundation(), staleTime:30_000 });
export const memberQuery = queryOptions({ queryKey:['community','member'], queryFn: () => memberFoundation(), staleTime:10_000 });
