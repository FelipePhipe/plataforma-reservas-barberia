{
// ---------- Utilidades ----------
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DIAS = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
const DIAS_C = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];
const MESES = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const pad = n => String(n).padStart(2,'0');
const hhmm = d => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const aMin = s => { const [h,m] = s.split(':').map(Number); return h*60+m; };
const fecha = d => `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`;
const clave = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const dinero = (n, desde) => n == null || n === '' ? 'Consultar' : `${desde ? 'desde ' : ''}$${Number(n).toFixed(2)}`;
const durTxt = m => m >= 60 ? `${Math.floor(m/60)} h${m%60 ? ' ' + m%60 + ' min' : ''}` : `${m} min`;
const hoy0 = () => { const d = new Date(); d.setHours(0,0,0,0); return d; };
const masDias = (d, n) => { const x = new Date(d); x.setDate(x.getDate()+n); return x; };
const conHora = (d, s) => { const x = new Date(d); const m = aMin(s); x.setHours(Math.floor(m/60), m%60, 0, 0); return x; };
const proximo = dia => { let d = masDias(hoy0(), 1); while (d.getDay() !== dia) d = masDias(d, 1); return d; };
const anterior = dia => { let d = masDias(hoy0(), -1); while (d.getDay() !== dia) d = masDias(d, -1); return d; };
const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const leer = (k, def) => { try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch { return def; } };

// ---------- Regla de negocio: un barbero, una cita a la vez ----------
const solapa = (a, b) => a.inicio < b.fin && a.fin > b.inicio;
const finDe = (inicio, dur) => new Date(inicio.getTime() + dur*60000);
const enFranja = (iv, franjas) => {
  if (iv.inicio.toDateString() !== iv.fin.toDateString()) return false;
  const i = iv.inicio.getHours()*60 + iv.inicio.getMinutes(), f = iv.fin.getHours()*60 + iv.fin.getMinutes();
  return franjas.some(fr => fr.dia === iv.inicio.getDay() && i >= aMin(fr.inicio) && f <= aMin(fr.fin));
};
const ocupado = (barbId, iv) => S.reservas.some(r => r.barbero === barbId && r.estado !== 'CANCELADA' && solapa(iv, r));
function validar(servId, barbId, inicio) {
  const s = S.servicios.find(x => x.id === servId), b = S.barberos.find(x => x.id === barbId);
  if (!s || !b || !s.activo || !b.activo) return 'El servicio o el barbero ya no está disponible.';
  if (!b.servicios.includes(s.id)) return `${b.nombre} no realiza ${s.nombre.toLowerCase()}.`;
  if (inicio <= new Date()) return 'Solo puedes reservar en una fecha y hora futura.';
  const iv = { inicio, fin: finDe(inicio, s.dur) };
  if (!enFranja(iv, b.franjas)) return 'Ese horario está fuera de la atención del barbero.';
  if (ocupado(b.id, iv)) return 'Ese horario acaba de ser ocupado. Elige otro.';
  return null;
}
function horarios(d, servId, barbSel) {
  const s = S.servicios.find(x => x.id === servId), ahora = new Date(), mapa = new Map();
  const bs = S.barberos.filter(b => b.activo && b.servicios.includes(servId) && (barbSel === 'cualquiera' || b.id === barbSel));
  for (const b of bs) for (const fr of b.franjas.filter(f => f.dia === d.getDay()))
    for (let m = aMin(fr.inicio); m + s.dur <= aMin(fr.fin); m += 15) {
      const inicio = new Date(d); inicio.setHours(Math.floor(m/60), m%60, 0, 0);
      if (inicio <= ahora) continue;
      const libre = !ocupado(b.id, { inicio, fin: finDe(inicio, s.dur) }), k = +inicio, prev = mapa.get(k);
      if (!prev || (!prev.libre && libre)) mapa.set(k, { inicio, libre, barbero: libre ? b.id : null });
    }
  return [...mapa.values()].sort((a, b) => a.inicio - b.inicio);
}

// ---------- Datos confirmados para F16 HOUSE BARBER (Macas) ----------
function semilla() {
  const SERV = [
    { id:'clasico', cat:'Cortes', nombre:'Corte normal', desc:'Corte clásico con máquina y tijera.', dur:30, precio:5, activo:true },
    { id:'degradado', cat:'Cortes', nombre:'Corte degradado (fade)', desc:'Desvanecido con máquina y navaja.', dur:45, precio:5, activo:true },
    { id:'nino', cat:'Cortes', nombre:'Corte de niño', desc:'Corte infantil con detalle y cuidado.', dur:40, precio:5, activo:true },
    { id:'corte-barba', cat:'Barba', nombre:'Corte + barba', desc:'Corte a elección y perfilado de barba.', dur:60, precio:7, activo:true },
    { id:'barba', cat:'Barba', nombre:'Barba sola', desc:'Recorte y contorno con navaja.', dur:10, precio:3, activo:true },
    { id:'cejas', cat:'Barba', nombre:'Cejas', desc:'Perfilado limpio con navaja.', dur:5, precio:1, activo:true },
    { id:'otros', cat:'Extras', nombre:'Diseños, tintes o mascarilla', desc:'Servicio personalizado según estilo.', dur:20, precio:5, activo:true }
  ];
  const L = [1,2,3,4,5,6];
  const jona = L.map(d => ({dia:d, inicio:'09:00', fin:'21:00'})).concat([{dia:0, inicio:'09:00', fin:'17:00'}]);
  const lun = proximo(1), sab = proximo(6), ayer = anterior(5);
  const R = (id, cli, serv, barb, d, ini, estado) => { const s = SERV.find(x => x.id === serv), inicio = conHora(d, ini); return { id, cliente:cli, servicio:serv, barbero:barb, inicio, fin:finDe(inicio, s.dur), estado }; };
  return {
    negocio: {
      nombre:'F16 HOUSE BARBER',
      ciudad:'Macas, Morona Santiago',
      direccion:'Centro de Macas (junto a la choza de Alex)',
      whatsapp:'0990000000',
      pago:'Pagas en el local: efectivo o transferencia',
      cancelar:'Puedes cancelar desde la página hasta 1 hora antes de tu cita (tolerancia de espera: 10 min).'
    },
    servicios: SERV,
    barberos: [
      { id:'jonathan', nombre:'Jonathan', rol:'Dueño y barbero', activo:true, servicios:SERV.map(s => s.id), franjas:jona }
    ],
    clientes: { c1:'Mateo Tiwi', c2:'Kevin Ortiz', c3:'Bryan Jimbo', c4:'Luis Ankuash', c5:'Diego Vera' },
    reservas: [
      R('r1','c1','degradado','jonathan',lun,'10:00','CONFIRMADA'),
      R('r2','c2','corte-barba','jonathan',lun,'11:00','CONFIRMADA'),
      R('r3','c3','clasico','jonathan',lun,'15:00','CONFIRMADA'),
      R('r4','c4','barba','jonathan',lun,'09:00','CANCELADA'),
      R('r5','c5','otros','jonathan',sab,'09:00','CONFIRMADA'),
      R('r6','c2','degradado','jonathan',sab,'09:45','CONFIRMADA'),
      R('r7','c1','clasico','jonathan',masDias(ayer,-14),'17:00','ATENDIDA'),
      R('r8','c4','corte-barba','jonathan',ayer,'16:00','CONFIRMADA')
    ],
    rol:'visitante', uid:null, sig:20
  };
}
let S = semilla();
const draft = { serv:null, barb:null, dia:null, ini:null, asignado:null };
const opiniones = leer('proto-opiniones', {});
const respuestas = leer('proto-respuestas', {});
const sv = id => S.servicios.find(s => s.id === id);
const nb = id => S.barberos.find(b => b.id === id)?.nombre ?? id;
const abierto = () => { const d = new Date(), m = d.getHours()*60 + d.getMinutes(); return S.barberos.some(b => b.activo && b.franjas.some(f => f.dia === d.getDay() && m >= aMin(f.inicio) && m < aMin(f.fin))); };
const horarioLocal = () => DIAS.map((n, i) => { const fs = S.barberos.filter(b => b.activo).flatMap(b => b.franjas.filter(f => f.dia === i)); if (!fs.length) return [i, n, 'Cerrado']; const a = Math.min(...fs.map(f => aMin(f.inicio))), c = Math.max(...fs.map(f => aMin(f.fin))); return [i, n, `${pad(Math.floor(a/60))}:${pad(a%60)} – ${pad(Math.floor(c/60))}:${pad(c%60)}`]; });

