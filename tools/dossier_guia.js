#!/usr/bin/env node
/* Dossier tècnic del guia (Entrega 02): PDF per al guia que condueix la travessa.
   Dades de content.js i guia/track.js; mapes de assets/maps/*-ca.webp (els genera tools/atles.py); QR a assets/guia-qr.svg.
   Ús, des de l'arrel del repositori:  node tools/dossier_guia.js
     → dossiers/Apolobamba_Dossier_Tecnic_Guia.pdf
   Còpia per lliurar al Classroom:     node tools/dossier_guia.js --entrega <carpeta>
     → <carpeta>/Pimentel_Izan_Entrega_02_Guia.pdf i els GPX amb el nom de l'entrega */
const fs = require('fs'), path = require('path'), vm = require('vm');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const EI = process.argv.indexOf('--entrega');
const ENTREGA = EI > -1 ? path.resolve(process.argv[EI + 1] || 'entrega') : null;
const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
for (const f of ['content.js', 'guia/track.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx);
const { DAYS, PLANS, TRACK } = ctx;

const APP = 'https://7m5n2m6tv8-eng.github.io/apolobamba/guia/';
const WEB = 'https://7m5n2m6tv8-eng.github.io/apolobamba/treball.html';
const DATE = '30.11.2026';
const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const dec = n => Number(n).toFixed(1).replace('.', ',');
const img = f => 'data:image/webp;base64,' + fs.readFileSync(path.join(ROOT, 'assets/maps', f.replace('.jpg', '-ca.webp'))).toString('base64');
const qr = fs.readFileSync(path.join(ROOT, 'assets/guia-qr.svg'), 'utf8').replace(/<\?xml[^>]*>/, '').replace(/<!DOCTYPE[^>]*>/, '');

/* Hora de control i decisió de cada punt (cap. 10 del treball, fitxa del guia) */
const CTRL = {
  5: [['abans de sortir', 'Iniciar només amb aclimatació satisfactòria, camp confirmat i retorn contrastat.'],
      ['11.10', 'Símptomes, ritme, reserva d’aigua i aspecte del coll. Si el grup no està bé: tornar pel camí.'],
      ['13.10', 'No creuar amb neu o gel, mala visibilitat, vent que desequilibra o tempesta.'],
      ['14.10', 'Confirmar orientació i camp. Després del coll, retirada per la pista (fitxa local).'],
      ['16.40', 'Només l’emplaçament verificat: lluny de cursos d’aigua i despreniments, amb permís.']],
  6: [['abans de sortir', 'Valorar la primera nit alta. Amb símptomes, no es puja l’endemà.'],
      ['14.00', 'Camp acordat amb la comunitat. Tarda de descans, hidratació i briefing del pas.']],
  7: [['abans de sortir', 'Sortir només amb previsió estable, grup sense símptomes i informe local del pas.'],
      ['10.10', 'Primer filtre de ritme. Amb retard, símptomes o mala previsió: tornar a Hilo Hilo.'],
      ['13.40', 'Últim punt de mitja volta còmoda. Calcular l’hora d’arribada al coll i al camp. Omplir 2–3 l per persona.'],
      ['14.40', 'Si no s’hi és a les 14.40: mitja volta. Grup unit i parada mínima. Amb neu dura o gel, no es creua.'],
      ['16.40', 'Acampar a l’emplaçament reconegut més baix de la vall (objectiu ≈4.500 m). Avís d’arribada.']],
  8: [['abans de sortir', 'Valorar descens immediat si hi ha símptomes; no forçar els colls.'],
      ['09.10', 'Confirmar visibilitat, neu o gel i traçat de baixada.'],
      ['11.40', 'Última comprovació del sector de descens i del camp d’Incacancha.'],
      ['11.55', 'Verificar l’accés real a l’aigua i tractar-la.'],
      ['12.10', 'Reagrupar i observar la continuació abans de les Mil Corbes.'],
      ['12.40', 'No entrar amb gel, roca lliscant, poca visibilitat o grup que no controla el descens: pla B1.'],
      ['13.10', 'Recompte i incidències abans del camp.'],
      ['16.40', 'Camp amb autorització resolta abans de sortir.']],
  9: [['abans de sortir', 'No començar la pujada amb tempesta, mala visibilitat o neu/gel previstos.'],
      ['10.40', 'Recompte, estat individual i observació del descens. Amb deteriorament, retorn.'],
      ['11.10', 'Confirmar sobre el terreny la línia entre els dos colls.'],
      ['16.40', 'Confirmar camp i preparar la jornada llarga final i la recollida.']],
  10: [['abans de sortir', 'Confirmar pont, recollida a Charazani i alternativa a Curva. Sense pont verificat: final a Curva.'],
       ['11.10', 'Punt de decisió. Passades les 11.10, o arribada prevista a Charazani després de les 16.10: final a Curva.'],
       ['12.40', 'Comprovar estructura, accessos i cabal. No improvisar guals.'],
       ['15.10', 'Valorar fatiga després de la remuntada i comunicar l’hora d’arribada a la recollida.'],
       ['16.40', 'Recompte, lliurament al transport o allotjament i avís de tancament.']],
};
const TITLE = { 5: 'Pelechuco → Campament 1', 6: 'Campament 1 → Hilo Hilo', 7: 'Hilo Hilo → Pas Sunchulli → Campament 2', 8: 'Campament 2 → Incacancha (Mil Corbes)', 9: 'Incacancha → Pas d’Akamani → Campament 3', 10: 'Campament 3 → Charazani (final possible a Curva)' };
const KEY = {
  5: 'Primera nit alta: +508 m respecte de Pelechuco. Valoració individual al vespre i al matí.',
  6: 'Jornada curta d’aclimatació: nit més baixa (−158 m) abans del pas alt. Gairebé tot per pista.',
  7: 'Jornada crítica: punt més alt (5.032 m) i salt de nit més gran. Hora límit al pas: 14.40.',
  8: 'Tres colls i descens de les Mil Corbes (≈500 m en 1,2 km). Les hores de control són punts de decisió.',
  9: 'Curta en distància però amb dos colls. Pista a 600 m del Campament 3 (evacuació).',
  10: 'La més llarga (8–9 h 30 min). Acabar a Curva és un resultat probable: recollida contractada sempre.',
};
const GPX_DAY = { 5: 'E02_02', 6: 'E02_03', 7: 'E02_04', 8: 'E02_05', 9: 'E02_06', 10: 'E02_07' };
const MAPH = { 5: 100, 6: 108, 7: 84, 8: 68, 9: 100, 10: 100 };

/* Perfil d'altitud */
function profile() {
  const P = TRACK.pts, W = 680, H = 170, L = 40, B = 22, T = 10, maxK = P[P.length - 1][3];
  const x = k => L + (k / maxK) * (W - L - 8), y = e => T + (5200 - e) / (5200 - 3000) * (H - T - B);
  let d = 'M' + P.map(p => x(p[3]).toFixed(1) + ',' + y(p[2]).toFixed(1)).join('L');
  let s = `<svg viewBox="0 0 ${W} ${H}" class="prof">`;
  for (const e of [3000, 3500, 4000, 4500, 5000]) s += `<line x1="${L}" x2="${W - 8}" y1="${y(e)}" y2="${y(e)}" class="g"/><text x="${L - 4}" y="${y(e) + 3}" text-anchor="end">${fmt(e)}</text>`;
  s += `<path d="${d}L${x(maxK)},${y(3000)}L${x(0)},${y(3000)}Z" class="area"/><path d="${d}" class="line"/>`;
  let acc = 0;
  for (const D of DAYS) {
    const k0 = acc; acc += D.km;
    if (D.day > 5) s += `<line x1="${x(k0)}" x2="${x(k0)}" y1="${T}" y2="${H - B}" class="sep"/>`;
    s += `<text x="${x((k0 + acc) / 2)}" y="${H - 6}" text-anchor="middle" class="dl">Dia ${D.day}</text>`;
  }
  const sx = x(9.7 + 4.2 + 9.7);
  s += `<circle cx="${sx}" cy="${y(5032)}" r="3.5" class="pt"/><text x="${sx + 6}" y="${y(5032) + 4}" class="lab">Pas Sunchulli 5.032 m · límit 14.40</text>`;
  return s + '</svg>';
}

const tbl = (head, rows, cls = '') => `<table class="${cls}"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const box = (t, body, cls = '') => `<div class="box ${cls}"><b class="bt">${t}</b>${body}</div>`;

/* ---------- Pàgines ---------- */
let html = '';
const sec = (n, t) => `<h1><span>${n}</span>${t}</h1>`;

// Portada
html += `<section class="cover">
<div class="kicker">TD2 Mitja Muntanya · Treball final de planificació d’itineraris${ENTREGA ? ' · Entrega 02' : ''}</div>
<div class="ttl">Dossier tècnic del guia</div>
<div class="sub">Travessa Pelechuco → Charazani · Serralada d’Apolobamba (Bolívia)</div>
<div class="sub2">Andes Wild Trek · Apolobamba</div>
<div class="cfacts">
 <div><b>53,4 km</b>sis jornades a peu</div><div><b>+3.450 / −3.915 m</b>desnivell acumulat</div>
 <div><b>5.032 m</b>Pas Sunchulli (dia 7)</div><div><b>11 + 2 dies</b>programa i reserva</div>
 <div><b>8–13</b>clients · guia + guia local</div><div><b>15/6–31/7</b>finestra recomanada</div>
</div>
<div class="capp">
 <div class="qr">${qr}</div>
 <div><b>App del guia (sense cobertura)</b><br>${APP}<br><span>Aquest dossier en format operatiu al mòbil: GPS sobre el traçat, hora de Bolívia, llum fins a lloc segur, retard, hora límit i decisió de cada punt, plans B i C per seguir, meteo per punts, SOS amb coordenades WGS84 i UTM 19S, checklist diari i autoavaluació. Instal·lar-la i provar-la amb connexió abans de sortir de La Paz.</span></div>
</div>
<div class="cnote"><b>Destinatari:</b> guia titulat que assumeix la conducció. Conté el que cal per organitzar, executar i decidir sobre el terreny. La informació comercial és a l’Entrega 01 i el desenvolupament complet, al treball TD2 (${WEB}).<br>
<b>Estat de les dades:</b> traçat del GPX de 2012 posat al dia amb relats de 2022–2025, OpenStreetMap 2026, sis operadors bolivians (novembre de 2026) i l’ABC. <b>No s’ha reconegut sobre el terreny:</b> les hores són de planificació i l’expedient d’obertura (cap. 10) s’ha de tancar amb el guia local abans de sortir.</div>
<div class="cfoot">Izan Pimentel Pérez · Tècnic esportiu en mitja muntanya (TD2) · ${DATE}</div>
</section>`;

// Índex + fitxa resum
html += `<section>${sec('', 'Contingut')}
<ol class="toc">
<li>Fitxa resum i perfil</li><li>Programa, aclimatació i regles de la jornada</li><li>Equip, funcions i seqüència diària</li>
<li>Jornades 1 a 6: mapa, horari de control, decisions i pla B</li><li>Pla C · Cañisaya – Akamani – Charazani</li>
<li>Meteorologia, temporada i navegació</li><li>Riscos i protocol de mal d’altura</li><li>Pla d’emergència i comunicacions</li>
<li>Logística, accessos, permisos i material</li><li>Expedient d’obertura (abans de sortir)</li><li>Annexos: arxius GPX, app del guia i fonts</li>
</ol>
${box('Com s’utilitza', '<p>Cada jornada ocupa una pàgina: dades, mapa, taula de control i pla B. Les <b>hores de control</b> són límits de decisió, no objectius de ritme: no s’accelera el grup per complir una taula. Totes les hores són de Bolívia (BOT, UTC−4). Coordenades WGS84; quadrícula UTM zona 19S. Els noms dels punts coincideixen amb els waypoints dels GPX i de l’app.</p>')}
${sec('1', 'Fitxa resum')}
${tbl(['Dada', 'Valor'], [
  ['Recorregut', 'Pelechuco (3.660 m) → Charazani (3.195 m), travessa lineal N–S pel vessant oest d’Apolobamba (ANMI Apolobamba, SERNAP)'],
  ['Jornades a peu', '6 (dies 5–10): 53,4 km · +3.450 / −3.915 m · cota màxima 5.032 m (Pas Sunchulli)'],
  ['Programa', '11 dies + 2 de reserva: 3 dies d’aclimatació a La Paz (≈3.650 m), trasllat de ~12 h en 4×4 a Pelechuco, travessa i retorn (7–8 h)'],
  ['Pernoctes en travessa', 'Pelechuco 3.660 · C1 4.168 · Hilo Hilo 4.010 · C2 4.500–4.717 · Incacancha 4.060 · C3 4.171 · Charazani 3.195 m'],
  ['Terreny', 'Sender i pista minera (≈36 % del recorregut per pista, OpenStreetMap). Sense dificultat tècnica en condicions d’estiu austral. Límit TD2: amb neu dura o gel als colls, no es creua'],
  ['Grup', '8–13 clients · guia de muntanya (responsable) + guia local · guia de suport a partir de 10 clients · arriers i mules'],
  ['Finestra horària', 'Sortida no abans de les 07.10 · arribada a lloc segur com a màxim a les 16.40 (posta − 90 min)'],
  ['Temporada', 'Recomanada del 15 de juny al 31 de juliol (sortida proposada: segona quinzena de juny de 2027)'],
  ['Comunicació', 'Sense cobertura mòbil. Garmin inReach del guia (missatges, SOS, previsió i seguiment) i contacte extern diari'],
  ['Cartografia', 'Atles cartogràfic A3 (11 làmines, OpenTopoMap/OSM/SRTM, UTM 19S, declinació 9,8° O) · GPX · app del guia'],
], 'kv')}
<h3>Perfil de la travessa</h3>${profile()}
<p class="cap">Altitud sobre el track (199 punts, GPX de 2012). Les línies separen les jornades.</p>
</section>`;

// Programa + aclimatació + regles
html += `<section>${sec('2', 'Programa, aclimatació i regles de la jornada')}
${tbl(['Dia', 'Activitat', 'Dades', 'Nit'], [
  ['1–3', 'La Paz: arribada, adaptació i aclimatació', 'Passejos suaus, revisió de material, valoració individual', 'Hotel ≈3.650 m'],
  ['4', 'La Paz → Pelechuco', '~12 h en 4×4 per Escoma i Ulla Ulla', 'Allotjament local 3.660 m'],
  ...DAYS.map(D => [String(D.day), TITLE[D.day], `${dec(D.km)} km · +${fmt(D.ascent)}/−${fmt(D.descent)} m · ${D.hours} · arribada ${D.arrival}`, (D.day === 10 ? 'Allotjament ' : 'Tenda ') + D.nightLabel]),
  ['11', 'Charazani → La Paz', '7–8 h en vehicle · tancament del servei', '—'],
  ['R1–R2', 'Dies de reserva', 'Aclimatació, meteo o incidència; s’insereixen on calgui', 'Segons el cas'],
], 'prog')}
<div class="two">
${box('Aclimatació (CDC Yellow Book 2026)', '<p>Per sobre de 3.000 m, no pujar la cota de nit més d’uns 500 m per dia i preveure una nit extra cada 1.000 m. Punt crític: <b>Hilo Hilo → Campament 2</b> (+707 m a la cota del GPX). El reconeixement ha de situar el C2 cap als 4.500 m (≈+490 m), lluny del campament miner. Amb símptomes no es puja a dormir més amunt (protocol, cap. 7).</p>')}
${box('Regla de llum', '<p>Juny de 2027 a Pelechuco: sortida del sol ≈06.55–07.00, posta ≈18.15. Sortida a partir de les <b>07.10</b>; arribada a lloc segur com a màxim a les <b>16.40</b> (finestra de 9 h 30 min). Hora límit de cada punt = 16.40 − temps conservador fins al lloc segur següent. La sortida es pot retardar; el tall de les 16.40 no. El frontal és per a contingències.</p>')}
</div>
${box('Dies amb menys marge', '<p><b>Dia 7</b>: hora límit al Pas Sunchulli 14.40, últim punt de mitja volta còmoda a Agua buena 3 a les 13.40. <b>Dia 10</b>: decisió a la cruïlla de Curva a les 11.10; la recollida a Curva es contracta sempre. Fer els dies 6 i 7 en un sol dia (9 h 30–11 h 40) no cap a la finestra: no es fa.</p>', 'warn')}
</section>`;

// Equip i seqüència
html += `<section>${sec('3', 'Equip, funcions i seqüència diària')}
${tbl(['Funció', 'Responsabilitat'], [
  ['Guia principal (TD2)', 'Briefing, valoració individual, ritme, navegació, registre de passos, decisió final de continuar, modificar o aturar; coordinació d’emergència dins de les seves competències'],
  ['Guia local / operador bolivià', 'Reconeixement recent del traçat i dels accessos, relació amb les comunitats, confirmació d’acampada, serveis i alternatives; conducció dels sectors que ho exigeixin segons la seva habilitació'],
  ['Guia de suport (≥10 clients)', 'Tancament del grup: recompte, contacte amb el cap i avís immediat d’incidències o separacions'],
  ['Suport logístic (arrier, cuina)', 'Càrregues, mules, cuina, aigua i tendes segons el contracte amb l’operador'],
  ['Contacte extern de seguiment', 'Rep cada dia posició, recompte, incidències i pla de l’endemà; si falta l’avís, aplica el protocol (cap. 8)'],
])}
<h3>Seqüència de cada jornada</h3>
${tbl(['Moment', 'Què es fa'], [
  ['Tarda anterior', 'Confirmar camp, accessos i meteo. Enviar al contacte extern ruta, alternatives, horari d’avisos i enllaç de seguiment de l’inReach. GPX i mapes provats sense connexió; bateries, farmaciola, aigua i reserves a punt'],
  ['−45 min', 'Valoració individual: qüestionari Lake Louise, saturació i pols, son, menjar, hidratació. No començar una pujada amb símptomes no resolts'],
  ['−20 min', 'Briefing de 5–10 min: objectiu, llocs crítics, ritme, reagrupaments, hora de control i alternativa, què fer si algú queda enrere. Designar tancament. Recompte, material i aigua'],
  ['Marxa', 'Ritme que mantingui el grup unit. Pausa a cada canvi de direcció, pas delicat i punt de decisió. Comprovar mapa, posició i terreny; no tallar per línies rectes del GPX. Recompte abans i després de cada coll. Registrar hora real i decisió (app)'],
  ['Arribada', 'Recompte, tendes, tractament d’aigua, valoració individual. Avís al contacte extern en els 30 min següents. Preparar l’endemà'],
  ['Debriefing', '5–10 min amb el grup. Nota del guia: què ha funcionat, incidències, millora. Checklist diari a l’app'],
], 'seq')}
${box('Criteri general de retirada', '<p>Abans de deixar cada punt segur, comparar el temps de continuació amb el temps de retorn validat localment, amb 90 min de marge abans de la posta. Retirar-se només pel camí comprovat fins al darrer camp o punt segur; no s’improvisen dreceres ni sortides per valls sense reconèixer.</p>')}
</section>`;

// Jornades
// Pla A+ (cap. 10.4 del treball): sortida opcional d'aclimatació el dia 6
const APLUS = `<div class="planb"><b>Pla A+ · aclimatació a Hilo Hilo (opcional)</b><ul>
<li><b>Què.</b> Des d’Hilo Hilo (4.010 m), pel camí del dia 7 cap a Agua buena 2, i nit a Hilo Hilo: de +150 a +250 m, 1 h 30–2 h 30 anada i tornada (fins a Agua buena 2 són 4,3 km i +281 m). GPX de la ruta principal.</li>
<li><b>Quan.</b> Arribada abans de les 12.00, ningú amb símptomes (cap. 7), previsió estable per a la tarda i acord amb el guia local.</li>
<li><b>Com.</b> Voluntària; la condueix el guia principal amb hora de mitja volta fixada i tornada abans de les 16.40. El guia local es queda al camp. Amb símptomes o canvi de temps, mitja volta.</li>
<li><b>No.</b> Si s’ha fet servir un dia de reserva per aclimatar-se, si algú ha tingut símptomes els dies 5 o 6, o amb previsió de tempesta.</li></ul></div>`;
DAYS.forEach((D, i) => {
  const B = (PLANS.b.find(b => b.day === D.day) || {}).ca || [];
  const esc = PLANS.escapes.filter(e => e.days.includes(D.day)).map(e => `${e.ca} (${e.ll[0].toFixed(4).replace('.', ',')}; ${e.ll[1].toFixed(4).replace('.', ',')})`);
  const rows = D.points.map((p, j) => [dec(p.km), `<b>${p.ca}</b>`, fmt(p.ele) + ' m', p.time, `<b>${CTRL[D.day][j][0]}</b>`, CTRL[D.day][j][1]]);
  html += `<section class="day">
<h1><span>4.${i + 1}</span>Jornada ${i + 1} · Dia ${D.day} · ${TITLE[D.day]}</h1>
<div class="strip"><div><b>${dec(D.km)} km</b>distància</div><div><b>+${fmt(D.ascent)} / −${fmt(D.descent)} m</b>desnivell</div><div><b>${fmt(D.max)} m</b>cota màxima</div><div><b>${D.hours}</b>temps amb grup</div><div><b>${D.start} → ${D.arrival}</b>sortida → arribada</div><div><b>${D.nightLabel}</b>nit</div></div>
<p class="key">${KEY[D.day]}</p>
<img class="map" style="max-height:${MAPH[D.day]}mm" src="${img('jornada-' + D.day + '.jpg')}">
<p class="cap">Mapa: OpenTopoMap · © OpenStreetMap i SRTM (CC-BY-SA). Quadrícula UTM 19S cada 1 km. Blau: ruta prevista; taronja: pla B i evacuació (E). GPX: Pimentel_Izan_${GPX_DAY[D.day]}_PlaB_Dia${D.day}.gpx</p>
${tbl(['PK', 'Punt', 'Alt.', 'Hora prevista', 'Límit', 'Decisió'], rows, 'ctrl')}
<div class="planb"><b>Pla B i evacuació</b><ul>${B.map(b => `<li><b>${b[0]}.</b> ${b[1]}</li>`).join('')}</ul>${esc.length ? `<p class="esc">Punts d’evacuació en vehicle: ${esc.join(' · ')}</p>` : ''}</div>
${D.day === 6 ? APLUS : ''}
</section>`;
});

// Pla C
const C = PLANS.c;
html += `<section>${sec('5', C.ca.title)}
<p>${C.ca.intro}</p>
<div class="two">${box('Quan s’activa', '<ul>' + C.ca.when.map(w => `<li>${w}</li>`).join('') + '</ul>')}
${box('Programa amb pla C', '<ul>' + C.ca.program.map(p => `<li>${p[0] ? '<b>Dia ' + p[0] + ':</b> ' : ''}${p[1]}</li>`).join('') + '</ul>')}</div>
${tbl(['Etapa', 'Tram', 'Dades', 'Horari', 'Clau', 'Nit'], C.stages.map(s => [`<b>${s.code}</b>`, s.ca.name, `${dec(s.km)} km · +${fmt(s.ascent)}/−${fmt(s.descent)} m · màx. ${fmt(s.max)} m · ${s.hours}`, `${s.start} → ${s.arrival}`, s.ca.key, s.nightLabel]), 'pc')}
<div class="grid4">${['c1', 'c2', 'c3', 'c4'].map(c => `<figure><img src="${img('pla-c-' + c + '.jpg')}"><figcaption>${c.toUpperCase()}</figcaption></figure>`).join('')}</div>
<p class="cap">${C.ca.source} El preu per al client no canvia. GPX: Pimentel_Izan_E02_08_PlaC_Canisaya-Akamani-Charazani.gpx</p>
</section>`;

// Meteo, temporada, navegació
const S = PLANS.season;
const mcls = { best: 'mb', ok: 'mo', risk: 'mr', no: 'mn' };
html += `<section>${sec('6', 'Meteorologia, temporada i navegació')}
<div class="months">${S.months.map((m, i) => `<div class="${mcls[m]}">${S.ca.monthNames[i]}</div>`).join('')}</div>
<p class="cap">Verd fosc: recomanat · verd clar: possible amb més incertesa · taronja: risc de nevades fortes · gris: no recomanat.</p>
${tbl(['Època', 'Motiu'], S.ca.reasons)}
<h3>Fonts i moment de consulta</h3>
${tbl(['Font', 'Què s’hi mira'], [
  ['SENAMHI (senamhi.gob.bo)', 'Servei oficial: pronòstic del departament de La Paz i avisos. Font de referència del registre'],
  ['Windy · ECMWF (windy.com)', 'Per hores al Pas Sunchulli (−14,997; −68,997): vent a 500 hPa, isoterma de 0 °C, nuvolositat, precipitació'],
  ['Meteoblue', 'Meteograma de 7–14 dies i comparació de models per a Pelechuco i Charazani'],
  ['Mountain-Forecast', 'Vent i fred a la cota dels colls'],
  ['Satèl·lit GOES (NOAA)', 'Nuvolositat real cada 10 min: tempestes que entren des de l’Amazònia'],
  ['Durant la travessa', 'Sense cobertura: previsió per punt del Garmin inReach, informació de l’arrier i del guia local, observació de cel, vent i pressió'],
])}
${box('Criteris de decisió', '<p>Consulta 48 h i 24 h abans, cada matí i abans de cada pas crític; es registren font, hora i decisió. Mínim dues fonts: si no coincideixen, es decideix amb la més desfavorable. Neu dura o gel al Pas Sunchulli: no es creua. Tempesta prevista a la tarda sense marge: dia de reserva. Vent que desequilibra o mala visibilitat als colls: no es creua. Mana l’observació sobre el terreny.</p>', 'warn')}
${box('Navegació i declinació', '<p>El mapa porta nord vertader; la brúixola, magnètic. Declinació oest: 9,84° O a Pelechuco i 9,79° O a Charazani (NOAA WMMHR-2025, 20/06/2027, ±0,34°, canvi 0,23° O/any). Per seguir amb la brúixola un azimut mesurat al mapa, <b>sumar-hi ≈9,8°</b>. Amb boira: azimuts del tram preparats al briefing, reagrupament a cada canvi de direcció i GPS com a confirmació, no com a guia únic. Pendent: contrastar amb la carta IGM 1:50.000 (sèrie H731).</p>')}
</section>`;

// Riscos
html += `<section>${sec('7', 'Riscos i protocol de mal d’altura')}
${tbl(['Risc', 'On / quan', 'Prevenció', 'Resposta'], [
  ['Mal agut de muntanya, edema cerebral o pulmonar', 'Nits de C1 i C2; dia 7', 'Aclimatació a La Paz, nit a Hilo Hilo, C2 cap als 4.500 m, Lake Louise i pulsioxímetre', 'Protocol inferior: no pujar, descens acompanyat, SOS'],
  ['Neu, gel o vent als colls', 'Pas Sunchulli, Pas 3–5, Akamani', 'Temporada seca, previsió, informe local', 'No es creua: dia de reserva, pla B o pla C'],
  ['Endarreriment i foscor', 'Dies 7 i 10', 'Hores límit, 07.10–16.40, ritme controlat', 'Mitja volta (14.40) o final a Curva (11.10)'],
  ['Caiguda en descens dret', 'Mil Corbes (dia 8)', 'Grup unit, bastons, no entrar amb gel o roca mullada', 'Pla B1: baixada sud; B2: Quellwa Cota'],
  ['Aigua amb mercuri (mineria d’or)', 'Vall de Sunchulli, riu Pelechuco', 'Només fonts per sobre de les mines o confirmades per la comunitat; tractar sempre', 'Reserva de 2–3 l/persona des d’Agua buena 3'],
  ['Pont o riu impracticable', 'Pont del riu (dia 10)', 'Confirmar el pont abans de sortir', 'Sense pont verificat, final a Curva; mai guals improvisats'],
  ['Fred nocturn i hipotèrmia', 'Campaments >4.000 m (fins a −10 °C)', 'Sac i aïllant per a la mínima del camp; revisió de material a La Paz', 'Escalfar, refugi a la tenda, valorar descens'],
  ['Conflicte miner o de comunitats', 'Sunchulli, Hilo Hilo', 'Permisos i acords d’acampada; guia local com a interlocutor', 'Pla C abans de sortir; no entrar en zona de conflicte'],
  ['Carretera tallada', 'RN16 Charazani–Apolo; accés a Pelechuco', 'Informe ABC i transportistes 48 h i 24 h abans', 'Dies de reserva; pla C acaba a Curva o Cañisaya'],
  ['Aïllament i rescat lent', 'Tota la travessa', 'inReach provat, contacte extern, pistes d’evacuació identificades', 'SOS no garanteix helicòpter ni temps de resposta'],
], 'risk')}
<h3>Protocol de mal d’altura</h3>
${tbl(['Situació', 'Actuació'], [
  ['Control diari', 'Cada matí i en arribar: qüestionari Lake Louise (mal de cap, digestiu, fatiga, mareig; 0–3 cadascun), saturació i pols en repòs. La saturació s’interpreta per tendència i amb els símptomes, mai sola. Registre restringit'],
  ['Lleu (mal de cap, 3–5 punts)', 'No pujar a dormir més amunt; descans, hidratació i nova valoració. Si l’endemà no millora: dia de reserva o baixar'],
  ['Moderat o greu (≥6 o empitjora)', 'No es continua; baixar acompanyat 300–1.000 m. Si no millora, evacuació'],
  ['Signes d’alarma', 'Pèrdua d’equilibri, confusió o somnolència (edema cerebral); falta d’aire en repòs, tos, llavis blavosos (edema pulmonar): descens immediat acompanyat, SOS per l’inReach, medicació o oxigen segons prescripció de medicina del viatge. El guia no prescriu i la persona no queda mai sola'],
], 'seq')}
<p class="cap">Fonts: Roach et al. 2018 (Lake Louise), Luks et al. / WMS 2019, CDC Yellow Book 2026.</p>
</section>`;

// Emergència
html += `<section>${sec('8', 'Pla d’emergència i comunicacions')}
<div class="two">
${box('Telèfons de Bolívia', '<p>Policia i emergències <b>110</b> · ambulància La Paz <b>165</b> (també 118) · bombers <b>119</b> (comprovats el 23/11/2026). <br>Sense cobertura a la muntanya: tota comunicació passa per l’inReach.</p>')}
${box('Garmin inReach (guia principal)', '<p>Missatges de text (160 caràcters com a màxim, comptant l’adreça del destinatari), <b>SOS</b> al centre Garmin Response (24 h, avisa els serveis de rescat), previsió per punt i enllaç de seguiment per al contacte extern. Tres missatges predefinits configurats abans del viatge. Provar-lo i comprovar la subscripció la tarda abans de cada jornada.</p>')}
</div>
<h3>Protocol d’avís diari</h3>
${tbl(['Moment', 'Acció'], [
  ['Inici de jornada', 'Missatge d’inici al contacte extern'],
  ['Arribada al camp', 'Avís en els 30 min següents: codi de sortida, etapa, hora BOT, posició WGS84, recompte, estat general, canvi de pla i hora del pròxim contacte'],
  ['+30 min sense avís', 'El contacte extern fa un primer intent pel canal acordat'],
  ['+60 min sense resposta', 'Avisa l’operador, que contrasta canals, darrera posició i incidències i decideix activar el pla'],
  ['SOS o emergència greu', 'Ajuda immediata, sense esperar aquests terminis'],
])}
<h3>Actuació segons la situació</h3>
${tbl(['Situació', 'Actuació'], [
  ['No es pot continuar ni retrocedir', 'Protegir el grup en lloc adequat, primers auxilis dins de la formació, informar l’operador i activar el pla pel inReach'],
  ['Ferit o malalt que no camina', 'Evacuació cap a la pista més propera (vegeu els punts E de cada jornada) i vehicle de l’operador; SOS si és greu'],
  ['Mal d’altura greu', 'Descens immediat acompanyat (protocol, cap. 7)'],
  ['Neu o gel al Pas Sunchulli', 'Mitja volta a Hilo Hilo; dia de reserva o canvi de programa (pla C)'],
  ['Persona separada del grup', 'Aturar el grup en lloc segur, recompte, contacte amb el tancament; no enviar ningú sol a buscar-la'],
], 'seq')}
${box('Missatge d’avís per a l’inReach', '<p><b>Plantilla</b> (menys de 150 caràcters, sense accents ni emojis, que compten doble):</p><p class="mono">[CODI] D[dia] [hh:mm] BOT. [lat] [lon]. [presents]/[total] OK. [incidencia]. [pla]. Prox [hh:mm].</p><p><b>Exemple</b> d’avís d’arribada al Campament 1 (dia 5):</p><p class="mono">AWT-APB-2706-01 D5 14:20 BOT. -14.8936 -69.0428. 12/12 OK. Sense incidencies. Pla A. Prox 07:00.</p><p><b>Codi de sortida</b>: AWT-APB-AAMM-NN (producte, any i mes de sortida, número de grup); s’assigna a l’expedient d’obertura. <b>Missatges predefinits</b>: «[CODI] Inici jornada, tot OK», «[CODI] Arribada al camp, tot OK» i «[CODI] Retard, tot OK, nou avis en 2 h». La pantalla SOS de l’app genera el text amb WGS84, UTM 19S, punt i sortida en vehicle més propers.</p>')}
</section>
<section>
<h1><span>8.2</span>Directori d’emergència i centres sanitaris</h1>
<p>Dades oficials consultades el ${DATE}. Els centres de la zona són de primer nivell (atenció bàsica i estabilització, horari discontinu): un cas greu es deriva a l’hospital d’Escoma o a La Paz. El primer recurs davant el mal d’altura greu és sempre baixar, no esperar l’assistència.</p>
${tbl(['Recurs', 'Dades', 'Quan s’hi recorre', 'Font'], [
  ['Policia i emergències', '<b>110</b> · ambulància La Paz <b>165</b> (també 118) · bombers <b>119</b>', 'Des de qualsevol punt amb cobertura o a través del contacte extern', 'Comprovat el 23/11/2026'],
  ['Garmin Response (SOS)', 'Centre de coordinació internacional 24 h; s’activa amb el botó SOS de l’inReach', 'Emergència greu sense cobertura mòbil', 'Garmin'],
  ['C.S. Integral Pelechuco', 'Primer nivell, a la població de Pelechuco', 'Dies 4–6: evacuació per la pista a Pelechuco', 'SEDES La Paz, estructura d’establiments'],
  ['C.S. ambulatori Hilo Hilo', 'Primer nivell, a la comunitat d’Hilo Hilo', 'Dies 6–7: primera atenció abans d’evacuar per pista', 'SEDES La Paz, estructura d’establiments'],
  ['C.S. amb internació Curva', 'Primer nivell amb llits, a Curva', 'Dia 10 (final a Curva) i pla C', 'SEDES La Paz, 2025'],
  ['C.S. Integral Charazani', 'Primer nivell, a Charazani', 'Final de la travessa (dia 10) i pla C', 'SEDES La Paz, 2025–2026'],
  ['Hospital d’Escoma', 'Segon nivell; és al camí de retorn a La Paz des de Pelechuco i des de Charazani', 'Derivació de casos que el primer nivell no resol', 'SEDES La Paz, 2025'],
  ['La Paz', 'Hospital de Clínicas (tercer nivell, públic) o la clínica privada que indiqui l’asseguradora', 'Evacuació final; amb assegurança de viatge, primer trucar a l’assistència 24 h', 'Xarxa pública de salut · pòlissa'],
  ['SERNAP (oficina central)', 'C. Francisco Bedregal 2904, Sopocachi, La Paz · tel. 2 426265 / 2 426268 / 2 426272 · info@sernap.gob.bo', 'Permís de l’àrea protegida i incidències dins l’ANMI', 'Resolució administrativa 153/2021'],
  ['Ambaixada d’Espanya', 'Emergència consular 24 h <b>+591 720 264 21</b> (només ciutadans espanyols); la resta, el consolat del seu país', 'Accident greu, hospitalització o pèrdua de documents d’un client', 'exteriores.gob.es'],
  ['Carreteres (ABC)', 'transitabilidad.abc.gob.bo · @carreterasbo', '48 h i 24 h abans de cada trasllat i abans d’una evacuació per carretera', 'ABC, 17/11/2026'],
], 'dir')}
<h3>Dades que depenen dels contractes (s’omplen a l’expedient abans de sortir)</h3>
${tbl(['Dada', 'Requisit', 'Valor'], [
  ['Operador local', 'Nom, persona responsable i telèfon 24 h; vehicle 4×4 disponible a Pelechuco durant la travessa', '______________________'],
  ['Contacte extern', 'Persona fora del grup amb telèfon i correu que rebi els avisos de l’inReach i conegui aquest protocol', '______________________'],
  ['Assegurança i assistència', 'Pòlissa amb rescat i evacuació per sobre de 5.000 m; telèfon d’assistència 24 h', '______________________'],
  ['Garmin inReach', 'Adreça de missatges del dispositiu (per al contacte extern) i subscripció activa', '______________________'],
  ['Transport', 'Transportistes de Pelechuco i de la recollida a Curva i Charazani', '______________________'],
  ['Centres sanitaris', 'Telèfon i horari confirmats de Pelechuco, Hilo Hilo, Curva i Charazani (no publicats en línia)', '______________________'],
], 'chk2')}
<p class="cap">Aquests camps no es poden omplir fins que hi hagi una sortida real: depenen de l’operador, de l’asseguradora i de les persones contractades. Es copien també a l’app del guia (Info → Ajustos).</p>
</section>`;

// Logística
html += `<section>${sec('9', 'Logística, accessos, permisos i material')}
${tbl(['Tram', 'Estat i consulta'], PLANS.roads.ca.items)}
<p class="cap">Revisió de l’ABC del ${PLANS.roads.checked}. Consultar 48 h i 24 h abans de cada trasllat.</p>
${tbl(['Tema', 'Criteri'], PLANS.rules.ca.items)}
<h3>Material</h3>
${tbl(['Qui', 'Què'], [
  ['Guia principal', 'Atles A3 imprès, brúixola, GPS i mòbil amb app i GPX sense connexió, bateries externes, Garmin inReach amb subscripció, pulsioxímetre, farmaciola d’altitud prescrita per medicina del viatge, frontal i recanvis, manta tèrmica i funda de bivac, kit de reparació, formularis i registre'],
  ['Material col·lectiu', 'Microcrampons de reserva (només plaques de gel aïllades en sender fàcil), tractament d’aigua, reserva d’aigua per al tram de Sunchulli; oxigen o cambra hiperbàrica a decidir amb l’operador'],
  ['Operador local', 'Tendes, cuina i combustible, alimentació, mules i arrier, vehicles d’accés, retorn i recollida a Curva'],
  ['Participant', 'Botes provades, capes tèrmiques, plomes, impermeable, guants i gorro, protecció solar, frontal, motxilla de dia de 25–35 l, 2–3 l d’aigua, sac per a la mínima del camp, aïllant i medicació personal'],
], 'seq')}
</section>`;

// Expedient + GPX + app
html += `<section>${sec('10', 'Expedient d’obertura (abans de sortir)')}
${tbl(['Quan', 'Què s’ha de tenir confirmat', '✓'], [
  ['30 dies abans', 'Track, dates, grup i serveis enviats a l’operador. Permís escrit del SERNAP i acords d’acampada (Hilo Hilo, C2, Incacancha, C3). Pressupost escrit, assegurança i assistència 24 h', '☐'],
  ['7 dies abans', 'Informe datat del guia local: passos, camps, aigua, pont del dia 10 i rutes de retirada. Cartografia offline', '☐'],
  ['48 h i 24 h abans', 'SENAMHI i altres fonts, carreteres (ABC i transportistes), transport, comunicacions, material, estat del grup i cotes de nit', '☐'],
  ['Pelechuco, la vigília', 'Registre al camp de guardaparcs. Contacte extern informat. inReach provat. Recollida a Curva i a Charazani confirmades', '☐'],
  ['Decisió conjunta', '☐ Iniciar · ☐ Modificar · ☐ Ajornar · motiu i signatura del guia principal i del guia local', '☐'],
], 'chk')}
<p class="cap">El formulari complet és als Formularis operatius del treball i a l’app (Info → Avaluació, checklist diari).</p>
${sec('11', 'Annexos')}
<h3>A. Arxius GPX lliurats</h3>
${tbl(['Arxiu lliurat', 'Contingut', 'Al repositori (dossiers/gpx/)'], [
  ['Pimentel_Izan_E02_01_Ruta_Principal_Pelechuco-Charazani.gpx', 'Ruta principal en sis tracks, un per jornada (dies 5–10), i 24 waypoints: campaments, passos, Agua buena 1–4, cruïlla de Curva, pont i capella', 'Apolobamba_Ruta_Principal.gpx'],
  ...DAYS.map(D => [`Pimentel_Izan_${GPX_DAY[D.day]}_PlaB_Dia${D.day}.gpx`, 'Ruta prevista, alternatives i pistes d’evacuació del dia ' + D.day, `Apolobamba_Pla_B_Dia${D.day}.gpx`]),
  ['Pimentel_Izan_E02_08_PlaC_Canisaya-Akamani-Charazani.gpx', 'Quatre etapes C1–C4 amb waypoints', 'Apolobamba_Pla_C.gpx'],
], 'gpx')}
<p class="cap">Font: Gallotrekk, Wikiloc (2012) per a la ruta principal; OpenStreetMap (ODbL) i SRTM per als plans B i C. Coordenades WGS84.</p>
<h3>B. App del guia</h3>
<div class="capp small"><div class="qr">${qr}</div><div><b>${APP}</b><br><span>Pantalles: <b>Ara</b> (posició, hora BOT, llum, retard, pròxim punt i hora límit amb la decisió), <b>Punts</b>, <b>Mapa</b> desat sense cobertura, <b>Plans</b> (B i C per seguir), <b>SOS</b> (text per dictar, WGS84 i UTM 19S, sortida en vehicle més propera) i <b>Info</b> (checklist diari, autoavaluació, meteo per punts, carreteres, llistes i GPX). Quatre idiomes perquè la pugui usar el guia local. No substitueix la cartografia impresa, la brúixola ni el GPS.</span></div></div>
<h3>C. Fonts principals</h3>
<p class="src">Track Gallotrekk (Wikiloc, 2012) · relats de muntanyencs 1993, 1996, 2019 i 2022–2025 · programes de Bolivian Mountain Guides, ZigZag Bolivia i altres operadors (novembre de 2026) · OpenStreetMap 2026, OpenTopoMap i SRTM · ABC, informe de transitabilitat (17/11/2026) · SERNAP, ANMI Apolobamba · SENAMHI, Windy, Meteoblue, Mountain-Forecast, NOAA GOES · NOAA, equacions solars i model WMMHR-2025 · CDC Yellow Book 2026; Roach et al. 2018; Luks et al. 2019 (WMS). Bibliografia completa a l’Annex E del treball TD2.</p>
</section>`;

const CSS = `
@page { size: A4; margin: 16mm 14mm 16mm 14mm; }
* { box-sizing: border-box; }
body { font-family: 'DejaVu Sans', Arial, sans-serif; font-size: 8.9pt; line-height: 1.38; color: #1d2a33; margin: 0; }
section { page-break-after: always; }
section:last-child { page-break-after: auto; }
h1 { font-size: 14pt; color: #0f3a55; margin: 0 0 7px; padding-bottom: 4px; border-bottom: 2px solid #0f3a55; }
h1 span { color: #c4621d; margin-right: 8px; }
h3 { font-size: 10pt; color: #0f3a55; margin: 10px 0 4px; }
p { margin: 3px 0 6px; }
table { width: 100%; border-collapse: collapse; margin: 4px 0 8px; font-size: 8.1pt; page-break-inside: auto; }
tr { page-break-inside: avoid; }
th { background: #0f3a55; color: #fff; text-align: left; padding: 3px 5px; font-weight: 600; }
td { padding: 3px 5px; border-bottom: 1px solid #d7dee3; vertical-align: top; }
tbody tr:nth-child(even) td { background: #f4f7f9; }
table.kv td:first-child { width: 26%; font-weight: 600; color: #0f3a55; }
table.prog td:first-child { width: 7%; font-weight: 700; }
table.seq td:first-child, table.risk td:first-child { width: 22%; font-weight: 600; }
table.ctrl td:nth-child(1) { width: 6%; } table.ctrl td:nth-child(3) { width: 8%; white-space: nowrap; }
table.ctrl td:nth-child(4) { width: 13%; white-space: nowrap; } table.ctrl td:nth-child(5) { width: 10%; color: #b2361b; }
table.chk td:last-child { width: 5%; text-align: center; font-size: 11pt; }
table.pc td:nth-child(1) { width: 6%; } table.pc td:nth-child(2) { width: 20%; } table.pc td:nth-child(3) { width: 22%; } table.pc td:nth-child(4) { width: 13%; white-space: nowrap; } table.pc td:nth-child(5) { width: 30%; } table.pc td:nth-child(6) { white-space: nowrap; }
table.dir td:first-child { width: 18%; font-weight: 600; } table.dir td:last-child { width: 17%; font-size: 7.4pt; color: #5b6b76; }
table.chk2 td:first-child { width: 20%; font-weight: 600; } table.chk2 td:last-child { width: 30%; color: #9aa9b3; }
table.gpx td:first-child, table.gpx td:last-child { font-family: 'DejaVu Sans Mono', monospace; font-size: 6.9pt; } table.gpx td:first-child { width: 42%; } table.gpx td:last-child { width: 24%; }
.box { border-left: 4px solid #0f3a55; background: #eef3f6; padding: 6px 9px; margin: 6px 0; }
.box.warn { border-color: #c4621d; background: #fbf1e8; }
.box b.bt { display: block; color: #0f3a55; margin-bottom: 2px; }
.box.warn b.bt { color: #9c4510; }
.box ul { margin: 2px 0; padding-left: 15px; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.two .box { margin: 4px 0; }
.cap { font-size: 7.4pt; color: #5b6b76; margin-top: -2px; }
.mono { font-family: 'DejaVu Sans Mono', monospace; font-size: 8pt; }
.toc { columns: 2; margin: 4px 0 8px; padding-left: 18px; }
.prof { width: 100%; height: auto; font-size: 8px; }
.prof .g { stroke: #dfe5e9; } .prof .area { fill: #d6e6ef; } .prof .line { fill: none; stroke: #0f3a55; stroke-width: 1.6; }
.prof .sep { stroke: #9aa9b3; stroke-dasharray: 3 3; } .prof .dl { font-weight: 700; fill: #0f3a55; } .prof .pt { fill: #c4621d; } .prof .lab { fill: #9c4510; font-weight: 700; }
.strip { display: grid; grid-template-columns: repeat(6, 1fr); gap: 4px; margin-bottom: 4px; }
.strip div, .cfacts div { background: #0f3a55; color: #cfe0ea; padding: 4px 6px; font-size: 7.2pt; border-radius: 3px; }
.strip b, .cfacts b { display: block; color: #fff; font-size: 9pt; }
.key { font-weight: 600; color: #9c4510; margin: 3px 0 4px; }
img.map { width: 100%; object-fit: contain; display: block; border: 1px solid #c9d3da; }
.planb { border: 1.5px solid #c4621d; border-radius: 4px; padding: 5px 9px; background: #fffaf5; page-break-inside: avoid; }
.planb > b { color: #9c4510; } .planb ul { margin: 3px 0; padding-left: 15px; } .planb li { margin-bottom: 2px; }
.esc { font-size: 7.6pt; color: #5b6b76; margin: 3px 0 0; }
.grid4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 5px; margin-bottom: 8px; }
.grid4 figure { margin: 0; position: relative; } .grid4 img { width: 100%; display: block; border: 1px solid #c9d3da; }
.grid4 figcaption { position: absolute; top: 4px; left: 4px; background: #0f3a55; color: #fff; font-weight: 700; padding: 1px 6px; font-size: 8pt; }
.months { display: grid; grid-template-columns: repeat(12, 1fr); gap: 2px; margin: 4px 0; }
.months div { text-align: center; padding: 4px 0; font-weight: 700; font-size: 8pt; color: #fff; }
.mb { background: #2e7d4f; } .mo { background: #8fbf7a; } .mr { background: #d9822b; } .mn { background: #a3adb4; }
.src { font-size: 7.8pt; }
.cover { height: 263mm; display: flex; flex-direction: column; }
.kicker { color: #c4621d; font-weight: 700; font-size: 9pt; letter-spacing: .3px; margin-top: 14mm; }
.ttl { font-size: 30pt; font-weight: 800; color: #0f3a55; margin-top: 4mm; }
.sub { font-size: 13pt; color: #1d2a33; margin-top: 2mm; } .sub2 { font-size: 10pt; color: #5b6b76; }
.cfacts { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px; margin: 10mm 0 8mm; }
.cfacts div { padding: 8px 10px; font-size: 8pt; } .cfacts b { font-size: 13pt; }
.capp { display: flex; gap: 12px; align-items: center; border: 2px solid #0f3a55; border-radius: 6px; padding: 10px; }
.capp .qr svg { width: 34mm; height: 34mm; display: block; } .capp span { color: #3d4c56; }
.capp.small .qr svg { width: 26mm; height: 26mm; }
.cnote { margin-top: 8mm; font-size: 8.5pt; background: #eef3f6; padding: 8px 10px; }
.cfoot { margin-top: auto; border-top: 2px solid #0f3a55; padding-top: 4px; font-weight: 600; color: #0f3a55; }
`;

const GPX_FILES = [['Apolobamba_Ruta_Principal.gpx', 'Pimentel_Izan_E02_01_Ruta_Principal_Pelechuco-Charazani.gpx'],
  ...DAYS.map(D => [`Apolobamba_Pla_B_Dia${D.day}.gpx`, `Pimentel_Izan_${GPX_DAY[D.day]}_PlaB_Dia${D.day}.gpx`]),
  ['Apolobamba_Pla_C.gpx', 'Pimentel_Izan_E02_08_PlaC_Canisaya-Akamani-Charazani.gpx']];

(async () => {
  const doc = `<!DOCTYPE html><html lang="ca"><head><meta charset="utf-8"><style>${CSS}</style></head><body>${html}</body></html>`;
  const target = ENTREGA ? path.join(ENTREGA, 'Pimentel_Izan_Entrega_02_Guia.pdf') : path.join(ROOT, 'dossiers/Apolobamba_Dossier_Tecnic_Guia.pdf');
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent(doc, { waitUntil: 'load' });
  // Els mapes WebP del atles (2.322 px) es passen a JPEG de 1.700 px perquè el PDF no pesi desenes de MB
  await page.evaluate(async () => {
    for (const im of document.images) {
      if (!im.src.startsWith('data:image/webp')) continue;
      await im.decode();
      const k = Math.min(1, 1700 / im.naturalWidth), c = document.createElement('canvas');
      c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      im.src = c.toDataURL('image/jpeg', 0.82); await im.decode();
    }
  });
  await page.pdf({ path: target, format: 'A4', printBackground: true, displayHeaderFooter: true,
    headerTemplate: '<div style="font-size:6.5pt;color:#7a8891;width:100%;padding:0 14mm;font-family:DejaVu Sans,Arial">Andes Wild Trek · Apolobamba · Dossier tècnic del guia</div>',
    footerTemplate: '<div style="font-size:6.5pt;color:#7a8891;width:100%;padding:0 14mm;display:flex;justify-content:space-between;font-family:DejaVu Sans,Arial"><span>Izan Pimentel Pérez' + (ENTREGA ? ' · Entrega 02' : '') + ' · ' + DATE + '</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>',
    margin: { top: '16mm', bottom: '16mm', left: '14mm', right: '14mm' } });
  await browser.close();
  console.log(path.relative(ROOT, target));
  if (ENTREGA) for (const [src, dst] of GPX_FILES) { fs.copyFileSync(path.join(ROOT, 'dossiers/gpx', src), path.join(ENTREGA, dst)); console.log(dst); }
})();
