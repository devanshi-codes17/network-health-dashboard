# Cisco NetHealth Console (React + TypeScript)

A simulated enterprise network health dashboard built to demonstrate **Design Thinking / UX simplification, secure coding basics, 1,000-device scale, accessibility, and unit testing**.

## Architecture Overview

- **`src/types/network.ts`**: Strongly typed domain models (`Device`, `AlertItem`, `TelemetryPoint`, `UserSession`).
- **`src/utils/simulator.ts`**: Generates 1,000 simulated Cisco devices (`Catalyst`, `ISR`, `Nexus`, `ASA`) and runs a 3-second polling tick that updates metrics and emits threshold alerts.
- **`src/utils/filtering.ts`**: Pure, memoized search and multi-facet filtering (`status`, `type`, `region`).
- **`src/utils/security.ts`**: Input sanitization, login validation, and role-based IP/MAC masking (`admin` vs `viewer`).
- **`src/components/DeviceDrawer.tsx`**: Triage drawer with **Recommended Next Action** guidance and admin-only remediation.
- **`src/components/TelemetryChart.tsx`**: Lightweight SVG sparkline for live fleet latency.

## Key Engineering & UX Decisions

1. **1,000-Device Scale via Virtualization**: Rendering 1,000 DOM rows causes noticeable scroll and filter lag. Using `@tanstack/react-virtual` keeps only ~15–20 rows mounted at any time.
2. **Privacy-Aware RBAC UI**: `viewer` sessions mask internal IP/MAC addresses and disable remediation actions. *(Note: Client-side role checks are for UX demonstration; real RBAC must be enforced server-side.)*
3. **Keyboard-First Triage**: Press `/` to focus search, `ArrowUp`/`ArrowDown` + `Enter` to inspect a device, and `Escape` to close the drawer.
4. **Explicit UX States**: Includes built-in **Simulate Loading** and **Simulate Error** controls in the top bar so reviewers can verify loading, empty-filter, and retry states.

## Quick User Guide

1. Sign in as **Admin** (full visibility & remediation) or **Viewer** (read-only, masked IPs).
2. Use the search bar (`/`) or dropdowns to filter the 1,000-device fleet.
3. Click any row or alert to open the **Device Details** drawer and view the **Recommended Next Action**.

## Running Locally

```bash
npm install
npm run dev
npm test
npm run build
```
