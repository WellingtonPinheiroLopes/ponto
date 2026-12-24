import { describe, expect, it } from 'vitest';
import { mapPointRow } from '../js/report-mapping.js';

describe('mapeamento dos horários da planilha para o relatório', () => {
  it('lê Saída da coluna F, sem confundir com Volta do almoço em E', () => {
    expect(mapPointRow(['2026-12-23', 'quarta-feira', '08:00', '12:00', '13:00', '17:00']))
      .toEqual({ data: '2026-12-23', entrada: '08:00', idaAlmoco: '12:00', voltaAlmoco: '13:00', saida: '17:00' });
  });
});
