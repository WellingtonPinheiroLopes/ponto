import { describe, it, expect } from 'vitest';
import {
  timeToMinutes,
  minutesToTime,
  getEffectiveConfig,
  isWorkDay,
  calculateDaily,
  validatePunchTimes,
  calculateElapsed,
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
    expect(isWorkDay('2026-12-19')).toBe(false);
    expect(isWorkDay('2026-12-20')).toBe(false);
    expect(isWorkDay('2026-12-21')).toBe(true);
  });
  it('deve respeitar feriados', () => {
    expect(isWorkDay('2026-12-25', ['2026-12-25'])).toBe(false);
  });
});

describe('Validação e cálculo de batidas', () => {
  it('rejeita horário inválido e futuro', () => {
    expect(validatePunchTimes({ Entrada: '25:10' }, 600).valid).toBe(false);
    expect(validatePunchTimes({ Entrada: '10:01' }, 600).valid).toBe(false);
    expect(validatePunchTimes({ Entrada: '08:00', 'Ida para o almoço': '12:00', 'Volta do almoço': '13:00', Saída: '07:00' }, 1439).valid).toBe(false);
  });

  it('não aceita sequência cuja ordem só cabe após um dia inteiro', () => {
    expect(validatePunchTimes({ Entrada: '08:00', Saída: '07:00' }, 1439).valid).toBe(false);
  });

  it('rejeita ordem incoerente e aceita sequência que cruza meia-noite', () => {
    expect(validatePunchTimes({ Entrada: '09:00', Saída: '08:59' }, 500).valid).toBe(false);
    expect(validatePunchTimes({ Entrada: '22:00', 'Ida para o almoço': '23:00', 'Volta do almoço': '00:00', Saída: '06:00' }, 360).valid).toBe(true);
  });
  it('calcula horários incompletos sem NaN ou duração negativa', () => {
    const result = calculateElapsed({ Entrada: '08:00', 'Ida para o almoço': '12:00' }, 780);
    expect(result.trabalhado).toBe(240);
    expect(result.intervaloAlmoco).toBe(null);
    expect(Number.isNaN(result.trabalhado)).toBe(false);
    expect(calculateElapsed({}, 780).trabalhado).toBe(0);
  });
});

describe('Cálculos Diários', () => {
  const config = { jornada: 504, almoco: 60 };
  it('deve calcular dia normal com saldo positivo', () => {
    const result = calculateDaily({ entrada: '08:00', saida: '18:00' }, config);
    expect(result.trabalhado).toBe(540);
    expect(result.saldo).toBe(36);
    expect(result.situacao).toBe('OK');
  });
  it('deve calcular dia normal com saldo negativo', () => {
    const result = calculateDaily({ entrada: '08:00', saida: '17:00' }, config);
    expect(result.trabalhado).toBe(480);
    expect(result.saldo).toBe(-24);
  });
  it('deve lidar com meia-noite', () => {
    expect(calculateDaily({ entrada: '22:00', saida: '06:00' }, config).trabalhado).toBe(420);
  });
  it('deve identificar falta', () => {
    const result = calculateDaily({ entrada: null, saida: null }, config);
    expect(result.trabalhado).toBe(0);
    expect(result.saldo).toBe(-504);
    expect(result.situacao).toBe('Falta');
  });
  it('deve identificar incompleto', () => {
    const result = calculateDaily({ entrada: '08:00', saida: null }, config);
    expect(result.trabalhado).toBe(0);
    expect(result.saldo).toBe(0);
    expect(result.situacao).toBe('Incompleto');
  });
  it('deve alertar se almoço for maior que intervalo', () => {
    const result = calculateDaily({ entrada: '08:00', saida: '08:30' }, config);
    expect(result.trabalhado).toBe(-30);
    expect(result.situacao).toContain('Erro');
  });
});

describe('Normalização de datas e horários da planilha', () => {
  it('normaliza datas em vários formatos para AAAA-MM-DD', async () => {
    const mod = await import('../js/core.js');
    expect(mod.normalizeSheetDate).toBeTypeOf('function');
    expect(mod.normalizeSheetDate('2026-12-23')).toBe('2026-12-23');
    expect(mod.normalizeSheetDate('23/12/2026')).toBe('2026-12-23');
    expect(mod.normalizeSheetDate('2026/12/23')).toBe('2026-12-23');
    expect(mod.normalizeSheetDate('2026-12-23T12:00:00Z')).toBe('2026-12-23');
    expect(mod.normalizeSheetDate(46379)).toBe('2026-12-23');
    expect(mod.normalizeSheetDate('2026-02-30')).toBe(null);
    expect(mod.normalizeSheetDate('abc')).toBe(null);
    expect(mod.normalizeSheetDate('')).toBe(null);
  });

  it('normaliza horários em HH:MM e frações do dia do Sheets', async () => {
    const mod = await import('../js/core.js');
    expect(mod.normalizeSheetTime).toBeTypeOf('function');
    expect(mod.normalizeSheetTime('08:00')).toBe('08:00');
    expect(mod.normalizeSheetTime('8:05')).toBe('08:05');
    expect(mod.normalizeSheetTime('08:00:00')).toBe('08:00');
    expect(mod.normalizeSheetTime(0.375)).toBe('09:00');
    expect(mod.normalizeSheetTime('')).toBe('');
    expect(mod.normalizeSheetTime(null)).toBe('');
    expect(mod.normalizeSheetTime('25:00')).toBe(null);
    expect(mod.normalizeSheetTime(1.5)).toBe(null);
  });

  it('formata data para DD/MM/AAAA e usa America/Sao_Paulo', async () => {
    const mod = await import('../js/core.js');
    expect(mod.formatDateBR).toBeTypeOf('function');
    expect(mod.formatDateBR('2026-12-23')).toBe('23/12/2026');
    expect(mod.formatDateBR('invalida')).toBe('');
    expect(mod.getDateInSaoPaulo).toBeTypeOf('function');
    expect(mod.getDateInSaoPaulo(new Date('2026-12-24T02:30:00Z'))).toBe('2026-12-23');
    expect(mod.getTimeInSaoPaulo(new Date('2026-12-24T02:30:00Z'))).toBe('23:30');
  });
});

describe('Aviso não bloqueante de ordem das batidas', () => {
  it('aceita sequência normal e inclusive atravessando a meia-noite', async () => {
    const { getPunchOrderWarning } = await import('../js/core.js');
    expect(getPunchOrderWarning({ Entrada: '08:00', 'Ida para o almoço': '12:00', 'Volta do almoço': '13:00', Saída: '17:00' })).toBe('');
    expect(getPunchOrderWarning({ Entrada: '22:00', 'Ida para o almoço': '23:00', 'Volta do almoço': '00:00', Saída: '06:00' })).toBe('');
    expect(getPunchOrderWarning({ Entrada: '08:00' })).toBe('');
    expect(getPunchOrderWarning({ Entrada: '08:00', 'Volta do almoço': '13:00' })).toBe('');
  });

  it('avisa quando saída ocorre antes da entrada ou horários são iguais', async () => {
    const { getPunchOrderWarning } = await import('../js/core.js');
    expect(getPunchOrderWarning({ Entrada: '08:00', Saída: '07:00' })).toContain('Saída');
    expect(getPunchOrderWarning({ Entrada: '08:00', 'Ida para o almoço': '12:00', 'Volta do almoço': '11:00' })).toContain('Volta do almoço');
    expect(getPunchOrderWarning({ Entrada: '08:00', Saída: '08:00' })).not.toBe('');
  });
});
