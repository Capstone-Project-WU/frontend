import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Building2,
  MapPin,
  Phone,
  Plus,
  Pencil,
  Trash2,
  Eye,
  DoorOpen,
  BookMarked,
} from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import {
  PageHeader,
  SearchInput,
  FilterDropdown,
  StatusBadge,
  ConfirmDialog,
  EmptyState,
} from '@/src/components/common';
import { FormField } from '@/src/components/forms/FormField';
import { useAcademicStore } from '@/src/hooks/useAcademicStore';
import type { Campus } from '@/src/types';

const campusSchema = z.object({
  code: z.string().trim().min(2, 'Campus code is required (e.g. WU-TK)').max(12),
  name: z.string().trim().min(3, 'Campus name must be at least 3 characters'),
  district: z.string().trim().min(3, 'District / city is required'),
  address: z.string().trim().min(5, 'Street address is required'),
  phone: z.string().trim().min(6, 'Valid phone number is required'),
  totalBuildings: z.number().int().min(1, 'At least 1 building').max(50),
  isActive: z.boolean(),
});

type CampusFormValues = z.infer<typeof campusSchema>;

export function CampusesPage() {
  const { campuses, setCampuses, rooms, majors } = useAcademicStore();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [editingCampus, setEditingCampus] = useState<Campus | null>(null);
  const [viewingCampus, setViewingCampus] = useState<Campus | null>(null);
  const [deletingCampus, setDeletingCampus] = useState<Campus | null>(null);

  const form = useForm<CampusFormValues>({
    resolver: zodResolver(campusSchema),
    defaultValues: {
      code: '',
      name: '',
      district: '',
      address: '',
      phone: '',
      totalBuildings: 1,
      isActive: true,
    },
  });

  const filteredCampuses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return campuses.filter((c) => {
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' ? c.isActive : !c.isActive);
      const matchesQuery =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.district.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [campuses, search, statusFilter]);

  const openCreate = () => {
    setEditingCampus(null);
    form.reset({
      code: '',
      name: '',
      district: 'Phnom Penh',
      address: '',
      phone: '+855 23 ',
      totalBuildings: 1,
      isActive: true,
    });
    setFormOpen(true);
  };

  const openEdit = (campus: Campus) => {
    setEditingCampus(campus);
    form.reset({
      code: campus.code,
      name: campus.name,
      district: campus.district,
      address: campus.address,
      phone: campus.phone,
      totalBuildings: campus.totalBuildings,
      isActive: campus.isActive,
    });
    setFormOpen(true);
  };

  const handleSave = form.handleSubmit((values) => {
    if (editingCampus) {
      setCampuses((prev) =>
        prev.map((c) => (c.id === editingCampus.id ? { ...c, ...values } : c))
      );
    } else {
      const newCampus: Campus = {
        id: `campus-${Date.now()}`,
        ...values,
      };
      setCampuses((prev) => [newCampus, ...prev]);
    }
    setFormOpen(false);
  });

  const handleDelete = () => {
    if (!deletingCampus) return;
    setCampuses((prev) => prev.filter((c) => c.id !== deletingCampus.id));
    setDeletingCampus(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Campus Management"
        description="Manage Western University campuses, building counts, and contact locations across Phnom Penh."
        actions={
          <Button
            type="button"
            onClick={openCreate}
            className="h-9 bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
          >
            <Plus className="h-4 w-4" />
            <span>Add Campus</span>
          </Button>
        }
      />

      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search campus code, name, or district..."
            className="w-full sm:w-72"
          />
          <FilterDropdown
            value={statusFilter}
            onValueChange={setStatusFilter}
            placeholder="Status"
            options={[
              { label: 'All Statuses', value: 'ALL' },
              { label: 'Active Only', value: 'ACTIVE' },
              { label: 'Inactive Only', value: 'INACTIVE' },
            ]}
          />
        </div>
        <p className="text-xs text-slate-500 tabular-nums">
          Showing {filteredCampuses.length} of {campuses.length} campuses
        </p>
      </div>

      {/* Campus Cards Grid */}
      {filteredCampuses.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No campuses match your filter"
          description="Adjust your search query or create a new Western University campus location."
          action={
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setSearch('');
                setStatusFilter('ALL');
              }}
            >
              Reset filters
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredCampuses.map((campus) => {
            const roomCount = rooms.filter((r) => r.campusId === campus.id).length;
            const majorCount = majors.filter((m) => m.campusIds.includes(campus.id)).length;
            return (
              <div
                key={campus.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono font-semibold text-[#2E3192]">
                          {campus.code}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{campus.district}</span>
                      </div>
                      <h2 className="text-base font-semibold text-slate-900 truncate">
                        {campus.name}
                      </h2>
                    </div>
                    <StatusBadge status={campus.isActive ? 'ACTIVE' : 'INACTIVE'} />
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-600">
                    <p className="flex items-start gap-2">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>{campus.address}</span>
                    </p>
                    <p className="flex items-center gap-2 tabular-nums">
                      <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>{campus.phone}</span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
                  <div className="flex items-center gap-4 text-xs text-slate-600 tabular-nums">
                    <span className="inline-flex items-center gap-1.5">
                      <Building2 className="h-3.5 w-3.5 text-slate-400" />
                      <strong className="font-semibold text-slate-900">
                        {campus.totalBuildings}
                      </strong>{' '}
                      buildings
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <DoorOpen className="h-3.5 w-3.5 text-slate-400" />
                      <strong className="font-semibold text-slate-900">{roomCount}</strong>{' '}
                      rooms
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <BookMarked className="h-3.5 w-3.5 text-slate-400" />
                      <strong className="font-semibold text-slate-900">{majorCount}</strong>{' '}
                      majors
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`View ${campus.name}`}
                      onClick={() => setViewingCampus(campus)}
                    >
                      <Eye className="h-4 w-4 text-slate-600" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Edit ${campus.name}`}
                      onClick={() => openEdit(campus)}
                    >
                      <Pencil className="h-4 w-4 text-slate-600" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Delete ${campus.name}`}
                      onClick={() => setDeletingCampus(campus)}
                    >
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingCampus ? 'Edit Campus' : 'Add New Campus'}
            </DialogTitle>
            <DialogDescription>
              Configure Western University campus details and operational status.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField
                label="Campus Code"
                htmlFor="campus-code"
                required
                error={form.formState.errors.code?.message}
              >
                <Input
                  id="campus-code"
                  placeholder="WU-TK"
                  {...form.register('code')}
                />
              </FormField>
              <FormField
                label="Campus Name"
                htmlFor="campus-name"
                required
                error={form.formState.errors.name?.message}
                className="sm:col-span-2"
              >
                <Input
                  id="campus-name"
                  placeholder="Toul Kork Main Campus"
                  {...form.register('name')}
                />
              </FormField>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                label="District / Khan"
                htmlFor="campus-district"
                required
                error={form.formState.errors.district?.message}
              >
                <Input
                  id="campus-district"
                  placeholder="Khan Toul Kork, Phnom Penh"
                  {...form.register('district')}
                />
              </FormField>
              <FormField
                label="Telephone"
                htmlFor="campus-phone"
                required
                error={form.formState.errors.phone?.message}
              >
                <Input
                  id="campus-phone"
                  placeholder="+855 23 998 201"
                  {...form.register('phone')}
                />
              </FormField>
            </div>

            <FormField
              label="Street Address"
              htmlFor="campus-address"
              required
              error={form.formState.errors.address?.message}
            >
              <Input
                id="campus-address"
                placeholder="No. 145, Street 608..."
                {...form.register('address')}
              />
            </FormField>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 items-end">
              <FormField
                label="Total Buildings"
                htmlFor="campus-buildings"
                required
                error={form.formState.errors.totalBuildings?.message}
              >
                <Input
                  id="campus-buildings"
                  type="number"
                  min={1}
                  {...form.register('totalBuildings', { valueAsNumber: true })}
                />
              </FormField>

              <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 cursor-pointer h-9">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-[#2E3192]"
                  {...form.register('isActive')}
                />
                <span>Campus is Active for Scheduling</span>
              </label>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setFormOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
              >
                {editingCampus ? 'Save Changes' : 'Create Campus'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* View Campus Details */}
      <Dialog
        open={Boolean(viewingCampus)}
        onOpenChange={(open) => !open && setViewingCampus(null)}
      >
        <DialogContent className="sm:max-w-md">
          {viewingCampus && (
            <>
              <DialogHeader>
                <DialogTitle>{viewingCampus.name}</DialogTitle>
                <DialogDescription>
                  {viewingCampus.code} · {viewingCampus.district}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Status</span>
                  <StatusBadge
                    status={viewingCampus.isActive ? 'ACTIVE' : 'INACTIVE'}
                  />
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Buildings</span>
                  <span className="font-medium tabular-nums">
                    {viewingCampus.totalBuildings}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Classrooms Configured</span>
                  <span className="font-medium tabular-nums">
                    {rooms.filter((r) => r.campusId === viewingCampus.id).length}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Phone</span>
                  <span className="font-medium tabular-nums">
                    {viewingCampus.phone}
                  </span>
                </div>
                <div className="pt-1">
                  <p className="text-xs text-slate-500 mb-1">Full Address</p>
                  <p className="text-slate-800">{viewingCampus.address}</p>
                </div>
              </div>
              <DialogFooter showCloseButton />
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deletingCampus)}
        onOpenChange={(open) => !open && setDeletingCampus(null)}
        title="Delete Campus"
        description={`Are you sure you want to remove ${deletingCampus?.name}? Rooms and major assignments linked to this campus may need updating.`}
        confirmLabel="Delete Campus"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
