# Phase 5: Frontend Customization

**Duration:** 3 weeks  
**Prerequisites:** Phase 3 complete (RLS policies working)  
**Dependencies:** Phase 2 & 3 (schema and permissions must exist)

## Objectives

1. Create candidate list and detail views
2. Build vacancy management interface
3. Implement matching UI
4. Create activity logging components
5. Build taxonomy management (admin)
6. Implement unlock request workflow
7. Extend Atomic CRM navigation and layout

## Success Criteria

- [ ] Candidate list view with filters and export
- [ ] Candidate detail view with activities and redaction
- [ ] Vacancy creation and management working
- [ ] Matching interface shows relevant candidates
- [ ] Activity logging (calls, emails, notes) functional
- [ ] Taxonomy management (branches, professions, statuses) working
- [ ] Unlock request/approval workflow complete
- [ ] Navigation updated with new sections
- [ ] All views respect RLS policies
- [ ] Responsive design on mobile/tablet

---

## Overview of Atomic CRM Structure

**Atomic CRM uses:**
- **React** (Vite)
- **React Router** for navigation
- **React Admin** for data management
- **shadcn/ui** for components
- **Supabase** client for data access
- **TanStack Query** (React Query) for data fetching

**Directory Structure:**
```
src/
├── components/        # Reusable components
├── pages/            # Page components (routes)
├── providers/        # Auth, data providers
├── types/            # TypeScript types
├── lib/              # Utilities and helpers
└── App.tsx           # Main app component
```

---

## Step 5.1: Set Up TypeScript Types

### Create Type Definitions

`src/types/candidates.ts`:

```typescript
export type CandidateAvailability = 
  | 'immediately'
  | 'within_1_month'
  | 'within_3_months'
  | 'not_available'
  | 'unknown';

export type VisibilityLevel = 'redacted' | 'shared';

export interface Candidate {
  id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  location_country: string | null;
  location_region: string | null;
  location_city: string | null;
  linkedin_url: string | null;
  cv_url: string | null;
  availability: CandidateAvailability;
  rate_indication: number | null;
  source: string | null;
  notes: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface CandidateFull extends Candidate {
  branches: string[];
  professions: string[];
  tags: string[];
  current_status: string | null;
  is_redacted?: boolean;
}

export interface Branch {
  id: string;
  name: string;
  description: string | null;
  parent_id: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Profession {
  id: string;
  name: string;
  description: string | null;
  branch_id: string | null;
  is_active: boolean;
  created_at: string;
}

export interface CandidateStatus {
  id: string;
  name: string;
  description: string | null;
  color: string | null;
  sort_order: number;
  is_active: boolean;
}

export interface CandidateVisibility {
  id: string;
  candidate_id: string;
  company_id: string;
  visibility_level: VisibilityLevel;
  unlocked_at: string | null;
  unlocked_by: string | null;
  unlock_reason: string | null;
  created_at: string;
}
```

`src/types/vacancies.ts`:

```typescript
export type VacancyStatus = 'open' | 'paused' | 'closed' | 'cancelled';

export interface Vacancy {
  id: string;
  company_id: string;
  title: string;
  description: string | null;
  branch_id: string | null;
  profession_id: string | null;
  location_country: string | null;
  location_region: string | null;
  location_city: string | null;
  is_remote: boolean;
  required_count: number;
  min_rate: number | null;
  max_rate: number | null;
  start_date: string | null;
  end_date: string | null;
  application_deadline: string | null;
  status: VacancyStatus;
  created_at: string;
  updated_at: string;
}
```

`src/types/activities.ts`:

```typescript
export type ActivityType = 
  | 'call'
  | 'email'
  | 'note'
  | 'status_change'
  | 'meeting'
  | 'task'
  | 'unlock_request'
  | 'unlock_granted';

export type EntityType = 'candidate' | 'vacancy' | 'deal' | 'company';

export interface Activity {
  id: string;
  entity_type: EntityType;
  entity_id: string;
  activity_type: ActivityType;
  summary: string;
  description: string | null;
  metadata: Record<string, any>;
  created_by: string | null;
  assigned_to: string | null;
  created_at: string;
  due_date: string | null;
  completed_at: string | null;
}
```

---

## Step 5.2: Create Supabase Data Hooks

### Candidate Hooks

`src/hooks/useCandidates.ts`:

