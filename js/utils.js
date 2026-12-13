export const WEEKDAYS = [
  { value: 1, label: 'Pazartesi', short: 'Pzt' },
  { value: 2, label: 'Salı', short: 'Sal' },
  { value: 3, label: 'Çarşamba', short: 'Çar' },
  { value: 4, label: 'Perşembe', short: 'Per' },
  { value: 5, label: 'Cuma', short: 'Cum' }
];

export const LESSON_SLOTS = [
  { no: 1, start: '08:00', end: '08:40' },
  { no: 2, start: '08:50', end: '09:30' },
  { no: 3, start: '09:40', end: '10:20' },
  { no: 4, start: '10:30', end: '11:10' },
  { no: 5, start: '11:20', end: '12:00' },
  { no: 6, start: '13:00', end: '13:40' },
  { no: 7, start: '13:50', end: '14:30' },
  { no: 8, start: '14:40', end: '15:20' }
];

export const ATTENDANCE_STATUSES = [
  { key: 'present', label: 'Var', className: 'badge-soft-success' },
  { key: 'absent', label: 'Yok', className: 'badge-soft-danger' },
  { key: 'late', label: 'Geç', className: 'badge-soft-warning' },
  { key: 'excused', label: 'İzinli', className: 'badge-soft-info' }
];

export function escapeHtml(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, function (char) {
    return {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[char];
  });
}

export function round(value, digits) {
  var factor = Math.pow(10, digits == null ? 2 : digits);
  return Math.round((Number(value) + Number.EPSILON) * factor) / factor;
}

export function formatNumber(value, digits) {
  if (value === null || value === undefined || value === '') return '—';
  var number = Number(value);
  if (!Number.isFinite(number)) return '—';
  return number.toLocaleString('tr-TR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits == null ? 2 : digits
  });
}

export function formatPercent(value, digits) {
  if (value === null || value === undefined || value === '') return '—';
  var number = Number(value);
  if (!Number.isFinite(number)) return '—';
  return '%' + formatNumber(number, digits == null ? 1 : digits);
}

export function todayISO() {
  var now = new Date();
  var year = now.getFullYear();
  var month = String(now.getMonth() + 1).padStart(2, '0');
  var day = String(now.getDate()).padStart(2, '0');
  return year + '-' + month + '-' + day;
}

export function addDaysISO(iso, amount) {
  var date = new Date(iso + 'T00:00:00');
  date.setDate(date.getDate() + amount);
  var year = date.getFullYear();
  var month = String(date.getMonth() + 1).padStart(2, '0');
  var day = String(date.getDate()).padStart(2, '0');
  return year + '-' + month + '-' + day;
}

