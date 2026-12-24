import { afterEach, describe, expect, it, vi } from 'vitest';
import { deletePoint, updatePoint } from '../js/sheets.js';

vi.mock('../js/auth.js', () => ({ getAccessToken: () => 'test-token' }));

afterEach(() => vi.unstubAllGlobals());

function mockFetch(rows) {
  const fetchMock = vi.fn(async (url, options = {}) => {
    if (!options.method || options.method === 'GET') {
      return new Response(JSON.stringify({ values: rows }), { status: 200 });
    }
    return new Response(JSON.stringify({ updatedRows: 1 }), { status: 200 });
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('edição e exclusão da célula exata em Pontos', () => {
  it.each([
    ['Entrada', 'C'],
    ['Ida para o almoço', 'D'],
    ['Volta do almoço', 'E'],
    ['Saída', 'F']
  ])('edita %s na coluna %s', async (action, column) => {
    const fetchMock = mockFetch([['Data'], ['2026-12-23', '', '08:00']]);
    await updatePoint('sheet-id', '2026-12-23', action, '08:15');
    expect(fetchMock.mock.calls[1][0]).toContain(`Pontos!${column}2`);
  });

  it('limpa somente a célula selecionada ao excluir', async () => {
    const fetchMock = mockFetch([['Data'], ['2026-12-23', '', '08:00', '12:00']]);
    await deletePoint('sheet-id', '2026-12-23', 'Ida para o almoço');
    expect(fetchMock.mock.calls[1][0]).toContain('Pontos!D2');
    expect(JSON.parse(fetchMock.mock.calls[1][1].body).values).toEqual([['']]);
  });

  it.each([[], [['Data'], ['2026-12-23'], ['2026-12-23']]])('não grava se data não é única: %j', async rows => {
    const fetchMock = mockFetch(rows);
    await expect(deletePoint('sheet-id', '2026-12-23', 'Entrada')).rejects.toThrow();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
