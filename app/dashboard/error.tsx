"use client";
// @featuretrace:notifications — NOT-5: a crash inside the dashboard shows the same safe page, inside the sidebar and header.
// Layer: frontend
// Data flow: render error under app/dashboard → this boundary (the dashboard layout stays) → app/error.tsx's page (global)
// Related: app/error.tsx
// Tests: tests/api/error-pages.test.ts
export { default } from "../error";