// ---------- Encuesta para el dueño ----------
const ENCUESTA = [
  ['Tu barbería', [
    ['nombre','¿Cómo se llama tu barbería? (lo pongo arriba en la página)'],
    ['ubicacion','¿Dónde queda? Calle o referencia para que los clientes lleguen.'],
    ['tiempo','¿Cuánto tiempo tienes el local y cuántos barberos trabajan contigo?'],
    ['clientesDia','¿Cuántos clientes atiendes en un día normal? ¿Y en un día lleno?'],
    ['diasLlenos','¿Qué días y horas son los más llenos?'],
    ['conCita','De tus clientes, ¿cuántos llegan con turno y cuántos llegan directo sin avisar?']]],
  ['Servicios y precios', [
    ['servicios','Revisa la carta de servicios: ¿cuáles quitarías o agregarías?'],
    ['duraciones','¿Cuánto dura de verdad cada servicio y cuánto cobras?'],
    ['combos','¿Corte + barba se cobra como uno solo? ¿Tienes otros combos?'],
    ['variable','¿Hay servicios que duran más según el cliente (cabello largo, diseños, platinado)?'],
    ['dejar','Cuando dejas de ofrecer un servicio, ¿qué haces?']]],
  ['Barberos y horarios', [
    ['especialidad','¿Todos hacen todos los servicios o alguno se especializa?'],
    ['horario','¿Qué días y horas atiende cada uno? ¿Cierran al almuerzo? ¿Abren domingo?'],
    ['limpiar','¿Dejas unos minutos entre cliente y cliente para limpiar?'],
    ['elegir','¿El cliente escoge con quién cortarse o le toca el que esté libre?'],
    ['falta','Si un barbero falta, ¿qué pasa con los clientes que ya tenía?']]],
  ['Cómo agendas ahora', [
    ['comoPiden','¿Cómo te piden turno: WhatsApp, llamada, en persona?'],
    ['dondeAnotas','¿Dónde anotas los turnos?'],
    ['cruces','¿Te ha pasado que dos clientes llegan a la misma hora? ¿Qué hiciste?'],
    ['tiempoMensajes','¿Cuánto tiempo al día se te va respondiendo mensajes para dar horarios?'],
    ['sinCita','Si llega alguien sin turno y tienes turnos reservados, ¿cómo lo resuelves?']]],
  ['Cancelaciones y faltas', [
    ['anticipacion','¿Con cuántos días de anticipación aceptarías reservas?'],
    ['cancelar','¿Hasta qué momento puede cancelar un cliente sin problema?'],
    ['noLlegan','¿Cuántos clientes al mes no llegan a su turno? ¿Por qué crees que pasa?'],
    ['quienCancela','¿Quién debería poder cancelar un turno: el cliente, tú o los dos?']]],
  ['Tu panel de dueño', [
    ['quienManeja','¿Quién manejaría la página: tú u otra persona?'],
    ['verManana','Entra como "Dueño": ¿qué te gustaría ver cada mañana?'],
    ['atendidas','¿Te sirve marcar los turnos como "atendidos" para llevar historial?']]],
  ['Tus clientes y la página', [
    ['edad','¿Qué edad tienen tus clientes? ¿Reservarían desde el celular?'],
    ['datos','¿Qué datos necesitas del cliente: nombre, celular, correo?'],
    ['entiende','Después de probar la reserva: ¿se entiende? ¿Qué cambiarías?'],
    ['extra','¿Qué más te gustaría que tenga (aunque sea para más adelante)?'],
    ['probar','¿Podrías probar la página cuando esté lista y decirme qué falla?']]]
];
const PANTALLAS = { inicio:'Portada', servicios:'Servicios', reservar:'Reservar', 'mis-citas':'Mis turnos', login:'Ingresar', registro:'Crear cuenta', 'admin-agenda':'Agenda del dueño', 'admin-servicios':'Servicios (dueño)', 'admin-equipo':'Equipo y horarios', 'admin-negocio':'Datos del local' };
function textoEncuesta() {
  const partes = [`Respuestas de la encuesta – ${S.negocio.nombre}`];
  for (const [titulo, ps] of ENCUESTA) { partes.push(`\n*${titulo}*`); for (const [k, p] of ps) partes.push(`- ${p}\n  ${respuestas[k]?.trim() || '(sin respuesta)'}`); }
  const ops = Object.entries(opiniones).filter(([, v]) => v.trim());
  if (ops.length) { partes.push('\n*Cambios por pantalla*'); for (const [k, v] of ops) partes.push(`- ${PANTALLAS[k] || k}: ${v.trim()}`); }
  return partes.join('\n');
}

