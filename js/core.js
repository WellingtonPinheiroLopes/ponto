/**
 * Funções puras de cálculo para o Controle de Ponto.
 * Todas as durações e horários internos são tratados em minutos inteiros.
 */

/**
 * Converte string "HH:mm" para minutos desde a meia-noite.
 */
export function timeToMinutes(timeStr) {
  if (!timeStr || typeof timeStr !== 'string') return null;
  const [hrs, mins] = timeStr.split(':').map(Number);
  if (isNaN(hrs) || isNaN(mins)) return null;
  return hrs * 60 + mins;
}

/**
 * Converte minutos para string "HH:mm".
 */
export function minutesToTime(totalMinutes) {
  if (totalMinutes === null || totalMinutes === undefined) return '';
  const isNegative = totalMinutes < 0;
  const absMinutes = Math.abs(totalMinutes);
  const hrs = Math.floor(absMinutes / 60);
  const mins = absMinutes % 60;
  const sign = isNegative ? '-' : '';
  return `${sign}${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

/**
 * Retorna a configuração vigente para uma determinada data.
 * configHistory: array de { dataEfetiva: 'YYYY-MM-DD', jornada: min, almoco: min }
 */
export function getEffectiveConfig(dateStr, configHistory) {
  // Ordena por data decrescente para pegar a mais recente que seja <= dateStr
  const sorted = [...configHistory].sort((a, b) => b.dataEfetiva.localeCompare(a.dataEfetiva));
  const effective = sorted.find(c => c.dataEfetiva <= dateStr);
  return effective || configHistory[0]; // Fallback para a primeira se nenhuma bater
}

/**
 * Verifica se uma data é dia útil (Seg-Sex e não feriado).
 * feriados: array de strings 'YYYY-MM-DD'
 */
export function isWorkDay(dateStr, feriados = []) {
  const date = new Date(dateStr + 'T12:00:00'); // Meio dia para evitar problemas de fuso
  const dayOfWeek = date.getDay(); // 0 = Domingo, 6 = Sábado
  if (dayOfWeek === 0 || dayOfWeek === 6) return false;
  return !feriados.includes(dateStr);
}

/**
 * Calcula os totais de um dia.
 * @param {Object} entries - { entrada, idaAlmoco, voltaAlmoco, saida } (strings HH:mm ou null)
 * @param {Object} config - { jornada, almoco } (minutos)
 * @returns {Object} { trabalhado, saldo, situacao } (minutos)
 */
export function calculateDaily(entries, config) {
  const { entrada, saida } = entries;
  const { jornada, almoco } = config;

  const eMin = timeToMinutes(entrada);
  const sMin = timeToMinutes(saida);

  if (eMin === null) {
    return { trabalhado: 0, saldo: -jornada, situacao: 'Falta' };
  }

  if (sMin === null) {
    return { trabalhado: 0, saldo: 0, situacao: 'Incompleto' };
  }

  // Suporte a jornada que vira a meia-noite
  let totalIntervalo = sMin - eMin;
  if (totalIntervalo < 0) {
    totalIntervalo += 24 * 60;
  }

  const trabalhado = totalIntervalo - almoco;
  const saldo = trabalhado - jornada;

  let situacao = 'OK';
  if (trabalhado < 0) {
    situacao = 'Erro: Almoço > Intervalo';
  }

  return { trabalhado, saldo, situacao };
}

/**
 * Formata minutos para exibição amigável (ex: "8h 24m" ou "-0h 15m")
 */
export function formatDuration(totalMinutes) {
  const isNegative = totalMinutes < 0;
  const absMinutes = Math.abs(totalMinutes);
  const hrs = Math.floor(absMinutes / 60);
  const mins = absMinutes % 60;
  const sign = isNegative ? '-' : '';
  return `${sign}${hrs}h ${String(mins).padStart(2, '0')}m`;
}
