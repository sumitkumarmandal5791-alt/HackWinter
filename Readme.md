# Secret Santa, Sorted — HackWinter 2026

Privacy-preserving Secret Santa gift exchange platform built with React (JavaScript), AWS Amplify, Amazon Cognito, Amazon API Gateway, AWS Lambda (Node.js), and Amazon DynamoDB.

---

## Architecture

```mermaid
flowchart LR
  User["Browser (React + Amplify Auth)"] -->|1. Cognito Auth| Cognito["Amazon Cognito User Pool"]
  User -->|2. Bearer JWT| APIGW["Amazon API Gateway (HTTP API + JWT Authorizer)"]

  APIGW -->|"/me, /events, /invites, /my-wishlist, /restrictions"| Core["CoreApiFunction (No Assignments IAM)"]
  APIGW -->|"/events/{id}/draw"| Draw["DrawFunction"]
  APIGW -->|"/events/{id}/my-match"| Match["MyMatchFunction"]
  APIGW -->|"/events/{id}/leave, /participants/{uid}"| Dropout["DropoutFunction"]

  Core --> Users[("Users")]
  Core --> Events[("Events")]
  Core --> Participants[("Participants")]
  Core --> Restrictions[("Restrictions")]

  Draw --> Events
  Draw --> Participants
  Draw --> Restrictions
  Draw --> Assignments[("Assignments (Isolated)")]

  Dropout --> Events
  Dropout --> Participants
  Dropout --> Restrictions
  Dropout --> Assignments

  Match --> Events
  Match --> Participants
  Match --> Assignments
```

---

## Security & Privacy Highlights

1. **Zero-Trust Identity**: Verified `sub` extracted exclusively from Cognito JWT claims — never from query params or request body.
2. **IAM-Enforced Table Isolation**: `CoreApiFunction` has zero IAM permissions and no `ASSIGNMENTS_TABLE` env var. Even organizers cannot read assignments.
3. **Private Wishlists**: Participant lists return `hasWishlist` booleans only; wishlist items are visible only to the owner and their assigned Secret Santa after the draw.
4. **Atomic Rematching**: Draw generation and late-dropout repairs run inside DynamoDB `TransactWriteCommand` with `ConditionExpression` optimistic locking (`#status`, `drawVersion`).

---

## Project Structure

- `client/` — React (JavaScript) + Vite + CSS Modules + Lucide icons + Amplify Auth
- `server/` — Node.js Lambda handlers, local Express `devServer.js`, Hamiltonian/backtracking matching & dropout algorithms, Zod validation, DynamoDB repositories, and tests
- `infra/template.yaml` — AWS SAM template (Cognito, 5 DynamoDB tables, API Gateway, 4 IAM-isolated Lambdas)
- `amplify.yml` — AWS Amplify Hosting build spec

---

## Quick Start

### 1. Run Tests
```powershell
cd server
npm install
npm test

cd ..\client
npm install
npm test
npm run build
```

### 2. Local Frontend Preview (Without AWS)
Set `VITE_DEV_PREVIEW=true` in `client/.env`, run `npm run dev` inside `client/`, and choose **Preview with 3-Person Sample Event** on `/auth`. (Vite strips preview code out of production `vite build` bundles.)

### 3. Local Backend + Real AWS Cognito & DynamoDB
1. Fill root `.env` (see `server/.env.example`) with your `AWS_REGION`, IAM keys, `COGNITO_USER_POOL_ID`, and `COGNITO_CLIENT_ID` (leave `DYNAMODB_ENDPOINT=` blank).
2. Create the 5 DynamoDB tables + GSIs once:
   ```powershell
   cd server
   npm run setup-tables
   npm run dev
   ```
3. Fill `client/.env` (see `client/.env.example`, with `VITE_DEV_PREVIEW=false` and `VITE_API_URL=http://localhost:4000`) and run `npm run dev` inside `client/`.

### 4. Full AWS Serverless Deployment
See [SETUP_AND_ARCHITECTURE.md](file:///d:/New%20folder/HackWinter/SETUP_AND_ARCHITECTURE.md) for AWS SAM (`infra/template.yaml`) and AWS Amplify Hosting deployment steps.
