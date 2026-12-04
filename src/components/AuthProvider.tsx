import {createContext,useContext,useEffect,useRef,useState} from 'react';
import type {User} from 'firebase/auth';
import {onAuthStateChanged} from 'firebase/auth';
import {auth} from '../lib/firebase';
import {resolveAdminRole} from '../lib/adminBootstrap';
import {type AdminRole,can,type Permission} from '../lib/permissions';
type Ctx={user:User|null;loading:boolean;role:AdminRole|null;can:(permission:Permission)=>boolean;refreshClaims:()=>Promise<AdminRole|null>};
const AuthCtx=createContext<Ctx>({user:null,loading:true,role:null,can:()=>false,refreshClaims:async()=>null});
export function AuthProvider({children}:{children:React.ReactNode}){
 const [user,setUser]=useState<User|null>(null);const [loading,setLoading]=useState(true);const [role,setRole]=useState<AdminRole|null>(null);
 const reqId=useRef(0);
 const resolveFor=async(u:User|null)=>{
  const id=++reqId.current;
  if(!u){setRole(null);setLoading(false);return null;}
  try{
   const resolved=await resolveAdminRole(u,{allowBootstrap:false});
   if(id===reqId.current)setRole(resolved);
   return resolved;
  }catch{
   if(id===reqId.current)setRole(null);
   return null;
  }finally{
   if(id===reqId.current)setLoading(false);
  }
 };
 const refreshClaims=async()=>resolveFor(auth?.currentUser||null);
 useEffect(()=>{if(!auth){setLoading(false);return;}return onAuthStateChanged(auth,async u=>{setUser(u);setLoading(true);await resolveFor(u);});},[]);
 return <AuthCtx.Provider value={{user,loading,role,can:(p)=>can(role,p),refreshClaims}}>{children}</AuthCtx.Provider>;
}
export const useAuth=()=>useContext(AuthCtx);
