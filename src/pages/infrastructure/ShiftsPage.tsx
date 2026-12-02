import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Clock, Plus, Pencil, Trash2 } from 'lucide-react';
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
  StatusBadge,
  ConfirmDialog,
} from '@/src/components/common';
import { FormField } from '@/src/components/forms/FormField';
import { useAcademicStore } from '@/src/hooks/useAcademicStore';
import type { DayOfWeek, Shift } from '@/src/types';

const ALL_DAYS: { key: DayOfWeek; label: string }[] = [
  { key: 'MON', label: 'Mon' },
  { key: 'TUE', label: 'Tue' },
  { key: 'WED', label: 'Wed' },
  { key: 'THU', label: 'Thu' },
  { key: 'FRI', label: 'Fri' },
  { key: 'SAT', label: 'Sat' },
  { key: 'SUN', label: 'Sun' },
];

const shiftSchema = z
  .object({
    code: z.string().trim().min(2, 'Code is required (e.g. MRN)').max(8),
    name: z.string().trim().min(3, 'Shift name is required'),
    startTime: z.string().min(1, 'Start time is required'),
    endTime: z.string().min(1, 'End time is required'),
    days: z.array(z.enum(['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'])).min(1, 'Select at least one shift day'),
    isActive: z.boolean(),
  })
  .refine((d) => d.endTime > d.startTime, {
    message: 'End time must be after start time',
    path: ['endTime'],
  });

type ShiftFormValues = z.infer<typeof shiftSchema>;

