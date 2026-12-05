/* ============================================================
   Lectura de datos (Supabase) — SOLO LECTURA
   Mi Registro Diario (versión para ver): lee la misma fila de
   órdenes que usa el sitio principal, en la tabla
   «collections». Esta versión NO escribe nada: solo hace
   lecturas (GET) y refresca sola cada 15 segundos.
   ============================================================ */
(function () {
  var SUPABASE_URL = 'https://hlirpqoipffmgrswjwjh.supabase.co';
  var SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhsaXJwcW9pcGZmbWdyc3dqd2poIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTIwMzgxMjYsImV4cCI6MjEwNzYxNDEyNn0.nQViqm-248HI2wiBDTg8KRN0dUgH4-CZ4f2eXS4RODs';
  var ORDERS_KEY = 'mi_registro_diario_v1';

  var orders = [];
  var failCount = 0;

  function headers() { return { 'apikey': SUPABASE_ANON_KEY, 'Authorization': 'Bearer ' + SUPABASE_ANON_KEY }; }

  function setPill(txt) {
    var el = document.getElementById('syncPill');
    if (el) el.textContent = txt;
  }
  function refreshPill() {
    if (failCount > 0) setPill('⚠️ Sin conexión — se reintenta solo');
    else setPill('☁️ Sincronizado');
  }

  function parseArr(str) { try { var a = JSON.parse(str || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }

  function notify() { try { window.dispatchEvent(new Event('mrd-data')); } catch (e) {} }

  function pullOrders() {
    fetch(SUPABASE_URL + '/rest/v1/collections?select=name,data,updated_at&name=eq.' + encodeURIComponent(ORDERS_KEY), { headers: headers() })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (rows) {
        var row = rows && rows.length ? rows[0] : null;
        if (row && row.data != null) {
          failCount = 0;
          var fresh = parseArr(row.data);
          if (JSON.stringify(fresh) !== JSON.stringify(orders)) { orders = fresh; notify(); }
        } else if (!row) {
          failCount = 0;
        } else {
          failCount++;
        }
        refreshPill();
      })
      .catch(function () { failCount++; refreshPill(); });
  }

  /* La app lee las órdenes desde aquí (solo lectura). */
  window.MRDGetOrders = function () { return orders.slice(); };

  document.addEventListener('visibilitychange', function () { if (!document.hidden) pullOrders(); });
  window.addEventListener('online', pullOrders);
  setInterval(pullOrders, 15000);

  pullOrders();
  refreshPill();
})();
