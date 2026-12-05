/* Mi Registro Diario — versión SOLO LECTURA.
   Una sola lista plana por día, en orden de hora del job site.
   Esta página solo muestra las órdenes: no hay forma de meter,
   cambiar ni borrar información desde aquí. */
(function () {
  var state = { day: todayStr() };

  /* ---------- utilidades ---------- */
  function $(id) { return document.getElementById(id); }
  function todayStr() { var d = new Date(); return ymd(d); }
  function ymd(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function parseDay(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 12, 0, 0); }
  function addDays(s, n) { var d = parseDay(s); d.setDate(d.getDate() + n); return ymd(d); }
  function fmtNum(n) { if (n == null || n === '') return ''; var x = Number(n); return isNaN(x) ? '' : (x % 1 === 0 ? String(x) : String(x)); }
  function fmtTime(t) {
    if (!t) return '';
    var p = t.split(':'); var h = +p[0], m = p[1] || '00';
    var ap = h >= 12 ? 'PM' : 'AM'; var h12 = h % 12; if (h12 === 0) h12 = 12;
    return h12 + ':' + m + ' ' + ap;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function getOrders() {
    var all = (typeof window.MRDGetOrders === 'function') ? window.MRDGetOrders() : [];
    return all.filter(function (o) { return o && !o.deleted; });
  }
  function dayOrders() {
    return getOrders().filter(function (o) { return o.date === state.day; })
      .sort(function (a, b) { return String(a.time || '').localeCompare(String(b.time || '')); });
  }
  function yardsTotal(o) { return (Number(o.yards) || 0) + (o.tagYards != null && o.tagYards !== '' ? (Number(o.tagYards) || 0) : 0); }
  function yardsText(o) {
    if (o.yardsPlus) {
      if (o.tagYards != null && o.tagYards !== '') return fmtNum(o.yards) + ' + ' + fmtNum(o.tagYards) + ' = ' + fmtNum(yardsTotal(o)) + ' yd';
      return fmtNum(o.yards) + '+ yd';
    }
    return fmtNum(o.yards) + ' yd';
  }

  /* ---------- render ---------- */
  function render() {
    var d = parseDay(state.day);
    $('dayLabel').textContent = d.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
    $('datePicker').value = state.day;

    var list = dayOrders();
    var total = list.reduce(function (s, o) { return s + yardsTotal(o); }, 0);
    $('daySummary').innerHTML = list.length
      ? '<strong>' + list.length + '</strong> ' + (list.length === 1 ? 'orden' : 'órdenes') + ' · <strong>' + fmtNum(total) + ' yd</strong> en total'
      : 'Sin órdenes este día.';

    var wrap = $('ordersList');
    wrap.innerHTML = '';
    $('emptyMsg').classList.toggle('hidden', list.length > 0);
    list.forEach(function (o) {
      var card = document.createElement('article');
      card.className = 'card' + (o.status === 'entregada' ? ' entregada' : '');
      var lines = '';
      lines += '<div class="card-head"><span class="card-time">' + esc(fmtTime(o.time)) + '</span>' +
        '<span class="card-client">' + esc(o.client) + '</span>' +
        '<span class="chip' + (o.status === 'entregada' ? ' entregada' : '') + '">' + (o.status === 'entregada' ? 'Entregada' : 'Pendiente') + '</span></div>';
      if (o.plant) lines += '<div class="card-plant">🏭 ' + esc(o.plant) + '</div>';
      lines += '<div class="card-yards">' + esc(yardsText(o)) + (o.psi ? ' · ' + esc(o.psi) + ' PSI' : '') + (o.mix ? ' · Mix ' + esc(o.mix) : '') + '</div>';
      if (o.pump) lines += '<div class="card-line">Bomba: ' + esc(o.pump) + '</div>';
      if (o.address) lines += '<div class="card-line">📍 ' + esc(o.address) + '</div>';
      if (o.orderNumber) lines += '<div class="card-line">Orden #' + esc(o.orderNumber) + '</div>';
      card.innerHTML = lines;
      wrap.appendChild(card);
    });
  }

  /* ---------- navegación por día ---------- */
  $('btnPrevDay').addEventListener('click', function () { state.day = addDays(state.day, -1); render(); });
  $('btnNextDay').addEventListener('click', function () { state.day = addDays(state.day, 1); render(); });
  $('btnToday').addEventListener('click', function () { state.day = todayStr(); render(); });
  $('datePicker').addEventListener('change', function () { if (this.value) { state.day = this.value; render(); } });

  /* ---------- copiar resumen (solo copia texto; no guarda datos) ---------- */
  $('btnCopy').addEventListener('click', function () {
    var list = dayOrders();
    var d = parseDay(state.day);
    var head = '📒 Mi Registro Diario — ' + d.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    var lines = [head];
    var total = 0;
    list.forEach(function (o) {
      total += yardsTotal(o);
      var parts = [fmtTime(o.time), o.client || '', o.plant || '', yardsText(o)];
      if (o.psi) parts.push(o.psi + ' PSI');
      if (o.mix) parts.push('Mix ' + o.mix);
      if (o.pump) parts.push('Bomba: ' + o.pump);
      if (o.address) parts.push(o.address);
      if (o.orderNumber) parts.push('Orden #' + o.orderNumber);
      parts.push(o.status === 'entregada' ? 'Entregada' : 'Pendiente');
      lines.push(parts.filter(Boolean).join(' · '));
    });
    lines.push('Total: ' + list.length + ' órdenes · ' + fmtNum(total) + ' yd');
    var txt = lines.join('\n');
    function done() { $('btnCopy').textContent = '✅ Copiado'; setTimeout(function () { $('btnCopy').textContent = '📋 Copiar resumen del día'; }, 1800); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () { fallbackCopy(txt); done(); });
    else { fallbackCopy(txt); done(); }
  });
  function fallbackCopy(txt) {
    var ta = document.createElement('textarea');
    ta.value = txt; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
  }

  window.addEventListener('mrd-data', render);

  render();
})();
