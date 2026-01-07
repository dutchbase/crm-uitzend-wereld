# Entity Relationship Diagram

## Overview

This document provides a visual representation of the database schema relationships for the Atomic CRM recruitment platform.

## Complete ER Diagram

```mermaid
erDiagram
    candidates ||--o{ candidate_branches : has
    candidates ||--o{ candidate_professions : has
    candidates ||--o{ candidate_tags : has
    candidates ||--o{ candidate_status_history : has
    candidates ||--o{ candidate_visibility : has
    candidates ||--o{ crm_activities : generates
    
    branches ||--o{ candidate_branches : categorizes
    branches ||--o{ professions : contains
    branches ||--o{ vacancies : categorizes
    branches }o--o| branches : parent_of
    
    professions ||--o{ candidate_professions : qualifies
    professions ||--o{ vacancies : requires
    
    candidate_statuses ||--o{ candidate_status_history : tracks
    
    crm_companies ||--o{ vacancies : posts
    crm_companies ||--o{ candidate_visibility : views
    
    tags ||--o{ candidate_tags : labels
    
    deals ||--o{ crm_activities : generates
    
    candidates {
        uuid id PK
        text first_name
        text last_name
        text email
        text phone
        text location_country
        text location_region
        text location_city
        text linkedin_url
        text cv_url
        enum availability
        numeric rate_indication
        text source
        text notes
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at
    }
    
    crm_companies {
        uuid id PK
        text name
        enum company_type
        uuid_array allowed_branches
        uuid_array allowed_professions
        text contact_email
        text contact_phone
        text website
        text notes
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }
    
    vacancies {
        uuid id PK
        uuid company_id FK
        text title
        text description
        uuid branch_id FK
        uuid profession_id FK
        text location_country
        text location_region
        text location_city
        boolean is_remote
        integer required_count
        numeric min_rate
        numeric max_rate
        date start_date
        date end_date
        date application_deadline
        enum status
        timestamptz created_at
        timestamptz updated_at
        timestamptz closed_at
    }
    
    branches {
        uuid id PK
        text name UK
        text description
        uuid parent_id FK
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }
    
    professions {
        uuid id PK
        text name UK
        text description
        uuid branch_id FK
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }
    
    candidate_statuses {
        uuid id PK
        text name UK
        text description
        text color
        integer sort_order
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }
    
    candidate_visibility {
        uuid id PK
        uuid candidate_id FK
        uuid company_id FK
        enum visibility_level
        timestamptz unlocked_at
        uuid unlocked_by
        text unlock_reason
        timestamptz created_at
        timestamptz updated_at
    }
    
    crm_activities {
        uuid id PK
        enum entity_type
        uuid entity_id
        enum activity_type
        text summary
        text description
        jsonb metadata
        uuid created_by
        uuid assigned_to
        timestamptz created_at
        timestamptz due_date
        timestamptz completed_at
    }
    
    candidate_branches {
        uuid candidate_id PK_FK
        uuid branch_id PK_FK
        timestamptz created_at
    }
    
    candidate_professions {
        uuid candidate_id PK_FK
        uuid profession_id PK_FK
        integer years_experience
        boolean is_primary
        timestamptz created_at
    }
    
    candidate_tags {
        uuid candidate_id PK_FK
        bigint tag_id PK_FK
        timestamptz created_at
    }
    
    candidate_status_history {
        uuid id PK
        uuid candidate_id FK
        uuid status_id FK
        uuid changed_by
        text notes
        timestamptz created_at
    }
    
    tags {
        bigint id PK
        text name UK
        text color
    }
    
    deals {
        bigint id PK
        text name
        bigint company_id FK
        text order_number
        numeric hourly_rate
        integer hours_per_week
        date start_date
        date end_date
        text invoice_reference
        text payment_status
    }
```

## Core Entities Diagram

```mermaid
graph TB
    subgraph core [Core Entities]
        C[Candidates]
        V[Vacancies]
        CO[CRM Companies]
        D[Deals]
    end
    
    subgraph taxonomy [Taxonomy]
        B[Branches]
        P[Professions]
        S[Candidate Statuses]
        T[Tags]
    end
    
    subgraph tracking [Tracking]
        CV[Candidate Visibility]
        CSH[Status History]
        A[CRM Activities]
    end
    
    C --> B
    C --> P
    C --> S
    C --> T
    C --> CV
    C --> CSH
    C --> A
    
    V --> CO
    V --> B
    V --> P
    
    CO --> CV
    
    D --> A
```

