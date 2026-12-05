# BRACU CS, CSE & EEE Course Sequence Tracker

An interactive academic planning tool that helps BRAC University Computer Science (CS), Computer Science and Engineering (CSE), and Electrical and Electronic Engineering (EEE) students explore official course sequences, trace hard and soft prerequisites, plan upcoming semesters, and track degree progress.

[Open Live Application](https://bracu-cse-course-tracker.vercel.app/)

## Features

- **13 Curriculum Configurations Across 3 Departments:**
  - `CS` (11 semesters, 7 program electives) across six English/Mathematics placement combinations.
  - `CSE` (12 semesters, 2 program electives) across six English/Mathematics placement combinations.
  - `EEE` (`BSEEE V3`, 12 semesters, 46 nodes, 4 editable GED slots, 4 Program Electives, combined theory + lab nodes, and `EEE 499P/D/C`) using the standard 12-semester schedule.
- **Interactive Course Roadmap:** Displays semester-by-semester courses with inline SVG prerequisite connectors distinguishing Hard Prerequisites (solid lines) from Soft Prerequisites (dashed advisories) for CS and CSE, hover and keyboard-focus path spotlighting, search and status filters, zoom controls (`70%`–`145%`, pointer/pinch zoom), drag-to-pan, and a course detail inspector. For `EEE` (`BSEEE V3`), an explicit notice explains that the V3 sheet does not list prerequisites, so none are enforced.
- **Recommended Next Courses & Prerequisite Enforcement:** Highlights courses whose hard prerequisites are satisfied, blocks completing courses with unmet hard prerequisites, and automatically cascades unchecks to dependent courses when an upstream prerequisite is unmarked.
- **Semester Planner:** Lets students assign remaining courses into target upcoming semesters while enforcing that hard prerequisites are completed or planned in an earlier term, surfacing non-blocking soft prerequisite advisories, and reconciling planned dependencies automatically.
- **Progress Audit & Analytics:** Provides curriculum summary cards, plain SVG category and semester completion charts, a filterable list of ready-to-take courses, and remaining hard-prerequisite blocker chains.
- **Total Course & Verified Credit Summaries:** Shows total and remaining curriculum course counts alongside transparent credit totals calculated strictly from verified numeric credits (such as `CSE400` at 4 credits and `0`-credit foundation courses), flagging unverified courses instead of estimating.
- **Editable Slots & Program-Specific Controls:** Supports custom course codes for generic `GenEd`/`GED` and `Elective` slots, optional `MAT092`/`ENG091` waivers on the CS/CSE `ENG091 + MAT092` track, and streamlined setup without placement prompts for `EEE`.
- **Persistent Storage & JSON Backup:** Automatically saves per-track progress in browser `localStorage` (`bracu-course-tracker-v2`, schema version `5`, keeping CS, CSE, and EEE progress isolated) and provides strict schema-validated JSON export and import with a diff preview modal.
- **Light/Dark Themes & Accessible Responsive UI:** Includes light and dark theme switching, mobile-friendly layout, keyboard navigation, modal focus trapping, `prefers-reduced-motion` support, auto-dismissing notifications with an 8-second countdown bar, and offline-ready system fonts.

## How to Use

1. Open the live application: [https://bracu-cse-course-tracker.vercel.app/](https://bracu-cse-course-tracker.vercel.app/).
2. Select your degree program (`CS`, `CSE`, or `EEE`) in the initial setup wizard (or later in **Profile & Settings**).
3. For `CS` or `CSE`, choose your first-semester English and Mathematics placement combination (`EEE` loads the standard 12-semester `BSEEE V3` schedule directly).
4. Explore the interactive **Course Roadmap** by hovering, focusing, or clicking any course node to inspect prerequisites, unlocked dependents, and custom GenEd/GED or Elective slots.
5. Mark completed courses to update **Recommended Next Courses**, overall progress, and semester analytics, or switch to the **Planner** tab to map out future semesters.
6. Visit **Profile & Settings** to export or import your workspace as JSON when backing up or transferring progress across domains.

## Technologies Used

- **Build Tool:** Vite 6 (`vite`)
- **Language:** Vanilla JavaScript (ES Modules)
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`)
- **Visualizations & Icons:** Custom inline SVG charts, prerequisite line overlays, and icon components
- **Persistence:** Browser `localStorage` with versioned schema migrations (`schemaVersion: 5`) and JSON import/export validation
- **Testing & Data Validation:** Node.js built-in test runner (`node --test`) and custom curriculum parity validation script
- **Deployment:** Static build configured for Vercel (`vercel.json`)

## Project Structure

```text
.
├── index.html                  # App entry point, metadata, modal/toast containers
├── package.json                # npm scripts and dependencies
├── package-lock.json           # Locked npm dependency tree
├── vercel.json                 # Vercel Vite build and dist output configuration
├── vite.config.js              # Vite configuration (base "/", port 3000)
├── public/
│   └── favicon.svg             # Application icon
├── reference/                  # Reference curriculum snapshots used for parity checks
├── scripts/
│   └── validate-data.mjs       # Validates all 13 curriculum configurations and parity checks
├── src/
│   ├── data/                   # Separated curriculum catalogs, sequences, and validation logic
│   │   ├── constants.js
│   │   ├── courseCatalog.js
│   │   ├── csSequences.js
│   │   ├── cseSequences.js
│   │   ├── eeeSequences.js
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

# Validate all 13 CS, CSE, and EEE curriculum configurations
npm run validate

# Build the production bundle into dist/
npm run build

# Preview the production build locally
npm run preview
```

## EEE Curriculum Support (BSEEE V3)

- **Single Standard 12-Semester Track (`EEE+STANDARD`):** Selecting `EEE` during onboarding or from any major switcher loads `EEE+STANDARD` immediately without ENG091/MAT092 placement steps, foundation waivers, or non-credit GenEd labels.
- **46 Curriculum Nodes Across 12 Semesters:** Matches the official `BSEEE V3` recommended sequence table (`Sem 1` to `Sem 12`), including `3rd Semester (RS)` marked as the Residential Semester, split Semester 8 cells `EEE 382` and `EEE 383`, four editable `GED` slots (`Art, Humanities`, `Social Science`, `ECST`, and `Open Elective`), four editable `Program Elective I–IV` slots, and the three-semester `EEE 499P / EEE 499D / EEE 499C` project sequence.
- **Combined Theory + Lab Nodes:** Paired theory and lab codes printed in the same V3 table cell are modeled as single curriculum nodes verbatim (for example `PHY 111 + PHY111IL`, `EEE 101 + EEE 101L`, `EEE 103 + EEE 103IL`, and `EEE 203 + EEE 203L` through `EEE 373 + EEE 373L`).
- **Unprinted Credits, Titles, and Prerequisites:** Because the `BSEEE V3` sequence sheet prints no credit counts, course titles, or prerequisite arrows, all 46 EEE nodes currently store `credits: null` (`creditVerified: false`), `title: null`, and empty prerequisite lists (`hp: []`, `sp: []`), with UI notices making this clear.

## Data Architecture

- **Separated Department Catalogs (`src/data/courseCatalog.js`):** `CS_COURSE_CATALOG`, `CSE_COURSE_CATALOG`, and `EEE_COURSE_CATALOG` are kept strictly isolated so course definitions and credit provenance never cross-contaminate across departments.
- **Program Sequences & Placement Validation (`src/data/constants.js`, `src/data/sequenceService.js`):**
  - `getAllConfigPairs()` defines the 13 valid configurations (`6 CS + 6 CSE` ENG/MAT tracks plus `EEE+STANDARD`) instead of a naive cross product.
  - `isValidMajorPlacementPair()` enforces that `CS`/`CSE` accept only the six ENG/MAT placements while `EEE` accepts only `STANDARD`.
  - Sequence definitions live in `csSequences.js`, `cseSequences.js`, and `eeeSequences.js` (`EEE_PROGRAM_META`, hard prerequisites, and soft prerequisites), resolved via `PROGRAM_REGISTRY` in `sequenceService.js`.
- **Schema & Persistence (`src/ui/storage.js`):** `CURRENT_SCHEMA_VERSION` is `5` (`bracu-course-tracker-v2`), storing isolated progress per configuration key (`done`, `text`, `waived`, and `plan`) and tracking per-major `lastPlacements` for seamless CS/CSE/EEE switching. Upgrading from v3 -> v4 preserves all existing CS and CSE progress untouched; upgrading from v4 -> v5 resets only `EEE+STANDARD` due to the curriculum replacement from the obsolete schedule to `BSEEE V3` (with a one-time notice) while keeping all CS and CSE progress intact.
- **Automated Validation (`scripts/validate-data.mjs`):** Checks all 13 configurations for reference HTML parity (`CS` & `CSE`), acyclic prerequisite graphs, strictly earlier semester ordering for hard prerequisites, valid endpoint references, and credit provenance policy compliance.

## Credit-Provenance Policy

Course credit totals in every view follow a strict provenance rule—no missing credits, titles, or prerequisites are ever estimated or fabricated:

- **Verified-Only Totals:** Summary counters and semester planner totals sum only nodes marked `creditVerified: true` with a numeric `credits` value and explicitly count remaining unverified nodes (`unverifiedCourseCount`).
- **CS & CSE Provenance:** `CSE400` carries `4` confirmed credits (`creditSource: "confirmed_by_project_owner"`); `ENG091` and `MAT092` carry `0` verified credits; `Pre-Thesis I` and `Pre-Thesis II` are tracked as non-course milestones (`credits: null`); deferred `CSE400_EXP` and unprinted CS/CSE course credits remain unverified (`credits: null`).
- **EEE (`BSEEE V3`) Provenance & Contributing Verified Data:** The official `BSEEE V3` sequence sheet does not print credit values, course titles, or prerequisites, so all 46 EEE nodes remain `creditVerified: false` (`credits: null`) with `0` prerequisite edges. Contributors with an official BRAC University BSEEE V3 syllabus or catalog can populate verified numeric credits (setting `creditVerified: true` and `creditSource`), official course titles, or verified `hp`/`sp` edges directly in `src/data/courseCatalog.js` and `src/data/eeeSequences.js`.

## Academic Information Disclaimer

This project is an independent academic planning tool and is not an official BRAC University application. Students should verify course requirements and academic regulations with the university's official sources before making registration decisions.

## Contributing and License

Contributions, bug fixes, and verified curriculum updates are welcome via pull requests. Before submitting changes, please run `npm run validate`, `npm test`, and `npm run build` to ensure curriculum integrity and tests pass.

This project is licensed under the MIT License. See [LICENSE](./LICENSE) for details.