// ---------- Navegación ----------
const RUTAS = {
  visitante:[['inicio','Inicio'],['servicios','Servicios'],['reservar','Reservar'],['login','Ingresar']],
  cliente:[['inicio','Inicio'],['servicios','Servicios'],['reservar','Reservar'],['mis-citas','Mis turnos']],
  admin:[['admin-agenda','Agenda'],['admin-servicios','Servicios'],['admin-equipo','Equipo y horarios'],['admin-negocio','Datos del local'],['inicio','Ver página']]
};
let pantalla = 'inicio';
function pintarNav(actual) {
  $('#brand').textContent = S.negocio.nombre; document.title = S.negocio.nombre;
  $('#nav').innerHTML = RUTAS[S.rol].map(([h,t]) => `<a href="#${h}"${h === actual ? ' aria-current="page"' : ''}>${t}</a>`).join('');
  $('#who').innerHTML = S.rol === 'visitante' ? '' : `${S.rol === 'admin' ? 'Dueño' : esc(S.clientes[S.uid])} · <a href="#salir">Salir</a>`;
  $('#rol').value = S.rol;
}
function toast(t) { const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => el.hidden = true, 3400); }
let pend = null;
function confirmar(titulo, cuerpo, accion) { $('#dlgTitle').textContent = titulo; $('#dlgBody').textContent = cuerpo; pend = accion; $('#dlg').showModal(); }
$('#dlgNo').addEventListener('click', () => $('#dlg').close());
$('#dlgSi').addEventListener('click', () => { $('#dlg').close(); pend && pend(); });
const entrar = rol => { S.rol = rol; S.uid = rol === 'cliente' ? 'c1' : rol === 'admin' ? 'admin' : null; };

function router() {
  let h = location.hash.slice(1) || 'inicio', aviso = '';
  if (h === 'salir') { entrar('visitante'); toast('Sesión cerrada'); location.hash = 'inicio'; return; }
  const soloAdmin = ['admin-agenda','admin-servicios','admin-equipo','admin-negocio'];
  let vista;
  if (h === 'mis-citas' && S.rol === 'visitante') { aviso = 'Ingresa para ver tus turnos.'; h = 'login'; }
  if (soloAdmin.includes(h) && S.rol !== 'admin') vista = `<h1>Solo para el dueño</h1><div class="msg bad">Esta parte la ve únicamente el administrador de la barbería.</div><a class="btn" href="#inicio">Volver</a>`;
  else if (h === 'mis-citas' && S.rol === 'admin') vista = `<h1>Esta pantalla es de clientes</h1><a class="btn" href="#admin-agenda">Ir a la agenda</a>`;
  else vista = (V[h] || V.inicio)(aviso);
  pantalla = V[h] ? h : 'inicio';
  pintarNav(h);
  $('#app').innerHTML = vista;
  $('#opinion').hidden = h === 'encuesta';
  $('#opPant').textContent = PANTALLAS[pantalla] ? `· ${PANTALLAS[pantalla]}` : '';
  $('#opTexto').value = opiniones[pantalla] || '';
  $('#app').focus({ preventScroll:true }); window.scrollTo(0, 0);
  enlazar(h);
}
$('#opTexto').addEventListener('input', e => { opiniones[pantalla] = e.target.value; guardar('proto-opiniones', opiniones); });

// ---------- Vistas ----------
const V = {};
V.inicio = () => {
  const n = S.negocio, cats = [...new Set(S.servicios.filter(s => s.activo).map(s => s.cat))];
  return `<section class="hero">
  <div>
    <span class="open ${abierto() ? '' : 'closed'}">${abierto() ? 'Abierto ahora' : 'Cerrado ahora'}</span>
    <h1 style="margin-top:12px">${esc(n.nombre)}</h1>
    <p>Reserva tu turno en línea: elige el servicio, el barbero y la hora que te queda. Sin esperar respuesta por WhatsApp.</p>
    <div class="facts"><span><b>${esc(n.ciudad)}</b></span><span>Cortes desde <b>${dinero(Math.min(...S.servicios.filter(s => s.activo && s.cat === 'Cortes' && s.precio != null).map(s => s.precio)))}</b></span><span><b>${S.barberos.filter(b => b.activo).length}</b> barbero</span></div>
    <a class="btn red" href="#reservar">Reservar turno</a> <a class="btn light" href="#servicios">Ver precios</a>
  </div>
  <svg viewBox="0 0 220 300" role="img" aria-label="Poste de barbería">
    <defs><clipPath id="tubo"><rect x="80" y="40" width="60" height="200" rx="30"/></clipPath><pattern id="rayas" width="60" height="60" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><rect width="60" height="60" fill="#fff"/><rect width="60" height="15" fill="#c8102e"/><rect y="30" width="60" height="15" fill="#1f4e9c"/></pattern></defs>
    <ellipse cx="110" cy="286" rx="70" ry="8" fill="#000" opacity=".35"/>
    <rect x="70" y="18" width="80" height="26" rx="8" fill="#9aa0a6"/><rect x="70" y="18" width="80" height="8" rx="4" fill="#e3e6e9"/>
    <g clip-path="url(#tubo)"><rect x="80" y="40" width="60" height="200" fill="url(#rayas)"/><rect x="80" y="40" width="16" height="200" fill="#fff" opacity=".35"/><rect x="124" y="40" width="16" height="200" fill="#000" opacity=".18"/></g>
    <rect x="70" y="236" width="80" height="26" rx="8" fill="#9aa0a6"/><rect x="70" y="236" width="80" height="8" rx="4" fill="#e3e6e9"/>
    <circle cx="110" cy="12" r="10" fill="#9aa0a6"/><rect x="104" y="262" width="12" height="22" fill="#7d8389"/>
  </svg>
</section>
<section><h2>Servicios y precios</h2><div class="menu">${cats.map(c => `<div class="cat"><h3>${esc(c)}</h3>${S.servicios.filter(s => s.activo && s.cat === c).map(s => `<div class="item"><span class="n">${esc(s.nombre)}</span><span class="p">${dinero(s.precio, s.desde)}</span><span class="d">${durTxt(s.dur)} · ${esc(s.desc)}</span></div>`).join('')}</div>`).join('')}</div>
<p><a class="btn" href="#reservar">Reservar turno</a></p></section>
<section class="section"><h2>Nuestro equipo</h2><div class="grid">${S.barberos.filter(b => b.activo).map(b => `<article class="card"><div class="avatar" aria-hidden="true">${esc(b.nombre[0])}</div><h3 style="margin:4px 0 0">${esc(b.nombre)}</h3><span class="hint">${esc(b.rol)}</span><p class="hint" style="margin:0">Atiende: ${[...new Set(b.franjas.map(f => DIAS_C[f.dia]))].join(', ')}</p><div><button class="btn small sec" type="button" data-con="${b.id}">Reservar con ${esc(b.nombre)}</button></div></article>`).join('')}</div></section>
<section class="section info">
  <div><h2>Horario de atención</h2><table class="hours">${horarioLocal().map(([i, n, h]) => `<tr class="${i === new Date().getDay() ? 'today' : ''}"><td>${n}</td><td>${h}</td></tr>`).join('')}</table></div>
  <div><h2>Cómo llegar y pagar</h2><p><strong>${esc(n.direccion)}</strong><br>${esc(n.ciudad)}</p><p>WhatsApp: <span class="nowrap">${esc(n.whatsapp)}</span></p><p>${esc(n.pago)}.</p><h3>Si no puedes venir</h3><p>${esc(n.cancelar)} Así el horario queda libre para otro cliente.</p></div>
</section>`;
};

