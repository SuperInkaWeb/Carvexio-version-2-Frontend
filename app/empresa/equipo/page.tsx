"use client";

import { teamApi } from "../../../lib/teamService";
import TeamMembers from "../components/TeamMembers";

export default function EmpresaEquipoPage() {
  return (
    <>
      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Equipo</h1>
        <p className="mt-0.5 text-sm text-slate-500">Miembros de tu empresa y lo que puede hacer cada uno</p>
      </header>
      <TeamMembers api={teamApi} />
    </>
  );
}
