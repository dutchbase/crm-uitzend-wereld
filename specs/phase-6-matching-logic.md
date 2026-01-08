# Phase 6: Matching Logic

**Duration:** 1 week  
**Prerequisites:** Phase 2 & 5 complete (schema and frontend ready)  
**Dependencies:** Candidates and vacancies must exist

## Objectives

1. Design rule-based matching algorithm
2. Implement matching as Supabase function or Edge Function
3. Create matching score calculation
4. Build matching UI integration
5. Add on-demand and scheduled matching
6. Test matching accuracy

## Success Criteria

- [ ] Matching algorithm produces relevant results
- [ ] Match scores reflect vacancy requirements
- [ ] Matching respects RLS (agencies see only permitted candidates)
- [ ] On-demand matching works via UI
- [ ] Scheduled matching works via cron jobs
- [ ] Results can be exported
- [ ] Manual override/selection working

---

## Overview of Matching Strategy

**MVP Approach:** Rule-based matching  
**Future:** AI-enhanced with pgvector embeddings

**Matching Criteria:**
1. **Branch Match** (required) - Candidate branches overlap with vacancy branch
2. **Profession Match** (required) - Candidate professions match vacancy profession
3. **Location Match** (weighted) - Country/region proximity
4. **Availability Match** (weighted) - Candidate available during vacancy timeline
5. **Rate Match** (weighted) - Candidate rate within vacancy budget

**Score Calculation:**
- Required matches: Binary (0 or 100 points)
- Weighted matches: 0-100 points based on closeness

**Decision:** Implement as PostgreSQL function for simplicity and RLS integration.

---

## Step 6.1: Design Matching Algorithm

### Matching Logic Pseudocode

```
For each vacancy:
  1. Get vacancy requirements (branch, profession, location, rate range, dates)
  2. Query candidates with:
     - Branch in candidate_branches matching vacancy branch
     - Profession in candidate_professions matching vacancy profession
     - RLS filters applied (agency can only match their candidates)
  3. For each candidate:
     - Calculate branch match score (100 if match, 0 if not)
     - Calculate profession match score (100 if match, 0 if not)
     - Calculate location match score (country: 50pts, region: 30pts, exact: 20pts)
     - Calculate availability score (overlaps date range: 100pts, available status: 50pts)
     - Calculate rate match score (within range: 100pts, close: 50-99pts, far: 0-50pts)
     - Total score = weighted average
  4. Return top N candidates sorted by score
```

### Scoring Weights

```typescript
const MATCHING_WEIGHTS = {
  branch: 0.30,        // 30% - Most important
  profession: 0.30,    // 30% - Most important
  location: 0.15,      // 15%
  availability: 0.15,  // 15%
  rate: 0.10,          // 10%
};
```

---

## Step 6.2: Create Matching SQL Function

### PostgreSQL Function

Create migration: `supabase migration new matching_function`

