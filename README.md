# primz.store

Plateforme MVP de campagnes de parrainage et d'affiliation pour la Belgique, extensible à la France.

## Stack

- Next.js App Router, React, TypeScript et Tailwind CSS
- Firebase Authentication pour l'identité
- Firebase Admin pour les sessions et les custom claims
- Supabase PostgreSQL pour toutes les données applicatives
- Zod pour la validation
- Vitest pour les fonctions métier

## Installation

```bash
npm install
cp .env.example .env.local
npm run dev
```

Renseignez les variables Firebase et Supabase décrites dans `.env.example`.

## Supabase

1. Créez un projet Supabase.
2. Exécutez les migrations `supabase/migrations/001_initial.sql` à `supabase/migrations/007_questionnaire_short_flow.sql`, dans l'ordre numérique.
3. Définissez `SUPABASE_URL` et `SUPABASE_SERVICE_ROLE_KEY` uniquement dans l'environnement serveur.
4. Toutes les tables ont RLS activé; aucune policy publique n'est créée. Les réponses sont enregistrées par une fonction appelée uniquement côté serveur.
   Pour une base déjà initialisée, appliquez chaque migration qui lui manque avant de synchroniser les questions. La migration 007 ajoute la confirmation de majorité utilisée par le parcours actuel.
5. Après les migrations, exécutez `npm run seed:questionnaire` afin que les questions et options en base correspondent au code.

## Firebase

1. Créez un projet Firebase Authentication.
2. Activez les connexions par email/mot de passe.
3. Activez la vérification d'email.
4. Créez un compte de service et renseignez ses informations Firebase Admin.
5. Ne placez jamais la clé privée côté navigateur.

## Initialisation des données

```bash
npm run seed
```

Le seed importe les campagnes du catalogue et le questionnaire. Toutes les campagnes restent en brouillon dans cette initialisation jusqu'à validation éditoriale.

Pour synchroniser une seule campagne déjà publiée dans le catalogue sans modifier les autres, utilisez `npm run seed:campaign -- <slug>`, par exemple `npm run seed:campaign -- vinted`.

Pour synchroniser uniquement les questions et leurs options après une mise à jour du questionnaire, utilisez `npm run seed:questionnaire`. Cette commande ne modifie pas les campagnes.

## Premier administrateur

```bash
npm run make-admin -- adresse@exemple.com
```

L'adresse doit être vérifiée dans Firebase. Le script pose le claim `admin`, met à jour le profil Supabase et révoque les jetons existants.

## Validation

```bash
npm test
npm run lint
npm run build
```

## Déploiement Vercel

Ajoutez toutes les variables de `.env.example` aux variables Vercel. Configurez Supabase comme base distante et restez avec un seul compte administrateur au lancement.
