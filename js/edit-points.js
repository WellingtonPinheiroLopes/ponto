import { formatDateBR } from './core.js';
import { getDay, listDays, saveDay } from './ponto-store.js';

const ACTIONS = ['Entrada', 'Ida para o almoço', 'Volta do almoço', 'Saída'];

export function renderEditPointsDays(days = []) {
  const validDays = [...new Set(Array.isArray(days) ? days : [])]
    .filter(date => formatDateBR(date))
    .sort((a, b) => b.localeCompare(a));

  const dayList = validDays.length
    ? `<div class="edit-days-list" aria-label="Dias com registros">${validDays.map(date => `<button type="button" class="past-day-btn" data-edit-date="${escapeHtml(date)}">${escapeHtml(formatDateBR(date))}</button>`).join('')}</div>`
    : '<p class="past-days-empty">Nenhum dia com ponto registrado.</p>';

  return `<section class="edit-points-screen" aria-labelledby="edit-points-title"><header class="edit-points-header"><div><p class="eyebrow">Histórico</p><h1 id="edit-points-title">Editar pontos</h1><p>Selecione um dia para corrigir os horários registrados.</p></div><button type="button" class="btn-back" data-edit-back>← Voltar para bater ponto</button></header><div class="card"><h2>Dias com registros</h2>${dayList}<div id="edit-point-editor" aria-live="polite"><p class="past-days-empty">Selecione um dia para editar.</p></div></div></section>`;
}

export function renderEditPointForm(day = {}) {
  const date = String(day.date || '');
  const fields = ACTIONS.map(action => `<label class="edit-time-field" for="edit-${ACTIONS.indexOf(action)}"><span>${escapeHtml(action)}</span><input id="edit-${ACTIONS.indexOf(action)}" name="${escapeHtml(action)}" type="time" step="60" value="${escapeHtml(day[action] || '')}"></label>`).join('');
  return `<form class="edit-point-form" data-edit-point-form data-edit-date="${escapeHtml(date)}"><h3>Horários de ${escapeHtml(formatDateBR(date) || date)}</h3><div class="edit-time-grid">${fields}</div><button type="submit" class="btn-punch-main">Salvar alterações</button></form>`;
}

export async function mountEditPointsScreen(container, onBack) {
  container.innerHTML = '<section class="edit-points-screen"><p role="status">Carregando dias com registros…</p><button type="button" class="btn-back" data-edit-back>← Voltar para bater ponto</button></section>';
  container.querySelector('[data-edit-back]').addEventListener('click', onBack);

  try {
    container.innerHTML = renderEditPointsDays(await listDays());
    container.querySelector('[data-edit-back]').addEventListener('click', onBack);
  } catch (error) {
    container.innerHTML = `<section class="edit-points-screen"><button type="button" class="btn-back" data-edit-back>← Voltar para bater ponto</button><div class="toast toast-error" role="alert">Não foi possível carregar os dias: ${escapeHtml(error.message)}</div></section>`;
    container.querySelector('[data-edit-back]').addEventListener('click', onBack);
    return;
  }

  container.addEventListener('click', async event => {
    const button = event.target.closest('[data-edit-date]');
    if (!button) return;
    const editor = container.querySelector('#edit-point-editor');
    editor.innerHTML = '<p role="status">Carregando horários…</p>';
    try {
      editor.innerHTML = renderEditPointForm(await getDay(button.dataset.editDate));
    } catch (error) {
      editor.innerHTML = `<div class="toast toast-error" role="alert">Não foi possível carregar esse dia: ${escapeHtml(error.message)}</div>`;
    }
  });

  container.addEventListener('submit', async event => {
    if (!event.target.matches('[data-edit-point-form]')) return;
    event.preventDefault();
    const form = event.target;
    const records = Object.fromEntries(ACTIONS.map(action => [action, String(new FormData(form).get(action) || '')]));
    const submitButton = form.querySelector('[type="submit"]');
    submitButton.disabled = true;
    let feedback = form.querySelector('[data-edit-feedback]');
    if (!feedback) {
      feedback = document.createElement('p');
      feedback.dataset.editFeedback = '';
      feedback.setAttribute('role', 'status');
      form.append(feedback);
    }
    feedback.textContent = 'Salvando alterações…';
    try {
      await saveDay(form.dataset.editDate, records);
      feedback.textContent = 'Alterações salvas com sucesso.';
      submitButton.disabled = false;
    } catch (error) {
      feedback.setAttribute('role', 'alert');
      feedback.textContent = `Não foi possível salvar: ${error.message} Seus valores foram mantidos. Tente salvar novamente.`;
      submitButton.disabled = false;
    }
  });
}

function escapeHtml(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#039;');
}
