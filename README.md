# BRACU CS & CSE Course Sequence Tracker

An interactive academic planning tool that helps BRAC University Computer Science (CS) and Computer Science and Engineering (CSE) students explore official course sequences, trace hard and soft prerequisites, plan upcoming semesters, and track degree progress.

[Open Live Application](https://bracu-cse-course-tracker.vercel.app/)

## Features

- **12 CS & CSE Sequence Configurations:** Supports both `CS` (11 semesters, 7 program electives) and `CSE` (12 semesters, 2 program electives) across six English and Mathematics placement combinations (`ENG091`, `ENG101`, or direct `ENG102` paired with `MAT092` or `MAT110`).
- **Interactive Course Roadmap:** Displays semester-by-semester courses with inline SVG prerequisite connectors distinguishing Hard Prerequisites (solid lines) from Soft Prerequisites (dashed advisories), hover and keyboard-focus path spotlighting, search and status filters, zoom controls (`70%`–`145%`, pointer/pinch zoom), drag-to-pan, and a course detail inspector.
- **Recommended Next Courses & Prerequisite Enforcement:** Highlights courses whose hard prerequisites are satisfied, blocks completing courses with unmet hard prerequisites, and automatically cascades unchecks to dependent courses when an upstream prerequisite is unmarked.
- **Semester Planner:** Lets students assign remaining courses into target upcoming semesters while enforcing that hard prerequisites are completed or planned in an earlier term, surfacing non-blocking soft prerequisite advisories, and reconciling planned dependencies automatically.
- **Progress Audit & Analytics:** Provides curriculum summary cards, plain SVG category and semester completion charts, a filterable list of ready-to-take courses, and remaining hard-prerequisite blocker chains.
- **Total Course & Verified Credit Summaries:** Shows total and remaining curriculum course counts alongside transparent credit totals calculated strictly from verified numeric credits (such as `CSE400` at 4 credits and `0`-credit foundation courses `MAT092`/`ENG091`), flagging unverified courses instead of estimating.
- **Editable Slots & Foundation Waivers:** Supports custom course codes for generic `GenEd` and `Elective` placeholders and optional `MAT092`/`ENG091` waivers on the `ENG091 + MAT092` track.
- **Persistent Storage & JSON Backup:** Automatically saves per-track progress in browser `localStorage` (`bracu-course-tracker-v2`, with migration from legacy `cse-tracker-state`) and provides strict schema-validated JSON export and import with a diff preview modal for moving data between domains or browsers.
- **Light/Dark Themes & Accessible Responsive UI:** Includes a BRACU-inspired light theme and dark theme toggle, mobile-friendly layout, keyboard navigation, modal focus trapping, `prefers-reduced-motion` support, auto-dismissing notifications with an 8-second countdown bar, and offline-ready system fonts.

## How to Use

1. Open the live application: [https://bracu-cse-course-tracker.vercel.app/](https://bracu-cse-course-tracker.vercel.app/).
2. Select your degree program (`CS` or `CSE`) in the initial setup wizard (or later in **Profile & Settings**).
3. Choose your first-semester English and Mathematics placement combination.
4. Explore the interactive **Course Roadmap** by hovering, focusing, or clicking any course node to inspect prerequisites, unlocked dependents, and custom GenEd/Elective slots.
5. Mark completed courses to update **Recommended Next Courses**, overall progress, and semester analytics, or switch to the **Planner** tab to map out future semesters.
6. Visit **Profile & Settings** to export or import your workspace as JSON when backing up or transferring progress across domains.

## Technologies Used

- **Build Tool:** Vite 6 (`vite`)
- **Language:** Vanilla JavaScript (ES Modules)
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`)
- **Visualizations & Icons:** Custom inline SVG charts, prerequisite line overlays, and icon components
- **Persistence:** Browser `localStorage` with versioned schema migrations (`schemaVersion: 3`) and JSON import/export validation
- **Testing & Data Validation:** Node.js built-in test runner (`node --test`) and custom curriculum parity validation script
- **Deployment:** Static build configured for Vercel (`vercel.json`)

## Project Structure

```text
.
├── index.html                  # App entry point, metadata, modal/toast containers
├── package.json                # npm scripts and dependencies
├── vercel.json                 # Vercel Vite build and dist output configuration
├── vite.config.js              # Vite configuration (base "/", port 3000)
├── public/
│   ├── favicon.svg             # Application icon
│   └── assets/aistudio/        # Reference curriculum HTML snapshots used for parity checks
├── scripts/
│   └── validate-data.mjs       # Validates all 12 sequences and reference parity
├── src/
│   ├── data/                   # Pure curriculum data, catalogs, and validation logic
│   │   ├── constants.js
│   │   ├── courseCatalog.js
│   │   ├── csSequences.js
│   │   ├── cseSequences.js
│   │   ├── legacyCseGridData.js
│   │   ├── sequenceService.js
│   │   └── validateAcademicData.js
│   ├── styles/
│   │   └── main.css            # Tailwind v4 setup, offline font stacks, focus & motion rules
│   └── ui/
│       ├── app.js              # State wiring, event handling, modal focus & zoom/pan
│       ├── analyticsHelpers.js # Category, semester, readiness, and blocker-chain calculations
│       ├── courseHelpers.js    # Eligibility checks, cascade uncheck, verified credit summaries
│       ├── icons.js            # Inline SVG icon library
│       ├── notifications.js    # Auto-dismissing toast manager (8s countdown bar)
│       ├── plannerHelpers.js   # Cross-semester prerequisite checks and plan reconciliation
│       ├── roadmapLines.js     # Solid (HP) and dashed (SP) SVG connector renderer
│       ├── storage.js          # Versioned LocalStorage persistence, migrations, JSON validation
│       └── views/              # Modular view renderers (onboarding, roadmap, planner, progress, settings)
└── tests/                      # Automated unit and accessibility tests (node --test)
```

## Local Development

### Prerequisites

- Node.js 20+ and npm

### Setup and Commands

```bash
# Clone the repository
git clone https://github.com/BlackViking07/BRACU-CSE-Course-Sequence-Tracker.git
cd BRACU-CSE-Course-Sequence-Tracker

# Install dependencies
npm install

# Start the development server at http://localhost:3000
npm run dev

# Run the automated test suite
npm test

# Validate all 12 CS and CSE curriculum configurations
npm run validate

# Build the production bundle into dist/
npm run build

# Preview the production build locally
npm run preview
```

## Academic Information Disclaimer

This project is an independent academic planning tool and is not an official BRAC University application. Students should verify course requirements and academic regulations with the university's official sources before making registration decisions.

Course credit totals in the interface count only verified numeric credit metadata and explicitly report courses with unverified credits rather than estimating missing values.

## Contributing and License

Contributions, bug fixes, and verified curriculum updates are welcome via pull requests. Before submitting changes, please run `npm run validate`, `npm test`, and `npm run build` to ensure curriculum integrity and tests pass.

This project is licensed under the MIT License. See [LICENSE](./LICENSE) for details.
