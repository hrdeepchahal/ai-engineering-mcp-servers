# Full-Stack MCP Orchestration Guide

This document defines the "Golden Path" for full-stack feature development using the **NestJS** and **Frontend** MCP servers. Follow these steps to ensure perfect synchronization and production-ready quality.

## The Generation Workflow

### Step 1: Backend Contract (The Source of Truth)
- **Prompt**: *"Use NestJS MCP to generate the {Feature Name} module. Ensure all Zod schemas have human-readable error messages and all controllers are documented with @nestjs/swagger."*
- **Outcome**: A fully operational backend module with a public Swagger specification at `/docs`.

### Step 2: Contract Synchronization
- **Action**: Fetch the Swagger/OpenAPI JSON from the backend.
- **AI Verification**: Compare the Zod schemas in the backend with the generated Swagger DTOs to ensure they align perfectly.

### Step 3: Frontend Implementation (Contract-First)
- **Prompt**: *"Using the provided OpenAPI spec for {Feature Name}, generate the frontend feature using Frontend MCP. Include all API hooks, Zod validation (matching backend messages), and the production-ready UI checklist."*
- **Outcome**: A feature folder in the frontend with perfectly-typed interactions and consistent UX.

---

## Production-Ready UI Checklist

Every generated feature MUST include these elements to be considered "production-ready":

1. **Skeletons (Fetch Phase)**: Show shimmering loaders during initial `isLoading` data fetching.
2. **Button Loading (Action Phase)**: Disable buttons and show a spinner during `isSubmitting` or `isUpdating`.
3. **Disabled States (Condition Phase)**: Disable form submission buttons while data is invalid or being sent to prevent accidental double-clicks.
4. **Human-Readable Toasts**: Use `sonner` for success/error feedback. Error messages must come directly from the Backend `error.message` without modification.
5. **Empty States**: Never show a blank screen when an API returns `[]`. Show a descriptive empty state with a "Create" or "Refresh" action.

---

## Rule Enforcement

- **Validation**: If a backend schema says a name must be `min(2, "Name is too short")`, the frontend schema MUST say exactly the same.
- **Naming**: Use the same object keys throughout. If backend returns `user_id`, the frontend must NOT rename it to `userId` unless a mapper is explicitly requested.
- **Errors**: Standardize on the `{ success: false, error: { message, code, details } }` format defined in the `crossCutting` rules.
