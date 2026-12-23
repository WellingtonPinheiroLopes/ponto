import { describe, it, expect } from 'vitest';
import {
  timeToMinutes,
  minutesToTime,
  getEffectiveConfig,
  isWorkDay,
  calculateDaily,
  formatDuration
} from '../js/core.js';

describe('Conversão de Tempo', () => {
  it('deve converter HH:mm para minutos', () => {
    expect(timeToMinutes('00:00')).toBe(0);
    expect(timeToMinutes('08:30')).toBe(510);
    expect(timeToMinutes('23:59')).toBe(1439);
    expect(timeToMinutes('')).toBe(null);
    expect(timeToMinutes(null)).toBe(null);
  });

  it('deve rejeitar horários inválidos', () => {
    expect(timeToMinutes('99:99')).toBe(null);
    expect(timeToMinutes('08:60')).toBe(null);
    expect(timeToMinutes('24:00')).toBe(null);
    expect(timeToMinutes('abc')).toBe(null);
  });

  it('deve converter minutos para HH:mm', () => {
    expect(minutesToTime(0)).toBe('00:00');
    expect(minutesToTime(510)).toBe('08:30');
    expect(minutesToTime(1439)).toBe('23:59');
    expect(minutesToTime(-15)).toBe('-00:15');
    expect(minutesToTime(null)).toBe('');
  });

  it('deve formatar duração de forma amigável', () => {
    expect(formatDuration(504)).toBe('8h 24m');
    expect(formatDuration(-15)).toBe('-0h 15m');
    expect(formatDuration(60)).toBe('1h 00m');
  });
});

describe('Configuração por Vigência', () => {
  const history = [
    { dataEfetiva: '2026-01-01', jornada: 480, almoco: 60 },
    { dataEfetiva: '2026-12-20', jornada: 504, almoco: 60 }
  ];

  it('deve pegar a configuração correta baseada na data', () => {
    expect(getEffectiveConfig('2026-01-15', history).jornada).toBe(480);
    expect(getEffectiveConfig('2026-12-19', history).jornada).toBe(480);
    expect(getEffectiveConfig('2026-12-20', history).jornada).toBe(504);
    expect(getEffectiveConfig('2027-01-01', history).jornada).toBe(504);
  });
});

describe('Dias Úteis e Feriados', () => {
  it('deve identificar fins de semana corretamente', () => {
    expect(isWorkDay('2026-12-19')).toBe(false); // Sábado
    expect(isWorkDay('2026-12-20')).toBe(false); // Domingo
    expect(isWorkDay('2026-12-21')).toBe(true);  // Segunda
  });

  it('deve respeitar feriados', () => {
    const feriados = ['2026-12-25'];
    expect(isWorkDay('2026-12-25', feriados)).toBe(false);
  });
});

describe('Cálculos Diários', () => {
  const config = { jornada: 504, almoco: 60 }; // 8h24 e 1h

  it('deve calcular dia normal com saldo positivo', () => {
    const entries = { entrada: '08:00', saida: '18:00' };
    const result = calculateDaily(entries, config);
    // 10h total - 1h almoço = 9h (540min)
    // 540 - 504 = 36min saldo
    expect(result.trabalhado).toBe(540);
    expect(result.saldo).toBe(36);
    expect(result.situacao).toBe('OK');
  });

  it('deve calcular dia normal com saldo negativo', () => {
    const entries = { entrada: '08:00', saida: '17:00' };
    const result = calculateDaily(entries, config);
    // 9h total - 1h almoço = 8h (480min)
    // 480 - 504 = -24min saldo
    expect(result.trabalhado).toBe(480);
    expect(result.saldo).toBe(-24);
  });

  it('deve lidar com meia-noite', () => {
    const entries = { entrada: '22:00', saida: '06:00' };
    const result = calculateDaily(entries, config);
    // 8h total - 1h almoço = 7h (420min)
    expect(result.trabalhado).toBe(420);
  });

  it('deve identificar falta', () => {
    const entries = { entrada: null, saida: null };
    const result = calculateDaily(entries, config);
    expect(result.trabalhado).toBe(0);
    expect(result.saldo).toBe(-504);
    expect(result.situacao).toBe('Falta');
  });

  it('deve identificar incompleto', () => {
    const entries = { entrada: '08:00', saida: null };
    const result = calculateDaily(entries, config);
    expect(result.trabalhado).toBe(0);
    expect(result.saldo).toBe(0);
    expect(result.situacao).toBe('Incompleto');
  });

  it('deve alertar se almoço for maior que intervalo', () => {
    const entries = { entrada: '08:00', saida: '08:30' };
    const result = calculateDaily(entries, config);
    expect(result.trabalhado).toBe(-30);
    expect(result.situacao).toContain('Erro');
  });
});