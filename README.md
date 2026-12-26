# Uni-Fix

Uni-Fix is a campus maintenance request web application. Students and staff can report campus issues and follow their progress. Administrators can review requests and manage user accounts.

## Features

- Student/staff and admin registration and login
- Role-based access for student/staff and admin actions
- Profile management with profile picture uploads
- Maintenance request creation, viewing, editing, status updates, and deletion
- Responsive pages for desktop and mobile screens

## Technology

- **Frontend:** React, Vite, Tailwind CSS
- **Backend:** Node.js, Express
- **Database:** PostgreSQL
- **API testing:** Postman

## Run locally

You need Node.js and PostgreSQL installed.

1. Create a PostgreSQL database named `unifix`.
2. In a terminal, go to the backend folder and install its packages:

   ```powershell
   cd backend
   npm install
   Copy-Item .env.example .env
   ```

3. Edit `backend/.env` and set your PostgreSQL `DATABASE_URL` and a private `JWT_SECRET`.
4. Start the backend:

   ```powershell
   npm run dev
   ```

5. In a second terminal, install and start the frontend:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

Vite prints the local frontend address in the terminal. The API runs at `http://localhost:8000` by default.

Do not commit your `.env` file or share its database password or JWT secret.
