# Secret Santa, Sorted — Architecture & Deployment Guide

Privacy-preserving Secret Santa web application built for **Amazon HackWinter 2026** using React (JavaScript), AWS Amplify, Amazon Cognito, API Gateway, AWS Lambda (Node.js), and Amazon DynamoDB.

---

## System Architecture

```mermaid
flowchart LR
  User["Browser (React + Amplify Auth)"] -->|1. Sign Up / Sign In| Cognito["Amazon Cognito User Pool"]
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

## Security & Privacy Design

1. **Zero-Trust Identity**: API Gateway validates every JWT against Amazon Cognito before Lambda execution. Lambdas read `claims.sub` from `requestContext.authorizer.jwt.claims` and never trust request parameters or bodies for user identity.
2. **IAM-Enforced Table Isolation**: `CoreApiFunction` has **zero IAM permissions** and no environment variable for `AssignmentsTable`. Even the organizer cannot view generated matches.
3. **Private Wishlists**: `/events/:eventId/participants` returns only a `hasWishlist` boolean. Wishlist items are returned only to the owner (`/my-wishlist`) or to the owner's assigned giver after the draw (`/my-match`).
4. **Atomic Concurrency**: Draw generation, event creation, exclusion rules, and dropout rematching run inside DynamoDB `TransactWriteCommand` with `ConditionExpression` checks (`#status`, `drawVersion`, `attribute_not_exists`).
5. **No Assignment Logging**: `DrawFunction` and `DropoutFunction` log aggregate counts and strategy names only—never pairs or affected giver IDs.

---

## Project Structure

- `client/` — React (JavaScript) + Vite + Tailwind CSS + Amplify Auth UI
- `server/` — Node.js Lambda handlers, matching/dropout algorithms, Zod validation, DynamoDB repositories, and automated tests
- `infra/template.yaml` — AWS SAM template defining Cognito, 5 DynamoDB tables, API Gateway, and 4 IAM-isolated Lambdas
- `amplify.yml` — AWS Amplify Hosting build spec

---

## Running Automated Tests Locally

### Backend (36 unit & API isolation tests)
```powershell
cd server
npm install
npm test
```

### Frontend (component tests & production build)
```powershell
cd client
npm install
npm test
npm run build
```

---

## Deploying to AWS (Step-by-Step)

### Prerequisites
- Install **AWS CLI v2** (`aws configure` with an IAM user/role—never place IAM access keys in `client/.env`)
- Install **AWS SAM CLI**

### 1. Deploy Backend (`dev` or `prod`)
```powershell
cd infra
sam build
sam deploy --guided --parameter-overrides Environment=dev AllowedOrigin=http://localhost:5173
```
Note the stack outputs:
- `ApiUrl`
- `UserPoolId`
- `UserPoolClientId`
- `AwsRegion`

### 2. Configure Frontend (`client/.env`)
Copy `client/.env.example` to `client/.env` and fill in the SAM outputs:
```ini
VITE_AWS_REGION=ap-southeast-2
VITE_COGNITO_USER_POOL_ID=<UserPoolId>
VITE_COGNITO_CLIENT_ID=<UserPoolClientId>
VITE_API_URL=<ApiUrl>
```
Run `npm run dev` inside `client/` to test locally against your deployed `dev` backend.

### 3. Deploy Frontend on AWS Amplify
1. Connect this GitHub repository in **AWS Amplify Hosting** (uses `amplify.yml`).
2. Add the same `VITE_*` environment variables in Amplify Console (**Environment variables**).
3. After Amplify gives you the live `https://...amplifyapp.com` URL, update your `prod` SAM stack with `AllowedOrigin=https://...amplifyapp.com` so CORS is restricted to your Amplify domain.
