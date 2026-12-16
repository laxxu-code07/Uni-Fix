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
3. Copy `.env.example` to `.env` and set `DATABASE_URL`, a long random `JWT_SECRET`, and a strong `ADMIN_REGISTRATION_KEY` for the demo Admin signup flow.
4. Start the API with `npm run dev`.

The API listens on `http://localhost:8000`. It creates the `users` table at startup.

### Authentication endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Register a student/staff account, or an Admin account with the configured registration key |
| `POST` | `/api/auth/login` | Sign in and receive an HTTP-only JWT cookie |
| `POST` | `/api/auth/logout` | Clear the authentication cookie |
| `GET` | `/api/auth/me` | Return the signed-in user's public profile |
| `GET` | `/api/health` | Check that the API is running |

Import `postman/Uni-Fix Sprint 1.postman_collection.json` into Postman to try the endpoints. Postman keeps the login cookie for the protected `/api/auth/me` request.

The Admin registration form is available for the prototype demo. Admin signup is disabled unless `ADMIN_REGISTRATION_KEY` is configured on the backend, and the API checks the submitted key before creating an Admin account. Set the Postman `adminRegistrationKey` collection variable to the same value to run the admin signup flow. Keep this value out of committed files and frontend source; this shared-key flow is for local demos, not production provisioning.

