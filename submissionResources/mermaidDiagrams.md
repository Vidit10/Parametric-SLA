%% Mermaid Diagrams for Parametric SLA DApp

%% 1. State Machine Diagram
```
stateDiagram-v2
    [*] --> CREATED
    CREATED --> FUNDED: Client/Provider deposit
    FUNDED --> ACTIVE: SLA activated
    ACTIVE --> BREACHED: Breach detected
    ACTIVE --> SUCCESS: SLA completed
    BREACHED --> SETTLED: settleSLABreach()
    SUCCESS --> SETTLED: settleSLASuccess()
    SETTLED --> [*]
```

%% 2. Component Interaction Diagram
```
sequenceDiagram
    participant User
    participant Frontend
    participant SmartContract
    participant Oracle
    participant DataAPI

    User->>Frontend: Create/Accept SLA
    Frontend->>SmartContract: Call createSLA/acceptSLA
    Oracle->>SmartContract: updateMetric()
    Oracle->>DataAPI: Fetch metrics
    SmartContract-->>Frontend: Emit events (status/metrics)
    Frontend-->>User: Real-time updates
```

%% 3. Workflow Sequence Diagram
```
sequenceDiagram
    participant Client
    participant Provider
    participant Oracle
    participant Contract
    participant UI

    Client->>UI: Create SLA
    UI->>Contract: createSLA()
    Provider->>UI: Accept/Decline
    UI->>Contract: acceptSLA()/declineSLA()
    Client->>Contract: depositClientFunds()
    Provider->>Contract: depositProviderStake()
    Oracle->>Contract: updateMetric()
    Contract->>UI: Emit status/metric events
    Contract->>UI: Breach/Success event
    UI->>Contract: settleSLABreach()/settleSLASuccess()
    Contract->>Client: Distribute funds
    Contract->>Provider: Distribute funds
```

%% 4. Real-Time Update Flow
```
flowchart TD
    Oracle[Oracle Service] -- Metric Update --> SmartContract
    SmartContract -- Event --> BackendWS[WebSocket Server]
    BackendWS -- Broadcast --> FrontendWS[WebSocket Client]
    FrontendWS -- Update --> UI[React UI]
```

%% 5. Database Interaction
```
flowchart TD
    Backend -- Store Metric --> DB[(PostgreSQL)]
    Backend -- Store Event --> DB
    Backend -- Query SLAs --> DB
    Backend -- Query Metrics --> DB
```
