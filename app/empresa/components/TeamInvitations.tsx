"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { Invitation, ROLE_LABELS, TEAM_ROLES, TeamApi, TeamRole } from "../../../lib/teamService";
import { teamErrorMessage } from "./TeamMembers";

const STATUS = {
  PENDING: { label: "Pendiente", style: "bg-amber-100 text-amber-800" },
  ACCEPTED: { label: "Aceptada", style: "bg-emerald-100 text-emerald-800" },
  REVOKED: { label: "Anulada", style: "bg-slate-100 text-slate-600" },
  EXPIRED: { label: "Vencida", style: "bg-rose-100 text-rose-800" },
} as const;

// El backend puede seguir devolviendo PENDING aunque la fecha ya haya pasado.
function shownStatus(invitation: Invitation): Invitation["status"] {
  if (invitation.status === "PENDING" && new Date(invitation.expiresAt).getTime() < Date.now()) {
    return "EXPIRED";
  }
  return invitation.status;
}

export default function TeamInvitations({ api }: { api: TeamApi }) {
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<TeamRole>("VENDEDOR");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await api.listInvitations();
      setInvitations(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(teamErrorMessage(err, "No se pudieron cargar las invitaciones."));
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    load();
  }, [load]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSending(true);
    setError(null);
    setNotice(null);
    try {
      await api.invite(email.trim(), role);
      setNotice(`Invitación registrada para ${email.trim()}.`);
      setEmail("");
      await load();
    } catch (err) {
      setError(teamErrorMessage(err, "No se pudo crear la invitación."));
    } finally {
      setSending(false);
    }
  };

  const revoke = async (invitation: Invitation) => {
    if (!confirm(`¿Anular la invitación de ${invitation.email}?`)) return;
    setError(null);
    setNotice(null);
    try {
      await api.revokeInvitation(invitation.id);
      await load();
    } catch (err) {
      setError(teamErrorMessage(err, "No se pudo anular la invitación."));
    }
  };

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-bold text-slate-900">Invitaciones</h2>

      <form onSubmit={submit} className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-end">
        <label className="flex-1 text-xs font-semibold text-slate-600">
          Correo
          <input
            type="email"
            required
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="persona@correo.com"
            className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-slate-900"
          />
        </label>
        <label className="text-xs font-semibold text-slate-600">
          Rol
          <select
            value={role}
            onChange={e => setRole(e.target.value as TeamRole)}
            className="mt-1 block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-normal text-slate-900"
          >
            {TEAM_ROLES.map(option => (
              <option key={option} value={option}>{ROLE_LABELS[option]}</option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          disabled={sending}
          className="rounded-xl bg-orange-500 px-5 py-2 text-sm font-bold text-white hover:bg-orange-600 disabled:opacity-60"
        >
          {sending ? "Invitando..." : "Invitar"}
        </button>
      </form>

      {error && (
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
      )}
      {notice && (
        <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div>
      )}

      <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
        {loading && <li className="px-4 py-6 text-center text-sm text-slate-400">Cargando invitaciones...</li>}
        {!loading && invitations.length === 0 && (
          <li className="px-4 py-6 text-center text-sm text-slate-400">No hay invitaciones.</li>
        )}
        {invitations.map(invitation => {
          const status = shownStatus(invitation);
          return (
            <li key={invitation.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
              <div>
                <div className="font-semibold text-slate-900">{invitation.email}</div>
                <div className="text-xs text-slate-500">
                  {ROLE_LABELS[invitation.role]} · vence el {new Date(invitation.expiresAt).toLocaleDateString("es-PE")}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${STATUS[status].style}`}>{STATUS[status].label}</span>
                {invitation.status === "PENDING" && (
                  <button type="button" onClick={() => revoke(invitation)} className="text-sm font-semibold text-rose-600 hover:text-rose-800">
                    Anular
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
