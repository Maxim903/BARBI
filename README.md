# MySQE Prep

Plateforme web personnelle de préparation au **SQE1 (Solicitors Qualifying Examination)** d'Angleterre et du Pays de Galles, inspirée de la méthodologie BARBRI : questions *Single Best Answer* (SBA), examens blancs chronométrés, carnet d'erreurs à répétition espacée et *Personal Study Plan*.

> Outil d'étude personnel. Non affilié à la SRA, à Kaplan ni à BARBRI. Les QCM fournis sont des contenus pédagogiques originaux et ne remplacent pas les supports officiels.

## Fonctionnalités

| Écran | Rôle |
| --- | --- |
| `/` Tableau de bord | Taux de réussite vs objectif et seuil indicatif (57 %), progression par matière FLK1/FLK2, points faibles, série quotidienne, temps moyen par question, carte de régularité, compte à rebours |
| `/practice` | Configurateur : mode (Étude / Examen Blanc / Révision des erreurs), matières, filtre (jamais vues, ratées, difficiles, favoris), nombre de questions |
| `/exam/[sessionId]` | Salle d'examen sans distraction : chrono (1 min 42 s par question, comme les 90 questions en 153 min du SQE1), *flag for review*, grille de navigation, surligneur, élimination d'options, raccourcis clavier (A–E, Entrée, F, ← →), rapport détaillé à la fin |
| `/history` | Historique des sessions, reprise des sessions en cours, courbe des examens blancs |
| `/bank` | Explorateur de la banque, ajout manuel par formulaire, import JSON en masse (fichier, glisser-déposer ou copier-coller), modèle téléchargeable et prompt LLM prêt à l'emploi |
| `/plan` | Date d'examen, score cible, objectif quotidien, export/import de sauvegarde JSON, réinitialisation |

### Modes d'entraînement

- **Mode Étude** : correction immédiate, explication de *chaque* option (pourquoi la bonne réponse est juste et pourquoi les quatre autres sont fausses), références aux *statutes* et à la *case law*.
- **Examen Blanc** : chronomètre, questions marquées, navigation libre, remise automatique à la fin du temps, score par matière.
- **Révision des erreurs** : questions dont la dernière réponse était fausse (système de Leitner à 6 boîtes : 0 j, 1 j, 3 j, 7 j, 14 j, 30 j) et questions marquées « difficiles ».

## Stack

- Next.js 15 (App Router), React 19, TypeScript strict (`noUncheckedIndexedAccess`)
- Tailwind CSS v4, icônes Lucide
- **Données** : banque de QCM statique en JSON (`/data/questions`) validée au chargement, plus les questions de l'utilisateur
- **Persistance** : `localStorage` (progression, historique, favoris, questions importées) avec export/import JSON. Aucune base de données ni variable d'environnement n'est nécessaire. Option : enregistrement des questions dans le dépôt GitHub via `/api/questions/save`.

## Démarrage

```bash
npm install
npm run dev          # http://localhost:3000
```

```bash
npm run build        # build de production
npm run lint         # ESLint
npm run typecheck    # tsc --noEmit
npm run validate:questions   # valide /data/questions (ou un fichier : -- chemin.json)
```

## Déploiement sur Vercel

1. Poussez le dépôt sur GitHub.
2. Sur Vercel, cliquez sur *Add New → Project* et importez le dépôt. Le framework Next.js est détecté automatiquement.
3. Déployez. Aucune variable d'environnement n'est requise.

## Banque de questions

La banque intégrée contient **44 QCM** couvrant les 13 matières du référentiel SRA (Contract, Tort, Business Law, Land Law, Criminal Law, Solicitors Accounts, Trusts, Wills, Dispute Resolution, Ethics, Legal System, Public Law, Property Practice). Les bonnes réponses sont réparties uniformément entre A et E.

### Ajouter des questions

- **Dans l'application** : `/bank` → *Ajouter une question* ou *Importer (JSON)*. Les questions importées sont stockées dans le navigateur ; exportez-les depuis l'explorateur.
- **Dans le dépôt depuis l'application** : bouton « Enregistrer dans data/questions » (voir ci-dessous).
- **Dans le code** : déposez un fichier dans `data/questions/`, importez-le dans `src/lib/seed-questions.ts`, puis lancez `npm run validate:questions`.

