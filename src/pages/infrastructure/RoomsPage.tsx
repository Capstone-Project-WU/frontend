import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Eye, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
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
import { getRoomTypeLabel } from '@/src/utils/scheduling';
import type { Room, RoomType } from '@/src/types';

const roomSchema = z.object({
  code: z.string().trim().min(2, 'Room number required (e.g. 301)').max(16),
  name: z.string().trim().min(2, 'Room name is required'),
  campusId: z.string().min(1, 'Select a campus'),
  building: z.string().trim().min(2, 'Building name is required'),
  floor: z.number().int().min(0).max(25),
  capacity: z.number().int().min(5, 'Minimum 5 seats').max(1000),
  roomType: z.string().min(1, 'Select a room type'),
  facilitiesText: z.string().trim(),
  isActive: z.boolean(),
});

type RoomFormValues = z.infer<typeof roomSchema>;

export function RoomsPage() {
  const { rooms, setRooms, roomTypes, campuses } = useAcademicStore();

  const [search, setSearch] = useState('');
  const [campusFilter, setCampusFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');

  const [formOpen, setFormOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [viewingRoom, setViewingRoom] = useState<Room | null>(null);
  const [deletingRoom, setDeletingRoom] = useState<Room | null>(null);

  const activeRoomTypes = useMemo(
    () => roomTypes.filter((rt) => rt.isActive),
    [roomTypes]
  );

  const defaultRoomType = activeRoomTypes[0] ?? roomTypes[0];

  const form = useForm<RoomFormValues>({
    resolver: zodResolver(roomSchema),
    defaultValues: {
      code: '',
      name: '',
      campusId: campuses[0]?.id ?? '',
      building: 'Building A',
      floor: 1,
      capacity: defaultRoomType?.defaultCapacity ?? 45,
      roomType: defaultRoomType?.id ?? 'SIMPLE_ROOM',
      facilitiesText: 'Projector, AC',
      isActive: true,
    },
  });

  const filteredRooms = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rooms.filter((r) => {
      const matchesCampus =
        campusFilter === 'ALL' || r.campusId === campusFilter;
      const matchesType = typeFilter === 'ALL' || r.roomType === typeFilter;
      const matchesQuery =
        !q ||
        r.code.toLowerCase().includes(q) ||
        r.name.toLowerCase().includes(q) ||
        r.building.toLowerCase().includes(q);
      return matchesCampus && matchesType && matchesQuery;
    });
  }, [rooms, search, campusFilter, typeFilter]);

  const openCreate = () => {
    setEditingRoom(null);
    form.reset({
      code: '',
      name: '',
      campusId: campuses[0]?.id ?? '',
      building: 'Building A',
      floor: 1,
      capacity: defaultRoomType?.defaultCapacity ?? 45,
      roomType: defaultRoomType?.id ?? 'SIMPLE_ROOM',
      facilitiesText: 'Projector, Whiteboard, AC',
      isActive: true,
    });
    setFormOpen(true);
  };

  const openEdit = (room: Room) => {
    setEditingRoom(room);
    form.reset({
      code: room.code,
      name: room.name,
      campusId: room.campusId,
      building: room.building,
      floor: room.floor,
      capacity: room.capacity,
      roomType: room.roomType,
      facilitiesText: room.facilities.join(', '),
      isActive: room.isActive,
    });
    setFormOpen(true);
  };

  const handleSave = form.handleSubmit((values) => {
    const facilities = values.facilitiesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      code: values.code,
      name: values.name,
      campusId: values.campusId,
      building: values.building,
      floor: values.floor,
      capacity: values.capacity,
      roomType: values.roomType,
      facilities,
      isActive: values.isActive,
    };

    if (editingRoom) {
      setRooms((prev) =>
        prev.map((r) => (r.id === editingRoom.id ? { ...r, ...payload } : r))
      );
    } else {
      const newRoom: Room = {
        id: `room-${Date.now()}`,
        ...payload,
      };
      setRooms((prev) => [newRoom, ...prev]);
    }
    setFormOpen(false);
  });

  const handleDelete = () => {
    if (!deletingRoom) return;
    setRooms((prev) => prev.filter((r) => r.id !== deletingRoom.id));
    setDeletingRoom(null);
  };

  const columns: DataTableColumn<Room>[] = [
    {
      key: 'code',
      header: 'Room Code',
      sortable: true,
      sortValue: (r) => r.code,
      render: (r) => (
        <span className="font-mono text-xs font-semibold text-[#2E3192]">
          {r.code}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Room & Location',
      sortable: true,
      sortValue: (r) => r.name,
      render: (r) => (
        <div>
          <p className="font-medium text-slate-900">{r.name}</p>
          <p className="text-xs text-slate-500">
            {r.building} · Floor {r.floor}
          </p>
        </div>
      ),
    },
    {
      key: 'campus',
      header: 'Campus',
      sortable: true,
      sortValue: (r) =>
        campuses.find((c) => c.id === r.campusId)?.code ?? '',
      render: (r) => {
        const campus = campuses.find((c) => c.id === r.campusId);
        return (
          <span className="text-xs text-slate-700">
            <span className="font-mono font-medium">{campus?.code}</span> ·{' '}
            {campus?.name}
          </span>
        );
      },
    },
    {
      key: 'roomType',
      header: 'Room Type',
      sortable: true,
      sortValue: (r) => getRoomTypeLabel(r.roomType, roomTypes),
      render: (r) => (
        <span className="text-xs font-medium text-slate-700">
          {getRoomTypeLabel(r.roomType, roomTypes)}
        </span>
      ),
    },
    {
      key: 'capacity',
      header: 'Capacity',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.capacity,
      render: (r) => <span className="tabular-nums font-medium">{r.capacity} seats</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusBadge status={r.isActive ? 'ACTIVE' : 'INACTIVE'} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (r) => (
        <div className="inline-flex items-center justify-end gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`View ${r.name}`}
            onClick={() => setViewingRoom(r)}
          >
            <Eye className="h-4 w-4 text-slate-600" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Edit ${r.name}`}
            onClick={() => openEdit(r)}
          >
            <Pencil className="h-4 w-4 text-slate-600" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Delete ${r.name}`}
            onClick={() => setDeletingRoom(r)}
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
        title="Room Management"
        description="Manage lecture halls, computer labs, studios, and room capacities across campuses."
        actions={
          <Button
            type="button"
            onClick={openCreate}
            className="h-9 bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
          >
            <Plus className="h-4 w-4" />
            <span>Add Room</span>
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search room code, name, or building..."
            className="w-full sm:w-64"
          />
          <FilterDropdown
            value={campusFilter}
            onValueChange={setCampusFilter}
            options={[
              { label: 'All Campuses', value: 'ALL' },
              ...campuses.map((c) => ({ label: `${c.code} · ${c.name}`, value: c.id })),
            ]}
            className="h-9 min-w-[180px] bg-white border-slate-200"
          />
          <FilterDropdown
            value={typeFilter}
            onValueChange={setTypeFilter}
            options={[
              { label: 'All Room Types', value: 'ALL' },
              ...roomTypes.map((rt) => ({
                label: rt.name,
                value: rt.id,
              })),
            ]}
            className="h-9 min-w-[160px] bg-white border-slate-200"
          />
        </div>
        <p className="text-xs text-slate-500 tabular-nums">
          {filteredRooms.length} of {rooms.length} rooms
        </p>
      </div>

      <DataTable
        data={filteredRooms}
        columns={columns}
        keyExtractor={(r) => r.id}
        pageSize={8}
        emptyTitle="No classrooms match your filters"
        emptyDescription="Adjust the campus or room type filter to view available rooms."
      />

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingRoom ? 'Edit Room' : 'Add Room'}</DialogTitle>
            <DialogDescription>
              Configure classroom code, campus location, capacity, and room type.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField
                label="Room Number / Code"
                htmlFor="room-code"
                required
                error={form.formState.errors.code?.message}
              >
                <Input id="room-code" placeholder="301" {...form.register('code')} />
              </FormField>
              <FormField
                label="Room Name"
                htmlFor="room-name"
                required
                error={form.formState.errors.name?.message}
                className="sm:col-span-2"
              >
                <Input
                  id="room-name"
                  placeholder="Room 301"
                  {...form.register('name')}
                />
              </FormField>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                label="Campus"
                required
                error={form.formState.errors.campusId?.message}
              >
                <Controller
                  control={form.control}
                  name="campusId"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(v) => v !== null && field.onChange(v)}
                    >
                      <SelectTrigger className="w-full bg-white">
                        <SelectValue placeholder="Select campus">
                          {campuses.find((c) => c.id === field.value)?.name ??
                            'Select campus'}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {campuses.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.code} · {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>

              <FormField
                label="Room Type"
                required
                error={form.formState.errors.roomType?.message}
              >
                <Controller
                  control={form.control}
                  name="roomType"
                  render={({ field }) => {
                    const selectableTypes = roomTypes.filter(
                      (rt) => rt.isActive || rt.id === field.value
                    );
                    return (
                      <Select
                        value={field.value}
                        onValueChange={(v) => {
                          if (v === null) return;
                          field.onChange(v as RoomType);
                          if (!editingRoom && !form.getFieldState('capacity').isDirty) {
                            const matched = roomTypes.find((rt) => rt.id === v);
                            if (matched) {
                              form.setValue('capacity', matched.defaultCapacity);
                            }
                          }
                        }}
                      >
                        <SelectTrigger className="w-full bg-white">
                          <SelectValue>
                            {getRoomTypeLabel(field.value, roomTypes)}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {selectableTypes.map((rt) => (
                            <SelectItem key={rt.id} value={rt.id}>
                              {rt.name}
                              {!rt.isActive ? ' (Inactive)' : ''}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    );
                  }}
                />
              </FormField>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField
                label="Building"
                htmlFor="room-building"
                required
                error={form.formState.errors.building?.message}
              >
                <Input
                  id="room-building"
                  placeholder="Building A"
                  {...form.register('building')}
                />
              </FormField>
              <FormField
                label="Floor"
                htmlFor="room-floor"
                required
                error={form.formState.errors.floor?.message}
              >
                <Input
                  id="room-floor"
                  type="number"
                  min={0}
                  {...form.register('floor', { valueAsNumber: true })}
                />
              </FormField>
              <FormField
                label="Capacity"
                htmlFor="room-capacity"
                required
                error={form.formState.errors.capacity?.message}
              >
                <Input
                  id="room-capacity"
                  type="number"
                  min={5}
                  {...form.register('capacity', { valueAsNumber: true })}
                />
              </FormField>
            </div>

            <FormField
              label="Facilities (comma-separated)"
              htmlFor="room-facilities"
              hint="Example: Projector, Smart Board, 40 Workstations, AC"
              error={form.formState.errors.facilitiesText?.message}
            >
              <Input
                id="room-facilities"
                placeholder="Projector, Whiteboard, AC"
                {...form.register('facilitiesText')}
              />
            </FormField>

            <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[#2E3192]"
                {...form.register('isActive')}
              />
              <span>Room is Active for Timetable Allocation</span>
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
                {editingRoom ? 'Save Changes' : 'Create Room'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(viewingRoom)}
        onOpenChange={(open) => !open && setViewingRoom(null)}
      >
        <DialogContent className="sm:max-w-md">
          {viewingRoom && (
            <>
              <DialogHeader>
                <DialogTitle>{viewingRoom.name}</DialogTitle>
                <DialogDescription>
                  {viewingRoom.code} · {getRoomTypeLabel(viewingRoom.roomType, roomTypes)}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Campus</span>
                  <span className="font-medium">
                    {campuses.find((c) => c.id === viewingRoom.campusId)?.name}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Building & Floor</span>
                  <span className="font-medium">
                    {viewingRoom.building} · Floor {viewingRoom.floor}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Seat Capacity</span>
                  <span className="font-medium tabular-nums">
                    {viewingRoom.capacity} seats
                  </span>
                </div>
                <div className="pt-1">
                  <p className="text-xs text-slate-500 mb-1">Facilities</p>
                  <p className="text-xs text-slate-700">
                    {viewingRoom.facilities.join(' · ') || 'Standard classroom equipment'}
                  </p>
                </div>
              </div>
              <DialogFooter showCloseButton />
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deletingRoom)}
        onOpenChange={(open) => !open && setDeletingRoom(null)}
        title="Delete Room"
        description={`Remove ${deletingRoom?.code} (${deletingRoom?.name}) from room inventory?`}
        confirmLabel="Delete Room"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
