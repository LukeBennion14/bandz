# PostgreSQL setup walkthrough for BANDZ

Follow these steps to connect BANDZ to a real PostgreSQL database.

---

## Quick finish (if Postgres is already running)

1. Edit **server/.env** — replace `YOUR_PASSWORD` with your PostgreSQL password.
2. From the project root: `cd server && npm run db:init`
3. Start the API: `cd server && npm start`
4. Start the frontend: `npm run dev` (from project root)
5. Log in with `dr.bennion@bandz.demo` / `demo`

---

## Step 1: Install or start PostgreSQL

**If you already have PostgreSQL (e.g. you ran `postgresql_17.exe`):**

- Make sure the PostgreSQL **service** is running (e.g. Services → "postgresql-x64-17" → Start).
- You need the **port** (usually `5432`) and a **superuser** (often `postgres`) and its password (the one you set during install).

**If you don’t have PostgreSQL yet:**

1. Download the installer: https://www.postgresql.org/download/windows/
2. Run it, set a password for the `postgres` user, and keep the default port `5432`.
3. After install, start the "postgresql-x64-17" (or similar) service if it isn’t already running.

**Check that it’s running:** Open Command Prompt or PowerShell and run:

```bash
psql -U postgres -c "SELECT 1"
```

(If `psql` isn’t in your PATH, use the full path, e.g. `"C:\Program Files\PostgreSQL\17\bin\psql.exe" -U postgres -c "SELECT 1"`.)

---

## Step 2: Create a database and user (optional but recommended)

Using a dedicated database and user keeps things tidy.

1. Open a terminal and connect as the superuser:

   ```bash
   psql -U postgres
   ```

2. In the `postgres=#` prompt, run:

   ```sql
   CREATE DATABASE bandz;
   CREATE USER bandz_app WITH PASSWORD 'your_secure_password';
   GRANT ALL PRIVILEGES ON DATABASE bandz TO bandz_app;
   \q
   ```

3. Connect to the new database and grant schema/table rights (run each line or block):

   ```bash
   psql -U postgres -d bandz -c "GRANT ALL ON SCHEMA public TO bandz_app; ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO bandz_app;"
   ```

   Or connect as postgres and run:

   ```sql
   \connect bandz
   GRANT ALL ON SCHEMA public TO bandz_app;
   GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO bandz_app;
   GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO bandz_app;
   ```

   Replace `your_secure_password` with a real password. You’ll use it in Step 4.

**If you prefer to use the `postgres` user for development**, you can skip creating `bandz_app` and use the `postgres` user and its password in Step 4.

---

## Step 3: Run the schema and seed data

From the **bandz project root** (the folder that contains `server/`):

1. Apply the schema (creates tables):

   ```bash
   psql -U postgres -d bandz -f server/schema.sql
   ```

   (If you created `bandz_app`, use `-U bandz_app` and the password when prompted.)

2. Load demo data (practice, orthodontist, patients, prompts, submissions):

   ```bash
   psql -U postgres -d bandz -f server/seed.sql
   ```

   Again, use `-U bandz_app` if you’re using that user.

---

## Step 4: Configure the backend with a `.env` file

Inside the **server/** folder, create a file named `.env` (copy from `server/.env.example`). Don’t commit this file; it’s in `.gitignore`.

**If you created user `bandz_app` and database `bandz`:**

```env
DATABASE_URL=postgresql://bandz_app:your_secure_password@localhost:5432/bandz
PORT=3001
```

**If you’re using the `postgres` user:**

```env
DATABASE_URL=postgresql://postgres:YOUR_POSTGRES_PASSWORD@localhost:5432/bandz
PORT=3001
```

Replace:

- `your_secure_password` or `YOUR_POSTGRES_PASSWORD` with the real password.
- `localhost` / `5432` if your Postgres runs on another host or port.

---

## Step 5: Install dependencies and start the API server

From the **bandz** project root:

```bash
cd server
npm install
node index.js
```

Or from the project root, if you added a root-level script that runs the server:

```bash
npm run server
```

You should see something like: `API running on http://localhost:3001`.

**Test the API:**

- Login:  
  `POST http://localhost:3001/api/login`  
  Body (JSON): `{ "email": "dr.bennion@bandz.demo", "password": "demo" }`  
  You should get back the orthodontist object.

- Dashboard stats:  
  `GET http://localhost:3001/api/dashboard/stats`  
  Header: `X-Ortho-Id: ortho-1`  
  You should get back the stats object.

---

## Step 6: Point the frontend at the API

1. In the **bandz** project root, create or edit `.env` (this is the **Vite** env, next to `package.json`):

   ```env
   VITE_API_URL=http://localhost:3001
   ```

2. Restart the Vite dev server:

   ```bash
   npm run dev
   ```

3. Open the app in the browser. Log in with:

   - Email: `dr.bennion@bandz.demo`  
   - Password: `demo`  

The app will use the PostgreSQL backend instead of mock data and localStorage.

---

## Summary checklist

- [ ] PostgreSQL installed and service running
- [ ] Database `bandz` created (and optional user `bandz_app`)
- [ ] `server/schema.sql` run
- [ ] `server/seed.sql` run
- [ ] `server/.env` (or root `.env`) has `DATABASE_URL` and `PORT`
- [ ] `cd server && npm install && node index.js` runs without errors
- [ ] Root `.env` has `VITE_API_URL=http://localhost:3001`
- [ ] `npm run dev` restarted; login and dashboard work with real data

---

## Troubleshooting

**"connection refused" or "ECONNREFUSED"**

- PostgreSQL service is not running, or host/port in `DATABASE_URL` is wrong. Check Services and `DATABASE_URL`.

**"password authentication failed"**

- Wrong user or password in `DATABASE_URL`. Test with `psql -U bandz_app -d bandz` (or `postgres`).

**"relation does not exist"**

- Schema wasn’t applied. Run `psql -U postgres -d bandz -f server/schema.sql` again.

**Frontend still shows old/mock data**

- Ensure `VITE_API_URL` is set and you’ve restarted `npm run dev` after changing `.env`.
- Check the browser Network tab: requests should go to `http://localhost:3001/api/...`.
