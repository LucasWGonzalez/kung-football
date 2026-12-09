import { describe, expect, it } from 'vitest';
import { LAMINA } from '../../src/render/lamina-data';
import { faceInventory, faceSprite, FACE_IDENTITIES, FACE_PATCHES, historicalAppearance } from '../../src/render/rostros';

describe('rostros de los 90 futbolistas', () => {
  it('registra exactamente cinco personajes por cada uno de los 18 clubes', () => {
    const inventory = faceInventory();
    expect(inventory.total).toBe(90);
    expect(inventory.missing).toEqual([]);
    const teams = new Set(Object.keys(FACE_IDENTITIES).map(key => key.split(':')[0]));
    expect(teams.size).toBe(18);
    for (const team of teams) {
      expect(Object.keys(FACE_IDENTITIES).filter(key => key.startsWith(team + ':')).length).toBe(5);
    }
  });
  it('no altera cuerpos, pantalones ni botines al corregir las caras', () => {
    for (const key of Object.keys(FACE_IDENTITIES)) {
      const before = LAMINA[key];
      const after = faceSprite(key)!;
      expect(after.w).toBe(before.w);
      expect(after.h).toBe(before.h);
      expect(after.px.length).toBe(before.px.length);
      expect(after.px.slice(before.w * 15)).toBe(before.px.slice(before.w * 15));
    }
  });
  it('Bassedas tiene una corrección de cabello documentada, no una cabeza calva', () => {
    expect(FACE_IDENTITIES['velez:VOL'].review).toBe('photo-checked');
    expect(FACE_PATCHES['velez:VOL'].length).toBeGreaterThan(20);
    expect(faceSprite('velez:VOL')?.px).not.toBe(LAMINA['velez:VOL'].px);
  });
  it('cubre los 90 rostros con una orientación histórica de época', () => {
    for (const key of Object.keys(FACE_IDENTITIES)) {
      const description = historicalAppearance(key);
      expect(description, `Sin ficha de apariencia: ${key}`).toBeTruthy();
      expect(description!.length).toBeGreaterThan(24);
    }
    expect(historicalAppearance('velez:VOL')).toContain('NO calvo');
  });
  it('incluye los siete casos comparados con fotografías históricas', () => {
    for (const key of ['velez:VOL', 'velez:ENG', 'platense:DEL', 'banfield:ENG', 'banfield:VOL', 'newells:DEF', 'estudiantes:DEL']) {
      expect(FACE_IDENTITIES[key].review).toBe('photo-checked');
      expect(FACE_IDENTITIES[key].source).toBeTruthy();
      expect(FACE_PATCHES[key].length).toBeGreaterThan(0);
      expect(faceSprite(key)?.px).not.toEqual(LAMINA[key].px);
    }
  });
  it('distingue los catorce parecidos ya compatibles sin alterarlos', () => {
    for (const key of ['ribera:ARQ', 'ribera:ENG', 'ribera:DEL', 'nunez:ARQ', 'nunez:VOL', 'nunez:ENG', 'nunez:DEL', 'indep:ARQ', 'sanlorenzo:DEF', 'argentinos:ENG', 'platense:ARQ', 'platense:DEF', 'platense:VOL', 'newells:VOL']) {
      expect(FACE_IDENTITIES[key].review).toBe('photo-checked');
      expect(FACE_IDENTITIES[key].source).toBeTruthy();
      expect(FACE_PATCHES[key]).toBeUndefined();
    }
  });
  it('documenta 13 cotejos nuevos y los rulos retocados de Bauza', () => {
    const recent = ['nunez:DEF', 'indep:DEF', 'indep:VOL', 'indep:ENG', 'indep:DEL', 'racing:DEF', 'racing:VOL', 'sanlorenzo:DEL', 'huracan:DEF', 'huracan:VOL', 'huracan:ENG', 'huracan:DEL', 'central:DEF'];
    for (const key of recent) {
      expect(FACE_IDENTITIES[key].review).toBe('photo-checked');
      expect(FACE_IDENTITIES[key].source).toBeTruthy();
    }
    expect(FACE_PATCHES['central:DEF'].length).toBeGreaterThan(15);
    expect(faceSprite('central:DEF')?.px).not.toEqual(LAMINA['central:DEF'].px);
  });
  it('documenta los 14 nuevos cotejos históricos sin alterar cuerpos', () => {
    const batch = ['ribera:DEF', 'ribera:VOL', 'velez:ARQ', 'velez:DEL', 'argentinos:DEL', 'ferro:ENG', 'central:VOL', 'estudiantes:VOL', 'gimnasia:ENG', 'talleres:VOL', 'lanus:VOL', 'lanus:ENG', 'lanus:DEL', 'sanlorenzo:VOL'];
    for (const key of batch) {
      expect(FACE_IDENTITIES[key].review).toBe('photo-checked');
      expect(FACE_IDENTITIES[key].source).toBeTruthy();
      expect(FACE_PATCHES[key]).toBeUndefined();
    }
  });
  it('incluye cinco cotejos adicionales de fotos de 2009 a 2017', () => {
    for (const key of ['racing:ENG', 'racing:DEL', 'sanlorenzo:ARQ', 'sanlorenzo:ENG', 'estudiantes:ENG']) {
      expect(FACE_IDENTITIES[key].review).toBe('photo-checked');
      expect(FACE_IDENTITIES[key].source).toBeTruthy();
    }
  });
  it('preserva la geometría y el cuerpo al dibujar la vincha de Sessa', () => {
    expect(FACE_IDENTITIES['gimnasia:ARQ'].review).toBe('photo-checked');
    expect(FACE_PATCHES['gimnasia:ARQ'].length).toBe(11);
    expect(faceSprite('gimnasia:ARQ')?.px).not.toBe(LAMINA['gimnasia:ARQ'].px);
  });
  it('documenta las cinco referencias históricas finales y corrige la identidad Mainero', () => {
    for (const key of ['gimnasia:VOL', 'newells:ARQ', 'ferro:ARQ', 'ferro:DEL', 'platense:ENG']) {
      expect(FACE_IDENTITIES[key].review).toBe('photo-checked');
      expect(FACE_IDENTITIES[key].source).toBeTruthy();
    }
    expect(FACE_IDENTITIES['platense:ENG'].reference).toBe('Guido Mainero');
  });
  it('registra 90 referencias históricas, diferenciadas de la aprobación gráfica', () => {
    expect(faceInventory().photoChecked).toBe(90);
  });
});
