# Khonshu’s Guidance

A local-first training and habit journal built for a 90-day return to calisthenics, running and tennis. The default calendar runs from Wednesday 6 January to Monday 5 April 2027. Existing saved calendars keep their dates.

## Running the project

Use Node.js 24 and npm. Run these commands from the directory containing package.json.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. Use an HTTP server for this application. Opening a source HTML file directly will not compile TypeScript. Keep the same browser and origin when testing persistence.

| Command | Purpose |
| --- | --- |
| `npm install` | Install dependencies using the supplied package lock |
| `npm ci` | Reproduce the locked install in a clean directory |
| `npm run dev` | Run the development server |
| `npm run typecheck` | Run strict TypeScript checks |
| `npm run lint` | Check the application and tests with ESLint |
| `npm run test` | Run the Vitest business logic and React integration suites |
| `npm run build` | Type-check and compile all six HTML entries into dist |
| `npm run preview` | Serve the existing production build locally |

## GitHub Pages

1. Extract the project and commit the contents of the folder containing package.json at the repository root. Include the hidden .github directory and .gitignore. Keep node_modules, dist and personal backups out of Git.
2. In the repository settings, open Pages and select GitHub Actions as the deployment source.
3. Push to main or manually run the deployment workflow from Actions. The workflow installs dependencies, lints, runs tests, builds and deploys only dist. Update the branch filter if you use a different default branch.
4. Open the deployment URL in the workflow output. Vite uses relative asset links and each page links to its own HTML file, including under a project subdirectory. A catch-all route is unnecessary.

The default name, age, height, starting weight range, targets, dates and workout plan are part of the source. Review src/data/plan.ts and src/pages/Goals.tsx before publishing a public copy. Editing your browser profile does not change those defaults in Git. The example data in tests is synthetic.

## Daily use

- **Dashboard** shows the current local date, countdown or plan status, calendar progress and a separate checklist counter. Switch among training, nutrition and recovery. Before Day 1, the first routine is available to preview. Checking a preview item records it against the displayed day. After the plan ends, the final routine stays available.
- **Routine** has one seven-day strip per plan week. Use the arrows or calendar to cross week boundaries. Its return button selects today or the nearest plan boundary. The training schedule stays aligned to local weekdays. Monday is push, Tuesday the progressive run, Wednesday pull, Thursday easy recovery, Friday legs, Saturday tennis or footwork and Sunday rest.
- **Goals** compares the baseline, most recent logged measurement through today and target. Progress bars compare eligible measurements to the lower target. A text comparison shows distances outside the range. The date-spaced lines appear from two measurements onward. An absent measurement displays a dash. Weight is a flexible target.
- **Chronicle** links calendar milestones to journal dates. Training phases reflect the running progression. Elapsed stages and recorded training sessions are shown separately.
- **Journal** opens on today unless a specific date is in the URL. Valid fields autosave and zero stays distinct from an empty field. Click an older date to edit it. Search becomes available at three saved dates. Averages use only recorded values within the selected plan week. A session counts when every scheduled training item including warm-up is checked on an active day.
- **Settings** includes profile, start and duration, Saturday training, numeric or text targets, units, appearance, backups and resets. Save profile and plan forms before changing categories. Appearance changes apply immediately. Metric values are stored internally. Imperial display converts height to inches, weight to pounds and running distance to miles. Protein stays in grams.

## Data and backups

The only persistent application key is `khonshu.plan.v1`. It belongs to the browser origin, including its port. Paths on the same origin share that storage. New installations do not inherit records from another host, profile, device or local file. There is no account or remote sync. Avoid shared browser profiles, and treat exported JSON as sensitive.

Export JSON from Journal or Settings before switching origins or clearing site data. In the new site, open Settings, select Data, import the file and review the name, dates and record count. Restoring replaces the current local profile and entries. Hold for a second, releasing early to cancel, or focus the confirmation button and press Enter. The same safeguards protect resets. Progress reset keeps preferences and targets. Deleting all data removes only the tracker key.

The importer accepts the earlier start/day/checks/log structure, with or without scheduleVersion 2. Day numbers represent local calendar dates encoded as UTC day indices. Data remains keyed by ISO date and the original exercise IDs. Missing settings receive defaults in memory. Opening a page does not rewrite the original. The next deliberate edit saves version 4. Dates outside the plan remain accessible from Journal after rescheduling.

Invalid files are rejected before replacement. If saved JSON is damaged, the app blocks routine writes and offers a copy of the original for recovery. If storage is unavailable or full, export before navigating away or reloading. JSON backups are unencrypted. Export regularly.

## Architecture

Each root HTML file mounts a dedicated React entry in src/entries. Shared navigation and typed controls are in src/components, views in src/pages, CSS tokens and responsive rules in src/styles, fitness and calendar logic in src/data, and storage handling in src/utils. Tailwind CSS is compiled by its Vite plugin. Inter is bundled from Fontsource and the existing Egyptian panorama is embedded as a separate WebP. Lucide React supplies interface icons. No CDN is needed at runtime.

Interaction feedback uses native controls and CSS transitions for the selected date, checkmarks, switches, the navigation menu and confirmation hold. Reduced motion follows either the system or the app preference.

## License

MIT, copyright 2026 maxrte1. Third-party packages keep their own licenses. The Inter license is included in public/Inter-LICENSE.txt.
