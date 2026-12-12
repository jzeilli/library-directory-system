# Library Directory System

A full-stack web application for a community library. Members browse, search, request, reserve, and save books. Library staff (administrators) manage the catalog, loans, reservations, and users. Built with **React + Vite**, **Supabase** (PostgreSQL, Auth, Row Level Security, Storage, Realtime), and deployed on **Vercel**.

**Live site:** https://[your-app].vercel.app  
**Repository:** https://github.com/jzeilli/library-directory-system

> Unified individual final project for Web Development and Database Management.

---

## Features

**Everyone (after login)**
- Sign up, log in, log out, Remember me, forgot password and reset
- Protected routes; two roles (admin and member) enforced in the interface **and** in the database
- Profile page with name editing and profile picture upload, replace, and remove
- Change password (current password is checked first)
- Book Collection with live search by title or author, category filter, "Available only" filter, and pagination

**Members**
- Request a loan; reserve a book when no copy is available; cancel a reservation
- Save books to a personal list (Saved Books)
- My Loans with status, due date, a NEW badge for newly approved loans, and popup alerts with sound

**Administrators**
- Dashboard with live figures from the database (books, members, active and overdue loans, pending requests and reservations)
- Add, edit, and delete books, with cover image upload
- Manage authors and the links between books and authors
- Loan Management: approve, reject, mark returned, filter by status, overdue detection
- Users page showing who signed in and when; popup alerts for new loan requests and sign-ins

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React + Vite (JavaScript), React Router, Context API, lucide-react icons |
| Styling | Custom CSS, responsive (desktop, tablet, phone) |
| Backend and database | Supabase: PostgreSQL, Auth, Row Level Security, Storage, Realtime |
| Version control | Git and GitHub |
| Hosting | Vercel |

## Database (3NF, 8 tables)

| Table | Purpose |
|---|---|
| `profiles` | One row per user; holds the role (`admin` or `member`) and the profile picture link |
| `authors` | Book authors |
| `books` | Catalog entries, total copies, cover link |
| `book_authors` | **M:N junction table** between books and authors |
| `loans` | Loan requests and borrowing records (overdue is calculated, not stored) |
| `reservations` | Holds on books that have no copy available |
| `login_activity` | Sign-in records, readable by administrators only |
| `wishlist` | Books a member saved |

Also: a trigger (`handle_new_user`) that creates a profile for every new account, the helper function `is_admin()`, three views (`book_availability`, `book_catalog`, `dashboard_summary`), Row Level Security on every table, and two Storage buckets (`avatars`, `covers`).
The full script is in [`supabase/schema.sql`](supabase/schema.sql).

## Run it locally

1. **Clone and install**
   ```bash
   git clone https://github.com/jzeilli/library-directory-system.git
   cd library-directory-system
   npm install
   ```
2. **Create a Supabase project** at https://supabase.com (free plan is enough).
3. **Create the database:** open the SQL Editor in Supabase, paste the contents of `supabase/schema.sql`, and run it once.
4. **Add your keys:** create a file named `.env` in the project folder:
   ```
   VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
   VITE_SUPABASE_ANON_KEY=your-publishable-key
   ```
   Use only the publishable (anon) key. Never use the `service_role` key, and never commit `.env` (it is already in `.gitignore`).
5. **Start the app**
   ```bash
   npm run dev
   ```
   Open http://localhost:5173.
6. **Make the first administrator:** sign up in the app, then run this once in the Supabase SQL Editor (use your own email):
   ```sql
   update public.profiles set role = 'admin' where email = 'you@example.com';
   ```
   Every other new sign-up is a member.

## Deploy to Vercel

1. Import the GitHub repository in Vercel (framework: Vite).
2. Add the two environment variables from step 4 under **Project Settings, Environment Variables**.
3. `vercel.json` rewrites every route to `index.html`, so refreshing a page such as `/dashboard` works.
4. In Supabase, open **Authentication, URL Configuration**. Set the **Site URL** to the Vercel address and add the same address followed by `/**` to **Redirect URLs**.

## Security notes

- Only the publishable key is used in the browser; the `service_role` key is never used.
- Row Level Security is enabled on all tables. Members can read and create only their own loans, reservations, and saved books; only administrators can change the catalog or loans.
- A member cannot change their own role.
- Uploaded images are limited to JPG, PNG, and WEBP files of at most 2 MB, and each user can change files only in their own folder (covers: administrators only).
- Passwords are hashed by Supabase Auth; the application never sees or stores a plain password.

## Demo accounts

| Role | Email |
|---|---|
| Admin | admin@gmail.com |
| Member | member-demo@example.com |

(The passwords are given to the instructor in the documentation, Appendix C.)

## Project structure

```
src/
  main.jsx, App.jsx, index.css
  lib/        Supabase client
  context/    AuthContext (session, profile, role)
  components/ Layout, ProfileMenu, route guards, BookForm, notifications, ...
  pages/      Login, Signup, Books, Authors, Dashboard, AdminLoans, MyLoans,
              SavedBooks, LoginActivity, Profile, AccountSettings, ChangePassword, ...
supabase/
  schema.sql  Complete database script
```

## Screenshots

_Add screenshots here: Login, Book Collection, Dashboard, Loan Management, Profile, and a phone view._

## Credits

Built by Leziel as an individual final project. Tools and AI assistance are disclosed in the project documentation (Declaration of Originality and Responsible AI Use).