```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { Candidate, CandidateFull } from '@/types/candidates';

export function useCandidates(filters?: {
  branch?: string;
  profession?: string;
  status?: string;
  search?: string;
}) {
  return useQuery({
    queryKey: ['candidates', filters],
    queryFn: async () => {
      let query = supabase
        .from('candidates_full')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (filters?.search) {
        query = query.or(`first_name.ilike.%${filters.search}%,last_name.ilike.%${filters.search}%,email.ilike.%${filters.search}%`);
      }
      
      if (filters?.branch) {
        query = query.contains('branches', [filters.branch]);
      }
      
      if (filters?.profession) {
        query = query.contains('professions', [filters.profession]);
      }
      
      if (filters?.status) {
        query = query.eq('current_status', filters.status);
      }
      
      const { data, error } = await query;
      
      if (error) throw error;
      return data as CandidateFull[];
    },
  });
}

export function useCandidate(id: string) {
  return useQuery({
    queryKey: ['candidate', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('candidates_full')
        .select('*')
        .eq('id', id)
        .single();
      
      if (error) throw error;
      return data as CandidateFull;
    },
    enabled: !!id,
  });
}

export function useCreateCandidate() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (candidate: Partial<Candidate>) => {
      const { data, error } = await supabase
        .from('candidates')
        .insert(candidate)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['candidates'] });
    },
  });
}

export function useUpdateCandidate() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<Candidate> }) => {
      const { data, error } = await supabase
        .from('candidates')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['candidates'] });
      queryClient.invalidateQueries({ queryKey: ['candidate', variables.id] });
    },
  });
}

export function useSoftDeleteCandidate() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('candidates')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['candidates'] });
    },
  });
}
```

### Similar hooks for vacancies, activities, taxonomy

Create:
- `src/hooks/useVacancies.ts`
- `src/hooks/useActivities.ts`
- `src/hooks/useTaxonomy.ts`

---

## Step 5.3: Candidate List Page

### Create Candidate List Component

`src/pages/candidates/CandidateListPage.tsx`:

```typescript
import { useState } from 'react';
import { useCandidates } from '@/hooks/useCandidates';
import { CandidateFilters } from '@/components/candidates/CandidateFilters';
import { CandidateTable } from '@/components/candidates/CandidateTable';
import { Button } from '@/components/ui/button';
import { Download, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { exportCandidatesToCSV } from '@/lib/export';

export function CandidateListPage() {
  const [filters, setFilters] = useState({});
  const { data: candidates, isLoading } = useCandidates(filters);
  
  const handleExport = () => {
    if (candidates) {
      exportCandidatesToCSV(candidates);
    }
  };
  
  return (
    <div className="container mx-auto py-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Candidates</h1>
        <div className="flex gap-2">
          <Button onClick={handleExport} variant="outline">
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
          <Link to="/candidates/new">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add Candidate
            </Button>
          </Link>
        </div>
      </div>
      
      <CandidateFilters filters={filters} onChange={setFilters} />
      
      <CandidateTable 
        candidates={candidates || []} 
        isLoading={isLoading} 
      />
    </div>
  );
}
```

### Candidate Filters Component

`src/components/candidates/CandidateFilters.tsx`:

```typescript
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { useBranches, useProfessions, useStatuses } from '@/hooks/useTaxonomy';

interface CandidateFiltersProps {
  filters: any;
  onChange: (filters: any) => void;
}

export function CandidateFilters({ filters, onChange }: CandidateFiltersProps) {
  const { data: branches } = useBranches();
  const { data: professions } = useProfessions();
  const { data: statuses } = useStatuses();
  
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      <Input
        placeholder="Search candidates..."
        value={filters.search || ''}
        onChange={(e) => onChange({ ...filters, search: e.target.value })}
      />
      
      <Select
        value={filters.branch || ''}
        onValueChange={(value) => onChange({ ...filters, branch: value })}
      >
        <option value="">All Branches</option>
        {branches?.map((branch) => (
          <option key={branch.id} value={branch.name}>
            {branch.name}
          </option>
        ))}
      </Select>
      
      <Select
        value={filters.profession || ''}
        onValueChange={(value) => onChange({ ...filters, profession: value })}
      >
        <option value="">All Professions</option>
        {professions?.map((profession) => (
          <option key={profession.id} value={profession.name}>
            {profession.name}
          </option>
        ))}
      </Select>
      
      <Select
        value={filters.status || ''}
        onValueChange={(value) => onChange({ ...filters, status: value })}
      >
        <option value="">All Statuses</option>
        {statuses?.map((status) => (
          <option key={status.id} value={status.name}>
            {status.name}
          </option>
        ))}
      </Select>
    </div>
  );
}
```

### Candidate Table Component

`src/components/candidates/CandidateTable.tsx`:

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
import { Link } from 'react-router-dom';
import type { CandidateFull } from '@/types/candidates';
import { Eye, EyeOff } from 'lucide-react';

