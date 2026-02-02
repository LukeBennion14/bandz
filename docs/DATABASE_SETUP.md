# BANDZ Cloud Database Setup

Use a free cloud PostgreSQL database so both your Windows laptop and Mac can share the same data.

## Step 1: Create a free database (about 2 minutes)

1. Go to **https://neon.tech**
2. Click **Sign Up** (use GitHub or email)
3. Create a new project:
   - Name: `bandz`
   - Region: pick one close to you (e.g. US East)
   - Click **Create project**
4. On the dashboard, copy the **Connection string** (starts with `postgresql://`)
   - Use the one that says "Pooled" or "Direct" — both work
   - It looks like: `postgresql://user:password@ep-xxx.region.aws.neon.tech/neondb?sslmode=require`

## Step 2: Configure your project

### On this computer (Windows)

1. Open `server/.env` (create it from `server/.env.example` if needed)
2. Set:
   ```
   DATABASE_URL=postgresql://YOUR_CONNECTION_STRING_HERE
   PORT=3001
   ```
3. Run the schema to create tables:
   ```bash
   cd server
   node run-schema.js
   ```

### On your Mac (after cloning)

1. Clone the repo: `git clone https://github.com/LukeBennion14/bandz.git`
2. Copy the env file:
   ```bash
   cd bandz/server
   cp .env.example .env
   ```
3. Edit `server/.env` and paste the **same** DATABASE_URL from step 1
4. Run: `node run-schema.js` (only needed once; tables already exist from Windows)
5. Install and run:
   ```bash
   npm install
   cd ..
   npm install
   npm run dev
   cd server && npm start
   ```

## Step 3: Verify

- Log in on Windows → should work
- Log in on Mac → should see the same data (same orthodontist, same patients)

Both computers now share the same database.
