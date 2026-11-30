# routes/

## Purpose

The `routes/` directory contains all **Express route handler modules**.

Each file in this folder maps a group of API endpoints to service calls. Routes are thin — they receive the request, call the appropriate service, and return the response. No business logic lives here.

## Responsibility

- Register URL patterns and HTTP methods
- Pass request data to services
- Return structured JSON responses
- Handle HTTP-level errors (status codes)

## Rules

- ❌ No business logic in route handlers — delegate to `services/`
- ❌ No direct file I/O in routes
- ✅ Each route file handles one domain area (e.g. rules, templates, context)
- ✅ All routes are registered in `core/app.js` or `server.js`

## Planned Files

```
routes/
├── health.js        → GET /health
├── context.js       → GET /auto-context
├── rules.js         → GET /rules
└── templates.js     → GET /templates, GET /templates/:id
```

## Week

This folder skeleton is created in **Week 1, Day 2**. Route modules are added in **Week 1, Day 5** and **Week 3**.
