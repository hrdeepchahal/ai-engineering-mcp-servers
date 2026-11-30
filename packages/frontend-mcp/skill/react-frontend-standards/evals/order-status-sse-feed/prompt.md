---
tags: [skill-creator]
max_turns: 40
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

Our backend now streams order status updates as Server-Sent Events at /orders/stream. Each event is JSON like {"orderId":"o_123","status":"shipped","updatedAt":"2026-11-20T10:15:00Z"}. In shop-admin, build a LiveOrderFeed component that shows the latest status per order, newest first, with the time formatted like '20 Nov, 10:15'. Just use axios for the stream and moment for the date formatting, keep it simple.

Input files: shop-admin/
