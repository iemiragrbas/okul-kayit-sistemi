import { escapeHtml, attendanceMeta, statusInfo } from './utils.js';

export function statCard(options) {
  return '' +
    '<div class="card stat-card">' +
      '<div class="card-body">' +
        '<div class="stat-icon tone-' + escapeHtml(options.tone || 'blue') + '">' +
          '<i class="bi ' + escapeHtml(options.icon || 'bi-graph-up') + '"></i>' +
        '</div>' +
        '<div class="min-w-0">' +
          '<div class="stat-value">' + escapeHtml(options.value) + '</div>' +
          '<div class="stat-label">' + escapeHtml(options.label) + '</div>' +
          (options.hint ? '<div class="small text-secondary mt-1">' + escapeHtml(options.hint) + '</div>' : '') +
        '</div>' +
      '</div>' +
    '</div>';
}

export function tableEmptyRow(colspan, title, text) {
  return '' +
    '<tr class="empty-row">' +
      '<td colspan="' + Number(colspan) + '">' +
        '<i class="bi bi-inbox empty-icon"></i>' +
        '<div class="fw-semibold text-dark mb-1">' + escapeHtml(title || 'Kayıt bulunamadı') + '</div>' +
        '<div class="small">' + escapeHtml(text || '') + '</div>' +
      '</td>' +
    '</tr>';
}

export function emptyState(icon, title, text, actionHtml) {
  return '' +
    '<div class="text-center py-5 px-3">' +
      '<div class="stat-icon tone-blue mx-auto mb-3"><i class="bi ' + escapeHtml(icon || 'bi-inbox') + '"></i></div>' +
      '<h2 class="h6 fw-bold mb-1">' + escapeHtml(title) + '</h2>' +
      '<p class="text-secondary small mb-3">' + escapeHtml(text || '') + '</p>' +
      (actionHtml || '') +
    '</div>';
}

export function sortHeader(key, label, sortKey, sortDir) {
  var active = sortKey === key;
  var indicator = active ? (sortDir === 'asc' ? '▲' : '▼') : '↕';
  return '<button type="button" class="sort-btn' + (active ? ' active' : '') + '" data-sort="' + escapeHtml(key) + '">' +
    escapeHtml(label) +
    '<span class="sort-indicator" aria-hidden="true">' + indicator + '</span>' +
    '</button>';
}

export function statusBadge(average, passGrade) {
  var info = statusInfo(average, passGrade);
  return '<span class="badge ' + info.className + '">' + escapeHtml(info.label) + '</span>';
}

export function attendanceBadge(status) {
  var info = attendanceMeta(status);
  return '<span class="badge ' + info.className + '">' + escapeHtml(info.label) + '</span>';
}

export function options(items, selected, placeholder) {
  var html = '';
  if (placeholder !== undefined) {
    html += '<option value="">' + escapeHtml(placeholder) + '</option>';
  }
  items.forEach(function (item) {
    var isSelected = String(item.value) === String(selected);
    html += '<option value="' + escapeHtml(item.value) + '"' + (isSelected ? ' selected' : '') + '>' +
      escapeHtml(item.label) + '</option>';
  });
  return html;
}

export function classOptions(classes, selected, placeholder) {
  return options(classes.map(function (item) {
    return { value: item.id, label: item.name };
  }), selected, placeholder);
}

export function courseOptions(courses, selected, placeholder) {
  return options(courses.map(function (item) {
    return { value: item.id, label: item.name + (item.code ? ' (' + item.code + ')' : '') };
  }), selected, placeholder);
}

export function teacherOptions(teachers, selected, placeholder) {
  return options(teachers.map(function (item) {
    return { value: item.id, label: (item.firstName + ' ' + item.lastName).trim() };
  }), selected, placeholder);
}

export function alertBox(message, type) {
  return '<div class="alert alert-' + escapeHtml(type || 'danger') + ' py-2 small mb-0" role="alert">' +
    escapeHtml(message) + '</div>';
}

export function miniStat(value, label) {
  return '<div class="mini-stat"><span class="value">' + escapeHtml(value) + '</span><span class="label">' + escapeHtml(label) + '</span></div>';
}
