import { describe, expect, it } from 'vitest';
import { renderTimelineControls } from '../js/ui.js';

describe('controles da linha do tempo', () => {
  it('oferece Editar para cada ponto preenchido e nenhum controle para pontos vazios', () => {
    const times = {
      Entrada: '08:00',
      'Ida para o almoço': '12:00',
      'Volta do almoço': '13:00',
      Saída: ''
    };

    expect(renderTimelineControls('Entrada', times.Entrada)).toContain('>Editar</button>');
    expect(renderTimelineControls('Ida para o almoço', times['Ida para o almoço'])).toContain('>Editar</button>');
    expect(renderTimelineControls('Volta do almoço', times['Volta do almoço'])).toContain('>Editar</button>');
    expect(renderTimelineControls('Saída', times['Saída'])).toBe('');
  });
});