## Data Flow Diagram

```mermaid
flowchart LR
    subgraph intake [Candidate Intake]
        L[Lead Source]
        C[Candidate Created]
        SH[Status: New Lead]
    end
    
    subgraph enrichment [Enrichment]
        BP[Add Branches/Professions]
        TG[Add Tags]
        NT[Add Notes]
    end
    
    subgraph sharing [Agency Sharing]
        RD[Redacted View]
        UL[Unlock Request]
        SH2[Full Visibility]
    end
    
    subgraph placement [Placement]
        VC[Match to Vacancy]
        DL[Create Deal]
        PL[Status: Placed]
    end
    
    L --> C --> SH
    SH --> BP --> TG --> NT
    NT --> RD --> UL --> SH2
    SH2 --> VC --> DL --> PL
```

## Visibility Flow

```mermaid
sequenceDiagram
    participant Agency
    participant System
    participant Admin
    participant Candidate
    
    Agency->>System: Request candidate list
    System->>Agency: Return redacted view
    Note over Agency: Sees: Initial, Country, Rate
    Note over Agency: Hidden: Name, Email, Phone
    
    Agency->>System: Request unlock
    System->>Admin: Notify unlock request
    Admin->>System: Approve unlock
    System->>Agency: Grant full visibility
    Note over Agency: Now sees all data
    
    System->>Candidate: Log activity
```

## Status Workflow

```mermaid
stateDiagram-v2
    [*] --> NewLead: Candidate Created
    NewLead --> Contacted: Initial Contact
    Contacted --> Qualified: Qualification Complete
    Qualified --> InterviewScheduled: Schedule Interview
    InterviewScheduled --> Submitted: Submit to Agency
    Submitted --> Placed: Agency Accepts
    Placed --> OnAssignment: Start Work
    OnAssignment --> AssignmentComplete: End Assignment
    AssignmentComplete --> [*]
    
    Contacted --> Inactive: No Response
    Qualified --> Inactive: Not Interested
    Submitted --> Inactive: Rejected
    
    NewLead --> Blacklisted: Violation
    Contacted --> Blacklisted: Violation
```

## Table Relationships Summary

| Parent Table | Child Table | Relationship | Cardinality |
|-------------|-------------|--------------|-------------|
| candidates | candidate_branches | has | 1:N |
| candidates | candidate_professions | has | 1:N |
| candidates | candidate_tags | has | 1:N |
| candidates | candidate_status_history | has | 1:N |
| candidates | candidate_visibility | has | 1:N |
| branches | candidate_branches | categorizes | 1:N |
| branches | professions | contains | 1:N |
| branches | vacancies | categorizes | 1:N |
| branches | branches | parent_of | 1:N (self-ref) |
| professions | candidate_professions | qualifies | 1:N |
| professions | vacancies | requires | 1:N |
| candidate_statuses | candidate_status_history | tracks | 1:N |
| crm_companies | vacancies | posts | 1:N |
| crm_companies | candidate_visibility | views | 1:N |
| tags | candidate_tags | labels | 1:N |

## Polymorphic Relationships

The `crm_activities` table uses polymorphic associations:

```mermaid
graph TD
    A[crm_activities]
    A -->|entity_type=candidate| C[candidates]
    A -->|entity_type=vacancy| V[vacancies]
    A -->|entity_type=deal| D[deals]
    A -->|entity_type=company| CO[crm_companies]
```

**Query Example:**
```sql
SELECT * FROM crm_activities 
WHERE entity_type = 'candidate' 
AND entity_id = '[candidate-uuid]';
```

## Index Strategy

```mermaid
graph LR
    subgraph lookup [Lookup Indexes]
        E[Email Index]
        P[Phone Index]
        N[Name FTS Index]
    end
    
    subgraph filter [Filter Indexes]
        C[Country Index]
        A[Availability Index]
        S[Status Index]
        D[Deleted Partial Index]
    end
    
    subgraph array [Array Indexes GIN]
        AB[Allowed Branches]
        AP[Allowed Professions]
        M[Metadata JSONB]
    end
```

## Related Documentation

- [Database Schema](./database-schema.md) - Detailed table definitions
- [Phase 2 Development Plan](../dev-plans/phase-2-database-schema.md) - Implementation plan
- [Phase 3 RLS Policies](../dev-plans/phase-3-row-level-security.md) - Security policies