let filtro = 'Todos';
V.servicios = () => {
  const cats = ['Todos', ...new Set(S.servicios.filter(s => s.activo).map(s => s.cat))];
  const items = S.servicios.filter(s => s.activo && (filtro === 'Todos' || s.cat === filtro));
  return `<h1>Servicios</h1>
  <div class="days" role="group" aria-label="Filtrar por categoría" style="margin-bottom:16px">${cats.map(c => `<button class="day" style="min-height:44px;padding:0 16px" type="button" data-cat="${c}" aria-pressed="${c === filtro}">${c}</button>`).join('')}</div>
  ${items.length ? `<div>${items.map(s => `<div class="item"><span class="n">${esc(s.nombre)}</span><span class="p">${dinero(s.precio, s.desde)}</span><span class="d">${durTxt(s.dur)} · ${esc(s.desc)}<br>Lo realiza: ${S.barberos.filter(b => b.activo && b.servicios.includes(s.id)).map(b => esc(b.nombre)).join(', ') || 'nadie por ahora'}</span><div class="actions"><button class="btn small red" type="button" data-reservar="${s.id}">Reservar</button></div></div>`).join('')}</div>` : '<div class="empty">No hay servicios en esta categoría.</div>'}`;
};

V.reservar = () => {
  const activos = S.servicios.filter(s => s.activo), s = sv(draft.serv);
  const bs = s ? S.barberos.filter(b => b.activo && b.servicios.includes(s.id)) : [];
  if (s && draft.barb && draft.barb !== 'cualquiera' && !bs.some(b => b.id === draft.barb)) draft.barb = null;
  const dias = Array.from({ length: 14 }, (_, i) => masDias(hoy0(), i));
  const trabaja = d => bs.some(b => (draft.barb === 'cualquiera' || b.id === draft.barb) && b.franjas.some(f => f.dia === d.getDay()));
  if (s && draft.barb && !draft.dia) draft.dia = clave(dias.find(d => trabaja(d) && horarios(d, s.id, draft.barb).some(h => h.libre)) || dias.find(trabaja) || dias[0]);
  const d = dias.find(x => clave(x) === draft.dia), hs = s && draft.barb && d ? horarios(d, s.id, draft.barb) : [];
  const sel = draft.ini ? new Date(draft.ini) : null;
  const tramo = (t, f) => { const g = hs.filter(f); return g.length ? `<p class="part">${t}</p><div class="slots">${g.map(h => `<button class="slot" type="button" data-ini="${h.inicio.toISOString()}" data-asig="${h.barbero || ''}" aria-pressed="${!!sel && +sel === +h.inicio}" ${h.libre ? '' : 'disabled aria-label="' + hhmm(h.inicio) + ' ocupado"'}>${hhmm(h.inicio)}</button>`).join('')}</div>` : ''; };
  const pick = (name, val, tit, sub) => `<label class="opt"><input type="radio" name="${name}" value="${val}" ${(name === 'serv' ? draft.serv : draft.barb) === val ? 'checked' : ''}><span><strong>${tit}</strong><br><span class="hint">${sub}</span></span></label>`;
  return `<h1>Reservar turno</h1><div id="aviso"></div>
  <div class="steps">
  <section class="step"><h2><b>1</b>¿Qué te vas a hacer?</h2><div class="pick">${activos.map(x => pick('serv', x.id, esc(x.nombre), `${durTxt(x.dur)} · ${dinero(x.precio, x.desde)}`)).join('')}</div></section>
  <section class="step"><h2><b>2</b>¿Con quién?</h2>${!s ? '<p class="hint">Primero elige el servicio.</p>' : bs.length ? `<div class="pick">${bs.length > 1 ? pick('barb', 'cualquiera', 'Cualquiera disponible', 'Te asignamos al barbero libre') : ''}${bs.map(b => pick('barb', b.id, esc(b.nombre), esc(b.rol))).join('')}</div>` : '<div class="empty">Ningún barbero realiza este servicio por ahora.</div>'}</section>
  <section class="step"><h2><b>3</b>¿Qué día?</h2>${!(s && draft.barb) ? '<p class="hint">Elige el barbero para ver sus días.</p>' : `<div class="days" role="group" aria-label="Días">${dias.map(x => `<button class="day" type="button" data-dia="${clave(x)}" aria-pressed="${clave(x) === draft.dia}" ${trabaja(x) ? '' : 'disabled'}>${i18nDia(x)}<b>${x.getDate()}</b>${MESES[x.getMonth()]}</button>`).join('')}</div>`}</section>
  <section class="step"><h2><b>4</b>¿A qué hora?</h2>${!(s && draft.barb && d) ? '<p class="hint">Elige el día.</p>' : hs.some(h => h.libre) ? `${tramo('Mañana', h => h.inicio.getHours() < 12)}${tramo('Tarde', h => h.inicio.getHours() >= 12 && h.inicio.getHours() < 18)}${tramo('Noche', h => h.inicio.getHours() >= 18)}<p class="hint" style="margin-top:10px">Las horas tachadas ya están ocupadas. Tu turno dura ${durTxt(s.dur)}.</p>` : '<div class="empty">Ya no quedan horas libres este día. Prueba con otro.</div>'}</section>
  <section class="step"><h2><b>5</b>Confirmar</h2>${sel && s ? `<dl class="summary"><dt>Servicio</dt><dd>${esc(s.nombre)}</dd><dt>Barbero</dt><dd>${esc(nb(draft.asignado))}${draft.barb === 'cualquiera' ? ' <span class="hint">(asignado)</span>' : ''}</dd><dt>Día</dt><dd>${fecha(sel)}</dd><dt>Hora</dt><dd class="nowrap">${hhmm(sel)} – ${hhmm(finDe(sel, s.dur))}</dd><dt>Precio</dt><dd>${dinero(s.precio, s.desde)}</dd><dt>Pago</dt><dd>En el local</dd></dl>
    ${S.rol === 'visitante' ? `<div class="msg info">Para confirmar necesitas una cuenta (es rápido). <a href="#login">Ingresar</a> o <a href="#registro">crear cuenta</a>. Tu elección se guarda.</div>` : ''}
    <p class="hint" style="margin-top:12px">${esc(S.negocio.cancelar)}</p>
    <p><button class="btn red" type="button" id="confirmar" ${S.rol === 'cliente' ? '' : 'disabled'}>Confirmar turno</button> <button class="btn sec" type="button" id="simular">Probar: otro cliente toma esta hora</button></p>
    ${S.rol === 'admin' ? '<p class="hint">El dueño ve esta pantalla como la ven los clientes.</p>' : ''}` : '<p class="hint">Elige una hora para ver el resumen.</p>'}</section>
  </div>`;
};
const i18nDia = x => x.getTime() === hoy0().getTime() ? 'Hoy' : DIAS_C[x.getDay()];

