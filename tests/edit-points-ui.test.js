import { describe, expect, it } from 'vitest';
import { renderEditPointsDays, renderEditPointForm } from '../js/edit-points.js';

describe('tela separada de edição de pontos', () => {
  it('lista dias reais em ordem decrescente e tem retorno à tela de ponto', () => {
    const html = renderEditPointsDays(['2026-12-20', '2026-12-23', '2026-12-21']);
    expect(html.indexOf('23/12/2026')).toBeLessThan(html.indexOf('21/12/2026'));
    expect(html.indexOf('21/12/2026')).toBeLessThan(html.indexOf('20/12/2026'));
    expect(html).toContain('Voltar para bater ponto');
  });

  it('mostra estado vazio sem inventar datas', () => {
    expect(renderEditPointsDays([])).toContain('Nenhum dia com ponto registrado');
  });

  it('preenche os quatro horários existentes da data selecionada', () => {
    const html = renderEditPointForm({
      date: '2026-12-23', Entrada: '08:10',
      'Ida para o almoço': '12:00', 'Volta do almoço': '', Saída: '17:30'
    });
    expect(html).toContain('value="08:10"');
    expect(html).toContain('value="12:00"');
    expect(html).toContain('name="Volta do almoço"');
    expect(html).toContain('value="17:30"');
  });
});
