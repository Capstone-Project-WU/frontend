import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Pencil, Trash2 } from 'lucide-react';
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
import { PageHeader, ConfirmDialog } from '@/src/components/common';
import { DataTable, type DataTableColumn } from '@/src/components/tables/DataTable';
import { FormField } from '@/src/components/forms/FormField';
import { useAcademicStore } from '@/src/hooks/useAcademicStore';
import type { TimeSlot } from '@/src/types';

function computeDurationMinutes(start: string, end: string): number {
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  if ([sh, sm, eh, em].some(Number.isNaN)) return 0;
  return eh * 60 + em - (sh * 60 + sm);
}

const timeSlotSchema = z
  .object({
    shiftId: z.string().min(1, 'Select a shift'),
    startTime: z.string().min(1, 'Start time is required'),
    endTime: z.string().min(1, 'End time is required'),
    order: z.number().int().min(1, 'Order must be at least 1').max(20),
  })
  .refine((d) => d.endTime > d.startTime, {
    message: 'End time must be after start time',
    path: ['endTime'],
  });

type TimeSlotFormValues = z.infer<typeof timeSlotSchema>;

export function TimeSlotsPage() {
  const { timeSlots, setTimeSlots, shifts } = useAcademicStore();

  const [shiftFilter, setShiftFilter] = useState('ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [editingSlot, setEditingSlot] = useState<TimeSlot | null>(null);
  const [deletingSlot, setDeletingSlot] = useState<TimeSlot | null>(null);

  const form = useForm<TimeSlotFormValues>({
    resolver: zodResolver(timeSlotSchema),
    defaultValues: {
      shiftId: shifts[0]?.id ?? '',
      startTime: '07:30',
      endTime: '09:00',
      order: timeSlots.length + 1,
    },
  });

  const filteredSlots = useMemo(() => {
    return timeSlots
      .filter((s) => shiftFilter === 'ALL' || s.shiftId === shiftFilter)
      .sort((a, b) => a.order - b.order);
  }, [timeSlots, shiftFilter]);

  const openCreate = () => {
    setEditingSlot(null);
    form.reset({
      shiftId: shiftFilter !== 'ALL' ? shiftFilter : shifts[0]?.id ?? '',
      startTime: '07:30',
      endTime: '09:00',
      order: timeSlots.length + 1,
    });
    setFormOpen(true);
  };

  const openEdit = (slot: TimeSlot) => {
    setEditingSlot(slot);
    form.reset({
      shiftId: slot.shiftId,
      startTime: slot.startTime,
      endTime: slot.endTime,
      order: slot.order,
    });
    setFormOpen(true);
  };

  const handleSave = form.handleSubmit((values) => {
    const label = `${values.startTime} – ${values.endTime}`;
    const durationMinutes = computeDurationMinutes(values.startTime, values.endTime);

    if (editingSlot) {
      setTimeSlots((prev) =>
        prev.map((s) =>
          s.id === editingSlot.id
            ? { ...s, ...values, label, durationMinutes }
            : s
        )
      );
    } else {
      const newSlot: TimeSlot = {
        id: `slot-${Date.now()}`,
        label,
        durationMinutes,
        ...values,
      };
      setTimeSlots((prev) => [...prev, newSlot]);
    }
    setFormOpen(false);
  });

  const handleDelete = () => {
    if (!deletingSlot) return;
    setTimeSlots((prev) => prev.filter((s) => s.id !== deletingSlot.id));
    setDeletingSlot(null);
  };

  const columns: DataTableColumn<TimeSlot>[] = [
    {
      key: 'order',
      header: 'Slot #',
      sortable: true,
      sortValue: (r) => r.order,
      render: (r) => (
        <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
          #{r.order}
        </span>
      ),
    },
    {
      key: 'label',
      header: 'Time Window',
      sortable: true,
      sortValue: (r) => r.startTime,
      render: (r) => (
        <span className="font-mono text-sm font-medium text-[#2E3192] tabular-nums">
          {r.label}
        </span>
      ),
    },
    {
      key: 'shift',
      header: 'Assigned Shift',
      render: (r) => {
        const shift = shifts.find((s) => s.id === r.shiftId);
        return (
          <span className="text-sm text-slate-700">
            {shift?.name ?? '—'}{' '}
            <span className="font-mono text-xs text-slate-400">
              ({shift?.code})
            </span>
          </span>
        );
      },
    },
    {
      key: 'duration',
      header: 'Duration',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.durationMinutes,
      render: (r) => (
        <span className="tabular-nums text-slate-600">{r.durationMinutes} mins</span>
      ),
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
            aria-label={`Edit ${r.label}`}
            onClick={() => openEdit(r)}
          >
            <Pencil className="h-4 w-4 text-slate-600" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Delete ${r.label}`}
            onClick={() => setDeletingSlot(r)}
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
        title="Time Slot Management"
        description="Define standardized teaching time blocks within each university shift."
        actions={
          <Button
            type="button"
            onClick={openCreate}
            className="h-9 bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
          >
            <Plus className="h-4 w-4" />
            <span>Add Time Slot</span>
          </Button>
        }
      />

      {/* Shift Segmented Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setShiftFilter('ALL')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              shiftFilter === 'ALL'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Shifts
          </button>
          {shifts.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setShiftFilter(s.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                shiftFilter === s.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {s.name}
            </button>
          ))}
        </div>
        <p className="text-xs text-slate-500 tabular-nums">
          {filteredSlots.length} time slots
        </p>
      </div>

      <DataTable
        data={filteredSlots}
        columns={columns}
        keyExtractor={(r) => r.id}
        pageSize={10}
      />

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingSlot ? 'Edit Time Slot' : 'Add Time Slot'}
            </DialogTitle>
            <DialogDescription>
              Assign the time block to a shift and specify start and end times.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <FormField
              label="Parent Shift"
              required
              error={form.formState.errors.shiftId?.message}
            >
              <Controller
                control={form.control}
                name="shiftId"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(v) => v !== null && field.onChange(v)}
                  >
                    <SelectTrigger className="w-full bg-white">
                      <SelectValue placeholder="Select shift">
                        {shifts.find((s) => s.id === field.value)?.name ??
                          'Select shift'}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {shifts.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.name} ({s.startTime}–{s.endTime})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField
                label="Start Time"
                htmlFor="slot-start"
                required
                error={form.formState.errors.startTime?.message}
              >
                <Input id="slot-start" type="time" {...form.register('startTime')} />
              </FormField>
              <FormField
                label="End Time"
                htmlFor="slot-end"
                required
                error={form.formState.errors.endTime?.message}
              >
                <Input id="slot-end" type="time" {...form.register('endTime')} />
              </FormField>
              <FormField
                label="Order"
                htmlFor="slot-order"
                required
                error={form.formState.errors.order?.message}
              >
                <Input
                  id="slot-order"
                  type="number"
                  min={1}
                  {...form.register('order', { valueAsNumber: true })}
                />
              </FormField>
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
                {editingSlot ? 'Save Changes' : 'Create Time Slot'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deletingSlot)}
        onOpenChange={(open) => !open && setDeletingSlot(null)}
        title="Delete Time Slot"
        description={`Remove slot ${deletingSlot?.label}?`}
        confirmLabel="Delete"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
