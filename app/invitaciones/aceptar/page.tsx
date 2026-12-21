"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useUser } from "@auth0/nextjs-auth0/client";
import { ApiError } from "../../../lib/api";
import { acceptInvitation, ROLE_LABELS, TeamMember } from "../../../lib/teamService";

function errorMessage(err: unknown) {
  if (err instanceof ApiError) {
    if (err.status === 401) return "Tu sesión expiró. Inicia sesión de nuevo e inténtalo otra vez.";
    if (err.status === 404) return "Esta invitación no existe o ya no es válida.";
    if (err.status === 400 || err.status === 403 || err.status === 409 || err.status === 410) {
      return err.message;
    }
  }
  return "No se pudo aceptar la invitación. Inténtalo de nuevo en unos minutos.";
}

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Invitación a un equipo</h1>
        <div className="mt-4 space-y-4 text-sm text-slate-600">{children}</div>
      </div>
    </div>
  );
}

const primaryButton =
  "inline-flex w-full items-center justify-center rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-60";

function AcceptInvitation() {
  const token = useSearchParams().get("token")?.trim() ?? "";
  const { user, isLoading } = useUser();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [member, setMember] = useState<TeamMember | null>(null);

  if (!token) {
    return (
      <Card>
        <p>Este enlace no es válido: le falta el código de la invitación.</p>
        <p>Abre de nuevo el enlace del correo que te enviaron o pide que te inviten otra vez.</p>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <Card>
        <p>Cargando...</p>
      </Card>
    );
  }

  if (member) {
    // El rol vive en el token de la sesión: hay que iniciar sesión otra vez para que se actualice.
    return (
      <Card>
        <p className="font-medium text-emerald-700">¡Listo! Ya eres parte del equipo.</p>
        <p>
          Tu rol es <strong>{ROLE_LABELS[member.role] ?? member.role}</strong>.
        </p>
        <p>Entra de nuevo para que tus permisos se actualicen.</p>
        <a className={primaryButton} href={`/auth/login?returnTo=${encodeURIComponent("/empresa/dashboard")}`}>
          Ir a mi empresa
        </a>
      </Card>
    );
  }

  if (!user) {
    const returnTo = `/invitaciones/aceptar?token=${encodeURIComponent(token)}`;
    return (
      <Card>
        <p>Te invitaron a unirte a una empresa en Carvexio.</p>
        <p>Inicia sesión con el correo al que llegó la invitación para aceptarla.</p>
        <a className={primaryButton} href={`/auth/login?returnTo=${encodeURIComponent(returnTo)}`}>
          Iniciar sesión
        </a>
      </Card>
    );
  }

  const accept = async () => {
    setBusy(true);
    setError(null);
    try {
      setMember(await acceptInvitation(token));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <p>
        Estás conectado como <strong>{user.email}</strong>.
      </p>
      <p>Al aceptar, entrarás al equipo de la empresa con el rol que te asignaron.</p>
      {error && (
        <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-rose-700">
          {error}
        </p>
      )}
      <button type="button" className={primaryButton} onClick={accept} disabled={busy}>
        {busy ? "Aceptando..." : "Aceptar invitación"}
      </button>
    </Card>
  );
}

export default function AcceptInvitationPage() {
  return (
    <Suspense fallback={null}>
      <AcceptInvitation />
    </Suspense>
  );
}