V['mis-citas'] = () => {
  const ahora = new Date(), mias = S.reservas.filter(r => r.cliente === S.uid);
  const prox = mias.filter(r => r.estado === 'CONFIRMADA' && r.inicio > ahora).sort((a,b) => a.inicio - b.inicio), hist = mias.filter(r => !prox.includes(r)).sort((a,b) => b.inicio - a.inicio);
  const fila = r => `<article class="row"><div><div class="when">${fecha(r.inicio)} · <span class="nowrap">${hhmm(r.inicio)}</span></div><div>${esc(sv(r.servicio)?.nombre)} con ${esc(nb(r.barbero))} · ${dinero(sv(r.servicio)?.precio)} <span class="badge ${r.estado}">${r.estado}</span></div></div>
    ${prox.includes(r) ? `<button class="btn small sec" type="button" data-cancelar="${r.id}">Cancelar turno</button>` : r.estado === 'ATENDIDA' ? `<button class="btn small sec" type="button" data-reservar="${r.servicio}" data-barb="${r.barbero}">Volver a reservar</button>` : '<span></span>'}</article>`;
  return `<h1>Mis turnos</h1><h2>Próximos</h2>${prox.length ? `<div class="list">${prox.map(fila).join('')}</div>` : '<div class="empty">No tienes turnos próximos. <a href="#reservar">Reserva uno</a>.</div>'}
  <h2 style="margin-top:28px">Historial</h2>${hist.length ? `<div class="list">${hist.map(fila).join('')}</div>` : '<div class="empty">Aún no tienes historial.</div>'}`;
};

V.login = aviso => `<h1>Ingresar</h1>${aviso ? `<div class="msg info">${esc(aviso)}</div>` : ''}
<form class="form" id="fLogin" novalidate>
  <div class="field"><label for="lEmail">Correo</label><input id="lEmail" type="email" autocomplete="email"><span class="err" id="lEmailE"></span></div>
  <div class="field"><label for="lPass">Contraseña</label><input id="lPass" type="password" autocomplete="current-password"><span class="err" id="lPassE"></span></div>
  <div class="err" id="lErr" role="alert"></div>
  <button class="btn" type="submit">Ingresar</button> <a href="#registro">Crear cuenta</a>
  <p class="hint" style="margin-top:14px">Para probar: cliente@demo.ec o dueno@demo.ec, contraseña demo123.</p>
</form>`;
V.registro = () => `<h1>Crear cuenta</h1><p class="hint">Solo lo necesario para confirmar tu turno.</p>
<form class="form" id="fReg" novalidate>
  <div class="field"><label for="rNom">Nombre y apellido</label><input id="rNom" autocomplete="name"><span class="err" id="rNomE"></span></div>
  <div class="field"><label for="rTel">Celular</label><input id="rTel" type="tel" inputmode="numeric" placeholder="0991234567"><span class="err" id="rTelE"></span></div>
  <div class="field"><label for="rEmail">Correo</label><input id="rEmail" type="email" autocomplete="email"><span class="err" id="rEmailE"></span></div>
  <div class="field"><label for="rPass">Contraseña</label><input id="rPass" type="password" autocomplete="new-password"><span class="hint">Mínimo 6 caracteres.</span><span class="err" id="rPassE"></span></div>
  <button class="btn" type="submit">Crear cuenta</button> <a href="#login">Ya tengo cuenta</a>
</form>`;

let fDia = clave(hoy0()), fBarb = 'todos', fEst = 'todos';
V['admin-agenda'] = () => {
  const hoyRs = S.reservas.filter(r => clave(r.inicio) === clave(hoy0()) && r.estado !== 'CANCELADA');
  const semana = S.reservas.filter(r => r.estado === 'CONFIRMADA' && r.inicio >= hoy0() && r.inicio < masDias(hoy0(), 7));
  return `<h1>Agenda</h1>
  <div class="stats"><div class="stat"><b>${hoyRs.length}</b>turnos hoy</div><div class="stat"><b>${semana.length}</b>confirmados en 7 días</div><div class="stat"><b>$${semana.reduce((t, r) => t + (sv(r.servicio)?.precio || 0), 0).toFixed(0)}</b>estimado en 7 días</div><div class="stat"><b>${S.reservas.filter(r => r.estado === 'CANCELADA').length}</b>cancelados</div></div>
  <div class="filters">
    <div class="field"><label for="fDia">Día</label><input id="fDia" type="date" value="${fDia}"></div>
    <div class="field"><label for="fBarb">Barbero</label><select id="fBarb"><option value="todos">Todos</option>${S.barberos.map(b => `<option value="${b.id}" ${fBarb === b.id ? 'selected' : ''}>${esc(b.nombre)}</option>`).join('')}</select></div>
    <div class="field"><label for="fEst">Estado</label><select id="fEst">${['todos','CONFIRMADA','CANCELADA','ATENDIDA'].map(e => `<option value="${e}" ${fEst === e ? 'selected' : ''}>${e === 'todos' ? 'Todos' : e}</option>`).join('')}</select></div>
    <button class="btn small sec" type="button" id="todasFechas">Ver todas las fechas</button>
  </div><div id="agenda"></div>`;
};
function pintarAgenda() {
  const ahora = new Date();
  const rs = S.reservas.filter(r => (!fDia || clave(r.inicio) === fDia) && (fBarb === 'todos' || r.barbero === fBarb) && (fEst === 'todos' || r.estado === fEst)).sort((a,b) => a.inicio - b.inicio);
  const bs = S.barberos.filter(b => fBarb === 'todos' || b.id === fBarb);
  $('#agenda').innerHTML = !rs.length ? `<div class="empty">No hay turnos ${fDia ? 'para ' + fecha(new Date(fDia + 'T00:00')) : ''} con estos filtros.</div>` : `<div class="agenda">${bs.map(b => { const mios = rs.filter(r => r.barbero === b.id); return `<section class="step"><h2>${esc(b.nombre)} <span class="hint" style="font:400 14px Inter">${mios.length} turnos</span></h2>${mios.length ? mios.map(r => `<div class="ag-item"><span class="h">${fDia ? '' : DIAS_C[r.inicio.getDay()] + ' ' + r.inicio.getDate() + ' '}${hhmm(r.inicio)}</span><span><strong>${esc(S.clientes[r.cliente])}</strong><br><span class="hint">${esc(sv(r.servicio)?.nombre)} · hasta ${hhmm(r.fin)}</span> <span class="badge ${r.estado}">${r.estado}</span></span><span>${r.estado === 'CONFIRMADA' ? (r.fin <= ahora ? `<button class="btn small" type="button" data-atendida="${r.id}">Atendido</button>` : `<button class="btn small sec" type="button" data-acancelar="${r.id}">Cancelar</button>`) : ''}</span></div>`).join('') : '<p class="hint">Sin turnos.</p>'}</section>`; }).join('')}</div>
  <p class="hint">“Atendido” aparece cuando el turno ya terminó. Los turnos cancelados o atendidos ya no cambian.</p>`;
  document.querySelectorAll('[data-acancelar]').forEach(bt => bt.addEventListener('click', () => { const r = S.reservas.find(x => x.id === bt.dataset.acancelar); confirmar('¿Cancelar este turno?', `${S.clientes[r.cliente]} · ${sv(r.servicio).nombre} · ${fecha(r.inicio)} ${hhmm(r.inicio)}. La hora queda libre.`, () => { r.estado = 'CANCELADA'; toast('Turno cancelado'); pintarAgenda(); }); }));
  document.querySelectorAll('[data-atendida]').forEach(bt => bt.addEventListener('click', () => { const r = S.reservas.find(x => x.id === bt.dataset.atendida); r.estado = 'ATENDIDA'; toast('Marcado como atendido'); pintarAgenda(); }));
}

