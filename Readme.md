# Secret Santa, Sorted — HackWinter 2026

> **Privacy-preserving, cross-city Secret Santa gift exchange platform built on React, AWS Amplify, Amazon Cognito, Amazon API Gateway, AWS Lambda, and Amazon DynamoDB.**

**Live Production App:** https://hackwinters.amplify.app  
**Production API (AWS `ap-southeast-2`):** https://juckmwpq6g.execute-api.ap-southeast-2.amazonaws.com/prod  

---

## 1. Problem & Solution Overview

Organizing a Secret Santa exchange across friends, families, college groups, or remote colleagues living in different cities usually breaks down in one of three ways:
1. **Broken secrecy** — Organizers using manual spreadsheets or chat groups end up seeing everyone's pairing.
2. **Constraint headaches** — Couples, roommates, or last year's matches shouldn't draw each other, and manual re-draws leak pairings when someone drops out late.
3. **Budget mismatches & scattered wishlists** — Participants exceed agreed gift caps or forget shipping cities.

**Secret Santa, Sorted** solves all three using IAM-enforced serverless isolation, graph-theory matching and minimal-repair algorithms, strict budget enforcement, and real-time UI feedback.

---

## 2. Key Features

- **Privacy-by-Architecture:** Even the event organizer has zero technical path to view assignment pairs—the API Lambda managing events (`CoreApiFunction`) has **no IAM permissions** and **no environment reference** to the `Assignments` table.
- **Exclusion Rules & Feasibility Check:** Organizers define one-way or mutual (`A ↔ B`) exclusions. A polynomial-time bipartite feasibility check proves whether a valid draw exists before running and surfaces exact blocking reasons if rules make matching impossible.
- **Resilient Draw & Late-Dropout Rematching:** Generates cryptographically randomized single-cycle assignments (`HAMILTONIAN_CYCLE`), falls back to MRV backtracking or `CYCLE_COVER`, and repairs mid-exchange dropouts with minimal disruption (`DIRECT_SPLICE` / `LOCAL_REPAIR`) so unaffected gifts don't have to be canceled.
- **Budget-Enforced Private Wishlists:** Both manual gift entries (including inline edits) and pasted Amazon product links enforce per-item and cumulative wishlist totals against the event's gift budget (`HTTP 400 BUDGET_EXCEEDED` on the server and immediate validation on the client).
- **Interactive Gift Reveal Experience:** Recipient name, shipping city (for cross-city delivery planning), and private wishlist remain unmounted in the DOM until the participant clicks **Tap to Reveal** or opens the gift envelope.
- **Real-Time Sync, Notifications & Dynamic Progress Bar:** Automatic background sync (`5s` on event pages, `8s` on dashboard/events, plus tab-focus refresh) updates participant joins/removals, draw readiness, and assignments across open sessions with popup toast notifications and a lifecycle progress bar advancing through **Invite & Wishlists (`0–45%`) → Secret Draw (`72%`) → Match Revealed (`88%`) → Completed (`100%`)**.
- **Interactive Dashboard & Festive Editorial UI:** Includes a Christmas event calendar marking exchange dates, curated Gift Ideas with Amazon links, upcoming exchange countdowns, vintage ticket-styled event cards, and a responsive pink/ivory/crimson theme built in pure JavaScript + CSS Modules.

---

## 3. System Architecture & AWS Stack

```mermaid
flowchart LR
  User["Browser (React 19 + AWS Amplify Auth)"] -->|1. Sign Up / Sign In| Cognito["Amazon Cognito User Pool"]
  User -->|2. Bearer JWT| APIGW["Amazon API Gateway HTTP API v2 (CognitoJwtAuthorizer)"]

  APIGW -->|"/me, /events, /invites, /my-wishlist, /restrictions"| Core["CoreApiFunction (No Assignments IAM)"]
  APIGW -->|"/events/{id}/draw"| Draw["DrawFunction"]
  APIGW -->|"/events/{id}/my-match"| Match["MyMatchFunction"]
  APIGW -->|"/events/{id}/leave, /participants/{uid}, DELETE /events/{id}"| Dropout["DropoutFunction"]

  Core --> Users[("Users")]
  Core --> Events[("Events")]
  Core --> Participants[("Participants")]
  Core --> Restrictions[("Restrictions")]

  Draw --> Events
  Draw --> Participants
  Draw --> Restrictions
  Draw --> Assignments[("Assignments (IAM-Isolated)")]

  Dropout --> Events
  Dropout --> Participants
  Dropout --> Restrictions
  Dropout --> Assignments

  Match --> Events
  Match --> Participants
  Match --> Assignments
```

