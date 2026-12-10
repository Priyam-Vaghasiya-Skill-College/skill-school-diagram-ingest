# Skill School — Simple Beginner's Guide: Deploy to Netlify

Hello! This step-by-step guide is written specifically for **non-technical users**. You do **not** need to write any code or know terminal commands. Just follow the exact clicks below.

---

## 🌟 What You Need (All Free)
1. A free account on **[Supabase](https://supabase.com)** (Stores student leads and website content)
2. A free account on **[GitHub](https://github.com)** (Holds the website files)
3. A free account on **[Netlify](https://www.netlify.com)** (Puts your website on the internet with a free `.netlify.app` link or your custom domain)

Total time required: **5 to 7 minutes**.

---

## 🟢 STEP 1: Set Up Supabase Database (2 Minutes)

1. Open **[supabase.com](https://supabase.com)** and sign in.
2. Click the green button **"New project"**.
   - **Name**: Type `Skill School`
   - **Database Password**: Choose any password you remember (write it down).
   - **Region**: Choose `Central India (Mumbai)` or `Singapore`.
   - Click **"Create new project"** (takes about 30 seconds to finish setting up).
3. Once created, look at the left sidebar and click **"SQL Editor"** (icon looks like a terminal `>_`).
4. Click the **"+ New query"** button.
5. In your project codebase, open the file named `supabase/schema.sql` (or copy it from the **"Go Live (Netlify)"** tab in your Skill School admin panel).
6. **Paste** that text into the Supabase SQL box, and click the green **"Run"** button in the bottom right.
   - *You will see "Success. No rows returned". This automatically creates all tables for student registrations, faculty, subjects, schedule, website texts, and sets up your admin account!*
   - If you already have a Supabase database, run `supabase/subjects-migration.sql` in the SQL Editor to add subject management without rerunning the full schema.
7. Now click the **gear icon (Project Settings)** at the very bottom left sidebar.
8. Click **"API"** under Configuration.
9. Keep this page open — you will need three values:
   - **Project URL** (starts with `https://...supabase.co`)
   - **anon / public key**
   - **service_role secret key** (click "Reveal" to copy it)

---

## 🟢 STEP 2: Put Code on GitHub (2 Minutes)

If you haven't uploaded your project folder to GitHub yet:
1. Go to **[github.com](https://github.com)** and log in.
2. Click the **"+"** icon in the top right corner and select **"New repository"**.
3. Repository name: `skill-school`
4. Set it to **Private** (or Public, whichever you prefer) and click **"Create repository"**.
5. Upload your files:
   - You can use **GitHub Desktop** (easiest for non-tech users), OR
   - Run these three commands if you have git installed:
     ```bash
     git add .
     git commit -m "Launch Skill School"
     git remote add origin https://github.com/<your-username>/skill-school.git
     git push -u origin main
     ```

---

## 🟢 STEP 3: Connect to Netlify (2 Minutes)

1. Go to **[netlify.com](https://www.netlify.com)** and log in (choose "Log in with GitHub").
2. On your Netlify team dashboard, click **"Add new site"** -> **"Import an existing project"**.
3. Click the **"GitHub"** button.
4. Search or select your repository: `skill-school`.
5. Netlify will show the build settings. Leave them as detected:
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
   - **Functions directory**: `netlify/functions`
6. Scroll down to the **"Environment variables"** section on the same screen (or click "Add environment variables"):
   Click **"Add a single variable"** for each of these 4 keys:

| Key (Exact Name) | Value to Paste |
|---|---|
| `SUPABASE_URL` | Your Project URL from Supabase (`https://xyz.supabase.co`) |
| `SUPABASE_ANON_KEY` | Your `anon` public key from Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Your `service_role` secret key from Supabase |
| `ADMIN_SESSION_SECRET` | Type any random letters/numbers (e.g. `skillschool_drona_foundation_2026_secret`) |

7. Click the big blue button **"Deploy site"**!

> **Note:** The repository configures Netlify to use Node.js 22 for its serverless backend. If you already created the Supabase tables using an older version of `supabase/schema.sql`, run the current file again in the Supabase SQL Editor so the seeded admin password hash is corrected.

---

## 🟢 STEP 4: That's It! Check Your Live Website

1. Wait about 60 seconds while Netlify builds your site.
2. When the status changes to **"Published"**, click the URL Netlify gives you (e.g., `https://skill-school-12345.netlify.app`).
3. **Test Student Registration**: Fill in a name and a 10-digit mobile number on your live site and click submit. You should see the instant success message.
4. **Log in to Admin**:
   - Go to `https://your-site.netlify.app/admin` (or click "Admin Area" in the footer).
   - Email: `graphic@dronafoundation.edu.in`
   - Password: `Priyam@Skill.College1622112`
5. You can now see the student registration in the **"Student Leads"** tab, export CSV, update any text, schedule classes, or add faculty from anywhere in the world!

---

## 💡 Changing Your Website Domain Name (Optional)
In your Netlify site settings:
1. Click **"Domain management"** -> **"Options"** -> **"Edit site name"** to change the free URL to something custom like `https://skillschool-drona.netlify.app`.
2. Or click **"Add a custom domain"** if you own a domain like `skillschool.in`.
