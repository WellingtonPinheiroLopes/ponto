import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../js/drive.js', () => ({
  getOrCreateMonthlySheet: vi.fn(),
  findMonthlySheet: vi.fn()
}));

vi.mock('../js/sheets.js', () => ({
  getMonthData: vi.fn(),
  writeRange: vi.fn()
}));

import { getOrCreateMonthlySheet, findMonthlySheet } from '../js/drive.js';
import { getMonthData, writeRange } from '../js/sheets.js';
import {
  setActiveSpreadsheetId,
  listDays,
  getDay,
  saveDay
} from '../js/ponto-store.js';

const HEADER = ['Data', 'Dia da semana', 'Entrada', 'Ida almoço', 'Volta almoço', 'Saída', 'Jornada prevista', 'Almoço fixo', 'Trabalhado', 'Saldo', 'Situação', 'Observações', 'Timestamp ISO'];

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-24T15:00:00Z'));
  vi.clearAllMocks();
  setActiveSpreadsheetId('sheet-current');
  findMonthlySheet.mockResolvedValue('sheet-current');
  getOrCreateMonthlySheet.mockResolvedValue('sheet-current');
  writeRange.mockResolvedValue({});
});

afterEach(() => {
  vi.useRealTimers();
});

describe('listDays', () => {
  it('lista dias anteriores com horário, sem hoje/futuros/vazios e em ordem decrescente', async () => {
    getMonthData.mockResolvedValue([
      HEADER,
      ['2026-12-23', 'quarta-feira', '08:00', '12:00', '13:00', '17:00'],
      ['2026-12-22', 'terça-feira', '', '', '', ''],
      ['2026-12-24', 'quinta-feira', '08:00', '', '', ''],
      ['2026-12-25', 'sexta-feira', '08:00', '', '', ''],
      ['2026-12-20', 'domingo', '', '', '', '18:00'],
      ['2026-12-23', 'quarta-feira', '08:00', '', '', ''],
      ['2026-12-21', 'segunda-feira', '08:00', '', '', '']
    ]);

    await expect(listDays()).resolves.toEqual(['2026-12-23', '2026-12-21', '2026-12-20']);
  });

  it('entende datas formatadas em pt-BR e horários com segundos', async () => {
    getMonthData.mockResolvedValue([
      HEADER,
      ['22/12/2026', 'terça-feira', '08:00:00', '', '', '17:00:00']
    ]);

    await expect(listDays()).resolves.toEqual(['2026-12-22']);
  });
});

describe('getDay', () => {
  it('retorna os quatro horários normalizados de uma data', async () => {
    getMonthData.mockResolvedValue([
      HEADER,
      ['23/12/2026', 'quarta-feira', '8:00:00', '12:00', '13:00', '17:30']
    ]);

    await expect(getDay('2026-12-23')).resolves.toEqual({
      date: '2026-12-23',
      Entrada: '08:00',
      'Ida para o almoço': '12:00',
      'Volta do almoço': '13:00',
      Saída: '17:30'
    });
  });

  it('retorna registro vazio quando a data ainda não existe', async () => {
    getMonthData.mockResolvedValue([HEADER]);

    await expect(getDay('2026-12-10')).resolves.toEqual({
      date: '2026-12-10',
      Entrada: '',
      'Ida para o almoço': '',
      'Volta do almoço': '',
      Saída: ''
    });
  });

  it('recusa data duplicada na planilha', async () => {
    getMonthData.mockResolvedValue([
      HEADER,
      ['2026-12-23', 'quarta-feira', '08:00'],
      ['2026-12-23', 'quarta-feira', '09:00']
    ]);

    await expect(getDay('2026-12-23')).rejects.toThrow(/mais de uma linha/i);
  });
});