### AWS Services Used
| AWS Service | Role in Secret Santa, Sorted |
|---|---|
| **AWS Amplify Hosting** | Hosts and deploys the Vite + React SPA (`client/` root) with `client/amplify.jsonc` (`spa_fallback: "/index.html"`). |
| **Amazon CloudFront** | Global HTTPS CDN edge delivery for the deployed Amplify frontend (`https://hackwinters.amplify.app`). |
| **Amazon Cognito** | Managed User Pool (`secret-santa-users-prod`) & Web Client (`ALLOW_USER_SRP_AUTH`, email verification, password rules). |
| **Amazon API Gateway (HTTP API v2)** | REST routing with built-in `CognitoJwtAuthorizer` validating JWT `issuer` and `audience` before Lambda invocation, plus CORS enforcement. |
| **AWS Lambda (Node.js 20)** | 4 IAM-isolated functions: `CoreApiFunction`, `DrawFunction`, `DropoutFunction`, and `MyMatchFunction`. |
| **Amazon DynamoDB** | 5 encrypted, on-demand (`PAY_PER_REQUEST`) tables (`Users`, `Events`, `Participants`, `Restrictions`, `Assignments`) with GSIs (`InviteCodeIndex`, `OrganizerEventsIndex`, `UserEventsIndex`). |
| **AWS CloudFormation & Amazon S3** | Provisioning, artifact packaging, and atomic stack updates for `secret-santa-prod` in `ap-southeast-2`. |