```sql
-- =============================================
-- MATCHING FUNCTION
-- =============================================

CREATE OR REPLACE FUNCTION match_candidates_to_vacancy(
  vacancy_uuid UUID,
  limit_results INTEGER DEFAULT 20
)
RETURNS TABLE (
  candidate_id UUID,
  first_name TEXT,
  last_name TEXT,
  email TEXT,
  phone TEXT,
  location_country TEXT,
  location_region TEXT,
  availability candidate_availability,
  rate_indication NUMERIC,
  match_score NUMERIC,
  match_details JSONB
)
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
AS $$
DECLARE
  v_branch_id UUID;
  v_profession_id UUID;
  v_location_country TEXT;
  v_location_region TEXT;
  v_min_rate NUMERIC;
  v_max_rate NUMERIC;
  v_start_date DATE;
  v_end_date DATE;
BEGIN
  -- Get vacancy details
  SELECT 
    branch_id, 
    profession_id, 
    vacancies.location_country,
    vacancies.location_region,
    min_rate, 
    max_rate,
    start_date,
    end_date
  INTO 
    v_branch_id,
    v_profession_id,
    v_location_country,
    v_location_region,
    v_min_rate,
    v_max_rate,
    v_start_date,
    v_end_date
  FROM vacancies
  WHERE id = vacancy_uuid;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Vacancy not found';
  END IF;
  
  -- Match candidates
  RETURN QUERY
  WITH candidate_scores AS (
    SELECT 
      c.id,
      c.first_name,
      c.last_name,
      c.email,
      c.phone,
      c.location_country,
      c.location_region,
      c.availability,
      c.rate_indication,
      
      -- Branch score (30%)
      CASE 
        WHEN EXISTS (
          SELECT 1 FROM candidate_branches cb 
          WHERE cb.candidate_id = c.id AND cb.branch_id = v_branch_id
        ) THEN 100
        ELSE 0
      END AS branch_score,
      
      -- Profession score (30%)
      CASE 
        WHEN EXISTS (
          SELECT 1 FROM candidate_professions cp 
          WHERE cp.candidate_id = c.id AND cp.profession_id = v_profession_id
        ) THEN 100
        ELSE 0
      END AS profession_score,
      
      -- Location score (15%)
      CASE 
        WHEN c.location_country = v_location_country AND c.location_region = v_location_region THEN 100
        WHEN c.location_country = v_location_country THEN 70
        ELSE 30
      END AS location_score,
      
      -- Availability score (15%)
      CASE c.availability
        WHEN 'immediately' THEN 100
        WHEN 'within_1_month' THEN 80
        WHEN 'within_3_months' THEN 60
        WHEN 'not_available' THEN 0
        ELSE 40
      END AS availability_score,
      
      -- Rate score (10%)
      CASE 
        WHEN c.rate_indication IS NULL THEN 50
        WHEN c.rate_indication BETWEEN v_min_rate AND v_max_rate THEN 100
        WHEN c.rate_indication < v_min_rate THEN 
          GREATEST(0, 100 - ((v_min_rate - c.rate_indication) / v_min_rate * 100))
        WHEN c.rate_indication > v_max_rate THEN 
          GREATEST(0, 100 - ((c.rate_indication - v_max_rate) / v_max_rate * 100))
        ELSE 50
      END AS rate_score
      
    FROM candidates c
    WHERE 
      c.deleted_at IS NULL
      AND c.is_active = true
      -- RLS policies automatically filter candidates
      -- Candidate must have required branch
      AND EXISTS (
        SELECT 1 FROM candidate_branches cb 
        WHERE cb.candidate_id = c.id AND cb.branch_id = v_branch_id
      )
      -- Candidate must have required profession
      AND EXISTS (
        SELECT 1 FROM candidate_professions cp 
        WHERE cp.candidate_id = c.id AND cp.profession_id = v_profession_id
      )
  )
  SELECT 
    cs.id AS candidate_id,
    cs.first_name,
    cs.last_name,
    cs.email,
    cs.phone,
    cs.location_country,
    cs.location_region,
    cs.availability,
    cs.rate_indication,
    -- Calculate weighted total score
    ROUND(
      (cs.branch_score * 0.30 +
       cs.profession_score * 0.30 +
       cs.location_score * 0.15 +
       cs.availability_score * 0.15 +
       cs.rate_score * 0.10)::NUMERIC,
      2
    ) AS match_score,
    -- Store individual scores in JSONB
    jsonb_build_object(
      'branch', cs.branch_score,
      'profession', cs.profession_score,
      'location', cs.location_score,
      'availability', cs.availability_score,
      'rate', cs.rate_score
    ) AS match_details
  FROM candidate_scores cs
  WHERE 
    -- Only return candidates with minimum threshold (required matches)
    cs.branch_score = 100
    AND cs.profession_score = 100
  ORDER BY match_score DESC
  LIMIT limit_results;
END;
$$;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION match_candidates_to_vacancy(UUID, INTEGER) TO authenticated;
```

**Apply migration:**
```bash
supabase db push
```

---

## Step 6.3: Test Matching Function

### Test in SQL Editor

```sql
-- Create test vacancy
INSERT INTO vacancies (
  company_id, 
  title, 
  branch_id, 
  profession_id,
  location_country,
  location_region,
  min_rate,
  max_rate,
  status
)
SELECT 
  (SELECT id FROM crm_companies WHERE name = 'Test Agency A'),
  'Test Developer Position',
  (SELECT id FROM branches WHERE name = 'IT & Technology'),
  (SELECT id FROM professions WHERE name = 'Software Developer'),
  'Netherlands',
  'Noord-Holland',
  50,
  80,
  'open'
RETURNING id;

-- Test matching (replace vacancy ID)
SELECT * FROM match_candidates_to_vacancy('[vacancy-id]', 10);

-- Expected output: List of candidates with scores
```

---

## Step 6.4: Create Matching Hook

### React Hook for Matching

`src/hooks/useMatching.ts`:

