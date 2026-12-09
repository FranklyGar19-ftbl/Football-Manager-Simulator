import { FormationId, Position, RoleGroup } from '../types/football';

export interface FormationSlot {
  slotIndex: number;
  label: Position;
  roleGroup: RoleGroup;
  compatible: Position[];
  /** Normalized 0-100 across pitch width (left to right) */
  x: number;
  /** Normalized 0-100 from own goal (0) to opponent goal (100) */
  y: number;
}

export const FORMATIONS: Record<FormationId, { name: string; description: string; slots: FormationSlot[] }> = {
  '4-3-3': {
    name: '4-3-3 Ofensivo',
    description: 'Equilibrio en medular con extremos profundos y presión alta.',
    slots: [
      { slotIndex: 0, label: 'POR', roleGroup: 'GK', compatible: ['POR'], x: 50, y: 8 },
      { slotIndex: 1, label: 'LI', roleGroup: 'DEF', compatible: ['LI', 'DFC', 'LD'], x: 14, y: 28 },
      { slotIndex: 2, label: 'DFC', roleGroup: 'DEF', compatible: ['DFC', 'MCD', 'LI'], x: 37, y: 23 },
      { slotIndex: 3, label: 'DFC', roleGroup: 'DEF', compatible: ['DFC', 'MCD', 'LD'], x: 63, y: 23 },
      { slotIndex: 4, label: 'LD', roleGroup: 'DEF', compatible: ['LD', 'DFC', 'LI'], x: 86, y: 28 },
      { slotIndex: 5, label: 'MCD', roleGroup: 'MID', compatible: ['MCD', 'MC', 'DFC'], x: 50, y: 44 },
      { slotIndex: 6, label: 'MC', roleGroup: 'MID', compatible: ['MC', 'MCO', 'MCD'], x: 27, y: 57 },
      { slotIndex: 7, label: 'MC', roleGroup: 'MID', compatible: ['MC', 'MCO', 'MCD'], x: 73, y: 57 },
      { slotIndex: 8, label: 'EI', roleGroup: 'FWD', compatible: ['EI', 'ED', 'MCO', 'DC'], x: 17, y: 79 },
      { slotIndex: 9, label: 'DC', roleGroup: 'FWD', compatible: ['DC', 'EI', 'ED', 'MCO'], x: 50, y: 86 },
      { slotIndex: 10, label: 'ED', roleGroup: 'FWD', compatible: ['ED', 'EI', 'MCO', 'DC'], x: 83, y: 79 },
    ],
  },
  '4-2-3-1': {
    name: '4-2-3-1 Control',
    description: 'Doble pivote sólido que libera al mediapunta entre líneas.',
    slots: [
      { slotIndex: 0, label: 'POR', roleGroup: 'GK', compatible: ['POR'], x: 50, y: 8 },
      { slotIndex: 1, label: 'LI', roleGroup: 'DEF', compatible: ['LI', 'DFC', 'LD'], x: 14, y: 27 },
      { slotIndex: 2, label: 'DFC', roleGroup: 'DEF', compatible: ['DFC', 'MCD', 'LI'], x: 37, y: 22 },
      { slotIndex: 3, label: 'DFC', roleGroup: 'DEF', compatible: ['DFC', 'MCD', 'LD'], x: 63, y: 22 },
      { slotIndex: 4, label: 'LD', roleGroup: 'DEF', compatible: ['LD', 'DFC', 'LI'], x: 86, y: 27 },
      { slotIndex: 5, label: 'MCD', roleGroup: 'MID', compatible: ['MCD', 'MC', 'DFC'], x: 35, y: 44 },
      { slotIndex: 6, label: 'MCD', roleGroup: 'MID', compatible: ['MCD', 'MC', 'DFC'], x: 65, y: 44 },
      { slotIndex: 7, label: 'EI', roleGroup: 'FWD', compatible: ['EI', 'MCO', 'ED', 'MC'], x: 17, y: 67 },
      { slotIndex: 8, label: 'MCO', roleGroup: 'MID', compatible: ['MCO', 'MC', 'DC', 'EI', 'ED'], x: 50, y: 65 },
      { slotIndex: 9, label: 'ED', roleGroup: 'FWD', compatible: ['ED', 'MCO', 'EI', 'MC'], x: 83, y: 67 },
      { slotIndex: 10, label: 'DC', roleGroup: 'FWD', compatible: ['DC', 'MCO', 'EI', 'ED'], x: 50, y: 86 },
    ],
  },
  '4-4-2': {
    name: '4-4-2 Clásico',
    description: 'Dos líneas compactas de cuatro y doble referencia ofensiva.',
    slots: [
      { slotIndex: 0, label: 'POR', roleGroup: 'GK', compatible: ['POR'], x: 50, y: 8 },
      { slotIndex: 1, label: 'LI', roleGroup: 'DEF', compatible: ['LI', 'DFC', 'LD'], x: 14, y: 27 },
      { slotIndex: 2, label: 'DFC', roleGroup: 'DEF', compatible: ['DFC', 'MCD', 'LI'], x: 37, y: 22 },
      { slotIndex: 3, label: 'DFC', roleGroup: 'DEF', compatible: ['DFC', 'MCD', 'LD'], x: 63, y: 22 },
      { slotIndex: 4, label: 'LD', roleGroup: 'DEF', compatible: ['LD', 'DFC', 'LI'], x: 86, y: 27 },
      { slotIndex: 5, label: 'EI', roleGroup: 'MID', compatible: ['EI', 'MC', 'MCO', 'LI'], x: 15, y: 56 },
      { slotIndex: 6, label: 'MC', roleGroup: 'MID', compatible: ['MC', 'MCD', 'MCO'], x: 38, y: 51 },
      { slotIndex: 7, label: 'MC', roleGroup: 'MID', compatible: ['MC', 'MCD', 'MCO'], x: 62, y: 51 },
      { slotIndex: 8, label: 'ED', roleGroup: 'MID', compatible: ['ED', 'MC', 'MCO', 'LD'], x: 85, y: 56 },
      { slotIndex: 9, label: 'DC', roleGroup: 'FWD', compatible: ['DC', 'MCO', 'EI'], x: 35, y: 82 },
      { slotIndex: 10, label: 'DC', roleGroup: 'FWD', compatible: ['DC', 'MCO', 'ED'], x: 65, y: 82 },
    ],
  },
  '3-5-2': {
    name: '3-5-2 Carrileros',
    description: 'Superioridad en el centro del campo con amplitud por bandas.',
    slots: [
      { slotIndex: 0, label: 'POR', roleGroup: 'GK', compatible: ['POR'], x: 50, y: 8 },
      { slotIndex: 1, label: 'DFC', roleGroup: 'DEF', compatible: ['DFC', 'LI', 'MCD'], x: 25, y: 24 },
      { slotIndex: 2, label: 'DFC', roleGroup: 'DEF', compatible: ['DFC', 'MCD'], x: 50, y: 21 },
      { slotIndex: 3, label: 'DFC', roleGroup: 'DEF', compatible: ['DFC', 'LD', 'MCD'], x: 75, y: 24 },
      { slotIndex: 4, label: 'LI', roleGroup: 'MID', compatible: ['LI', 'EI', 'MC', 'LD'], x: 12, y: 52 },
      { slotIndex: 5, label: 'MCD', roleGroup: 'MID', compatible: ['MCD', 'MC', 'DFC'], x: 36, y: 45 },
      { slotIndex: 6, label: 'MC', roleGroup: 'MID', compatible: ['MC', 'MCO', 'MCD'], x: 64, y: 45 },
      { slotIndex: 7, label: 'MCO', roleGroup: 'MID', compatible: ['MCO', 'MC', 'DC'], x: 50, y: 64 },
      { slotIndex: 8, label: 'LD', roleGroup: 'MID', compatible: ['LD', 'ED', 'MC', 'LI'], x: 88, y: 52 },
      { slotIndex: 9, label: 'DC', roleGroup: 'FWD', compatible: ['DC', 'EI', 'MCO'], x: 35, y: 83 },
      { slotIndex: 10, label: 'DC', roleGroup: 'FWD', compatible: ['DC', 'ED', 'MCO'], x: 65, y: 83 },
    ],
  },
  '5-3-2': {
    name: '5-3-2 Bloque Bajo',
    description: 'Máxima solidez defensiva y transiciones rápidas con dos puntas.',
    slots: [
      { slotIndex: 0, label: 'POR', roleGroup: 'GK', compatible: ['POR'], x: 50, y: 8 },
      { slotIndex: 1, label: 'LI', roleGroup: 'DEF', compatible: ['LI', 'EI', 'DFC'], x: 12, y: 34 },
      { slotIndex: 2, label: 'DFC', roleGroup: 'DEF', compatible: ['DFC', 'LI', 'MCD'], x: 30, y: 23 },
      { slotIndex: 3, label: 'DFC', roleGroup: 'DEF', compatible: ['DFC', 'MCD'], x: 50, y: 21 },
      { slotIndex: 4, label: 'DFC', roleGroup: 'DEF', compatible: ['DFC', 'LD', 'MCD'], x: 70, y: 23 },
      { slotIndex: 5, label: 'LD', roleGroup: 'DEF', compatible: ['LD', 'ED', 'DFC'], x: 88, y: 34 },
      { slotIndex: 6, label: 'MC', roleGroup: 'MID', compatible: ['MC', 'MCD', 'MCO'], x: 30, y: 53 },
      { slotIndex: 7, label: 'MCD', roleGroup: 'MID', compatible: ['MCD', 'MC', 'DFC'], x: 50, y: 46 },
      { slotIndex: 8, label: 'MC', roleGroup: 'MID', compatible: ['MC', 'MCD', 'MCO'], x: 70, y: 53 },
      { slotIndex: 9, label: 'DC', roleGroup: 'FWD', compatible: ['DC', 'EI', 'MCO'], x: 35, y: 81 },
      { slotIndex: 10, label: 'DC', roleGroup: 'FWD', compatible: ['DC', 'ED', 'MCO'], x: 65, y: 81 },
    ],
  },
  '4-1-4-1': {
    name: '4-1-4-1 Equilibrado',
    description: 'Un ancla defensiva protege la zaga mientras cuatro medios llegan al área.',
    slots: [
      { slotIndex: 0, label: 'POR', roleGroup: 'GK', compatible: ['POR'], x: 50, y: 8 },
      { slotIndex: 1, label: 'LI', roleGroup: 'DEF', compatible: ['LI', 'DFC', 'LD'], x: 14, y: 27 },
      { slotIndex: 2, label: 'DFC', roleGroup: 'DEF', compatible: ['DFC', 'MCD', 'LI'], x: 37, y: 22 },
      { slotIndex: 3, label: 'DFC', roleGroup: 'DEF', compatible: ['DFC', 'MCD', 'LD'], x: 63, y: 22 },
      { slotIndex: 4, label: 'LD', roleGroup: 'DEF', compatible: ['LD', 'DFC', 'LI'], x: 86, y: 27 },
      { slotIndex: 5, label: 'MCD', roleGroup: 'MID', compatible: ['MCD', 'MC', 'DFC'], x: 50, y: 41 },
      { slotIndex: 6, label: 'EI', roleGroup: 'MID', compatible: ['EI', 'MCO', 'MC'], x: 15, y: 63 },
      { slotIndex: 7, label: 'MC', roleGroup: 'MID', compatible: ['MC', 'MCO', 'MCD'], x: 38, y: 58 },
      { slotIndex: 8, label: 'MC', roleGroup: 'MID', compatible: ['MC', 'MCO', 'MCD'], x: 62, y: 58 },
      { slotIndex: 9, label: 'ED', roleGroup: 'MID', compatible: ['ED', 'MCO', 'MC'], x: 85, y: 63 },
      { slotIndex: 10, label: 'DC', roleGroup: 'FWD', compatible: ['DC', 'MCO', 'EI', 'ED'], x: 50, y: 86 },
    ],
  },
};

export function getPositionFitScore(playerPos: Position, secondary: Position[], slot: FormationSlot): number {
  if (playerPos === slot.label) return 1.0;
  if (secondary.includes(slot.label)) return 0.96;
  if (slot.compatible.includes(playerPos)) return 0.91;
  if (playerPos === 'POR' || slot.label === 'POR') return 0.45;
  return 0.78;
}