### AWS Open Source Stack Used
- **AWS Serverless Application Model (AWS SAM & SAM CLI)** (`infra/template.yaml`): Defines Cognito, API Gateway, DynamoDB tables, GSIs, and least-privilege Lambda IAM policies as Infrastructure as Code (`sam build` / `sam deploy`).
- **AWS Amplify JS SDK (`aws-amplify` v6)**: Client-side Cognito registration, verification, sign-in, session refresh, and ID token injection ([amplify.js](file:///d:/New%20folder/HackWinter/client/src/config/amplify.js)).
- **AWS SDK for JavaScript v3 (`@aws-sdk/client-dynamodb`, `@aws-sdk/lib-dynamodb`)**: `DynamoDBDocumentClient` operations, GSI queries, and atomic `TransactWriteCommand` updates.
- **AWS CLI**: Deployment verification, stack inspection, and API Gateway CORS auditing.

---

## 4. Algorithmic & Security Deep Dive

### A. Graph-Based Draw Algorithm ([drawAlgorithm.js](file:///d:/New%20folder/HackWinter/server/src/algorithms/drawAlgorithm.js))
1. **Input & Self-Loop Prevention:** Normalizes participant IDs (minimum 3) and removes self-edges and organizer-defined exclusions from the directed graph.
2. **Polynomial-Time Feasibility Gate (`solveBipartiteMatching`):** Runs augmenting-path bipartite matching to verify whether *any* valid global bijection exists and returns Hall-set diagnostics (`IMPOSSIBLE_CONSTRAINTS`) if blocked.
3. **3-Stage Matching Strategy:**
   - **Stage 1 (`HAMILTONIAN_CYCLE`):** Cryptographically secure Fisher-Yates shuffle (`crypto.randomInt`) searching for a single randomized cycle covering all participants.
   - **Stage 2 (MRV Backtracking):** Minimum-Remaining-Values heuristic search with neighbor degree pruning for tightly constrained exclusion graphs.
   - **Stage 3 (`CYCLE_COVER`):** Randomized cycle cover when exclusions partition participants into disjoint sub-groups.
4. **Post-Draw Invariant Verification (`validateAssignments`):** Confirms every giver has 1 unique recipient, every recipient is assigned once, zero self-assignments exist, and zero forbidden edges exist before committing atomically to DynamoDB.

### B. Controlled Late-Dropout Repair ([dropoutAlgorithm.js](file:///d:/New%20folder/HackWinter/server/src/algorithms/dropoutAlgorithm.js))
When a participant withdraws or is removed after the draw:
1. **`CANCEL_DRAW`:** If fewer than 3 active participants remain, clears assignments and reopens the event (`OPEN`).
2. **`DIRECT_SPLICE`:** Reconnects `predecessor → successor` around the dropped node with only **1** changed assignment if the new edge violates no exclusion rule.
3. **`LOCAL_REPAIR`:** Performs minimal cycle-preserving relocation or cycle merging without touching unrelated participants.
4. **`REDRAW_REQUIRED` / `FULL_REDRAW`:** Requires explicit organizer confirmation before regenerating assignments for remaining active members.

### C. Security & Privacy Controls
- **Zero-Trust Auth:** User identity (`sub`) is read exclusively from verified Cognito JWT claims (`requestContext.authorizer.jwt.claims` in AWS Lambda / RS256 JWKS verification in local Express dev mode)—never from request params or body.
- **IAM Assignment Isolation:** `CoreApiFunction` lacks `ASSIGNMENTS_TABLE` env vars and DynamoDB IAM grants; only `DrawFunction`, `DropoutFunction`, and caller-scoped `MyMatchFunction` touch `Assignments`.
- **Optimistic Locking:** Draw and dropout writes run inside `TransactWriteCommand` with DynamoDB `ConditionExpression` checks (`#status`, `drawVersion`) to prevent double draws or race conditions.
- **Wishlist Privacy:** `GET /events/:eventId/participants` strips wishlist payloads and exposes only `hasWishlist: boolean`.

---

## 5. API Endpoints Reference

| Route | Method | Lambda | Purpose |
|---|---|---|---|
| `/me` | `GET`, `PUT` | `CoreApiFunction` | Read & update authenticated user profile (name, city) |
| `/events` | `GET`, `POST` | `CoreApiFunction` | List user's organized & joined events; create new event |
| `/events/{eventId}` | `GET` | `CoreApiFunction` | Fetch event details, active/dropped roster, participation status |
| `/events/{eventId}` | `DELETE` | `DropoutFunction` | Organizer-only permanent cascade deletion |
| `/invites/{inviteCode}` | `GET` | `CoreApiFunction` | Preview event details before joining |
| `/invites/{inviteCode}/join` | `POST` | `CoreApiFunction` | Join an `OPEN` event before deadline |
| `/events/{eventId}/my-wishlist` | `GET`, `PUT` | `CoreApiFunction` | Read/save caller's private budget-validated wishlist |
| `/events/{eventId}/my-wishlist/items` | `POST`, `DELETE` | `CoreApiFunction` | Add (with `event.budget` check) or remove a wishlist item |
| `/events/{eventId}/restrictions` | `GET`, `POST`, `DELETE` | `CoreApiFunction` | Organizer exclusion rules management (locked post-draw) |
| `/events/{eventId}/draw` | `POST` | `DrawFunction` | Execute atomic Secret Santa draw (`>= 3` active participants) |
| `/events/{eventId}/my-match` | `GET` | `MyMatchFunction` | Privately fetch caller's assigned recipient + recipient wishlist |
| `/events/{eventId}/leave` | `POST` | `DropoutFunction` | Self-withdrawal with pre-draw drop or post-draw repair |
| `/events/{eventId}/participants/{userId}` | `DELETE` | `DropoutFunction` | Organizer participant removal with optional full-redraw confirm |
| `/events/{eventId}/complete` | `POST` | `CoreApiFunction` | Mark a `DRAWN` exchange `COMPLETED` |

---

## 6. Project Structure

```text
HackWinter/
├── client/                     # React 19 (JavaScript ES6+) + Vite frontend
│   ├── amplify.jsonc           # AWS Amplify Hosting build & SPA fallback config
│   ├── src/
│   │   ├── api/                # Typed fetch wrapper injecting Cognito JWT
│   │   ├── auth/               # Amplify AuthContext (login, register, reset, session)
│   │   ├── animations/         # GSAP scroll helpers & Motion variants
│   │   ├── assets/             # Local editorial artwork, product photos & doodles
│   │   ├── components/         # TicketCard, RevealCard, WishlistPanel, RestrictionManager, Calendar, GiftIdeas
│   │   ├── context/            # ToastContext popup notification system
│   │   ├── layouts/            # PublicLayout & responsive AppLayout sidebar
│   │   └── pages/              # Landing, Auth, Dashboard, Events, CreateEvent, Join, EventDashboard, Profile
│   └── tests/                  # 15 Vitest test files (34 unit & integration tests)
├── server/                     # Node.js 20 backend & local Express parity server
│   ├── src/
│   │   ├── algorithms/         # drawAlgorithm.js & dropoutAlgorithm.js
│   │   ├── handlers/           # coreApi.js, drawHandler.js, dropoutHandler.js, myMatchHandler.js
│   │   ├── repositories/       # DynamoDB DocumentClient data access & transactions
│   │   ├── validation/         # Zod strict request schemas
│   │   └── devServer.js        # Local Express wrapper mounting all 4 Lambda apps
│   └── tests/                  # 16 Node test suites (44 tests)
├── infra/
│   └── template.yaml           # AWS SAM template (Cognito, API Gateway v2, 5 DynamoDB tables, 4 Lambdas)
├── amplify.yml                 # Monorepo Amplify build spec reference
└── SETUP_AND_ARCHITECTURE.md   # Step-by-step AWS & local setup runbook
```

---

## 7. Tech Stack

- **Frontend:** React 19, JavaScript (ES6+), Vite 7, React Router 7, CSS Modules, Lucide React, GSAP, Motion (`motion/react`), AWS Amplify JS SDK v6.
- **Backend:** Node.js 20, Express 5 (`serverless-http`), Zod v4, AWS SDK v3 DynamoDB DocumentClient, `jsonwebtoken`.
- **Testing:** Node built-in test runner (`node --test`), Vitest 3, React Testing Library, JSDOM.
- **Infrastructure:** AWS SAM, CloudFormation, Cognito, API Gateway v2, Lambda, DynamoDB, Amplify Hosting, CloudFront.

---

## 8. Local Setup, Tests & Build Verification

### Run All Tests & Production Build
```powershell
# Backend tests (44 tests across 16 suites)
cd server
npm install
npm test

# Frontend tests (34 tests across 15 files) + production Vite build
cd ..\client
npm install
npm test
npm run build
```

### Run Locally Against AWS (or Local Dev Preview)
- **Quick UI Preview (without AWS):** Set `VITE_DEV_PREVIEW=true` in `client/.env`, run `npm run dev` inside `client/`, and click **Preview with 3-Person Sample Event** on `/auth` (automatically disabled in `vite build`).
- **Full Local Stack Connected to AWS Cognito & DynamoDB:**
  1. Copy `.env.example` values into root `.env` (`AWS_REGION`, IAM credentials, `COGNITO_USER_POOL_ID`, `COGNITO_CLIENT_ID`).
  2. Run `npm run setup-tables && npm run dev` inside `server/` (runs on port `4000`).
  3. Set `VITE_API_URL=http://localhost:4000` and `VITE_DEV_PREVIEW=false` in `client/.env`, then run `npm run dev` inside `client/`.

For full AWS SAM & Amplify deployment steps, see [SETUP_AND_ARCHITECTURE.md](file:///d:/New%20folder/HackWinter/SETUP_AND_ARCHITECTURE.md).