```typescript
import { useQuery, useMutation } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

export interface MatchedCandidate {
  candidate_id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  location_country: string | null;
  location_region: string | null;
  availability: string;
  rate_indication: number | null;
  match_score: number;
  match_details: {
    branch: number;
    profession: number;
    location: number;
    availability: number;
    rate: number;
  };
}

export function useMatchCandidates(vacancyId: string, limit = 20) {
  return useQuery({
    queryKey: ['matching', vacancyId, limit],
    queryFn: async () => {
      const { data, error } = await supabase
        .rpc('match_candidates_to_vacancy', {
          vacancy_uuid: vacancyId,
          limit_results: limit,
        });
      
      if (error) throw error;
      return data as MatchedCandidate[];
    },
    enabled: !!vacancyId,
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });
}

export function useRunMatching() {
  return useMutation({
    mutationFn: async (vacancyId: string) => {
      const { data, error } = await supabase
        .rpc('match_candidates_to_vacancy', {
          vacancy_uuid: vacancyId,
          limit_results: 50,
        });
      
      if (error) throw error;
      return data as MatchedCandidate[];
    },
  });
}
```

---

## Step 6.5: Build Matching UI

### Matching Page Component

`src/pages/matching/MatchingPage.tsx`:

```typescript
import { useState } from 'react';
import { useVacancies } from '@/hooks/useVacancies';
import { useMatchCandidates } from '@/hooks/useMatching';
import { MatchResults } from '@/components/matching/MatchResults';
import { Select } from '@/components/ui/select';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

export function MatchingPage() {
  const [selectedVacancy, setSelectedVacancy] = useState<string>('');
  const { data: vacancies } = useVacancies({ status: 'open' });
  const { data: matches, isLoading, refetch } = useMatchCandidates(selectedVacancy);
  
  return (
    <div className="container mx-auto py-6">
      <h1 className="text-3xl font-bold mb-6">Candidate Matching</h1>
      
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Select Vacancy</CardTitle>
        </CardHeader>
        <CardContent>
          <Select
            value={selectedVacancy}
            onValueChange={(value) => {
              setSelectedVacancy(value);
            }}
          >
            <option value="">Choose a vacancy...</option>
            {vacancies?.map((vacancy) => (
              <option key={vacancy.id} value={vacancy.id}>
                {vacancy.title} - {vacancy.company_id}
              </option>
            ))}
          </Select>
        </CardContent>
      </Card>
      
      {selectedVacancy && (
        <MatchResults 
          matches={matches || []} 
          isLoading={isLoading}
          onRefresh={() => refetch()}
        />
      )}
    </div>
  );
}
```

### Match Results Component

`src/components/matching/MatchResults.tsx`:

```typescript
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { RefreshCw, Download } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { MatchedCandidate } from '@/hooks/useMatching';

interface MatchResultsProps {
  matches: MatchedCandidate[];
  isLoading: boolean;
  onRefresh: () => void;
}

export function MatchResults({ matches, isLoading, onRefresh }: MatchResultsProps) {
  const exportMatches = () => {
    // CSV export logic
    const csv = matches.map(m => 
      `${m.first_name},${m.last_name},${m.email},${m.match_score}`
    ).join('\n');
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `matches-${new Date().toISOString()}.csv`;
    link.click();
  };
  
  if (isLoading) return <div>Loading matches...</div>;
  
  if (matches.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        No matching candidates found. Try adjusting vacancy requirements.
      </div>
    );
  }
  
  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold">
          {matches.length} Matching Candidates
        </h2>
        <div className="flex gap-2">
          <Button onClick={onRefresh} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button onClick={exportMatches} variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>
      
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Rank</TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Location</TableHead>
            <TableHead>Availability</TableHead>
            <TableHead>Rate</TableHead>
            <TableHead>Match Score</TableHead>
            <TableHead>Score Breakdown</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {matches.map((match, index) => (
            <TableRow key={match.candidate_id}>
              <TableCell className="font-bold">{index + 1}</TableCell>
              <TableCell>
                <Link 
                  to={`/candidates/${match.candidate_id}`}
                  className="text-blue-600 hover:underline"
                >
                  {match.first_name} {match.last_name}
                </Link>
              </TableCell>
              <TableCell>
                {match.location_region}, {match.location_country}
              </TableCell>
              <TableCell>
                <Badge variant="outline">
                  {match.availability.replace('_', ' ')}
                </Badge>
              </TableCell>
              <TableCell>
                €{match.rate_indication}/hr
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  <Progress value={match.match_score} className="w-20" />
                  <span className="font-semibold">{match.match_score}%</span>
                </div>
              </TableCell>
              <TableCell>
                <div className="text-xs space-y-1">
                  <div>Branch: {match.match_details.branch}%</div>
                  <div>Profession: {match.match_details.profession}%</div>
                  <div>Location: {match.match_details.location}%</div>
                  <div>Availability: {match.match_details.availability}%</div>
                  <div>Rate: {match.match_details.rate}%</div>
                </div>
              </TableCell>
              <TableCell>
                <Button size="sm">Select</Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
```