export function ShiftsPage() {
  const { shifts, setShifts, timeSlots } = useAcademicStore();

  const [formOpen, setFormOpen] = useState(false);
  const [editingShift, setEditingShift] = useState<Shift | null>(null);
  const [deletingShift, setDeletingShift] = useState<Shift | null>(null);

  const form = useForm<ShiftFormValues>({
    resolver: zodResolver(shiftSchema),
    defaultValues: {
      code: '',
      name: '',
      startTime: '07:30',
      endTime: '11:30',
      days: ['MON', 'TUE', 'WED', 'THU', 'FRI'],
      isActive: true,
    },
  });

  const openCreate = () => {
    setEditingShift(null);
    form.reset({
      code: '',
      name: '',
      startTime: '07:30',
      endTime: '11:30',
      days: ['MON', 'TUE', 'WED', 'THU', 'FRI'],
      isActive: true,
    });
    setFormOpen(true);
  };

  const openEdit = (shift: Shift) => {
    setEditingShift(shift);
    form.reset({
      code: shift.code,
      name: shift.name,
      startTime: shift.startTime,
      endTime: shift.endTime,
      days: shift.days,
      isActive: shift.isActive,
    });
    setFormOpen(true);
  };

  const handleSave = form.handleSubmit((values) => {
    if (editingShift) {
      setShifts((prev) =>
        prev.map((s) => (s.id === editingShift.id ? { ...s, ...values } : s))
      );
    } else {
      const newShift: Shift = {
        id: `shift-${Date.now()}`,
        ...values,
      };
      setShifts((prev) => [...prev, newShift]);
    }
    setFormOpen(false);
  });

  const toggleShiftDayDirectly = (shiftId: string, day: DayOfWeek) => {
    setShifts((prev) =>
      prev.map((s) => {
        if (s.id !== shiftId) return s;
        const exists = s.days.includes(day);
        if (exists && s.days.length === 1) return s;
        const updatedDays = exists
          ? s.days.filter((d) => d !== day)
          : ALL_DAYS.map((d) => d.key).filter(
              (k) => s.days.includes(k) || k === day
            );
        return { ...s, days: updatedDays };
      })
    );
  };

  const handleDelete = () => {
    if (!deletingShift) return;
    setShifts((prev) => prev.filter((s) => s.id !== deletingShift.id));
    setDeletingShift(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Shift & Shift Days Management"
        description="Configure teaching shifts and toggle active operating days (Monday–Sunday) per shift."
        actions={
          <Button
            type="button"
            onClick={openCreate}
            className="h-9 bg-[#2E3192] text-white hover:bg-[#2E3192]/90"
          >
            <Plus className="h-4 w-4" />
            <span>Add Shift</span>
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {shifts.map((shift) => {
          const slotCount = timeSlots.filter(
            (slot) => slot.shiftId === shift.id
          ).length;

          return (
            <div
              key={shift.id}
              className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-[#2E3192]">
                      {shift.code}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {shift.startTime} – {shift.endTime}
                    </span>
                  </div>
                  <h2 className="text-base font-semibold text-slate-900">
                    {shift.name}
                  </h2>
                </div>
                <StatusBadge status={shift.isActive ? 'ACTIVE' : 'INACTIVE'} />
              </div>

              {/* Interactive Shift Days Matrix */}
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-500">
                  Active Shift Days (click to toggle)
                </p>
                <div className="grid grid-cols-7 gap-1.5">
                  {ALL_DAYS.map((d) => {
                    const active = shift.days.includes(d.key);
                    return (
                      <button
                        key={d.key}
                        type="button"
                        onClick={() => toggleShiftDayDirectly(shift.id, d.key)}
                        className={`rounded-md border py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? 'border-[#2E3192] bg-[#2E3192] text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100'
                        }`}
                      >
                        {d.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 tabular-nums">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  <span>
                    <strong className="text-slate-900">{slotCount}</strong> time{' '}
                    {slotCount === 1 ? 'slot' : 'slots'} configured
                  </span>
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Edit ${shift.name}`}
                    onClick={() => openEdit(shift)}
                  >
                    <Pencil className="h-4 w-4 text-slate-600" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Delete ${shift.name}`}
                    onClick={() => setDeletingShift(shift)}
                  >
                    <Trash2 className="h-4 w-4 text-red-600" />
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingShift ? 'Edit Shift' : 'Create Shift'}
            </DialogTitle>
            <DialogDescription>
              Define the teaching shift time window and operating days.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormField
                label="Code"
                htmlFor="shift-code"
                required
                error={form.formState.errors.code?.message}
              >
                <Input id="shift-code" placeholder="MRN" {...form.register('code')} />
              </FormField>
              <FormField
                label="Shift Name"
                htmlFor="shift-name"
                required
                error={form.formState.errors.name?.message}
                className="sm:col-span-2"
              >
                <Input
                  id="shift-name"
                  placeholder="Morning Shift"
                  {...form.register('name')}
                />
              </FormField>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                label="Start Time"
                htmlFor="shift-start"
                required
                error={form.formState.errors.startTime?.message}
              >
                <Input id="shift-start" type="time" {...form.register('startTime')} />
              </FormField>
              <FormField
                label="End Time"
                htmlFor="shift-end"
                required
                error={form.formState.errors.endTime?.message}
              >
                <Input id="shift-end" type="time" {...form.register('endTime')} />
              </FormField>
            </div>

            <FormField
              label="Shift Days"
              required
              error={form.formState.errors.days?.message}
            >
              <Controller
                control={form.control}
                name="days"
                render={({ field }) => (
                  <div className="grid grid-cols-7 gap-1.5">
                    {ALL_DAYS.map((d) => {
                      const active = field.value.includes(d.key);
                      return (
                        <button
                          key={d.key}
                          type="button"
                          onClick={() => {
                            const next = active
                              ? field.value.filter((k) => k !== d.key)
                              : [...field.value, d.key];
                            field.onChange(next);
                          }}
                          className={`rounded-md border py-1.5 text-xs font-medium transition-colors ${
                            active
                              ? 'border-[#2E3192] bg-[#2E3192] text-white'
                              : 'border-slate-200 bg-white text-slate-600'
                          }`}
                        >
                          {d.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              />
            </FormField>

            <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[#2E3192]"
                {...form.register('isActive')}
              />
              <span>Shift is Active</span>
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
                {editingShift ? 'Save Changes' : 'Create Shift'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deletingShift)}
        onOpenChange={(open) => !open && setDeletingShift(null)}
        title="Delete Shift"
        description={`Remove ${deletingShift?.name}?`}
        confirmLabel="Delete Shift"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
