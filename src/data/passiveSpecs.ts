export interface ResistorVisualSpec {
  kind: 'resistor';
  bodyLength: number;
  bodyRadius: number;
  leadSpan: number;
  bands: [string, string, string, string];
}

export interface CeramicCapacitorVisualSpec {
  kind: 'ceramic-capacitor';
  bodyWidth: number;
  bodyHeight: number;
  bodyDepth: number;
  leadPitch: number;
  label: string;
}

export interface ElectrolyticCapacitorVisualSpec {
  kind: 'electrolytic-capacitor';
  radius: number;
  height: number;
  leadPitch: number;
  label: string;
  voltageLabel: string;
}

export type PassiveVisualSpec =
  | ResistorVisualSpec
  | CeramicCapacitorVisualSpec
  | ElectrolyticCapacitorVisualSpec;

/** 教学展示尺寸经过统一放大，同系列内部保持相对封装差异。 */
export const PASSIVE_SPECS: Record<string, PassiveVisualSpec> = {
  'resistor-220': {
    kind: 'resistor',
    bodyLength: 0.82,
    bodyRadius: 0.17,
    leadSpan: 1.65,
    bands: ['#d8342a', '#d8342a', '#7a3f21', '#c9a227'],
  },
  'resistor-1k': {
    kind: 'resistor',
    bodyLength: 0.82,
    bodyRadius: 0.17,
    leadSpan: 1.65,
    bands: ['#7a3f21', '#171717', '#d8342a', '#c9a227'],
  },
  'resistor-10k': {
    kind: 'resistor',
    bodyLength: 0.82,
    bodyRadius: 0.17,
    leadSpan: 1.65,
    bands: ['#7a3f21', '#171717', '#e87817', '#c9a227'],
  },
  'resistor-1k-1w': {
    kind: 'resistor',
    bodyLength: 1.28,
    bodyRadius: 0.25,
    leadSpan: 2.1,
    bands: ['#7a3f21', '#171717', '#d8342a', '#c9a227'],
  },
  'ceramic-cap-100nf': {
    kind: 'ceramic-capacitor',
    bodyWidth: 0.68,
    bodyHeight: 0.58,
    bodyDepth: 0.24,
    leadPitch: 0.34,
    label: '104',
  },
  'electrolytic-cap-10uf': {
    kind: 'electrolytic-capacitor',
    radius: 0.22,
    height: 0.7,
    leadPitch: 0.22,
    label: '10µF',
    voltageLabel: '25V',
  },
  'electrolytic-cap-100uf': {
    kind: 'electrolytic-capacitor',
    radius: 0.29,
    height: 0.78,
    leadPitch: 0.3,
    label: '100µF',
    voltageLabel: '25V',
  },
  'electrolytic-cap-1000uf': {
    kind: 'electrolytic-capacitor',
    radius: 0.43,
    height: 1.3,
    leadPitch: 0.42,
    label: '1000µF',
    voltageLabel: '25V',
  },
};
