# NexProcess IA — site vitrine

Site statique HTML / CSS / JavaScript publié avec Cloudflare Pages.

## Publication

Le dépôt GitHub est relié au projet Cloudflare Pages. Les modifications poussées sur la branche `main` déclenchent normalement un nouveau déploiement. Un commit GitHub ne prouve toutefois pas, à lui seul, que le déploiement de production est terminé : vérifier le statut dans Cloudflare Pages.

Domaine de production : https://nexprocessia.fr/

## Pages

- `index.html` : accueil
- `nos-agents-ia.html` : présentation des six profils d'agents
- `automatisation.html` : automatisation des processus
- `nos-offres.html` : offres et accompagnement
- `a-propos.html` : approche et principes
- `contact.html` : formulaire de contact
- `mentions-legales.html` : mentions légales
- `politique-confidentialite.html` : données personnelles
- `cookies.html` : cookies et traceurs
- `404.html` : page introuvable

## Architecture technique

- `css/style.css` : styles et mise en page responsive
- `js/script.js` : menu mobile, validation et envoi du formulaire
- `functions/api/contact.js` : endpoint POST sécurisé du formulaire
- `_headers` : en-têtes HTTP de sécurité
- `robots.txt` et `sitemap.xml` : directives et plan de site pour les moteurs de recherche
- `assets/` : identité visuelle et portraits illustratifs des agents

## Formulaire de contact

Le formulaire utilise Cloudflare Turnstile côté navigateur et une vérification serveur via Siteverify avant de transmettre les demandes à Make.

Variables d'environnement à configurer dans Cloudflare Pages (ne jamais enregistrer leurs valeurs dans le dépôt) :

- `TURNSTILE_SECRET` : clé secrète du widget Turnstile
- `TURNSTILE_ALLOWED_HOSTNAMES` : liste des noms d'hôte autorisés, séparés par des virgules
- `MAKE_WEBHOOK_URL` : URL du webhook Make

La clé publique Turnstile (`sitekey`) est intégrée au formulaire ; elle n'est pas un secret.

## Contrôles à effectuer avant une publication importante

- Vérifier le succès du dernier déploiement Cloudflare Pages.
- Tester le formulaire depuis le site publié : validation Turnstile, envoi et réception dans Make.
- Vérifier les en-têtes de sécurité et tester la politique CSP avant de passer de Report-Only à l'application effective.
- Contrôler les redirections entre le domaine avec et sans `www`, ainsi que les URL canoniques.
- Vérifier l'affichage mobile, l'accessibilité et les performances.
- N'ajouter des témoignages ou cas clients que s'ils sont réels et autorisés.

## Identité visuelle

Le symbole NexProcess IA est disponible dans `assets/nexprocessia-mark.png` et le logotype dans `assets/nexprocessia-wordmark.svg`.
