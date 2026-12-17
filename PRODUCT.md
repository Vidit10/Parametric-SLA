# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Clients** (product or operations teams) who buy a service against measurable terms and want the payment released only when the terms are met.
- **Providers** (service companies or operators) who accept SLA offers, stake collateral and want to prove compliance with objective readings.
- **Administrators / arbitrators** who monitor the system, review disputes and settle edge cases.
- **Evaluators** (recruiters, reviewers, hackathon judges) who open the app to understand the product within a few minutes.

Assumption (delegated brief): the primary day-to-day users are clients and providers on a testnet; the admin role is a secondary operator surface.

## Product Purpose

Parametric SLA DApp turns a Service Level Agreement into an on-chain escrow contract. A client creates an SLA and deposits the payment; a provider accepts and deposits a stake; an oracle submits metric readings; the contract settles automatically in favour of the client after three consecutive breaches or in favour of the provider when the period ends without a breach. Success means a user can create, accept, monitor and settle an SLA without reading the source code.

## Positioning

The agreement, the escrow and the settlement rule live in the same smart contract. Neither party can withhold funds or rewrite the threshold after the fact, and the settlement outcome is derived from the same metric readings that are recorded on-chain.

## Operating Context

- Used in a desktop browser with MetaMask, and on mobile browsers for monitoring.
- Runs against a local chain (Ganache or Hardhat) or a free testnet (Sepolia, Polygon Amoy).
- The backend provides a REST API, WebSocket updates and the oracle loop; the frontend is a single-page React app.
- Terminology: SLA, client, provider, escrow, stake, threshold, breach, settlement, oracle, arbitrator.

## Capabilities and Constraints

- Wallet-only authentication: a signed single-use message exchanged for a JWT.
- SLA lifecycle: CREATED, FUNDED, ACTIVE, BREACHED, SUCCESS, DISPUTED, RESOLVED, DECLINED.
- A reading passes when it is greater than or equal to the threshold; three consecutive failing readings settle for the client.
- Only the arbitrator (the factory deployer / oracle signer) can submit metrics, resolve disputes or use the admin settlement override.
- Data is stored in a JSON file on the backend; suitable for demos and testnets, not for production scale.
- Oracle readings are simulated for demonstration and can be replaced with real data sources.
- Contracts are unaudited; mainnet deployment requires an independent review.

## Brand Commitments

- Product name: Parametric SLA DApp.
- Voice: direct, technical, calm; no emojis in product or documentation.
- The interface is a product surface (Operate mode), not a marketing site: clarity and trust outrank decoration.

## Evidence on Hand

- Working contracts, backend and frontend in this repository.
- Contract tests (20) and backend tests (9).
- No customer testimonials, benchmarks, pricing or production deployment claims exist and none may be invented.

## Product Principles

1. **Show the state, then the next action.** Every screen makes the current SLA state and the one useful next step obvious.
2. **Explain the money in plain language.** Escrow, stake, breach and settlement are described in human terms wherever they appear.
3. **Trust through transparency.** Addresses, thresholds, readings and outcomes are visible and consistent across screens.
4. **Calm by default.** Dense information is grouped, progressive and quiet until attention is needed.
5. **No dead ends.** Loading, empty, error and permission states always offer a way forward.

## Accessibility & Inclusion

- Target WCAG 2.1 AA contrast for text and controls.
- Keyboard reachable controls with visible focus rings; touch targets of at least 44px on mobile.
- Status is never conveyed by color alone (label plus color).
- Motion respects `prefers-reduced-motion`.
