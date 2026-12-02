import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Eye, Pencil, Trash2, Layers, AlertTriangle } from 'lucide-react';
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
} from '@/src/components/common';
import { DataTable, type DataTableColumn } from '@/src/components/tables/DataTable';
import { FormField } from '@/src/components/forms/FormField';
import { useAcademicStore } from '@/src/hooks/useAcademicStore';
import type { RoomTypeDefinition } from '@/src/types';

const roomTypeSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, 'Code is required (e.g. SCIENCE_LAB)')
    .max(32, 'Max 32 characters'),
  name: z.string().trim().min(2, 'Room type name is required').max(64),
  defaultCapacity: z.number().int().min(5, 'Minimum 5 seats').max(1000, 'Maximum 1000 seats'),
  description: z.string().trim().max(240),
  isActive: z.boolean(),
});

type RoomTypeFormValues = z.infer<typeof roomTypeSchema>;

function normalizeRoomTypeCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function RoomTypesPage() {
  const { roomTypes, setRoomTypes, rooms, courses } = useAcademicStore();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [formOpen, setFormOpen] = useState(false);
  const [editingType, setEditingType] = useState<RoomTypeDefinition | null>(null);
  const [viewingType, setViewingType] = useState<RoomTypeDefinition | null>(null);
  const [deletingType, setDeletingType] = useState<RoomTypeDefinition | null>(null);

  const form = useForm<RoomTypeFormValues>({
    resolver: zodResolver(roomTypeSchema),
    defaultValues: {
      code: '',
      name: '',
      defaultCapacity: 40,
      description: '',
      isActive: true,
    },
  });

  const usageMap = useMemo(() => {
    const map = new Map<string, { rooms: number; courses: number }>();
    for (const rt of roomTypes) {
      map.set(rt.id, {
        rooms: rooms.filter((r) => r.roomType === rt.id).length,
        courses: courses.filter((c) => c.requiredRoomType === rt.id).length,
      });
    }
    return map;
  }, [roomTypes, rooms, courses]);

  const filteredRoomTypes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return roomTypes.filter((rt) => {
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' && rt.isActive) ||
        (statusFilter === 'INACTIVE' && !rt.isActive);
      const matchesQuery =
        !q ||
        rt.code.toLowerCase().includes(q) ||
        rt.name.toLowerCase().includes(q) ||
        rt.description.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [roomTypes, search, statusFilter]);

  const activeCount = useMemo(
    () => roomTypes.filter((rt) => rt.isActive).length,
    [roomTypes]
  );

  const openCreate = () => {
    setEditingType(null);
    form.reset({
      code: '',
      name: '',
      defaultCapacity: 40,
      description: '',
      isActive: true,
    });
    setFormOpen(true);
  };

  const openEdit = (rt: RoomTypeDefinition) => {
    setEditingType(rt);
    form.reset({
      code: rt.code,
      name: rt.name,
      defaultCapacity: rt.defaultCapacity,
      description: rt.description,
      isActive: rt.isActive,
    });
    setFormOpen(true);
  };

  const handleSave = form.handleSubmit((values) => {
    const normalizedCode = normalizeRoomTypeCode(values.code);
    if (normalizedCode.length < 2) {
      form.setError('code', {
        type: 'manual',
        message: 'Enter letters or numbers (e.g. SCIENCE_LAB)',
      });
      return;
    }

    if (editingType) {
      setRoomTypes((prev) =>
        prev.map((rt) =>
          rt.id === editingType.id
            ? {
                ...rt,
                name: values.name.trim(),
                defaultCapacity: values.defaultCapacity,
                description: values.description.trim(),
                isActive: values.isActive,
              }
            : rt
        )
      );
      setFormOpen(false);
      return;
    }

    const exists = roomTypes.some(
      (rt) => rt.id === normalizedCode || rt.code === normalizedCode
    );
    if (exists) {
      form.setError('code', {
        type: 'manual',
        message: `Room type code "${normalizedCode}" already exists`,
      });
      return;
    }

    const newType: RoomTypeDefinition = {
      id: normalizedCode,
      code: normalizedCode,
      name: values.name.trim(),
      defaultCapacity: values.defaultCapacity,
      description: values.description.trim(),
      isActive: values.isActive,
    };
    setRoomTypes((prev) => [...prev, newType]);
    setFormOpen(false);
  });

  const deletingUsage = deletingType
    ? usageMap.get(deletingType.id) ?? { rooms: 0, courses: 0 }
    : { rooms: 0, courses: 0 };
  const isDeleteBlocked =
    Boolean(deletingType) && (deletingUsage.rooms > 0 || deletingUsage.courses > 0);

  const handleDelete = () => {
    if (!deletingType || isDeleteBlocked) return;
    setRoomTypes((prev) => prev.filter((rt) => rt.id !== deletingType.id));
    setDeletingType(null);
  };

  const columns: DataTableColumn<RoomTypeDefinition>[] = [
    {
      key: 'code',
      header: 'Type Code',
      sortable: true,
      sortValue: (rt) => rt.code,
      render: (rt) => (
        <span className="font-mono text-xs font-semibold text-[#2E3192]">
          {rt.code}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Room Type Name & Purpose',
      sortable: true,
      sortValue: (rt) => rt.name,
      render: (rt) => (
        <div className="max-w-md">
          <p className="font-medium text-slate-900">{rt.name}</p>
          <p className="text-xs text-slate-500 line-clamp-1">
            {rt.description || 'No description provided'}
          </p>
        </div>
      ),
    },
    {
      key: 'defaultCapacity',
      header: 'Default Seats',
      align: 'right',
      sortable: true,
      sortValue: (rt) => rt.defaultCapacity,
      render: (rt) => (
        <span className="tabular-nums font-medium text-slate-700">
          {rt.defaultCapacity} seats
        </span>
      ),
    },
    {
      key: 'usage',
      header: 'Assigned Usage',
      render: (rt) => {
        const usage = usageMap.get(rt.id) ?? { rooms: 0, courses: 0 };
        return (
          <div className="text-xs text-slate-600 tabular-nums">
            <span className="font-medium text-slate-800">{usage.rooms}</span> rooms ·{' '}
            <span className="font-medium text-slate-800">{usage.courses}</span> courses
          </div>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (rt) => <StatusBadge status={rt.isActive ? 'ACTIVE' : 'INACTIVE'} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (rt) => (
        <div className="inline-flex items-center justify-end gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`View ${rt.name}`}
            onClick={() => setViewingType(rt)}
          >
            <Eye className="h-4 w-4 text-slate-600" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Edit ${rt.name}`}
            onClick={() => openEdit(rt)}
          >
            <Pencil className="h-4 w-4 text-slate-600" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Delete ${rt.name}`}
            onClick={() => setDeletingType(rt)}
          >
            <Trash2 className="h-4 w-4 text-red-600" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Room Type Management"
        description="Define classroom categories used when registering campus rooms, assigning course requirements, and validating timetable conflicts."
        actions={
          <Button
            type="button"
            onClick={openCreate}
            className="h-9 bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
          >
            <Plus className="h-4 w-4" />
            <span>Add Room Type</span>
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Total Room Types</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
            {roomTypes.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Active Types</p>
          <p className="mt-1 text-2xl font-bold text-[#2E3192] tabular-nums">
            {activeCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Assigned Rooms</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
            {rooms.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Linked Courses</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
            {courses.length}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search room type code or name..."
            className="w-full sm:w-72"
          />
          <FilterDropdown
            value={statusFilter}
            onValueChange={setStatusFilter}
            options={[
              { label: 'All Statuses', value: 'ALL' },
              { label: 'Active Only', value: 'ACTIVE' },
              { label: 'Inactive Only', value: 'INACTIVE' },
            ]}
            className="h-9 min-w-[155px] bg-white border-slate-200"
          />
        </div>
        <p className="text-xs text-slate-500 tabular-nums">
          {filteredRoomTypes.length} of {roomTypes.length} room types
        </p>
      </div>

      <DataTable
        data={filteredRoomTypes}
        columns={columns}
        keyExtractor={(rt) => rt.id}
        pageSize={8}
        emptyTitle="No room types match your search"
        emptyDescription="Create a custom room type or adjust your status filter."
      />

      {/* Create / Edit Modal */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingType ? 'Edit Room Type' : 'Create Room Type'}
            </DialogTitle>
            <DialogDescription>
              {editingType
                ? 'Update display name, default seat capacity, and availability.'
                : 'New room types become immediately selectable in Rooms, Courses, and Timetable conflict checks.'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                label="Type Code"
                htmlFor="rt-code"
                required
                hint={
                  editingType
                    ? 'Code is locked to preserve room and course links.'
                    : 'Auto-formatted uppercase (e.g. SCIENCE_LAB)'
                }
                error={form.formState.errors.code?.message}
              >
                <Input
                  id="rt-code"
                  placeholder="SCIENCE_LAB"
                  disabled={Boolean(editingType)}
                  {...form.register('code', {
                    onChange: (e) => {
                      if (!editingType) {
                        const raw = e.target.value as string;
                        form.setValue('code', raw.toUpperCase().replace(/\s+/g, '_'));
                      }
                    },
                  })}
                />
              </FormField>

              <FormField
                label="Default Capacity"
                htmlFor="rt-capacity"
                required
                error={form.formState.errors.defaultCapacity?.message}
              >
                <Input
                  id="rt-capacity"
                  type="number"
                  min={5}
                  max={1000}
                  {...form.register('defaultCapacity', { valueAsNumber: true })}
                />
              </FormField>
            </div>

            <FormField
              label="Room Type Name"
              htmlFor="rt-name"
              required
              error={form.formState.errors.name?.message}
            >
              <Input
                id="rt-name"
                placeholder="e.g. Science Laboratory"
                {...form.register('name', {
                  onChange: (e) => {
                    if (!editingType && !form.getFieldState('code').isDirty) {
                      form.setValue(
                        'code',
                        normalizeRoomTypeCode(e.target.value as string)
                      );
                    }
                  },
                })}
              />
            </FormField>

            <FormField
              label="Description & Standard Equipment"
              htmlFor="rt-desc"
              error={form.formState.errors.description?.message}
            >
              <Input
                id="rt-desc"
                placeholder="Lab benches, safety equipment, and demonstration station"
                {...form.register('description')}
              />
            </FormField>

            <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[#2E3192]"
                {...form.register('isActive')}
              />
              <span>Active (available when creating new rooms and courses)</span>
            </label>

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
                {editingType ? 'Save Changes' : 'Create Room Type'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* View Detail Modal */}
      <Dialog
        open={Boolean(viewingType)}
        onOpenChange={(open) => !open && setViewingType(null)}
      >
        <DialogContent className="sm:max-w-md">
          {viewingType && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-[#2E3192]" />
                  <span>{viewingType.name}</span>
                </DialogTitle>
                <DialogDescription>
                  Code: <span className="font-mono font-medium">{viewingType.code}</span>
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Default Capacity</span>
                  <span className="font-medium tabular-nums">
                    {viewingType.defaultCapacity} seats
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Assigned Rooms</span>
                  <span className="font-medium tabular-nums">
                    {usageMap.get(viewingType.id)?.rooms ?? 0} rooms
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Linked Courses</span>
                  <span className="font-medium tabular-nums">
                    {usageMap.get(viewingType.id)?.courses ?? 0} courses
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Status</span>
                  <StatusBadge status={viewingType.isActive ? 'ACTIVE' : 'INACTIVE'} />
                </div>
                <div className="pt-1">
                  <p className="text-xs text-slate-500 mb-1">Description</p>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {viewingType.description || 'No description provided.'}
                  </p>
                </div>
              </div>
              <DialogFooter showCloseButton />
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Blocked Delete Notice OR Confirm Delete */}
      {isDeleteBlocked ? (
        <Dialog
          open={Boolean(deletingType)}
          onOpenChange={(open) => !open && setDeletingType(null)}
        >
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-amber-700">
                <AlertTriangle className="h-5 w-5" />
                <span>Cannot Delete Room Type in Use</span>
              </DialogTitle>
              <DialogDescription>
                <span className="font-semibold text-slate-800">
                  {deletingType?.name}
                </span>{' '}
                is currently referenced by{' '}
                <span className="font-semibold tabular-nums">
                  {deletingUsage.rooms}
                </span>{' '}
                room{deletingUsage.rooms === 1 ? '' : 's'} and{' '}
                <span className="font-semibold tabular-nums">
                  {deletingUsage.courses}
                </span>{' '}
                course{deletingUsage.courses === 1 ? '' : 's'}. Reassign those records or
                set this room type to Inactive instead.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDeletingType(null)}
              >
                Close
              </Button>
              <Button
                type="button"
                className="bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
                onClick={() => {
                  if (!deletingType) return;
                  setRoomTypes((prev) =>
                    prev.map((rt) =>
                      rt.id === deletingType.id ? { ...rt, isActive: false } : rt
                    )
                  );
                  setDeletingType(null);
                }}
              >
                Mark as Inactive
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : (
        <ConfirmDialog
          open={Boolean(deletingType)}
          onOpenChange={(open) => !open && setDeletingType(null)}
          title="Delete Room Type"
          description={`Remove "${deletingType?.name}" (${deletingType?.code}) from available room categories?`}
          confirmLabel="Delete Room Type"
          destructive
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}
