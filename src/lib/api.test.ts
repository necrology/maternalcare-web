import { describe, expect, it } from 'vitest';
import {
  clinicalStatus,
  formatDate,
  formatDateTime,
  meanArterialPressure,
  type Monitoring,
} from '@/lib/api';

// The web client reimplements the server's obstetric triage so the input form
// can preview a status instantly. That duplication is only safe if the two
// agree, so these tests pin the client rules to the values asserted in the Go
// package (internal/clinical/triage_test.go) and the Dart tests.

const vitals = (over: Partial<Monitoring> = {}): Partial<Monitoring> => ({
  bp_systolic: 120,
  bp_diastolic: 80,
  heart_rate: 84,
  temperature: 36.6,
  respiratory_rate: 18,
  spo2: 98,
  djj: 142,
  hb_level: 12.1,
  symptoms: '',
  ...over,
});

describe('meanArterialPressure', () => {
  it('is DBP + (SBP - DBP) / 3', () => {
    expect(meanArterialPressure(120, 80)).toBeCloseTo(93.333, 2);
  });

  it('is 0 when either measurement is missing', () => {
    expect(meanArterialPressure(0, 80)).toBe(0);
    expect(meanArterialPressure(120, 0)).toBe(0);
    expect(meanArterialPressure(null, null)).toBe(0);
  });
});

describe('clinicalStatus — Hijau', () => {
  it('normal pregnancy vitals are Hijau', () => {
    expect(clinicalStatus(vitals()).label).toBe('Hijau');
  });

  it('no record reads as Hijau / Belum ada data', () => {
    const r = clinicalStatus(null);
    expect(r.label).toBe('Hijau');
    expect(r.text).toBe('Belum ada data');
  });
});

describe('clinicalStatus — Merah', () => {
  it('severe hypertension is Merah', () => {
    expect(clinicalStatus(vitals({ bp_systolic: 160, bp_diastolic: 100 })).label).toBe('Merah');
    expect(clinicalStatus(vitals({ bp_systolic: 150, bp_diastolic: 110 })).label).toBe('Merah');
  });

  it('hypertension plus a red flag escalates to Merah', () => {
    expect(
      clinicalStatus(
        vitals({ bp_systolic: 145, bp_diastolic: 95, symptoms: 'Pusing hebat' }),
      ).label,
    ).toBe('Merah');
  });

  it('fetal heart rate outside 110-160 is Merah', () => {
    expect(clinicalStatus(vitals({ djj: 100 })).label).toBe('Merah');
    expect(clinicalStatus(vitals({ djj: 170 })).label).toBe('Merah');
  });

  it('high fever and hypoxaemia are Merah', () => {
    expect(clinicalStatus(vitals({ temperature: 38.5 })).label).toBe('Merah');
    expect(clinicalStatus(vitals({ spo2: 93 })).label).toBe('Merah');
  });

  it('severe anaemia (Hb < 7) is Merah', () => {
    expect(clinicalStatus(vitals({ hb_level: 6.9 })).label).toBe('Merah');
  });

  it('reduced fetal movement is Merah even with normal vitals', () => {
    expect(clinicalStatus(vitals({ symptoms: 'Gerakan janin berkurang' })).label).toBe('Merah');
  });
});

describe('clinicalStatus — Kuning', () => {
  it('isolated hypertension is Kuning', () => {
    expect(clinicalStatus(vitals({ bp_systolic: 145 })).label).toBe('Kuning');
    expect(clinicalStatus(vitals({ bp_diastolic: 92 })).label).toBe('Kuning');
  });

  it('hypotension is Kuning', () => {
    expect(clinicalStatus(vitals({ bp_systolic: 85 })).label).toBe('Kuning');
  });

  it('anaemia in pregnancy (Hb 7-11) is Kuning', () => {
    expect(clinicalStatus(vitals({ hb_level: 9.5 })).label).toBe('Kuning');
  });

  it('low-grade fever is Kuning', () => {
    expect(clinicalStatus(vitals({ temperature: 37.6 })).label).toBe('Kuning');
  });

  it('abnormal respiratory rate is Kuning', () => {
    expect(clinicalStatus(vitals({ respiratory_rate: 26 })).label).toBe('Kuning');
    expect(clinicalStatus(vitals({ respiratory_rate: 10 })).label).toBe('Kuning');
  });

  it('mild hypoxaemia (94-95) is Kuning', () => {
    expect(clinicalStatus(vitals({ spo2: 95 })).label).toBe('Kuning');
  });

  it('any symptom without a red flag is Kuning', () => {
    expect(clinicalStatus(vitals({ symptoms: 'Mual ringan' })).label).toBe('Kuning');
  });

  it('MAP at or above 105 is Kuning', () => {
    // 150/85 -> MAP 96.7; push SBP up without crossing the 160 Merah line.
    const m = vitals({ bp_systolic: 158, bp_diastolic: 88 });
    expect(meanArterialPressure(158, 88)).toBeGreaterThanOrEqual(105);
    expect(m.bp_systolic).toBeLessThan(160);
    expect(clinicalStatus(m).label).toBe('Kuning');
  });
});

describe('clinicalStatus — tone mapping', () => {
  it('maps each label to a distinct tone', () => {
    expect(clinicalStatus(vitals()).tone).toBe('normal');
    expect(clinicalStatus(vitals({ bp_systolic: 145 })).tone).toBe('warn');
    expect(clinicalStatus(vitals({ bp_systolic: 165 })).tone).toBe('danger');
  });
});

describe('date formatting', () => {
  it('renders a dash for missing or invalid input', () => {
    expect(formatDate(null)).toBe('-');
    expect(formatDate(undefined)).toBe('-');
    expect(formatDate('not-a-date')).toBe('-');
    expect(formatDateTime(null)).toBe('-');
  });

  it('rejects impossible far-past years rather than printing them', () => {
    expect(formatDate('0001-01-01T00:00:00Z')).toBe('-');
  });

  it('formats a real date', () => {
    expect(formatDate('2026-12-09T00:00:00Z')).not.toBe('-');
    expect(formatDate('2026-12-09T00:00:00Z')).toContain('2026');
  });
});