export function formatDate(value) {
  if (!value) return '—';
  var date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(value + 'T00:00:00') : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function weekdayIndex() {
  var day = new Date().getDay();
  return day >= 1 && day <= 5 ? day : null;
}

export function weekdayLabel(day) {
  var found = WEEKDAYS.find(function (item) { return item.value === Number(day); });
  return found ? found.label : '—';
}

export function attendanceMeta(key) {
  return ATTENDANCE_STATUSES.find(function (item) { return item.key === key; }) ||
    { key: key, label: key || '—', className: 'badge-soft-secondary' };
}

export function statusInfo(average, passGrade) {
  if (average === null || average === undefined || average === '' || !Number.isFinite(Number(average))) {
    return { label: '—', className: 'badge-soft-secondary' };
  }
  return Number(average) >= Number(passGrade == null ? 50 : passGrade)
    ? { label: 'Geçti', className: 'badge-soft-success' }
    : { label: 'Kaldı', className: 'badge-soft-danger' };
}

export function compareText(a, b) {
  return String(a || '').localeCompare(String(b || ''), 'tr', { sensitivity: 'base' });
}

export function compareStudentNo(a, b) {
  var aText = String(a || '').trim();
  var bText = String(b || '').trim();
  var aNumber = Number(aText);
  var bNumber = Number(bText);
  var aNumeric = aText !== '' && Number.isFinite(aNumber);
  var bNumeric = bText !== '' && Number.isFinite(bNumber);

  if (aNumeric && bNumeric && aNumber !== bNumber) return aNumber - bNumber;
  if (aNumeric && !bNumeric) return -1;
  if (!aNumeric && bNumeric) return 1;
  return aText.localeCompare(bText, 'tr', { numeric: true, sensitivity: 'base' });
}

export function compareNumberWithEmptyLast(a, b) {
  var aEmpty = a === null || a === undefined || a === '';
  var bEmpty = b === null || b === undefined || b === '';
  if (aEmpty && bEmpty) return 0;
  if (aEmpty) return 1;
  if (bEmpty) return -1;
  return Number(a) - Number(b);
}

export function toCsv(headers, rows) {
  function cell(value) {
    var text = value === null || value === undefined ? '' : String(value);
    return '"' + text.replace(/"/g, '""') + '"';
  }
  var lines = [headers.map(cell).join(';')];
  rows.forEach(function (row) {
    lines.push(row.map(cell).join(';'));
  });
  return '\uFEFF' + lines.join('\r\n');
}

export function downloadFile(filename, content, mime) {
  var blob = content instanceof Blob
    ? content
    : new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
  var url = URL.createObjectURL(blob);
  var link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
}

export function downloadCsv(filename, headers, rows) {
  downloadFile(filename, toCsv(headers, rows), 'text/csv;charset=utf-8');
}

export function slugify(value) {
  var map = {
    'ç': 'c', 'Ç': 'c', 'ğ': 'g', 'Ğ': 'g', 'ı': 'i', 'I': 'i', 'İ': 'i',
    'ö': 'o', 'Ö': 'o', 'ş': 's', 'Ş': 's', 'ü': 'u', 'Ü': 'u'
  };
  var text = String(value || '').split('').map(function (char) {
    return map[char] || char;
  }).join('');
  return text.toLocaleLowerCase('tr')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'dosya';
}

export function showToast(message, type) {
  var host = document.getElementById('toastHost');
  if (!host || typeof bootstrap === 'undefined') {
    window.alert(message);
    return;
  }

  var tone = type || 'success';
  var darkClose = tone === 'warning' || tone === 'info' || tone === 'light';
  var element = document.createElement('div');
  element.className = 'toast align-items-center text-bg-' + tone + ' border-0';
  element.setAttribute('role', 'alert');
  element.setAttribute('aria-live', 'assertive');
  element.setAttribute('aria-atomic', 'true');
  element.innerHTML =
    '<div class="d-flex">' +
      '<div class="toast-body">' + escapeHtml(message) + '</div>' +
      '<button type="button" class="btn-close' + (darkClose ? '' : ' btn-close-white') + ' me-2 m-auto" data-bs-dismiss="toast" aria-label="Kapat"></button>' +
    '</div>';

  host.appendChild(element);
  var toast = new bootstrap.Toast(element, { delay: 3200 });
  element.addEventListener('hidden.bs.toast', function () { element.remove(); });
  toast.show();
}

export function printHtml(title, subtitle, bodyHtml) {
  var win = window.open('', '_blank', 'width=1120,height=820');
  if (!win) {
    showToast('Yazdırma penceresi engellendi. Tarayıcı açılır pencere iznini kontrol edin.', 'danger');
    return;
  }

  var documentHtml =
    '<!DOCTYPE html><html lang="tr"><head><meta charset="UTF-8">' +
    '<title>' + escapeHtml(title) + '</title><style>' +
    '@page{size:A4 landscape;margin:12mm}' +
    '*{box-sizing:border-box}' +
    'body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#111827;margin:0}' +
    'h1{font-size:18px;margin:0 0 4px}' +
    '.meta{font-size:12px;color:#4b5563;margin-bottom:16px;display:flex;gap:16px;flex-wrap:wrap}' +
    'table{width:100%;border-collapse:collapse;font-size:11.5px}' +
    'th,td{border:1px solid #cbd5e1;padding:5px 7px;text-align:left;vertical-align:top}' +
    'th{background:#f1f5f9}' +
    '.text-end{text-align:right}' +
    '.muted{color:#6b7280}' +
    '.schedule-table{table-layout:fixed}' +
    '.schedule-table th,.schedule-table td{text-align:center;height:42px}' +
    '.schedule-table td div{font-size:10px;line-height:1.25}' +
    '.badge{display:inline-block;padding:1px 6px;border-radius:999px;font-size:10px;background:#f1f5f9}' +
    '</style></head><body>' +
    '<h1>' + escapeHtml(title) + '</h1>' +
    '<div class="meta">' + subtitle +
    '<span>Yazdırma: ' + escapeHtml(new Date().toLocaleString('tr-TR')) + '</span></div>' +
    bodyHtml +
    '</body></html>';

  win.document.open();
  win.document.write(documentHtml);
  win.document.close();
  win.focus();
  window.setTimeout(function () { win.print(); }, 350);
}

export function initials(firstName, lastName) {
  var first = String(firstName || '').trim().charAt(0);
  var last = String(lastName || '').trim().charAt(0);
  return (first + last).toLocaleUpperCase('tr') || '?';
}
