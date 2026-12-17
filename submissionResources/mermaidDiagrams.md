# Mermaid Diagrams

## 1. State machine

```mermaid
stateDiagram-v2
    [*] --> CREATED
    CREATED --> FUNDED: client or provider deposits
    FUNDED --> ACTIVE: both parties funded
    CREATED --> DECLINED: provider declines (client refunded)
    FUNDED --> DECLINED: provider declines (client refunded)
    ACTIVE --> BREACHED: 3 consecutive breaches
    ACTIVE --> SUCCESS: SLA period elapsed
    ACTIVE --> DISPUTED: party opens dispute
    DISPUTED --> RESOLVED: arbitrator resolves
    BREACHED --> [*]
    SUCCESS --> [*]
    RESOLVED --> [*]
    DECLINED --> [*]
```

## 2. Component interaction

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant Backend
    participant Contract
    participant Oracle

    User->>Frontend: Connect wallet and sign login message
    Frontend->>Backend: POST /api/auth/wallet-login
    Backend-->>Frontend: JWT token
    User->>Frontend: Create SLA
    Frontend->>Contract: SLAFactory.createSLA(...)
    Frontend->>Contract: SLAContract.depositClientFunds()
    Frontend->>Backend: POST /api/sla
    User->>Frontend: Provider accepts
    Frontend->>Contract: SLAContract.depositProviderStake()
    Oracle->>Contract: updateMetric(value)
    Contract-->>Backend: MetricUpdated event
    Backend-->>Frontend: WebSocket METRIC_UPDATE
    Contract-->>User: Settlement payout on breach or success
```

## 3. Oracle loop

```mermaid
flowchart TD
    A[Oracle tick] --> B[Read deployed SLAs from factory]
    B --> C{Status ACTIVE?}
    C -- yes --> D[Submit metric reading]
    D --> E[Record metric in database]
    C -- no --> F[Skip]
    G[Deadline tick] --> H{Period elapsed?}
    H -- yes --> I[checkDeadline settlement]
    H -- no --> F
```

## 4. Real-time update flow

```mermaid
flowchart LR
    Oracle[Oracle service] --> Contract[SLAContract]
    Contract --> Events[Contract events]
    Events --> Backend[Backend WebSocket server]
    Backend --> UI[React frontend]
```

## 5. Data storage

```mermaid
flowchart TD
    Backend[Backend] --> DB[(backend/data/db.json)]
    DB --> SLAs[sla_records]
    DB --> Metrics[metrics_data]
    DB --> Events[sla_events]
    DB --> Devices[esp32_devices]
```
