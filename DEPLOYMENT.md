# Skill School — Deployment Guide (Netlify + Supabase)
Project is built on priyam.dronafoundation@gmail.com mail google ai studio and supabase with same mail.

This guide walks you step-by-step through deploying **Skill School** to **Netlify** using **Supabase** as the persistent cloud database.

---

## 1. Architecture Overview

- **Frontend**: Vite + React 19 Single Page Application.
- **Backend**: Express API wrapped as a Netlify Serverless Function (`netlify/functions/api.ts`).
- **Database**: Cloud PostgreSQL on **Supabase** (storing student leads, sessions, faculty, dynamic website content, and admin accounts).
- **Admin Access**: `/admin` (or discreet link in footer) using `graphic@dronafoundation.edu.in` / `Priyam@Skill.College1622112`.

---

## 2. Step 1: Create Your Free Supabase Project (2 Minutes)

1. Go to [supabase.com](https://supabase.com) and sign in (or create a free account).
2. Click **New Project**:
   - **Name**: `Skill School`
   - **Database Password**: Choose a strong password and save it securely.
   - **Region**: Choose the closest region (e.g. `Central India / Mumbai` or `Singapore`).
   - Click **Create new project**.

3. Once your project is created, click on **SQL Editor** in the left sidebar.
4. Click **New query**.
5. Open the file `supabase/schema.sql` from this codebase, copy all contents, paste it into the Supabase SQL editor, and click **Run**.
   - *This will automatically create all tables (`leads`, `faculty`, `subjects`, `sessions`, `site_content`, `admins`), configure Row Level Security (RLS), and seed the initial admin account and website content.*
   - If Supabase is already configured, run `supabase/subjects-migration.sql` in the SQL Editor to enable admin-managed subjects without rerunning the full schema.

6. Go to **Project Settings** (gear icon) -> **API**:
   - Copy the **Project URL** (e.g. `https://xyzcompany.supabase.co`).
   - Copy the **`anon` `public` key**.
   - Copy the **`service_role` `secret` key** (keep this secret).

---

## 3. Step 2: Push Your Code to GitHub / GitLab

Initialize git and push this repository to your GitHub account:

```bash
git add .
git commit -m "Skill School Netlify and Supabase setup"
git remote add origin https://github.com/your-username/skill-school.git
git push -u origin main
```

---

## 4. Step 3: Deploy to Netlify

1. Log in to [netlify.com](https://www.netlify.com).
2. Click **Add new site** -> **Import an existing project**.
3. Connect your GitHub account and select your `skill-school` repository.
4. Netlify will automatically detect the settings from `netlify.toml`:
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
   - **Functions directory**: `netlify/functions`
5. Click **Add environment variables** (or configure them under **Site configuration -> Environment variables**):

| Variable Name | Description / Value |
|---|---|
| `SUPABASE_URL` | Your Supabase Project URL (`https://xyz.supabase.co`) |
| `SUPABASE_ANON_KEY` | Your Supabase `anon` public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Your Supabase `service_role` secret key |
| `ADMIN_SESSION_SECRET` | Any random 32-character string (e.g. `skill_school_jwt_secret_2026_gujarat_commerce`) |

6. Click **Deploy Site**.

Netlify will build the React application and deploy the serverless functions. Within 60 seconds, your site is live!

---

## 5. Step 4: Verify Your Live Site

1. Visit your Netlify URL (e.g. `https://your-site-name.netlify.app`).
2. Test student registration by submitting the lead form with a 10-digit number.
3. Access `/admin` in your browser URL (or click "Admin Area" in the footer).
4. Log in with:
   - **Username**: `graphic@dronafoundation.edu.in`
   - **Password**: `Priyam@Skill.College1622112`
5. Test updating any text or image under **Website Content & Settings** and clicking **Save All Changes** — changes are instantly saved to Supabase and visible on the main page!

---

## 6. Local Development Mode

While working locally or in AI Studio without Supabase keys, the app automatically falls back to an embedded SQLite database (`data/skillschool.db`). Once you set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`, it seamlessly switches to Supabase.
