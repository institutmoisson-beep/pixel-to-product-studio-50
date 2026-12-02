import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { supabase } from '@/integrations/supabase/client';
const SessionContext = createContext<{ user:User|null; ready:boolean }>({ user:null,ready:false });
export const useSession = () => useContext(SessionContext);
export function SessionProvider({children}:{children:ReactNode}) {
 const [user,setUser]=useState<User|null>(null); const [ready,setReady]=useState(false);
 const router=useRouter(); const client=useQueryClient();
 useEffect(()=>{
  const {data}=supabase.auth.onAuthStateChange((event,session)=>{
    if(event==='INITIAL_SESSION') return;
    if(!['SIGNED_IN','SIGNED_OUT','USER_UPDATED'].includes(event)) return;
    if(event==='SIGNED_OUT'){setUser(null);client.removeQueries({queryKey:['community','member']});void router.invalidate();return;}
    void supabase.auth.getUser().then(({data})=>{setUser(data.user);setReady(true);void router.invalidate();void client.invalidateQueries({queryKey:['community']});});
  });
  void supabase.auth.getUser().then(({data})=>{setUser(data.user);setReady(true);});
  return ()=>data.subscription.unsubscribe();
 },[client,router]);
 return <SessionContext.Provider value={{user,ready}}>{children}</SessionContext.Provider>;
}
