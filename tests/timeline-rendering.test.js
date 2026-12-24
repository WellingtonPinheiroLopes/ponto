import { describe, expect, it } from 'vitest';
import { renderTimelineControls, renderPastDays, getSaveFeedback } from '../js/ui.js';

describe('controles da linha do tempo', () => {
  it('oferece Editar para todos os quatro campos, mesmo vazios', () => {
    for (const action of ['Entrada', 'Ida para o almoço', 'Volta do almoço', 'Saída']) {
      const html = renderTimelineControls(action, '');
      expect(html).toContain('data-edit-point');
      expect(html).toContain('>Editar</button>');
      expect(html).not.toContain('data-delete-point');
    }
  });

  it('mostra Excluir apenas quando há horário preenchido', () => {
    const html = renderTimelineControls('Entrada', '08:00');
    expect(html).toContain('>Editar</button>');
    expect(html).toContain('data-delete-point="Entrada"');
  });

  it('troca o campo por input de hora, Salvar e Cancelar no modo de edição', () => {
    const html = renderTimelineControls('Volta do almoço', '13:15', true);
    expect(html).toContain('type="time"');
    expect(html).toContain('value="13:15"');
    expect(html).toContain('>Salvar</button>');
    expect(html).toContain('>Cancelar</button>');
    expect(html).not.toContain('data-edit-point');
  });
});

describe('feedback de salvamento com aviso de ordem', () => {
  it('preserva o aviso de ordem mesmo se a recarga após gravar falhar', () => {
    expect(getSaveFeedback('Horários inconsistentes.', new Error('Falha de leitura.')))
      .toEqual({ type: 'warning', message: 'Alteração salva. Atenção: Horários inconsistentes. Não foi possível atualizar a tela: Falha de leitura.' });
  });

  it('mostra erro de atualização sem aviso quando a leitura falha', () => {
    expect(getSaveFeedback('', new Error('Falha de leitura.')))
      .toEqual({ type: 'warning', message: 'Alteração salva, mas não foi possível atualizar a tela: Falha de leitura.' });
  });
});

describe('lista de dias anteriores', () => {
  it('renderiza do mais recente para o mais antigo em DD/MM/AAAA', () => {
    const html = renderPastDays(['2026-12-20', '2026-12-23', '2026-12-21'], null);
    expect(html).toContain('23/12/2026');
    expect(html.indexOf('23/12/2026')).toBeLessThan(html.indexOf('21/12/2026'));
    expect(html.indexOf('21/12/2026')).toBeLessThan(html.indexOf('20/12/2026'));
  });

  it('marca o dia selecionado e mostra estado vazio', () => {
    expect(renderPastDays(['2026-12-23'], '2026-12-23')).toContain('aria-current="date"');
    expect(renderPastDays([], null)).toContain('Nenhum dia anterior');
  });
});
