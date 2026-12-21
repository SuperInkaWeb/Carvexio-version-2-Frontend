"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError } from "../../../lib/api";
import { ROLE_HELP, ROLE_LABELS, TEAM_ROLES, TeamApi, TeamMember, TeamRole } from "../../../lib/teamService";

const STATUS_LABELS: Record<TeamMember["status"], string> = {
  ACTIVE: "Activo",
  INVITED: "Invitado",
  DISABLED: "Desactivado",
};

export function teamErrorMessage(err: unknown, fallback: string) {
  if (err instanceof ApiError && err.status === 403) {
    return "Solo el administrador de la empresa puede gestionar el equipo.";
  }
  return err instanceof Error && err.message ? err.message : fallback;
}

// La API se recibe por parámetro para poder probar la pantalla con datos de ejemplo.
export default function TeamMembers({ api }: { api: TeamApi }) {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await api.listMembers();
      setMembers(Array.isArray(data) ? data : []);
      setError(null);
    } catch (err) {
      setError(teamErrorMessage(err, "No se pudo cargar el equipo."));
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    load();
  }, [load]);

  const run = async (userId: number, action: () => Promise<void>, fallback: string) => {
    setBusyId(userId);
    setError(null);
    try {
      await action();
      await load();
    } catch (err) {
      setError(teamErrorMessage(err, fallback));
    } finally {
      setBusyId(null);
    }
  };

  const changeRole = (member: TeamMember, role: TeamRole) =>
    run(member.userId, () => api.changeRole(member.userId, role), "No se pudo cambiar el rol.");

  const remove = (member: TeamMember) => {
    if (!confirm(`¿Quitar a ${member.name || member.email} del equipo?`)) return;
    run(member.userId, () => api.removeMember(member.userId), "No se pudo quitar al miembro.");
  };

  return (
    <section className="space-y-4">
      {error && (
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Persona</th>
              <th className="px-4 py-3">Rol</th>
              <th className="px-4 py-3">Estado</th>
              <th className="px-4 py-3 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && (
              <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-400">Cargando equipo...</td></tr>
            )}
            {!loading && members.length === 0 && (
              <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-400">Aún no hay miembros para mostrar.</td></tr>
            )}
            {members.map(member => (
              <tr key={member.userId}>
                <td className="px-4 py-3">
                  <div className="font-semibold text-slate-900">
                    {member.name || "Sin nombre"}
                    {member.owner && (
                      <span className="ml-2 rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold uppercase text-orange-700">Dueño</span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500">{member.email}</div>
                </td>
                <td className="px-4 py-3">
                  <select
                    aria-label={`Rol de ${member.name || member.email}`}
                    value={member.role}
                    disabled={member.owner || busyId === member.userId}
                    onChange={e => changeRole(member, e.target.value as TeamRole)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 disabled:opacity-60"
                  >
                    {TEAM_ROLES.map(role => (
                      <option key={role} value={role}>{ROLE_LABELS[role]}</option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-3 text-slate-600">{STATUS_LABELS[member.status] ?? member.status}</td>
                <td className="px-4 py-3 text-right">
                  {!member.owner && (
                    <button
                      type="button"
                      onClick={() => remove(member)}
                      disabled={busyId === member.userId}
                      className="text-sm font-semibold text-rose-600 hover:text-rose-800 disabled:opacity-50"
                    >
                      Quitar
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <dl className="grid gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-xs sm:grid-cols-2">
        {TEAM_ROLES.map(role => (
          <div key={role}>
            <dt className="inline font-bold text-slate-700">{ROLE_LABELS[role]}: </dt>
            <dd className="inline text-slate-500">{ROLE_HELP[role]}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
