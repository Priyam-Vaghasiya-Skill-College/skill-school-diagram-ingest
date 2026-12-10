# Implementation Plan: Beginner-Friendly Netlify & Supabase Deployment

A clear, click-by-click guide and deployment toolkit tailored specifically for non-technical users to launch **Skill School** live on Netlify connected to GitHub and Supabase.

---

## 1. Overview & Objectives

- **Target Audience:** Non-technical founder/administrator (`graphic@dronafoundation.edu.in`).
- **Deployment Pipeline:**
  1. **Supabase (Database):** Runs the pre-written SQL database script with 1 click so live student registrations and admin edits save permanently.
  2. **GitHub (Code Storage):** Holds the project codebase and connects directly to Netlify.
  3. **Netlify (Hosting & Serverless Backend):** Automatically builds and hosts the website and API functions with free SSL (HTTPS).
- **In-App Deployment Assistant:** Add an interactive "Launch Checklist & Netlify Guide" directly inside the Admin Panel (`/admin`) so you can copy keys, verify connection status, and follow the steps visually.

---

## 2. Proposed Changes & Implementation Steps

### Phase 1: Interactive Deployment Guide in Admin Panel
- **File:** `src/components/AdminPanel.tsx`
- Add a new dedicated tab: **"Go Live (Netlify Guide)"**
- Display:
  - Copyable Supabase SQL script button (copies entire schema to clipboard with 1 click).
  - Clear copyable environment variable values (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_SESSION_SECRET`).
  - Visual 4-step checklist with progress indicators so you can check off each step as you complete it.
  - Direct links to Netlify Dashboard, GitHub New Repository, and Supabase Console.

### Phase 2: Beginner-Friendly Documentation (`NETLIFY_GUIDE.md`)
- Create an illustrated, markdown guide with numbered steps, exact button labels, and what to type:
  - **Step 1: Supabase Setup (3 clicks):** Where to click in Supabase, how to paste `schema.sql`, and how to copy the project keys.
  - **Step 2: Push to GitHub:** Step-by-step instructions (or GitHub Desktop drag & drop) to publish the project repository.
  - **Step 3: Connect Netlify (4 clicks):** Where to click "Add new site", how to select your GitHub repo, and where to paste the 3 environment variables.
  - **Step 4: Launch Verification:** How to visit your new live URL (`https://your-site.netlify.app`), submit a test registration, and log in to the admin panel.

### Phase 3: Configuration & Build Verification
- Verify `netlify.toml` and `netlify/functions/api.ts` are ready for automated Netlify deployment.
- Verify `package.json` build scripts work without manual adjustments.
- Run `compile_applet` and `lint_applet` to guarantee 100% build health.

---

## 3. Verification Plan

### Automated Checks
- `npm run lint`: Verify 0 TypeScript/ESLint warnings or errors.
- `npm run build`: Verify clean Vite client build and Netlify function compatibility.
- Test Admin Panel navigation to the new "Go Live" tab.

### User Verification Steps
1. Open Admin Panel at `/admin` (or click "Admin Area" in the footer).
2. Log in with `graphic@dronafoundation.edu.in` and `Priyam@Skill.College1622112`.
3. Open the **"Go Live (Netlify Guide)"** tab.
4. Follow the interactive checklist to deploy to Netlify in under 5 minutes.
