export type AdminRole = 'super_admin' | 'admin' | 'editor' | 'sales';
export type Permission = 'dashboard.view'|'content.manage'|'offers.manage'|'leads.manage'|'media.manage'|'articles.manage'|'testimonials.manage'|'users.manage'|'settings.manage'|'audit.view';
export const ROLE_LABELS: Record<AdminRole,string> = {super_admin:'Super administrateur',admin:'Administrateur',editor:'Éditeur',sales:'Commercial'};
const ROLE_PERMISSIONS: Record<AdminRole,Permission[]> = {
  super_admin:['dashboard.view','content.manage','offers.manage','leads.manage','media.manage','articles.manage','testimonials.manage','users.manage','settings.manage','audit.view'],
  admin:['dashboard.view','content.manage','offers.manage','leads.manage','media.manage','articles.manage','testimonials.manage','settings.manage','audit.view'],
  editor:['dashboard.view','content.manage','media.manage','articles.manage','testimonials.manage'],
  sales:['dashboard.view','leads.manage']
};
export function can(role: AdminRole|null|undefined, permission: Permission){return !!role && ROLE_PERMISSIONS[role]?.includes(permission)===true;}
export function isAdminRole(value: unknown): value is AdminRole {return ['super_admin','admin','editor','sales'].includes(String(value));}