V['admin-servicios'] = () => `<h1>Servicios</h1>
<div class="scroll"><table class="t stack"><thead><tr><th>Servicio</th><th>Duración</th><th>Precio</th><th>Estado</th><th></th></tr></thead><tbody>
${S.servicios.map(s => `<tr><td data-l="Servicio"><strong>${esc(s.nombre)}</strong><br><span class="hint">${esc(s.cat)}</span></td><td data-l="Duración" class="num">${durTxt(s.dur)}</td><td data-l="Precio" class="num">${dinero(s.precio, s.desde)}</td><td data-l="Estado"><span class="badge ${s.activo ? 'activo' : 'inactivo'}">${s.activo ? 'Visible' : 'Oculto'}</span></td>
<td data-l=""><button class="btn small sec" type="button" data-editar="${s.id}">Editar</button> <button class="btn small sec" type="button" data-toggle="${s.id}">${s.activo ? 'Ocultar' : 'Mostrar'}</button></td></tr>`).join('')}</tbody></table></div>
<h2 style="margin-top:28px" id="fServT">Agregar servicio</h2>
<form class="form" id="fServ" novalidate><input type="hidden" id="sId">
  <div class="field"><label for="sNom">Nombre</label><input id="sNom" maxlength="60"><span class="err" id="sNomE"></span></div>
  <div class="field"><label for="sCat">Categoría</label><select id="sCat"><option>Cortes</option><option>Barba</option><option>Extras</option></select></div>
  <div class="field"><label for="sDesc">Descripción corta</label><input id="sDesc" maxlength="100"></div>
  <div class="field"><label for="sDur">Duración (minutos)</label><input id="sDur" type="number" min="5" max="240" step="5"><span class="err" id="sDurE"></span></div>
  <div class="field"><label for="sPre">Precio en USD (opcional)</label><input id="sPre" type="number" min="0" step="0.5"><span class="err" id="sPreE"></span></div>
  <button class="btn" type="submit">Guardar</button> <button class="btn sec" type="button" id="sLimpiar">Limpiar</button>
</form>`;

V['admin-equipo'] = () => `<h1>Equipo y horarios</h1><p class="hint">Si quitas una hora en la que ya hay turnos confirmados, la página no te deja hasta que los canceles.</p>
${S.barberos.map(b => `<section class="step" style="margin-bottom:18px"><h2 style="justify-content:space-between;flex-wrap:wrap">${esc(b.nombre)} <span class="badge ${b.activo ? 'activo' : 'inactivo'}">${b.activo ? 'Activo' : 'Inactivo'}</span></h2>
  <p class="hint" style="margin-bottom:6px">Servicios que realiza</p><div class="pick" style="margin-bottom:14px">${S.servicios.map(s => `<label class="opt" style="padding:8px 10px"><input type="checkbox" data-bserv="${b.id}" value="${s.id}" ${b.servicios.includes(s.id) ? 'checked' : ''}>${esc(s.nombre)}</label>`).join('')}</div>
  <div class="scroll"><table class="t franjas"><thead><tr><th>Día</th><th>Desde</th><th>Hasta</th><th></th></tr></thead><tbody>
  ${b.franjas.map((f, i) => `<tr><td>${DIAS[f.dia]}</td><td><input type="time" aria-label="Desde, ${DIAS[f.dia]}" value="${f.inicio}" data-fr="${b.id}|${i}|inicio" step="900"></td><td><input type="time" aria-label="Hasta, ${DIAS[f.dia]}" value="${f.fin}" data-fr="${b.id}|${i}|fin" step="900"></td><td><button class="btn small sec" type="button" data-quitar="${b.id}|${i}">Quitar</button></td></tr>`).join('')}</tbody></table></div>
  <div class="err" id="err-${b.id}" role="alert"></div>
  <p style="margin-top:10px"><button class="btn small sec" type="button" data-btoggle="${b.id}">${b.activo ? 'Desactivar' : 'Activar'}</button></p></section>`).join('')}`;

V['admin-negocio'] = () => `<h1>Datos del local</h1><p class="hint">Así aparece la información en la página que ven los clientes.</p>
<form class="form" id="fNeg" novalidate>
  ${[['nombre','Nombre de la barbería'],['ciudad','Ciudad'],['direccion','Dirección o referencia'],['whatsapp','WhatsApp del local'],['pago','Formas de pago'],['cancelar','Regla para cancelar']].map(([k, t]) => `<div class="field"><label for="n-${k}">${t}</label><input id="n-${k}" data-neg="${k}" value="${esc(S.negocio[k])}"></div>`).join('')}
  <button class="btn" type="submit">Guardar</button>
</form>`;

V.encuesta = () => `<h1>Encuesta para el dueño</h1>
<p>Gracias por ayudarme. Contesta lo que sepas, con tus palabras; puedes dejar preguntas en blanco. Se guarda en este celular mientras escribes. Al final toca <strong>Enviar por WhatsApp</strong>.</p>
<p class="hint">Tip: primero prueba la página como “Cliente sin cuenta” y como “Dueño de la barbería” (arriba), y usa la barra negra de abajo para comentar cada pantalla.</p>
${ENCUESTA.map(([t, ps], i) => `<section class="q"><h2>${i + 1}. ${t}</h2>${ps.map(([k, p]) => `<div class="field"><label for="q-${k}">${p}</label><textarea id="q-${k}" data-q="${k}" rows="2">${esc(respuestas[k] || '')}</textarea></div>`).join('')}</section>`).join('')}
<section class="q"><h2>Comentarios por pantalla</h2>${Object.entries(opiniones).filter(([, v]) => v.trim()).map(([k, v]) => `<p><strong>${esc(PANTALLAS[k] || k)}:</strong> ${esc(v)}</p>`).join('') || '<p class="hint">Aún no comentaste ninguna pantalla.</p>'}</section>
<p class="done" id="progreso"></p>
<p><a class="btn red" id="wa" href="#" target="_blank" rel="noopener">Enviar por WhatsApp</a> <button class="btn sec" type="button" id="copiar">Copiar respuestas</button></p>
<p class="hint">Si el botón de WhatsApp no abre, usa “Copiar respuestas” y pégalas en el chat.</p>`;

