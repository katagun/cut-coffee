/* =========================================================================
   Cut Coffee — behaviour
   ========================================================================= */
(function () {
  'use strict';

  /* ---------- theme ---------- */
  var root = document.documentElement;
  var stored = null;
  try { stored = localStorage.getItem('cc-theme'); } catch (e) { /* private mode */ }
  if (stored === 'light' || stored === 'dark') root.setAttribute('data-theme', stored);

  var tbtn = document.getElementById('themebtn');
  if (tbtn) {
    tbtn.addEventListener('click', function () {
      var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      var current = root.getAttribute('data-theme') || (prefersDark ? 'dark' : 'light');
      var next = current === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('cc-theme', next); } catch (e) {}
    });
  }

  /* ---------- scroll reveals ---------- */
  var reveals = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  function revealAll() { reveals.forEach(function (el) { el.classList.add('in'); }); }

  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    // Only hide content once we know we can bring it back.
    root.classList.add('js-reveal');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    reveals.forEach(function (el) { io.observe(el); });
    // Failsafe: nothing on this site may stay invisible because an observer misfired.
    setTimeout(revealAll, 4000);
    window.addEventListener('beforeprint', revealAll);
  } else {
    revealAll();
  }

  /* ---------- shared helpers ---------- */
  function parseTime(v) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(v || '');
    if (!m) return null;
    return (+m[1]) * 60 + (+m[2]);
  }
  function fmt(mins) {
    mins = ((mins % 1440) + 1440) % 1440;
    var h = Math.floor(mins / 60), mm = mins % 60;
    return (h < 10 ? '0' : '') + h + ':' + (mm < 10 ? '0' : '') + mm;
  }

  /* =======================================================================
     THE CAFFEINE CLOCK
     remaining(t) = dose * 0.5 ^ (t / halfLife)
     ======================================================================= */
  var doseEl = document.getElementById('dose');
  if (doseEl) {
    var halfEl  = document.getElementById('half');
    var lastEl  = document.getElementById('lastcup');
    var bedEl   = document.getElementById('bedtime');
    var doseOut = document.getElementById('doseOut');
    var halfOut = document.getElementById('halfOut');
    var lastOut = document.getElementById('lastOut');
    var bedOut  = document.getElementById('bedOut');
    var remain  = document.getElementById('remain');
    var verdict = document.getElementById('verdict');
    var chart   = document.getElementById('chart');

    var W = 640, H = 300, PADL = 46, PADR = 16, PADT = 18, PADB = 34;
    var EFSA_REF = 100; // mg — EFSA notes single doses of 100 mg may lengthen sleep latency

    function css(name, fallback) {
      var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
      return v || fallback;
    }

    function svgEl(tag, attrs, text) {
      var e = document.createElementNS('http://www.w3.org/2000/svg', tag);
      for (var k in attrs) if (attrs.hasOwnProperty(k)) e.setAttribute(k, attrs[k]);
      if (text != null) e.textContent = text;
      return e;
    }

    function render() {
      var dose = +doseEl.value;
      var half = +halfEl.value;
      var last = parseTime(lastEl.value);
      var bed  = parseTime(bedEl.value);
      if (last == null || bed == null) return;

      var gapMin = bed - last;
      if (gapMin <= 0) gapMin += 1440;         // bedtime is the next day
      var gapH = gapMin / 60;

      var atBed = dose * Math.pow(0.5, gapH / half);

      doseOut.textContent = dose + ' mg';
      halfOut.textContent = half.toFixed(1) + ' h';
      lastOut.textContent = fmt(last);
      bedOut.textContent  = fmt(bed);
      remain.textContent  = atBed >= 10 ? Math.round(atBed) : atBed.toFixed(1);

      /* ---- verdict copy ---- */
      var esp = atBed / 70; // ~70 mg per espresso shot
      var msg;
      if (atBed >= 150) {
        msg = 'That is more than a full strong coffee still in your bloodstream as you lie down. In the trial that measured this, a dose in this range six hours before bed cost over an hour of objectively measured sleep.';
      } else if (atBed >= 100) {
        msg = 'Above the dose at which EFSA notes sleep latency can lengthen and total sleep can shorten in some adults — and you are taking it to bed with you.';
      } else if (atBed >= 50) {
        msg = 'Roughly ' + esp.toFixed(1) + ' espresso shots’ worth, sitting on your adenosine receptors as you try to fall asleep. You will not feel this. That is the problem with it.';
      } else if (atBed >= 20) {
        msg = 'A modest residue — about ' + esp.toFixed(1) + ' of an espresso. Below where the sleep trials found large effects, though sensitivity varies a great deal between people.';
      } else {
        msg = 'Effectively cleared. This is what a hard afternoon cutoff buys you, and it is the single highest-value change on this site.';
      }
      msg += ' Gap from last cup to bed: ' + gapH.toFixed(1) + ' h.';
      verdict.textContent = msg;

      /* ---- chart ---- */
      var spanH = Math.max(gapH + 2, 8);
      var yMax  = Math.max(dose, EFSA_REF * 1.25);

      var x = function (h) { return PADL + (h / spanH) * (W - PADL - PADR); };
      var y = function (mg) { return PADT + (1 - mg / yMax) * (H - PADT - PADB); };

      var ink   = css('--ink', '#16130F');
      var faint = css('--ink-faint', '#8B8274');
      var rule  = css('--rule', '#CDC4B2');
      var stamp = css('--stamp', '#A93520');
      var paper = css('--paper', '#F2EEE6');

      while (chart.firstChild) chart.removeChild(chart.firstChild);
      chart.appendChild(svgEl('title', {}, 'Caffeine remaining over time, from your last cup to bedtime'));

      var g = svgEl('g', {});

      // horizontal gridlines
      for (var i = 0; i <= 4; i++) {
        var mgv = (yMax / 4) * i;
        g.appendChild(svgEl('line', {
          x1: PADL, x2: W - PADR, y1: y(mgv), y2: y(mgv),
          stroke: rule, 'stroke-width': 1, opacity: i === 0 ? 1 : 0.45
        }));
        g.appendChild(svgEl('text', {
          x: PADL - 8, y: y(mgv) + 3.5, 'text-anchor': 'end',
          fill: faint, 'font-family': 'JetBrains Mono, monospace', 'font-size': 9
        }, Math.round(mgv)));
      }

      // hourly ticks
      for (var hh = 0; hh <= Math.floor(spanH); hh += (spanH > 12 ? 3 : 2)) {
        g.appendChild(svgEl('line', { x1: x(hh), x2: x(hh), y1: H - PADB, y2: H - PADB + 4, stroke: faint, 'stroke-width': 1 }));
        g.appendChild(svgEl('text', {
          x: x(hh), y: H - PADB + 16, 'text-anchor': 'middle',
          fill: faint, 'font-family': 'JetBrains Mono, monospace', 'font-size': 9
        }, fmt(last + hh * 60)));
      }

      // decay curve + area
      var steps = 180, dPath = '', aPath = 'M ' + x(0) + ' ' + y(0);
      for (var s = 0; s <= steps; s++) {
        var t = (s / steps) * spanH;
        var mg = dose * Math.pow(0.5, t / half);
        dPath += (s === 0 ? 'M ' : ' L ') + x(t).toFixed(2) + ' ' + y(mg).toFixed(2);
        aPath += ' L ' + x(t).toFixed(2) + ' ' + y(mg).toFixed(2);
      }
      aPath += ' L ' + x(spanH) + ' ' + y(0) + ' Z';

      g.appendChild(svgEl('path', { d: aPath, fill: stamp, opacity: 0.10 }));
      g.appendChild(svgEl('path', { d: dPath, fill: 'none', stroke: stamp, 'stroke-width': 2.2, 'stroke-linecap': 'round' }));

      // EFSA reference line
      if (EFSA_REF < yMax) {
        g.appendChild(svgEl('line', {
          x1: PADL, x2: W - PADR, y1: y(EFSA_REF), y2: y(EFSA_REF),
          stroke: ink, 'stroke-width': 1.2, 'stroke-dasharray': '5 4', opacity: 0.65
        }));
        g.appendChild(svgEl('text', {
          x: W - PADR - 2, y: y(EFSA_REF) - 6, 'text-anchor': 'end',
          fill: ink, opacity: 0.7, 'font-family': 'JetBrains Mono, monospace', 'font-size': 9, 'letter-spacing': '0.08em'
        }, '100 MG · EFSA SLEEP-LATENCY REFERENCE'));
      }

      // bedtime marker
      var bx = x(gapH);
      g.appendChild(svgEl('line', { x1: bx, x2: bx, y1: PADT, y2: H - PADB, stroke: ink, 'stroke-width': 1.5 }));
      g.appendChild(svgEl('circle', { cx: bx, cy: y(atBed), r: 5, fill: paper, stroke: stamp, 'stroke-width': 2.5 }));

      var labelRight = bx < W * 0.62;
      g.appendChild(svgEl('text', {
        x: labelRight ? bx + 9 : bx - 9, y: PADT + 11,
        'text-anchor': labelRight ? 'start' : 'end',
        fill: ink, 'font-family': 'JetBrains Mono, monospace', 'font-size': 10, 'font-weight': 700, 'letter-spacing': '0.08em'
      }, 'BEDTIME'));
      g.appendChild(svgEl('text', {
        x: labelRight ? bx + 9 : bx - 9, y: PADT + 24,
        'text-anchor': labelRight ? 'start' : 'end',
        fill: stamp, 'font-family': 'JetBrains Mono, monospace', 'font-size': 11, 'font-weight': 700
      }, (atBed >= 10 ? Math.round(atBed) : atBed.toFixed(1)) + ' mg on board'));

      chart.appendChild(g);
    }

    ['input', 'change'].forEach(function (ev) {
      [doseEl, halfEl, lastEl, bedEl].forEach(function (el) { el.addEventListener(ev, render); });
    });
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', render);
    if (tbtn) tbtn.addEventListener('click', function () { setTimeout(render, 20); });
    render();
  }

  /* =======================================================================
     EVIDENCE EXPLORER — filter chips
     ======================================================================= */
  var chips = document.querySelectorAll('[data-filter]');
  if (chips.length) {
    var rows = Array.prototype.slice.call(document.querySelectorAll('[data-tier]'));
    var countEl = document.getElementById('evcount');

    function applyFilter(key) {
      var shown = 0;
      rows.forEach(function (r) {
        var ok = key === 'all' ||
                 r.getAttribute('data-tier') === key ||
                 r.getAttribute('data-dir') === key;
        r.hidden = !ok;
        if (ok) shown++;
      });
      if (countEl) countEl.textContent = shown;
    }

    chips.forEach(function (c) {
      c.addEventListener('click', function () {
        chips.forEach(function (o) { o.setAttribute('aria-pressed', 'false'); });
        c.setAttribute('aria-pressed', 'true');
        applyFilter(c.getAttribute('data-filter'));
      });
    });
    applyFilter('all');
  }

  /* =======================================================================
     TAPER PLANNER
     ======================================================================= */
  var startEl = document.getElementById('startdose');
  if (startEl) {
    var rateEl  = document.getElementById('rate');
    var startOut = document.getElementById('startdoseOut');
    var rateOut  = document.getElementById('rateOut');
    var tbody    = document.getElementById('taperbody');
    var summary  = document.getElementById('tapersummary');

    function plan() {
      var d0 = +startEl.value;
      var rate = +rateEl.value / 100;
      startOut.textContent = d0 + ' mg/day';
      rateOut.textContent = Math.round(rate * 100) + '% per week';

      while (tbody.firstChild) tbody.removeChild(tbody.firstChild);

      var MAXW = 26;
      var d = d0, week = 0, rowsOut = [];
      while (d > 15 && week < MAXW) {
        rowsOut.push({ week: week + 1, dose: d });
        d = d * (1 - rate);
        week++;
      }
      // Only claim the plan lands on zero if the taper actually got there.
      var capped = d > 15;
      if (!capped) rowsOut.push({ week: week + 1, dose: 0, last: true });
      else rowsOut[rowsOut.length - 1].capped = true;

      rowsOut.forEach(function (r) {
        var tr = document.createElement('tr');
        var cups = r.dose / 95;   // ~95 mg per 240 ml filter cup
        var decafShare = d0 > 0 ? Math.round((1 - r.dose / d0) * 100) : 0;

        function td(html, cls) {
          var el = document.createElement('td');
          if (cls) el.className = cls;
          el.innerHTML = html;
          return el;
        }
        tr.appendChild(td('<strong>Week ' + r.week + '</strong>'));
        tr.appendChild(td(Math.round(r.dose) + ' mg', 'n'));
        tr.appendChild(td(r.dose === 0 ? 'all decaf' : cups.toFixed(1) + ' cups', 'n'));
        tr.appendChild(td(decafShare + '%', 'n'));
        tr.appendChild(td(
          r.capped     ? '<strong>Still ' + Math.round(r.dose) + ' mg here.</strong> Keep stepping down at this rate past week ' + MAXW + ' until you are under ~15 mg, then stop.' :
          r.week === 1 ? 'Set the afternoon cutoff first. Change nothing else.' :
          r.week === 2 ? 'Expect the roughest 3–7 days here. Headache peaks 20–51 h after a step down.' :
          r.last       ? 'Ritual intact, dose zero. Now wait — judge how you feel from here, not before.' :
          'Hold sleep and wake times constant, or you cannot read the result.'
        ));
        tbody.appendChild(tr);
      });

      summary.innerHTML = capped
        ? '<strong>Longer than ' + MAXW + ' weeks.</strong> At ' + Math.round(rate * 100) +
          '% a week, ' + d0 + '&nbsp;mg/day does not reach zero inside the planning window — steepen the weekly step, or accept a slower finish. ' +
          'Either is fine; the only bad taper is the one you abandon.'
        : '<strong>' + rowsOut.length + ' weeks</strong> from ' + d0 +
          '&nbsp;mg/day to zero, blending decaf in so the cup in your hand never changes size, temperature or taste. ' +
          'Withdrawal affects roughly 70% of people who stop abruptly; stepped tapers largely avoid it.';
    }

    [startEl, rateEl].forEach(function (el) {
      el.addEventListener('input', plan);
      el.addEventListener('change', plan);
    });
    plan();
  }
})();
