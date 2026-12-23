/**
 * Funções puras de cálculo do Controle de Ponto.
 * As durações são armazenadas em minutos inteiros.
 */

export function timeToMinutes(timeStr) {
    if (!timeStr || typeof timeStr !== 'string') {
        return null;
    }

    const value = timeStr.trim();
    const match = /^(\d{1,2}):([0-5]\d)$/.exec(value);

    if (!match) {
        return null;
    }

    const hours = Number(match[1]);
    const minutes = Number(match[2]);

    if (hours < 0 || hours > 23) {
        return null;
    }

    return hours * 60 + minutes;
}

export function minutesToTime(totalMinutes) {
    if (totalMinutes === null || totalMinutes === undefined) {
        return '';
    }

    const numericValue = Number(totalMinutes);

    if (!Number.isFinite(numericValue)) {
        return '';
    }

    const isNegative = numericValue < 0;
    const absoluteValue = Math.abs(Math.trunc(numericValue));
    const hours = Math.floor(absoluteValue / 60);
    const minutes = absoluteValue % 60;
    const sign = isNegative ? '-' : '';

    return `${sign}${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function getEffectiveConfig(dateStr, configHistory = []) {
    if (!Array.isArray(configHistory) || configHistory.length === 0) {
        return null;
    }

    const validHistory = configHistory
        .filter(item => item && item.dataEfetiva)
        .sort((a, b) =>
            String(b.dataEfetiva).localeCompare(String(a.dataEfetiva))
        );

    return (
        validHistory.find(
            item => String(item.dataEfetiva) <= String(dateStr)
        ) || validHistory[validHistory.length - 1]
    );
}

export function isWorkDay(dateStr, feriados = []) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        return false;
    }

    const date = new Date(`${dateStr}T12:00:00-03:00`);
    const dayOfWeek = date.getDay();

    if (dayOfWeek === 0 || dayOfWeek === 6) {
        return false;
    }

    return !feriados.includes(dateStr);
}

export function calculateDaily(entries = {}, config = {}) {
    const entrada = entries.entrada ?? null;
    const saida = entries.saida ?? null;

    const jornada = Number.isFinite(Number(config.jornada))
        ? Number(config.jornada)
        : 0;

    const almoco = Number.isFinite(Number(config.almoco))
        ? Number(config.almoco)
        : 0;

    const entradaMinutos = timeToMinutes(entrada);
    const saidaMinutos = timeToMinutes(saida);

    if (entradaMinutos === null) {
        return {
            trabalhado: 0,
            saldo: -jornada,
            situacao: 'Falta'
        };
    }

    if (saidaMinutos === null) {
        return {
            trabalhado: 0,
            saldo: 0,
            situacao: 'Incompleto'
        };
    }

    let intervaloTotal = saidaMinutos - entradaMinutos;

    if (intervaloTotal < 0) {
        intervaloTotal += 24 * 60;
    }

    const trabalhado = intervaloTotal - almoco;
    const saldo = trabalhado - jornada;

    let situacao = 'OK';

    if (trabalhado < 0) {
        situacao = 'Erro: almoço maior que intervalo';
    }

    return {
        trabalhado,
        saldo,
        situacao
    };
}

export function formatDuration(totalMinutes) {
    if (totalMinutes === null || totalMinutes === undefined) {
        return '';
    }

    const numericValue = Number(totalMinutes);

    if (!Number.isFinite(numericValue)) {
        return '';
    }

    const isNegative = numericValue < 0;
    const absoluteValue = Math.abs(Math.trunc(numericValue));
    const hours = Math.floor(absoluteValue / 60);
    const minutes = absoluteValue % 60;
    const sign = isNegative ? '-' : '';

    return `${sign}${hours}h ${String(minutes).padStart(2, '0')}m`;
}