// ---------- Validación y eventos ----------
function err(id, t) { const i = $('#' + id), e = $('#' + id + 'E'); if (i) i.setAttribute('aria-invalid', t ? 'true' : 'false'); if (e) e.textContent = t || ''; return !t; }
function aplicarFranjas(b, nuevas) {
  const ahora = new Date(), box = $(`#err-${b.id}`);
  for (const f of nuevas) if (aMin(f.fin) <= aMin(f.inicio)) { box.textContent = 'La hora de salida debe ser después de la de entrada.'; return false; }
  const fuera = S.reservas.filter(r => r.barbero === b.id && r.estado === 'CONFIRMADA' && r.inicio > ahora && !enFranja(r, nuevas));
  if (fuera.length) { box.textContent = `No se puede: ${fuera.length === 1 ? 'hay un turno confirmado' : 'hay ' + fuera.length + ' turnos confirmados'} en ese horario (${fuera.map(r => `${DIAS_C[r.inicio.getDay()]} ${r.inicio.getDate()} ${hhmm(r.inicio)}`).join(', ')}). Cancélalos primero.`; return false; }
  box.textContent = ''; b.franjas = nuevas; return true;
}
function actualizarEncuesta() {
  const total = ENCUESTA.reduce((t, [, ps]) => t + ps.length, 0), hechas = Object.values(respuestas).filter(v => v && v.trim()).length;
  $('#progreso').textContent = `${hechas} de ${total} preguntas respondidas`;
  $('#wa').href = 'https://wa.me/?text=' + encodeURIComponent(textoEncuesta());
}
function enlazar(h) {
  document.querySelectorAll('[data-reservar]').forEach(bt => bt.addEventListener('click', () => { Object.assign(draft, { serv: bt.dataset.reservar, barb: bt.dataset.barb || null, dia: null, ini: null, asignado: null }); location.hash = 'reservar'; }));
  document.querySelectorAll('[data-con]').forEach(bt => bt.addEventListener('click', () => { Object.assign(draft, { serv: null, barb: bt.dataset.con, dia: null, ini: null, asignado: null }); location.hash = 'reservar'; }));
  if (h === 'servicios') document.querySelectorAll('[data-cat]').forEach(c => c.addEventListener('click', () => { filtro = c.dataset.cat; router(); }));
  if (h === 'reservar') {
    const re = () => { const y = window.scrollY; $('#app').innerHTML = V.reservar(); enlazar('reservar'); window.scrollTo(0, y); };
    document.querySelectorAll('[name=serv]').forEach(r => r.addEventListener('change', () => { const keep = draft.barb && S.barberos.find(b => b.id === draft.barb)?.servicios.includes(r.value); Object.assign(draft, { serv: r.value, barb: keep ? draft.barb : null, dia: null, ini: null }); re(); }));
    document.querySelectorAll('[name=barb]').forEach(r => r.addEventListener('change', () => { Object.assign(draft, { barb: r.value, dia: null, ini: null }); re(); }));
    document.querySelectorAll('[data-dia]').forEach(d => d.addEventListener('click', () => { Object.assign(draft, { dia: d.dataset.dia, ini: null }); re(); }));
    document.querySelectorAll('[data-ini]').forEach(d => d.addEventListener('click', () => { draft.ini = d.dataset.ini; draft.asignado = d.dataset.asig; re(); document.getElementById('confirmar')?.closest('.step').scrollIntoView({ behavior:'smooth', block:'center' }); }));
    $('#simular')?.addEventListener('click', () => {
      const s = sv(draft.serv), inicio = new Date(draft.ini);
      S.reservas.push({ id: 'r' + S.sig++, cliente: 'c5', servicio: s.id, barbero: draft.asignado, inicio, fin: finDe(inicio, s.dur), estado: 'CONFIRMADA' });
      toast('Listo: otro cliente tomó esa hora. Ahora toca “Confirmar turno” y mira qué pasa.');
      if (S.rol !== 'cliente') { entrar('cliente'); pintarNav('reservar'); re(); }
    });
    $('#confirmar')?.addEventListener('click', () => {
      const inicio = new Date(draft.ini), e = validar(draft.serv, draft.asignado, inicio);
      if (e) { Object.assign(draft, { ini: null, asignado: null }); re(); $('#aviso').innerHTML = `<div class="msg bad" role="alert">${esc(e)}</div>`; window.scrollTo(0, 0); return; }
      const s = sv(draft.serv);
      S.reservas.push({ id: 'r' + S.sig++, cliente: S.uid, servicio: s.id, barbero: draft.asignado, inicio, fin: finDe(inicio, s.dur), estado: 'CONFIRMADA' });
      Object.assign(draft, { serv: null, barb: null, dia: null, ini: null, asignado: null });
      toast(`Turno confirmado: ${fecha(inicio)} a las ${hhmm(inicio)}`); location.hash = 'mis-citas';
    });
  }
  document.querySelectorAll('[data-cancelar]').forEach(bt => bt.addEventListener('click', () => {
    const r = S.reservas.find(x => x.id === bt.dataset.cancelar);
    confirmar('¿Cancelar tu turno?', `${sv(r.servicio).nombre} con ${nb(r.barbero)}, ${fecha(r.inicio)} a las ${hhmm(r.inicio)}. La hora quedará libre para otro cliente.`, () => {
      if (r.estado !== 'CONFIRMADA' || r.inicio <= new Date()) { toast('Este turno ya no se puede cancelar.'); return; }
      r.estado = 'CANCELADA'; toast('Turno cancelado'); router();
    });
  }));
  if (h === 'login') $('#fLogin').addEventListener('submit', e => {
    e.preventDefault(); const em = $('#lEmail').value.trim().toLowerCase(), pw = $('#lPass').value;
    const ok = [err('lEmail', !/^\S+@\S+\.\S+$/.test(em) ? 'Escribe un correo válido.' : ''), err('lPass', pw.length < 6 ? 'Mínimo 6 caracteres.' : '')];
    $('#lErr').textContent = ''; if (ok.includes(false)) return;
    if (pw !== 'demo123') { $('#lErr').textContent = 'Correo o contraseña incorrectos.'; return; }
    entrar(em.startsWith('dueno') ? 'admin' : 'cliente'); toast('Bienvenido'); location.hash = S.rol === 'admin' ? 'admin-agenda' : draft.ini ? 'reservar' : 'inicio';
  });
  if (h === 'registro') $('#fReg').addEventListener('submit', e => {
    e.preventDefault(); const v = id => $('#' + id).value.trim();
    const ok = [err('rNom', v('rNom').length < 3 ? 'Escribe tu nombre y apellido.' : ''), err('rTel', !/^09\d{8}$/.test(v('rTel')) ? 'Debe tener 10 dígitos y empezar con 09.' : ''),
      err('rEmail', !/^\S+@\S+\.\S+$/.test(v('rEmail')) ? 'Escribe un correo válido.' : ''), err('rPass', $('#rPass').value.length < 6 ? 'Mínimo 6 caracteres.' : '')];
    if (ok.includes(false)) { document.querySelector('[aria-invalid=true]')?.focus(); return; }
    const id = 'c' + S.sig++; S.clientes[id] = v('rNom'); S.rol = 'cliente'; S.uid = id;
    toast('Cuenta creada'); location.hash = draft.ini ? 'reservar' : 'servicios';
  });
  if (h === 'admin-agenda') {
    pintarAgenda();
    $('#fDia').addEventListener('change', e => { fDia = e.target.value; pintarAgenda(); });
    $('#fBarb').addEventListener('change', e => { fBarb = e.target.value; pintarAgenda(); });
    $('#fEst').addEventListener('change', e => { fEst = e.target.value; pintarAgenda(); });
    $('#todasFechas').addEventListener('click', () => { fDia = ''; $('#fDia').value = ''; pintarAgenda(); });
  }
  if (h === 'admin-servicios') {
    const llenar = s => { $('#sId').value = s?.id || ''; $('#sNom').value = s?.nombre || ''; $('#sCat').value = s?.cat || 'Cortes'; $('#sDesc').value = s?.desc || ''; $('#sDur').value = s?.dur || ''; $('#sPre').value = s?.precio ?? ''; $('#fServT').textContent = s ? `Editar: ${s.nombre}` : 'Agregar servicio'; };
    document.querySelectorAll('[data-editar]').forEach(bt => bt.addEventListener('click', () => { llenar(sv(bt.dataset.editar)); $('#sNom').focus(); }));
    document.querySelectorAll('[data-toggle]').forEach(bt => bt.addEventListener('click', () => { const s = sv(bt.dataset.toggle); s.activo = !s.activo; toast(s.activo ? `${s.nombre} visible para clientes` : `${s.nombre} oculto; los turnos anteriores se conservan`); router(); }));
    $('#sLimpiar').addEventListener('click', () => llenar(null));
    $('#fServ').addEventListener('submit', e => {
      e.preventDefault(); const nom = $('#sNom').value.trim(), dur = Number($('#sDur').value), pre = $('#sPre').value, id = $('#sId').value;
      const ok = [err('sNom', !nom ? 'Escribe el nombre.' : S.servicios.some(s => s.nombre.toLowerCase() === nom.toLowerCase() && s.id !== id) ? 'Ya existe un servicio con ese nombre.' : ''),
        err('sDur', !dur || dur < 5 || dur > 240 || dur % 5 ? 'Entre 5 y 240 minutos, en múltiplos de 5.' : ''), err('sPre', pre !== '' && Number(pre) < 0 ? 'El precio no puede ser negativo.' : '')];
      if (ok.includes(false)) { document.querySelector('[aria-invalid=true]')?.focus(); return; }
      const datos = { nombre: nom, cat: $('#sCat').value, desc: $('#sDesc').value.trim(), dur, precio: pre === '' ? null : Number(pre) };
      const ex = sv(id);
      if (ex) { Object.assign(ex, datos); toast('Guardado. Los turnos ya reservados mantienen su hora.'); } else { const nid = 's' + S.sig++; S.servicios.push({ id: nid, activo: true, ...datos }); S.barberos[0].servicios.push(nid); toast('Servicio agregado'); }
      router();
    });
  }
  if (h === 'admin-equipo') {
    document.querySelectorAll('[data-fr]').forEach(inp => inp.addEventListener('change', () => {
      const [bid, i, k] = inp.dataset.fr.split('|'), b = S.barberos.find(x => x.id === bid);
      if (aplicarFranjas(b, b.franjas.map((f, j) => j === +i ? { ...f, [k]: inp.value } : f))) toast('Horario actualizado'); else inp.value = b.franjas[+i][k];
    }));
    document.querySelectorAll('[data-quitar]').forEach(bt => bt.addEventListener('click', () => { const [bid, i] = bt.dataset.quitar.split('|'), b = S.barberos.find(x => x.id === bid); if (aplicarFranjas(b, b.franjas.filter((_, j) => j !== +i))) { toast('Horario quitado'); router(); } }));
    document.querySelectorAll('[data-bserv]').forEach(c => c.addEventListener('change', () => { const b = S.barberos.find(x => x.id === c.dataset.bserv); b.servicios = c.checked ? [...b.servicios, c.value] : b.servicios.filter(x => x !== c.value); toast('Servicios actualizados'); }));
    document.querySelectorAll('[data-btoggle]').forEach(bt => bt.addEventListener('click', () => { const b = S.barberos.find(x => x.id === bt.dataset.btoggle); b.activo = !b.activo; toast(`${b.nombre}: ${b.activo ? 'activo' : 'inactivo; sus turnos se conservan'}`); router(); }));
  }
  if (h === 'admin-negocio') $('#fNeg').addEventListener('submit', e => {
    e.preventDefault(); document.querySelectorAll('[data-neg]').forEach(i => { if (i.value.trim()) S.negocio[i.dataset.neg] = i.value.trim(); }); toast('Datos guardados'); pintarNav('admin-negocio');
  });
  if (h === 'encuesta') {
    actualizarEncuesta();
    document.querySelectorAll('[data-q]').forEach(t => t.addEventListener('input', () => {
      respuestas[t.dataset.q] = t.value; guardar('proto-respuestas', respuestas);
      if (t.dataset.q === 'nombre' && t.value.trim()) { S.negocio.nombre = t.value.trim(); pintarNav('encuesta'); }
      actualizarEncuesta();
    }));
    $('#copiar').addEventListener('click', async () => { try { await navigator.clipboard.writeText(textoEncuesta()); toast('Respuestas copiadas. Pégalas en el chat.'); } catch { toast('No se pudo copiar en este navegador.'); } });
  }
}

$('#rol').addEventListener('change', e => { entrar(e.target.value); toast(`Ahora ves la página como ${e.target.selectedOptions[0].text.toLowerCase()}`); const destino = S.rol === 'admin' ? 'admin-agenda' : 'inicio'; if (location.hash.slice(1) === destino) router(); else location.hash = destino; });
if (respuestas.nombre?.trim()) S.negocio.nombre = respuestas.nombre.trim();
window.addEventListener('hashchange', router);
router();
}