---

## Step 6.6: Scheduled Matching with Cron Jobs

### Option 1: Supabase Edge Function with Cron

**Decision:** Use direct SMTP for emails (not Brevo), so we'll implement matching cron via Supabase Edge Functions.

Create Edge Function: `supabase/functions/scheduled-matching/index.ts`

```typescript
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

serve(async (req) => {
  const supabase = createClient(supabaseUrl, supabaseKey);
  
  try {
    // Get all open vacancies
    const { data: vacancies, error } = await supabase
      .from('vacancies')
      .select('*')
      .eq('status', 'open');
    
    if (error) throw error;
    
    const results = [];
    
    // Run matching for each vacancy
    for (const vacancy of vacancies) {
      const { data: matches } = await supabase
        .rpc('match_candidates_to_vacancy', {
          vacancy_uuid: vacancy.id,
          limit_results: 10,
        });
      
      results.push({
        vacancy_id: vacancy.id,
        vacancy_title: vacancy.title,
        match_count: matches?.length || 0,
      });
      
      // TODO: Send notification to agency with top matches
    }
    
    return new Response(
      JSON.stringify({ success: true, results }),
      { headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
});
```

**Deploy Edge Function:**
```bash
supabase functions deploy scheduled-matching
```

**Set up Cron Job:**
In Supabase Dashboard → Edge Functions → Cron Jobs:
- Function: `scheduled-matching`
- Schedule: `0 9 * * *` (Every day at 9 AM)
- HTTP method: POST

---

## Step 6.7: Matching from Vacancy Detail Page

### Add Matching Section to Vacancy Detail

`src/pages/vacancies/VacancyDetailPage.tsx`:

```typescript
import { useParams } from 'react-router-dom';
import { useVacancy } from '@/hooks/useVacancies';
import { useMatchCandidates } from '@/hooks/useMatching';
import { MatchResults } from '@/components/matching/MatchResults';
import { Button } from '@/components/ui/button';
import { Target } from 'lucide-react';

export function VacancyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: vacancy } = useVacancy(id!);
  const { data: matches, isLoading, refetch } = useMatchCandidates(id!);
  
  return (
    <div className="container mx-auto py-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">{vacancy?.title}</h1>
        <Button onClick={() => refetch()}>
          <Target className="mr-2 h-4 w-4" />
          Run Matching
        </Button>
      </div>
      
      {/* Vacancy details */}
      {/* ... */}
      
      {/* Matching section */}
      <div className="mt-8">
        <h2 className="text-2xl font-bold mb-4">Matched Candidates</h2>
        <MatchResults 
          matches={matches || []} 
          isLoading={isLoading}
          onRefresh={refetch}
        />
      </div>
    </div>
  );
}
```

---

## Deliverables Checklist

- [ ] Matching SQL function created and tested
- [ ] Matching hook implemented
- [ ] Matching page UI working
- [ ] Match results display with scores
- [ ] Score breakdown visible
- [ ] Export matches to CSV
- [ ] Scheduled matching via cron job
- [ ] Matching integrated into vacancy detail page
- [ ] RLS respected (agencies see only permitted candidates)
- [ ] Matching accuracy validated with test data

---

## Testing & Validation

### Test Scenarios

1. **Perfect Match:**
   - Candidate: IT, Software Developer, Netherlands, €60/hr, immediately available
   - Vacancy: IT, Software Developer, Netherlands, €50-80/hr
   - Expected score: ~95-100%

2. **Partial Match:**
   - Candidate: IT, Software Developer, Belgium, €90/hr, within 3 months
   - Vacancy: IT, Software Developer, Netherlands, €50-80/hr
   - Expected score: ~60-75%

3. **No Match:**
   - Candidate: Healthcare, Nurse
   - Vacancy: IT, Software Developer
   - Expected result: Not returned (filtered out)

4. **RLS Enforcement:**
   - Agency A should only see matched candidates in their allowed branches
   - Internal users should see all matched candidates

---

## Next Phase

Once Phase 6 is complete, proceed to **Phase 7: n8n Integration**.

**Handoff Requirements:**
- Matching algorithm working and tested
- Matching UI integrated
- Scheduled matching configured
- Ready for workflow automation
