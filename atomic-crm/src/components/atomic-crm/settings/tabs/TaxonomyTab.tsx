import { useState } from "react";
import {
  useGetList,
  useCreate,
  useUpdate,
  useNotify,
  useRefresh,
} from "ra-core";
import {
  Folder,
  Briefcase,
  Tag,
  Plus,
  Edit,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";

import type { Branch, Profession, CandidateStatus } from "../../types/candidates";

/**
 * Taxonomy Tab
 *
 * Manage branches (industry sectors), professions (job roles),
 * and candidate statuses used throughout the CRM.
 */
export function TaxonomyTab() {
  return (
    <div>
      <div className="mb-6">
        <h3 className="text-lg font-medium">Taxonomy Management</h3>
        <p className="text-sm text-muted-foreground">
          Manage branches, professions, and candidate statuses used throughout
          the CRM.
        </p>
      </div>

      <Tabs defaultValue="branches" className="w-full">
        <TabsList>
          <TabsTrigger value="branches">
            <Folder className="h-4 w-4 mr-2" />
            Branches
          </TabsTrigger>
          <TabsTrigger value="professions">
            <Briefcase className="h-4 w-4 mr-2" />
            Professions
          </TabsTrigger>
          <TabsTrigger value="statuses">
            <Tag className="h-4 w-4 mr-2" />
            Statuses
          </TabsTrigger>
        </TabsList>

        <TabsContent value="branches">
          <BranchesSection />
        </TabsContent>

        <TabsContent value="professions">
          <ProfessionsSection />
        </TabsContent>

        <TabsContent value="statuses">
          <StatusesSection />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// Branches Section
function BranchesSection() {
  const notify = useNotify();
  const refresh = useRefresh();
  const [create] = useCreate();
  const [update] = useUpdate();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Branch | null>(null);
  const [formData, setFormData] = useState({ name: "", description: "" });

  const { data: branches, isLoading } = useGetList<Branch>("branches", {
    pagination: { page: 1, perPage: 100 },
    sort: { field: "name", order: "ASC" },
  });

  const handleOpenCreate = () => {
    setEditingItem(null);
    setFormData({ name: "", description: "" });
    setIsDialogOpen(true);
  };

  const handleOpenEdit = (item: Branch) => {
    setEditingItem(item);
    setFormData({ name: item.name, description: item.description || "" });
    setIsDialogOpen(true);
  };

  const handleSave = async () => {
    try {
      if (editingItem) {
        await update(
          "branches",
          { id: editingItem.id, data: formData, previousData: editingItem },
          { mutationMode: "pessimistic" }
        );
        notify("Branch updated", { type: "success" });
      } else {
        await create("branches", { data: formData });
        notify("Branch created", { type: "success" });
      }
      setIsDialogOpen(false);
      refresh();
    } catch (error) {
      notify("Failed to save branch", { type: "error" });
    }
  };

  const handleToggleActive = async (item: Branch) => {
    try {
      await update(
        "branches",
        { id: item.id, data: { is_active: !item.is_active }, previousData: item },
        { mutationMode: "pessimistic" }
      );
      notify(item.is_active ? "Branch deactivated" : "Branch activated", {
        type: "success",
      });
      refresh();
    } catch (error) {
      notify("Failed to update branch", { type: "error" });
    }
  };

  if (isLoading) {
    return (
      <div className="mt-4 space-y-2">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    );
  }

  return (
    <div className="mt-4">
      <div className="flex justify-between items-center mb-4">
        <h4 className="text-base font-medium">Industry Branches</h4>
        <Button size="sm" onClick={handleOpenCreate}>
          <Plus className="h-4 w-4 mr-1" />
          Add Branch
        </Button>
      </div>

      <div className="border rounded-md divide-y">
        {branches?.map((branch) => (
          <div
            key={branch.id}
            className="flex items-center justify-between p-3"
          >
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium">{branch.name}</span>
                {!branch.is_active && (
                  <span className="text-xs px-2 py-0.5 bg-muted rounded-full text-muted-foreground">
                    Inactive
                  </span>
                )}
              </div>
              {branch.description && (
                <p className="text-sm text-muted-foreground">
                  {branch.description}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Switch
                checked={branch.is_active}
                onCheckedChange={() => handleToggleActive(branch)}
              />
              <Button
                variant="ghost"
                size="icon"
                onClick={() => handleOpenEdit(branch)}
              >
                <Edit className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}

        {branches?.length === 0 && (
          <div className="p-8 text-center text-muted-foreground">
            No branches found. Create your first branch to get started.
          </div>
        )}
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingItem ? "Edit Branch" : "Add Branch"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Name *</Label>
              <Input
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Input
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={!formData.name.trim()}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Professions Section
function ProfessionsSection() {
  const notify = useNotify();
  const refresh = useRefresh();
  const [create] = useCreate();
  const [update] = useUpdate();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Profession | null>(null);
  const [formData, setFormData] = useState({ name: "", description: "" });

  const { data: professions, isLoading } = useGetList<Profession>("professions", {
    pagination: { page: 1, perPage: 100 },
    sort: { field: "name", order: "ASC" },
  });

  const handleOpenCreate = () => {
    setEditingItem(null);
    setFormData({ name: "", description: "" });
    setIsDialogOpen(true);
  };

  const handleOpenEdit = (item: Profession) => {
    setEditingItem(item);
    setFormData({ name: item.name, description: item.description || "" });
    setIsDialogOpen(true);
  };

  const handleSave = async () => {
    try {
      if (editingItem) {
        await update(
          "professions",
          { id: editingItem.id, data: formData, previousData: editingItem },
          { mutationMode: "pessimistic" }
        );
        notify("Profession updated", { type: "success" });
      } else {
        await create("professions", { data: formData });
        notify("Profession created", { type: "success" });
      }
      setIsDialogOpen(false);
      refresh();
    } catch (error) {
      notify("Failed to save profession", { type: "error" });
    }
  };

  const handleToggleActive = async (item: Profession) => {
    try {
      await update(
        "professions",
        { id: item.id, data: { is_active: !item.is_active }, previousData: item },
        { mutationMode: "pessimistic" }
      );
      notify(item.is_active ? "Profession deactivated" : "Profession activated", {
        type: "success",
      });
      refresh();
    } catch (error) {
      notify("Failed to update profession", { type: "error" });
    }
  };

  if (isLoading) {
    return (
      <div className="mt-4 space-y-2">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    );
  }

  return (
    <div className="mt-4">
      <div className="flex justify-between items-center mb-4">
        <h4 className="text-base font-medium">Job Professions</h4>
        <Button size="sm" onClick={handleOpenCreate}>
          <Plus className="h-4 w-4 mr-1" />
          Add Profession
        </Button>
      </div>

      <div className="border rounded-md divide-y">
        {professions?.map((profession) => (
          <div
            key={profession.id}
            className="flex items-center justify-between p-3"
          >
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium">{profession.name}</span>
                {!profession.is_active && (
                  <span className="text-xs px-2 py-0.5 bg-muted rounded-full text-muted-foreground">
                    Inactive
                  </span>
                )}
              </div>
              {profession.description && (
                <p className="text-sm text-muted-foreground">
                  {profession.description}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Switch
                checked={profession.is_active}
                onCheckedChange={() => handleToggleActive(profession)}
              />
              <Button
                variant="ghost"
                size="icon"
                onClick={() => handleOpenEdit(profession)}
              >
                <Edit className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}

        {professions?.length === 0 && (
          <div className="p-8 text-center text-muted-foreground">
            No professions found. Create your first profession to get started.
          </div>
        )}
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingItem ? "Edit Profession" : "Add Profession"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Name *</Label>
              <Input
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Input
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={!formData.name.trim()}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Statuses Section
function StatusesSection() {
  const notify = useNotify();
  const refresh = useRefresh();
  const [create] = useCreate();
  const [update] = useUpdate();

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<CandidateStatus | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    color: "#6b7280",
    sort_order: 0,
  });

  const { data: statuses, isLoading } = useGetList<CandidateStatus>(
    "candidate_statuses",
    {
      pagination: { page: 1, perPage: 100 },
      sort: { field: "sort_order", order: "ASC" },
    }
  );

  const handleOpenCreate = () => {
    setEditingItem(null);
    setFormData({ name: "", description: "", color: "#6b7280", sort_order: 0 });
    setIsDialogOpen(true);
  };

  const handleOpenEdit = (item: CandidateStatus) => {
    setEditingItem(item);
    setFormData({
      name: item.name,
      description: item.description || "",
      color: item.color || "#6b7280",
      sort_order: item.sort_order,
    });
    setIsDialogOpen(true);
  };

  const handleSave = async () => {
    try {
      if (editingItem) {
        await update(
          "candidate_statuses",
          { id: editingItem.id, data: formData, previousData: editingItem },
          { mutationMode: "pessimistic" }
        );
        notify("Status updated", { type: "success" });
      } else {
        await create("candidate_statuses", { data: formData });
        notify("Status created", { type: "success" });
      }
      setIsDialogOpen(false);
      refresh();
    } catch (error) {
      notify("Failed to save status", { type: "error" });
    }
  };

  const handleToggleActive = async (item: CandidateStatus) => {
    try {
      await update(
        "candidate_statuses",
        { id: item.id, data: { is_active: !item.is_active }, previousData: item },
        { mutationMode: "pessimistic" }
      );
      notify(item.is_active ? "Status deactivated" : "Status activated", {
        type: "success",
      });
      refresh();
    } catch (error) {
      notify("Failed to update status", { type: "error" });
    }
  };

  if (isLoading) {
    return (
      <div className="mt-4 space-y-2">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    );
  }

  return (
    <div className="mt-4">
      <div className="flex justify-between items-center mb-4">
        <h4 className="text-base font-medium">Candidate Statuses</h4>
        <Button size="sm" onClick={handleOpenCreate}>
          <Plus className="h-4 w-4 mr-1" />
          Add Status
        </Button>
      </div>

      <div className="border rounded-md divide-y">
        {statuses?.map((status) => (
          <div
            key={status.id}
            className="flex items-center justify-between p-3"
          >
            <div className="flex items-center gap-3 flex-1">
              <div
                className="w-4 h-4 rounded-full"
                style={{ backgroundColor: status.color || "#6b7280" }}
              />
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium">{status.name}</span>
                  {!status.is_active && (
                    <span className="text-xs px-2 py-0.5 bg-muted rounded-full text-muted-foreground">
                      Inactive
                    </span>
                  )}
                </div>
                {status.description && (
                  <p className="text-sm text-muted-foreground">
                    {status.description}
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                checked={status.is_active}
                onCheckedChange={() => handleToggleActive(status)}
              />
              <Button
                variant="ghost"
                size="icon"
                onClick={() => handleOpenEdit(status)}
              >
                <Edit className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}

        {statuses?.length === 0 && (
          <div className="p-8 text-center text-muted-foreground">
            No statuses found. Create your first status to get started.
          </div>
        )}
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingItem ? "Edit Status" : "Add Status"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Name *</Label>
              <Input
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Input
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Color</Label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={formData.color}
                    onChange={(e) =>
                      setFormData({ ...formData, color: e.target.value })
                    }
                    className="w-10 h-10 rounded border cursor-pointer"
                  />
                  <Input
                    value={formData.color}
                    onChange={(e) =>
                      setFormData({ ...formData, color: e.target.value })
                    }
                    placeholder="#6b7280"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Sort Order</Label>
                <Input
                  type="number"
                  value={formData.sort_order}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      sort_order: parseInt(e.target.value) || 0,
                    })
                  }
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={!formData.name.trim()}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default TaxonomyTab;
