---
tags: [skill-creator]
max_turns: 40
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

In the shop-admin Vite app, add a Products feature: a /products page that lists products (name, price, stock) from GET /products, plus a form on the same page to create a product. Name is required, price must be greater than 0, stock must be a whole number 0 or more. The backend list response looks like { data: [{ id, name, price, stock, createdAt, updatedAt }], total, page, limit }.

Input files: shop-admin/