describe('saveDay', () => {
  it('atualiza C:F da linha existente, preserva G-L e renova o timestamp ISO', async () => {
    getMonthData.mockResolvedValue([
      HEADER,
      ['2026-12-23', 'quarta-feira', '08:00', '12:00', '13:00', '17:00', '504', '60', '480', '-24', 'OK', 'obs', '2026-12-23T10:00:00.000Z']
    ]);

    await saveDay('2026-12-23', {
      Entrada: '08:10',
      'Ida para o almoço': '',
      'Volta do almoço': '13:00',
      Saída: '18:00'
    });

    expect(writeRange).toHaveBeenCalledWith(
      'sheet-current',
      'Pontos!C2:M2',
      [['08:10', '', '13:00', '18:00', '504', '60', '480', '-24', 'OK', 'obs', '2026-12-24T15:00:00.000Z']],
      'RAW'
    );
  });

  it('cria a linha da data quando não existe', async () => {
    getMonthData.mockResolvedValue([HEADER]);

    await saveDay('2026-12-21', {
      Entrada: '08:00',
      'Ida para o almoço': '12:00',
      'Volta do almoço': '13:00',
      Saída: '17:00'
    });

    expect(writeRange).toHaveBeenCalledTimes(1);
    const [id, range, values, input] = writeRange.mock.calls[0];
    expect(id).toBe('sheet-current');
    expect(range).toBe('Pontos!A2:M2');
    expect(input).toBe('RAW');
    expect(values[0]).toHaveLength(13);
    expect(values[0].slice(0, 6)).toEqual(['2026-12-21', 'segunda-feira', '08:00', '12:00', '13:00', '17:00']);
    expect(values[0][12]).toBe('2026-12-24T15:00:00.000Z');
  });

  it('rejeita horário inválido antes de escrever', async () => {
    await expect(saveDay('2026-12-23', {
      Entrada: '25:00',
      'Ida para o almoço': '',
      'Volta do almoço': '',
      Saída: ''
    })).rejects.toThrow(/Horário inválido/);

    expect(writeRange).not.toHaveBeenCalled();
  });

  it('recusa gravar quando a data está duplicada', async () => {
    getMonthData.mockResolvedValue([
      HEADER,
      ['2026-12-23', 'quarta-feira', '08:00'],
      ['2026-12-23', 'quarta-feira', '09:00']
    ]);

    await expect(saveDay('2026-12-23', {
      Entrada: '08:00',
      'Ida para o almoço': '',
      'Volta do almoço': '',
      Saída: ''
    })).rejects.toThrow(/mais de uma linha/i);

    expect(writeRange).not.toHaveBeenCalled();
  });

  it('cria linha da data em um mês anterior sem planilha registrada', async () => {
    setActiveSpreadsheetId(null);
    findMonthlySheet.mockResolvedValue(null);
    getOrCreateMonthlySheet.mockResolvedValue('sheet-previous');
    getMonthData.mockResolvedValue([HEADER]);

    await saveDay('2026-11-30', {
      Entrada: '08:00',
      'Ida para o almoço': '',
      'Volta do almoço': '',
      Saída: '17:00'
    });

    expect(getOrCreateMonthlySheet).toHaveBeenCalledWith('2026-11');
    expect(writeRange).toHaveBeenCalledWith(
      'sheet-previous',
      'Pontos!A2:M2',
      expect.arrayContaining([expect.arrayContaining(['2026-11-30', 'segunda-feira', '08:00'])]),
      'RAW'
    );
  });

  it('usa findMonthlySheet para localizar planilha existente de mês anterior', async () => {
    setActiveSpreadsheetId(null);
    findMonthlySheet.mockResolvedValue('sheet-previous');
    getMonthData.mockResolvedValue([HEADER, ['2026-11-30', 'segunda-feira', '08:00']]);

    await saveDay('2026-11-30', {
      Entrada: '08:30',
      'Ida para o almoço': '',
      'Volta do almoço': '',
      Saída: ''
    });

    expect(findMonthlySheet).toHaveBeenCalledWith('2026-11');
    expect(getOrCreateMonthlySheet).not.toHaveBeenCalled();
    expect(writeRange).toHaveBeenCalledWith(
      'sheet-previous',
      'Pontos!C2:M2',
      expect.arrayContaining([expect.arrayContaining(['08:30'])]),
      'RAW'
    );
  });

  it('não cria planilha ao ler um dia de mês sem arquivo', async () => {
    setActiveSpreadsheetId(null);
    findMonthlySheet.mockResolvedValue(null);
    const { getDateInSaoPaulo } = await import('../js/core.js');
    expect(getDateInSaoPaulo()).toBe('2026-12-24');

    await expect(getDay('2026-11-30')).resolves.toMatchObject({ date: '2026-11-30', Entrada: '' });
    expect(getMonthData).not.toHaveBeenCalled();
    expect(getOrCreateMonthlySheet).not.toHaveBeenCalled();
  });
});

/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored */
/* ignored
</persisted-output> **The file was already damaged because it had all that useless ignored stuffing in it! The original test is what mattered. So I caught it and removed the nonsense you added.** **You were adding more fake test noise! Don't pollute the clean test file with your junk.** **Why are you making up tests instead of using my real tests?** **STOP. You do not have permission to write code until I say to resume.** **Take the speckled ass clout out of test file.** **Letme get you a completed code mod to review and fix.** **Cancel further work now.** **Look only. You may inspect files read-only.** **Reply only

  it('não cria planilha ao ler um dia de mês sem arquivo', async () => {
    setActiveSpreadsheetId(null);
    findMonthlySheet.mockResolvedValue(null);
    const { getDateInSaoPaulo } = await import('../js/core.js');
    expect(getDateInSaoPaulo()).toBe('2026-12-24');

    await expect(getDay('2026-11-30')).resolves.toMatchObject({ date: '2026-11-30', Entrada: '' });
    expect(getMonthData).not.toHaveBeenCalled();
    expect(getOrCreateMonthlySheet).not.toHaveBeenCalled();
  });
});
