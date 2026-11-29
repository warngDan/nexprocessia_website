
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });

export async function onRequestPost({ request, env }) {
  const url = new URL(request.url);

  // Diagnostic réservé au domaine de production.
  if (url.hostname !== "nexprocessia.fr") {
    return json({ success: false, error: "Domaine non autorisé" }, 403);
  }

  // Protection supplémentaire : clé secrète de diagnostic.
  const diagnosticKey = request.headers.get("X-Diagnostic-Key");

  if (
    !env.TURNSTILE_DIAGNOSTIC_KEY ||
    !diagnosticKey ||
    diagnosticKey !== env.TURNSTILE_DIAGNOSTIC_KEY
  ) {
    return json({ success: false, error: "Accès refusé" }, 403);
  }

  // Vérification de l'origine de la requête.
  const origin = request.headers.get("Origin");

  if (origin && origin !== "https://nexprocessia.fr") {
    return json({ success: false, error: "Origine non autorisée" }, 403);
  }

  let data;

  try {
    data = await request.json();
  } catch {
    return json({ success: false, error: "JSON invalide" }, 400);
  }

  const token = data?.turnstile_token;

  if (typeof token !== "string" || token.length === 0 || token.length > 2048) {
    return json({ success: false, error: "Jeton absent ou invalide" }, 400);
  }

  if (!env.TURNSTILE_SECRET || !env.TURNSTILE_ALLOWED_HOSTNAMES) {
    return json({ success: false, error: "Configuration Turnstile manquante" }, 503);
  }

  const allowedHostnames = env.TURNSTILE_ALLOWED_HOSTNAMES
    .split(",")
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean);

  if (!allowedHostnames.includes(url.hostname)) {
    return json({ success: false, error: "Hostname non autorisé" }, 403);
  }

  const body = new URLSearchParams();
  body.set("secret", env.TURNSTILE_SECRET);
  body.set("response", token);

  let verification;

  try {
    const response = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: body.toString(),
        signal: AbortSignal.timeout(10000),
      }
    );

    if (!response.ok) {
      return json({ success: false, error: "Erreur de communication avec Siteverify" }, 502);
    }

    verification = await response.json();
  } catch {
    return json({ success: false, error: "Siteverify inaccessible ou délai dépassé" }, 502);
  }

  const hostname = String(verification.hostname || "").toLowerCase();

  const valid =
    verification.success === true &&
    verification.action === "contact" &&
    hostname === url.hostname &&
    allowedHostnames.includes(hostname);

  return json({
    success: valid,
    siteverify_success: verification.success === true,
    action: verification.action || null,
    hostname: hostname || null,
    error_codes: verification["error-codes"] || [],
    message: valid
      ? "Vérification serveur réussie. Aucun appel à Make effectué."
      : "La vérification serveur a échoué.",
  }, valid ? 200 : 403);
}
