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

const PUNCH_ORDER = ['Entrada', 'Ida para o almoço', 'Volta do almoço', 'Saída'];

export function validatePunchTimes(entries = {}, nowMinutes) {
    const parsed = [];
    for (const action of PUNCH_ORDER) {
        const raw = entries[action];
        if (raw === null || raw === undefined || raw === '') continue;
        const minutes = timeToMinutes(raw);
        if (minutes === null) return { valid: false, error: `Horário inválido para ${action}.` };
        parsed.push({ action, minutes });
    }

    const first = parsed[0]?.minutes;
    const currentDay = Number.isFinite(nowMinutes) ? ((nowMinutes % 1440) + 1440) % 1440 : null;
    const wraps = first !== undefined && currentDay !== null && first > currentDay && parsed.some((item, index) => index > 0 && item.minutes < parsed[index - 1].minutes);
    let previous = null;
    for (const { action, minutes } of parsed) {
        let value = minutes;
        if (wraps && value < first) value += 1440;
        if (previous !== null && (value <= previous || value - previous >= 720)) {
            return { valid: false, error: `A ordem de ${action} não é coerente.` };
        }
        previous = value;
    }

    if (currentDay !== null && first !== undefined) {
        const now = wraps ? currentDay + 1440 : currentDay;
        if (!wraps && first > currentDay) {
            return { valid: false, error: 'Entrada não pode ser um horário futuro.' };
        }
        for (const { action, minutes } of parsed) {
            const value = wraps && minutes < first ? minutes + 1440 : minutes;
            if (value > now) return { valid: false, error: `${action} não pode ser um horário futuro.` };
        }
    }
    return { valid: true, error: '' };
}

export function calculateElapsed(entries = {}, nowMinutes) {
    const first = timeToMinutes(entries.Entrada);
    if (first === null) return { trabalhado: 0, intervaloAlmoco: null, situacao: 'Sem entrada' };
    const absolute = (value, reference) => {
        const minute = timeToMinutes(value);
        if (minute === null) return null;
        return minute < reference ? minute + 1440 : minute;
    };
    const start = first;
    const lunchStart = absolute(entries['Ida para o almoço'], start);
    const lunchEnd = lunchStart === null ? null : absolute(entries['Volta do almoço'], lunchStart);
    const exit = absolute(entries.Saída, lunchEnd ?? start);
    let end = exit;
    if (end === null && Number.isFinite(nowMinutes)) {
        let now = ((nowMinutes % 1440) + 1440) % 1440;
        if (now < start) now += 1440;
        end = now;
    }
    const workEnd = lunchStart ?? end;
    const trabalhado = workEnd === null ? 0 : Math.max(0, workEnd - start);
    const intervaloAlmoco = lunchStart !== null && lunchEnd !== null ? Math.max(0, lunchEnd - lunchStart) : null;
    return { trabalhado, intervaloAlmoco, situacao: exit === null ? 'Incompleto' : 'Completo' };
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