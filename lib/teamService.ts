import { apiFetch } from "./api";

// Contratos del backend de multiempresa (E2): /api/team
export const TEAM_ROLES = ["ADMIN_EMPRESA", "VENDEDOR", "TECNICO", "CAJERO", "ALMACENERO"] as const;
export type TeamRole = (typeof TEAM_ROLES)[number];

export const ROLE_LABELS: Record<TeamRole, string> = {
  ADMIN_EMPRESA: "Administrador",
  VENDEDOR: "Vendedor",
  TECNICO: "Técnico",
  CAJERO: "Cajero",
  ALMACENERO: "Almacenero",
};

export const ROLE_HELP: Record<TeamRole, string> = {
  ADMIN_EMPRESA: "Acceso a todo, incluido el equipo y los reportes",
  VENDEDOR: "Ventas, citas y clientes",
  TECNICO: "Servicios y citas",
  CAJERO: "Ventas y pagos",
  ALMACENERO: "Inventario",
};

export type TeamMember = {
  userId: number;
  name: string | null;
  email: string;
  role: TeamRole;
  status: "ACTIVE" | "INVITED" | "DISABLED";
  owner: boolean;
};

export type Invitation = {
  id: number;
  email: string;
  role: TeamRole;
  status: "PENDING" | "ACCEPTED" | "REVOKED" | "EXPIRED";
  expiresAt: string;
};

export type TeamApi = {
  listInvitations: () => Promise<Invitation[]>;
  invite: (email: string, role: TeamRole) => Promise<void>;
  revokeInvitation: (invitationId: number) => Promise<void>;
  listMembers: () => Promise<TeamMember[]>;
  changeRole: (userId: number, role: TeamRole) => Promise<void>;
  removeMember: (userId: number) => Promise<void>;
};

// El invitado acepta con el token que le llego por correo. El backend lo deja
// como miembro ACTIVE y devuelve su registro con el rol asignado.
export function acceptInvitation(token: string): Promise<TeamMember> {
  return apiFetch<TeamMember>("/invitations/accept", {
    method: "POST",
    body: JSON.stringify({ token }),
  });
}

export const teamApi: TeamApi = {
  listInvitations: () => apiFetch<Invitation[]>("/team/invitations"),
  invite: async (email, role) => {
    await apiFetch("/team/invitations", { method: "POST", body: JSON.stringify({ email, role }) });
  },
  revokeInvitation: async (invitationId) => {
    await apiFetch(`/team/invitations/${invitationId}`, { method: "DELETE" });
  },
  listMembers: () => apiFetch<TeamMember[]>("/team/members"),
  changeRole: async (userId, role) => {
    await apiFetch(`/team/members/${userId}/role`, { method: "PUT", body: JSON.stringify({ role }) });
  },
  removeMember: async (userId) => {
    await apiFetch(`/team/members/${userId}`, { method: "DELETE" });
  },
};
