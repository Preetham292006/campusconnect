# Campus Connect

A modern college discovery portal for exploring Telangana's top engineering institutions with search, placement analytics, course guides, student reviews, and an AI assistant.

## Live Demo

- **Live App:** https://campus-connect-peach-ten.vercel.app

## Key Features

- **Smart Search & Filtering:** Search 21 top Telangana engineering colleges by name, city, rank, accreditation, course, or recruiter, with live dropdown results and program-type filtering (`B.E / B.Tech`, `M.Tech / M.E`, `MBA`).
- **Top 20 View Switcher:** Toggle smoothly between **List**, **Grid** (with campus logos/images), and **Ranked** comparison views.
- **Full Directory & Pagination (`/all`):** Filter colleges by city, annual fee bracket, and minimum average placement package with paginated results.
- **Detailed College Profiles (`/college/:rank`):** Explore accreditations (NBA/NAAC), fees, intake, average and highest placement packages, top recruiters, campus gallery, contact details, and interactive student testimonials carousel + modal.
- **Course & Specialization Guides (`/course/be`, `/course/mtech`, `/course/mba`):** Clean pages for B.E/B.Tech (CSE, ECE, Mechanical, Civil), M.Tech, and MBA programs with college-specific placement lookups.
- **Reviews, Helpfulness & Authenticity Signals:** Read verified-style student testimonials, vote reviews Helpful/Not Helpful, rate authenticity (1–5 stars), and post new college reviews.
- **Campus Connect AI Assistant:** Floating chat widget on the homepage powered by OpenAI when `OPENAI_API_KEY` is configured on the Express backend, or a built-in smart local knowledge base backed by the college dataset.
- **Seamless Static + Full-Stack Modes:** Automatically uses the Express `/api/*` backend when running locally via Node.js, and falls back to static JSON datasets + `localStorage` persistence on Vercel so every core workflow (reviews, voting, auth demo, contact form, assistant) works with zero dead-API errors.

## Tech Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript (multi-page UI with a unified `CampusAPI` fallback client)
- **Backend (Optional Local Server):** Node.js, Express 4, `bcryptjs`, `jsonwebtoken`, `nodemailer`
- **Data Storage:** Structured JSON datasets (`colleges.json`, `placements.json`, `testimonials.json`, `comments.json`) + `localStorage` fallback in static hosting mode
- **Deployment:** Vercel (static `dist/` build with clean URL rewrites)

## Architecture & Folder Structure

```text
campus-connect/
├── data/                    # Source datasets (colleges, placements, testimonials, comments)
├── public/                  # Frontend pages, assets, and scripts
│   ├── api.js               # Unified API layer (Express backend + static/localStorage fallback)
│   ├── app.js               # Homepage search, Top 20 views, testimonials, and chat widget
│   ├── all.js               # Directory filters and pagination
│   ├── college.js           # College profile, placements, gallery, testimonials, and reviews
│   ├── login.js / signup.js # Auth pages (with local demo fallback)
│   ├── forgot.js / reset.js # Password reset workflow (with local demo fallback)
│   ├── back.js              # Global back navigation control
│   ├── styles.css           # Responsive design system and theme
│   ├── course/              # B.E/B.Tech (CSE, ECE, Mech, Civil), M.Tech, MBA, PhD pages
│   └── images/              # College images and SVG fallback illustrations
├── scripts/
│   └── build.js             # Static build script -> dist/ (validates JSON & image casing)
├── server.js                # Express server with REST API, JWT auth, email & OpenAI chat
├── vercel.json              # Vercel build config and clean-URL rewrites
├── .env.example             # Sample environment variables (never commit real secrets)
└── package.json             # Scripts and dependencies
```

## Local Setup

### 1. Clone & Install

```powershell
git clone https://github.com/Preetham292006/campusconnect.git
cd campusconnect
npm install
```

### 2. Configure Environment (Optional)

Copy `.env.example` to `.env` if you want to configure optional secrets (`JWT_SECRET`, `OPENAI_API_KEY`, or SMTP settings). No keys are required for local browsing or the static build.

```powershell
Copy-Item .env.example .env
```

### 3. Run Locally (Full-Stack Express Mode)

```powershell
npm start
# Open http://localhost:3000
```

### 4. Build Static Bundle (Production / Vercel Mode)

```powershell
npm run build
# Outputs validated static bundle to ./dist
```
