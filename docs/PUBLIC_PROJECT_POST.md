# SchemeSaathi AI — Public Project Post

## LinkedIn / portfolio post

I built **SchemeSaathi AI**, an independent web app that helps people in Uttar Pradesh explore selected government schemes and public opportunities in one place.

Finding a relevant scheme can take time: information is spread across portals, eligibility rules can be hard to understand, and applicants may not know which documents to prepare. SchemeSaathi brings these first steps together in a simple interface. It helps users create a profile, browse schemes, review a preliminary eligibility check, prepare a document checklist, save schemes, and open the relevant official portals.

### What the app includes

- **Scheme discovery:** Browse selected education scholarships and schemes such as PM-KISAN and PMEGP, with recommendations informed by a saved profile.
- **Preliminary eligibility guidance:** Review which listed conditions appear to match and which details still need checking.
- **Document checklists:** Organize documents to prepare for an application.
- **Saved schemes and dashboard:** Keep selected schemes together for later reference.
- **AI chat:** Ask general questions in a chat interface. English is the default; users can ask for Hindi or Hinglish replies. The app has an optional Groq-compatible model integration.
- **Public opportunities:** Browse available job and scheme notices from supported public sources, with links back to original notices.
- **English and Hindi interface:** Switch the app interface language while browsing.

### How it is built

- **Frontend:** Next.js and TypeScript
- **Backend:** Python and FastAPI
- **Data and retrieval:** Curated scheme data, local retrieval, and JSON storage for local use
- **Optional hosted storage:** PostgreSQL
- **AI provider integration:** OpenAI-compatible chat completions endpoint; configured for Groq

The project is designed to make discovery and preparation easier. It is **not a government service**, and its preliminary checks do not determine eligibility. Government departments make final decisions. Scheme details, deadlines, document requirements, and notices should always be confirmed on the official portal linked in the app. Coverage is currently limited to selected schemes and supported public sources, and external listings can be incomplete or unavailable.

### Run locally

From the project folder on Windows:

```powershell
.\setup.ps1
.\start.ps1
```

Then open `http://localhost:3000`. The optional AI integration needs the backend environment variables `LLM_API_KEY`, `LLM_BASE_URL`, and `LLM_MODEL`; keep API keys private and never include them in a public post or repository.

**Repository:** [Add your public GitHub link here]

Built as an independent project to make government scheme discovery a little easier to navigate.

#Nextjs #FastAPI #Python #TypeScript #AI #Groq #GovTech #WebDevelopment #India