### Enregistrement dans le dépôt (`data/questions/imported/`)

Après l'analyse d'un import JSON (ou depuis l'explorateur, pour les questions déjà stockées dans le navigateur), le bouton **« Enregistrer dans data/questions »** rend les questions permanentes : elles intègrent la banque intégrée et sont disponibles sur tous vos appareils. Elles sont écrites dans `data/questions/imported/<matière>.json` : un `id` existant est mis à jour, et les `id` de la banque d'origine sont réservés.

**En production (Vercel)** : l'application crée un commit sur GitHub, et Vercel redéploie automatiquement en 1 à 2 minutes. Pour l'activer :

1. Créez un *fine-grained personal access token* sur GitHub (Settings → Developer settings → Personal access tokens → Fine-grained tokens), limité au dépôt `Maxim903/BARBI`, avec la permission **Contents : Read and write**.
2. Dans Vercel → Project → Settings → Environment Variables, ajoutez :

   | Variable | Valeur |
   | --- | --- |
   | `GITHUB_TOKEN` | le token |
   | `GITHUB_REPO` | `Maxim903/BARBI` |
   | `GITHUB_BRANCH` | `main` |
   | `ADMIN_SECRET` | un mot de passe de votre choix, demandé dans l'application avant chaque commit |

3. Redéployez. Sans `ADMIN_SECRET`, l'enregistrement reste désactivé, pour que personne d'autre ne puisse écrire dans votre dépôt.

**En local** (`npm run dev`, sans token) : les fichiers sont écrits directement sur le disque, puis il reste à faire `git add`, `commit` et `push`.

### Format (`public/schema/question.schema.json`)

```json
{
  "questions": [
    {
      "id": "contract-llm-001",
      "subject": "contract",
      "topic": "Acceptance – silence",
      "difficulty": "medium",
      "scenario": "A seller writes to a buyer…",
      "question": "Which of the following best describes…?",
      "options": [
        { "key": "A", "text": "…", "explanation": "Incorrect. …" },
        { "key": "B", "text": "…", "explanation": "Correct. …" },
        { "key": "C", "text": "…", "explanation": "…" },
        { "key": "D", "text": "…", "explanation": "…" },
        { "key": "E", "text": "…", "explanation": "…" }
      ],
      "correct": "B",
      "explanation": "Teaching point…",
      "references": ["Felthouse v Bindley (1862) 11 CB NS 869"]
    }
  ]
}
```

Valeurs de `subject` acceptées : `business-law`, `dispute-resolution`, `contract`, `tort`, `legal-system`, `constitutional-admin`, `ethics` (FLK1) ; `property-practice`, `wills-estates`, `solicitors-accounts`, `land-law`, `trusts`, `criminal-law` (FLK2).

L'onglet *Importer (JSON)* fournit un prompt prêt à copier pour générer des lots de questions avec un LLM. Les blocs ```` ```json ```` éventuels sont retirés automatiquement à l'import.

## Architecture

```
data/questions/          Banque intégrée (JSON par matière)
public/schema/           JSON Schema d'import
scripts/                 validate-questions.mjs
src/
  app/                   Routes (/, /practice, /exam/[sessionId], /history, /bank, /plan)
  components/            Dashboard, configurateur, historique, plan
    exam/                ExamRoom, OptionList, HighlightableText, SessionResults
    bank/                Explorateur, formulaire, import
  lib/
    progress-context.tsx État global + sauvegarde automatique localStorage
    validation.ts        Validation des questions (seed + import)
    srs.ts               Répétition espacée (Leitner)
    session-builder.ts   Sélection des questions (priorité : jamais vues → ratées → à revoir)
    stats.ts             KPIs, série quotidienne, rapports de session
    subjects.ts          Référentiel FLK1 / FLK2
  types/                 Question, Subject, FLKCategory, ExamSession, UserProgress…
```

### Passer à Supabase / PostgreSQL

Toute la persistance passe par `ProgressProvider` (`src/lib/progress-context.tsx`), qui charge et sauvegarde un objet `UserProgress` unique. Pour synchroniser entre appareils, remplacez les appels `localStorage` par un adaptateur distant (par ex. une table `user_progress(user_id, data jsonb)` dans Supabase). Le reste de l'application n'a pas à changer. Voir `.env.example`.
