import { Auth0Client } from "@auth0/nextjs-auth0/server";

// Claim namespaced donde Auth0 expone los roles del usuario.
const ROLES_CLAIM = "https://api.carvexio.com/roles";

/**
 * Lee un claim del payload de un JWT sin verificar la firma.
 *
 * El access token proviene del intercambio server-to-server con Auth0 (TLS) y
 * el backend valida su firma y autoriza de forma independiente; aqui solo se
 * extrae el rol para el ruteo del lado del cliente (no es un control de
 * seguridad, la autorizacion real la hace el backend).
 */
function readJwtClaim(token: string | undefined, claim: string): unknown {
  if (!token) return undefined;
  const payloadSegment = token.split(".")[1];
  if (!payloadSegment) return undefined;
  try {
    const payload = JSON.parse(
      Buffer.from(payloadSegment, "base64url").toString("utf8")
    );
    return payload[claim];
  } catch {
    return undefined;
  }
}

// Cliente Auth0 v4. Toma del entorno: AUTH0_DOMAIN, AUTH0_CLIENT_ID,
// AUTH0_CLIENT_SECRET, AUTH0_SECRET, APP_BASE_URL.
//
// IMPORTANTE: el SDK v4 NO lee AUTH0_AUDIENCE del entorno (a diferencia de v3).
// El audience del API debe pasarse explicitamente en authorizationParameters;
// sin el, el access token no sirve para el backend y este responde 401.
// El scope cae por defecto a "openid profile email offline_access".
export const auth0 = new Auth0Client({
  authorizationParameters: {
    audience: process.env.AUTH0_AUDIENCE,
  },
  // El Action de Auth0 inyecta el claim de roles en el access token pero este
  // no llega al idToken que consume el frontend (session.user). Se copia el
  // rol desde el access token hacia session.user para que el ruteo por rol
  // (onboarding vs dashboards) disponga del dato.
  async beforeSessionSaved(session) {
    const roles = readJwtClaim(session.tokenSet?.accessToken, ROLES_CLAIM);
    if (Array.isArray(roles) && roles.length > 0) {
      session.user = { ...session.user, [ROLES_CLAIM]: roles };
    }
    return session;
  },
});
