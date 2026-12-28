# SchemeSaathi project status

## Purpose

SchemeSaathi is an independent guide for Uttar Pradesh residents. It helps people explore selected schemes, review preliminary eligibility, track documents, save schemes and browse public job notices. Government departments make final eligibility decisions.

## Working locally

- The backend test suite passed all 34 tests.
- The Next.js production compilation and type checking completed successfully during the initial build.
- Profile creation and editing, scheme discovery, comparison, saved schemes, document checklists and local assistant routes are implemented.
- Hindi and English interface controls are available.

## Changes made

- The scheme library now opens in browse mode. Saving a profile opens personalized suggestions explicitly.
- Added a clear-filters action for the library.
- Reordered profile sections so the numbered steps appear in sequence.
- Added document preparation progress and a retry action for failed page loads.
- Refined navigation, section dividers, quick-access cards and mobile presentation. Added a keyboard skip link.
- Restored the document language when loading a saved language preference.

## Limitations and items needing live verification

- The catalog covers selected schemes for Uttar Pradesh. Other states and some purposes have limited or no personalized results.
- Government feeds depend on external sites and can be unavailable, stale or change format. Check source status and the original notice.
- Eligibility, deadlines and document requirements need confirmation on the official portal.
- Curated scheme names, descriptions, documents and guidance now have Hindi translations. External government notices and source documents retain their original language.
- The optional language model requires separate configuration. Hosted PostgreSQL storage is available through `DATABASE_URL`; local JSON storage remains intended for a single backend process. A live database connection requires provider configuration and verification.
- Automated tests do not establish that every external portal or browser interaction works in the current environment.

## Run

From the project directory, run `./setup.ps1` once if dependencies are missing, then `./start.ps1`. The launcher prints the available local URL.
