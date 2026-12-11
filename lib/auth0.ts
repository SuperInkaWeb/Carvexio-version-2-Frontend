import { Auth0Client } from "@auth0/nextjs-auth0/server";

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
});