interface CandidateTableProps {
  candidates: CandidateFull[];
  isLoading: boolean;
}

export function CandidateTable({ candidates, isLoading }: CandidateTableProps) {
  if (isLoading) {
    return <div>Loading...</div>;
  }
  
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Email</TableHead>
          <TableHead>Phone</TableHead>
          <TableHead>Location</TableHead>
          <TableHead>Availability</TableHead>
          <TableHead>Rate</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {candidates.map((candidate) => (
          <TableRow key={candidate.id}>
            <TableCell>
              <Link 
                to={`/candidates/${candidate.id}`}
                className="text-blue-600 hover:underline flex items-center gap-2"
              >
                {candidate.is_redacted && (
                  <EyeOff className="h-4 w-4 text-gray-400" />
                )}
                {candidate.first_name} {candidate.last_name}
              </Link>
            </TableCell>
            <TableCell>
              {candidate.is_redacted ? '***' : candidate.email}
            </TableCell>
            <TableCell>
              {candidate.is_redacted ? '***' : candidate.phone}
            </TableCell>
            <TableCell>
              {candidate.location_region}, {candidate.location_country}
            </TableCell>
            <TableCell>
              <Badge variant="outline">
                {candidate.availability.replace('_', ' ')}
              </Badge>
            </TableCell>
            <TableCell>
              €{candidate.rate_indication}/hr
            </TableCell>
            <TableCell>
              {candidate.current_status && (
                <Badge>{candidate.current_status}</Badge>
              )}
            </TableCell>
            <TableCell>
              <Link to={`/candidates/${candidate.id}`}>
                <Eye className="h-4 w-4" />
              </Link>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
```

---

## Step 5.4: Candidate Detail Page

### Create Candidate Detail Component

`src/pages/candidates/CandidateDetailPage.tsx`:

```typescript
import { useParams } from 'react-router-dom';
import { useCandidate } from '@/hooks/useCandidates';
import { CandidateProfile } from '@/components/candidates/CandidateProfile';
import { ActivityTimeline } from '@/components/activities/ActivityTimeline';
import { UnlockRequestDialog } from '@/components/candidates/UnlockRequestDialog';
import { Button } from '@/components/ui/button';
import { Unlock, Edit } from 'lucide-react';
import { useState } from 'react';
import { useUserRole } from '@/hooks/useAuth';

export function CandidateDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: candidate, isLoading } = useCandidate(id!);
  const { role } = useUserRole();
  const [showUnlockDialog, setShowUnlockDialog] = useState(false);
  
  if (isLoading) return <div>Loading...</div>;
  if (!candidate) return <div>Candidate not found</div>;
  
  const canRequestUnlock = role === 'agency_user' && candidate.is_redacted;
  const canUnlock = ['admin', 'internal_recruiter'].includes(role);
  
  return (
    <div className="container mx-auto py-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">
          {candidate.first_name} {candidate.last_name}
        </h1>
        <div className="flex gap-2">
          {canRequestUnlock && (
            <Button onClick={() => setShowUnlockDialog(true)}>
              <Unlock className="mr-2 h-4 w-4" />
              Request Unlock
            </Button>
          )}
          {canUnlock && candidate.is_redacted && (
            <Button onClick={() => setShowUnlockDialog(true)}>
              <Unlock className="mr-2 h-4 w-4" />
              Unlock Candidate
            </Button>
          )}
          <Button variant="outline">
            <Edit className="mr-2 h-4 w-4" />
            Edit
          </Button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <CandidateProfile candidate={candidate} />
        </div>
        <div>
          <ActivityTimeline 
            entityType="candidate" 
            entityId={candidate.id} 
          />
        </div>
      </div>
      
      {showUnlockDialog && (
        <UnlockRequestDialog
          candidate={candidate}
          onClose={() => setShowUnlockDialog(false)}
        />
      )}
    </div>
  );
}
```

### Candidate Profile Component

`src/components/candidates/CandidateProfile.tsx`:

```typescript
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { CandidateFull } from '@/types/candidates';
import { Mail, Phone, MapPin, Linkedin, FileText, Calendar } from 'lucide-react';

interface CandidateProfileProps {
  candidate: CandidateFull;
}

export function CandidateProfile({ candidate }: CandidateProfileProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Contact Information */}
        <div>
          <h3 className="font-semibold mb-2">Contact</h3>
          <div className="space-y-2">
            {candidate.email && (
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-gray-500" />
                <a href={`mailto:${candidate.email}`} className="text-blue-600">
                  {candidate.email}
                </a>
              </div>
            )}
            {candidate.phone && (
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-gray-500" />
                <a href={`tel:${candidate.phone}`}>
                  {candidate.phone}
                </a>
              </div>
            )}
            {candidate.linkedin_url && (
              <div className="flex items-center gap-2">
                <Linkedin className="h-4 w-4 text-gray-500" />
                <a 
                  href={candidate.linkedin_url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-blue-600"
                >
                  LinkedIn Profile
                </a>
              </div>
            )}
          </div>
        </div>
        
        {/* Location */}
        <div>
          <h3 className="font-semibold mb-2">Location</h3>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-gray-500" />
            <span>
              {[candidate.location_city, candidate.location_region, candidate.location_country]
                .filter(Boolean)
                .join(', ')}
            </span>
          </div>
        </div>
        
        {/* Availability */}
        <div>
          <h3 className="font-semibold mb-2">Availability</h3>
          <Badge variant="outline">
            {candidate.availability.replace('_', ' ')}
          </Badge>
        </div>
        
        {/* Rate */}
        {candidate.rate_indication && (
          <div>
            <h3 className="font-semibold mb-2">Hourly Rate</h3>
            <span className="text-lg">€{candidate.rate_indication}/hr</span>
          </div>
        )}
        
        {/* Branches */}
        {candidate.branches.length > 0 && (
          <div>
            <h3 className="font-semibold mb-2">Branches</h3>
            <div className="flex flex-wrap gap-2">
              {candidate.branches.map((branch) => (
                <Badge key={branch} variant="secondary">
                  {branch}
                </Badge>
              ))}
            </div>
          </div>
        )}
        
        {/* Professions */}
        {candidate.professions.length > 0 && (
          <div>
            <h3 className="font-semibold mb-2">Professions</h3>
            <div className="flex flex-wrap gap-2">
              {candidate.professions.map((profession) => (
                <Badge key={profession}>
                  {profession}
                </Badge>
              ))}
            </div>
          </div>
        )}
        
        {/* Tags */}
        {candidate.tags.length > 0 && (
          <div>
            <h3 className="font-semibold mb-2">Tags</h3>
            <div className="flex flex-wrap gap-2">
              {candidate.tags.map((tag) => (
                <Badge key={tag} variant="outline">
                  {tag}
                </Badge>
              ))}
            </div>
          </div>
        )}
        
        {/* Notes */}
        {candidate.notes && (
          <div>
            <h3 className="font-semibold mb-2">Notes</h3>
            <p className="text-sm text-gray-600">{candidate.notes}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
```

---

## Step 5.5: Activity Timeline Component

`src/components/activities/ActivityTimeline.tsx`:

```typescript
import { useActivities } from '@/hooks/useActivities';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { LogActivityDialog } from './LogActivityDialog';
import { useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import type { EntityType } from '@/types/activities';

interface ActivityTimelineProps {
  entityType: EntityType;
  entityId: string;
}

export function ActivityTimeline({ entityType, entityId }: ActivityTimelineProps) {
  const { data: activities } = useActivities({ entityType, entityId });
  const [showLogDialog, setShowLogDialog] = useState(false);
  
  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <CardTitle>Activity</CardTitle>
          <Button size="sm" onClick={() => setShowLogDialog(true)}>
            <Plus className="h-4 w-4 mr-1" />
            Log
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {activities?.map((activity) => (
            <div key={activity.id} className="border-l-2 border-gray-200 pl-4 pb-4">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-semibold text-sm">
                  {activity.activity_type.replace('_', ' ')}
                </span>
                <span className="text-xs text-gray-500">
                  {formatDistanceToNow(new Date(activity.created_at), { addSuffix: true })}
                </span>
              </div>
              <p className="text-sm">{activity.summary}</p>
              {activity.description && (
                <p className="text-sm text-gray-600 mt-1">{activity.description}</p>
              )}
            </div>
          ))}
        </div>
      </CardContent>
      
      {showLogDialog && (
        <LogActivityDialog
          entityType={entityType}
          entityId={entityId}
          onClose={() => setShowLogDialog(false)}
        />
      )}
    </Card>
  );
}
```

---

## Step 5.6: Update Navigation

### Add Candidates Section to Router

`src/App.tsx`:

```typescript
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
import { CandidateListPage } from './pages/candidates/CandidateListPage';
import { CandidateDetailPage } from './pages/candidates/CandidateDetailPage';
import { VacancyListPage } from './pages/vacancies/VacancyListPage';
// ... other imports

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          {/* Existing Atomic CRM routes */}
          <Route index element={<Dashboard />} />
          <Route path="contacts" element={<ContactList />} />
          <Route path="companies" element={<CompanyList />} />
          <Route path="deals" element={<DealList />} />
          
          {/* New Custom Routes */}
          <Route path="candidates" element={<CandidateListPage />} />
          <Route path="candidates/:id" element={<CandidateDetailPage />} />
          <Route path="vacancies" element={<VacancyListPage />} />
          <Route path="vacancies/:id" element={<VacancyDetailPage />} />
          <Route path="matching" element={<MatchingPage />} />
          <Route path="taxonomy" element={<TaxonomyPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
```

### Update Sidebar Navigation

`src/components/layout/Sidebar.tsx`:

```typescript
import { Link, useLocation } from 'react-router-dom';
import { Users, Briefcase, Target, Database, Settings } from 'lucide-react';
import { useUserRole } from '@/hooks/useAuth';

export function Sidebar() {
  const location = useLocation();
  const { role } = useUserRole();
  
  const navigation = [
    { name: 'Dashboard', path: '/', icon: Target },
    { name: 'Candidates', path: '/candidates', icon: Users, roles: ['admin', 'internal_recruiter', 'call_agent', 'agency_user'] },
    { name: 'Vacancies', path: '/vacancies', icon: Briefcase, roles: ['admin', 'internal_recruiter', 'agency_user'] },
    { name: 'Matching', path: '/matching', icon: Target, roles: ['admin', 'internal_recruiter'] },
    { name: 'Companies', path: '/companies', icon: Briefcase, roles: ['admin', 'internal_recruiter'] },
    { name: 'Deals', path: '/deals', icon: Briefcase, roles: ['admin', 'internal_recruiter'] },
    { name: 'Taxonomy', path: '/taxonomy', icon: Database, roles: ['admin'] },
    { name: 'Settings', path: '/settings', icon: Settings },
  ];
  
  return (
    <aside className="w-64 bg-gray-900 text-white">
      <nav className="p-4">
        {navigation
          .filter(item => !item.roles || item.roles.includes(role))
          .map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg mb-2 ${
                location.pathname === item.path
                  ? 'bg-gray-800 text-white'
                  : 'text-gray-300 hover:bg-gray-800'
              }`}
            >
              <item.icon className="h-5 w-5" />
              {item.name}
            </Link>
          ))}
      </nav>
    </aside>
  );
}
```

---

## Step 5.7: Export Functionality

### CSV Export Utility

`src/lib/export.ts`:

```typescript
import type { CandidateFull } from '@/types/candidates';

export function exportCandidatesToCSV(candidates: CandidateFull[]) {
  const headers = [
    'First Name',
    'Last Name',
    'Email',
    'Phone',
    'Location',
    'Availability',
    'Rate',
    'Branches',
    'Professions',
    'Status',
    'Created At',
  ];
  
  const rows = candidates.map(c => [
    c.first_name,
    c.last_name,
    c.email || '',
    c.phone || '',
    [c.location_city, c.location_region, c.location_country].filter(Boolean).join(', '),
    c.availability,
    c.rate_indication || '',
    c.branches.join('; '),
    c.professions.join('; '),
    c.current_status || '',
    new Date(c.created_at).toLocaleDateString(),
  ]);
  
  const csv = [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
  ].join('\n');
  
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `candidates-${new Date().toISOString().split('T')[0]}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
```

---

## Deliverables Checklist

**Components Created:**
- [ ] Candidate list page with filters
- [ ] Candidate detail page with profile
- [ ] Candidate table component
- [ ] Candidate profile component
- [ ] Activity timeline component
- [ ] Activity logging dialog
- [ ] Unlock request dialog
- [ ] Vacancy list page
- [ ] Vacancy detail page
- [ ] Matching page (basic)
- [ ] Taxonomy management pages
- [ ] Updated navigation sidebar

**Functionality:**
- [ ] View candidates (respects RLS)
- [ ] Filter candidates (branch, profession, status)
- [ ] Search candidates
- [ ] View candidate detail
- [ ] Redaction working (agency users see redacted data)
- [ ] Activity logging working
- [ ] Export to CSV working
- [ ] Unlock request/approval working
- [ ] Vacancy creation/management working

**Testing:**
- [ ] Test with each user role
- [ ] Test redaction display
- [ ] Test RLS enforcement
- [ ] Test responsive design

---

## Next Phase

Once Phase 5 is complete, proceed to **Phase 6: Matching Logic**.

**Handoff Requirements:**
- All UI components working
- RLS respected in frontend
- Ready to build matching algorithm
