import type { RoomTypeDefinition } from '@/src/types';

export const ROOM_TYPES: RoomTypeDefinition[] = [
  {
    id: 'SIMPLE_ROOM',
    code: 'SIMPLE_ROOM',
    name: 'Simple Room',
    description:
      'Standard classroom (e.g. Room 101, 102, 301, 302) equipped with whiteboard, projector, and air conditioning.',
    defaultCapacity: 45,
    isActive: true,
  },
  {
    id: 'COMPUTER_LAB',
    code: 'COMPUTER_LAB',
    name: 'Computer Lab',
    description:
      'Computer laboratory (e.g. Room 201, 202) equipped with student workstations, LAN, and instructor projection.',
    defaultCapacity: 40,
    isActive: true,
  },
];
