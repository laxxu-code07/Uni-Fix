# Uni-Fix

Uni-Fix is a web-based campus maintenance request system for students, staff, and administrators.

## Sprint 1: JWT authentication

Sprint 1 builds the backend authentication foundation for Uni-Fix. It provides account registration, login, logout, and a protected current-user endpoint. Passwords are hashed with bcrypt, and signed JWTs are stored in HTTP-only cookies.

### Requirements

- Node.js 20 or newer
- PostgreSQL

### Setup

1. Open a terminal in `backend` and install the packages with `npm install`.
2. Create a PostgreSQL database named `unifix`.
3. Copy `.env.example` to `.env` and set `DATABASE_URL` and a long random `JWT_SECRET`.
4. Start the API with `npm run dev`.

The API listens on `http://localhost:8000`. It creates the `users` table at startup.

### Authentication endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Register a student, staff, or Admin account using multipart form data; Student/Staff need a profile picture and Admin pictures are optional |
| `POST` | `/api/auth/login` | Sign in and receive an HTTP-only JWT cookie |
| `POST` | `/api/auth/logout` | Clear the authentication cookie |
| `GET` | `/api/auth/me` | Return the signed-in user's public profile |
| `PATCH` | `/api/users/me` | Update your profile fields and optional/new profile picture |
| `GET` | `/api/users` | Admin-only list of accounts |
| `PATCH` | `/api/users/:id` | Admin-only update of an account's role and profile fields |
| `DELETE` | `/api/users/:id` | Admin-only delete of an account and its requests |
| `GET` | `/api/health` | Check that the API is running |

Import `postman/Uni-Fix Sprint 1.postman_collection.json` into Postman to try the endpoints. Postman keeps the login cookie for the protected `/api/auth/me` request.

The Admin registration form generates a random numeric Admin ID and submits it with the account details. Profile images accept JPG, PNG, or WebP files up to 5 MB and are stored in the ignored `backend/uploads` folder.

