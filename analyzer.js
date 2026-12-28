// A browser copy of my UART sender and logic analyzer.
// record() gives the same samples as the SystemVerilog does in simulation.
(function () {
  var DIV = 8;                       // clock ticks per bit
  var names = ['start', 'busy', 'tx', 'tick', 'bit 0', 'bit 1', 'bit 2', 'data'];
  var CHAR = DIV * 10 + 1;           // start bit, 8 data bits, stop bit, 1 idle tick

  function record(text) {
    var out = [];
    for (var c = 0; c < text.length; c++) {
      var v = text.charCodeAt(c);
      for (var b = -1; b <= 8; b++) for (var t = 0; t < DIV; t++) {
        var inData = b >= 0 && b < 8;
        var tx = b < 0 ? 0 : inData ? (v >> b) & 1 : 1;
        out.push((b < 0 && t === 0) | 1 << 1 | tx << 2 | (t === DIV - 1) << 3 | (inData ? b : 0) << 4 | inData << 7);
      }
      out.push(1 << 2);
    }
    return out;
  }

  var scope = document.querySelector('.scope');
  var screen = scope.querySelector('.scope-screen');
  var svg = screen.querySelector('svg');
  var cursor = screen.querySelector('.scope-cursor');
  var letters = scope.querySelector('.scope-out');
  var read = scope.querySelector('.scope-read');
  var input = scope.querySelector('input');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var text = '', samples = [], at = 0, timer = 0;

  function trace(wire) {
    var y = function (s) { return wire * 10 + ((s >> wire) & 1 ? 2 : 8); };
    var d = 'M0 ' + y(samples[0]);
    for (var i = 1; i < samples.length; i++) if (y(samples[i]) !== y(samples[i - 1])) d += 'H' + i + 'V' + y(samples[i]);
    return '<path' + (wire === 2 ? ' class="main"' : '') + ' d="' + d + 'H' + samples.length + '"/>';
  }

  function draw() {
    samples = record(text);
    var n = samples.length, marks = '', paths = '';
    for (var c = 0; c < text.length; c++) marks += '<line class="edge" x1="' + c * CHAR + '" x2="' + c * CHAR + '" y1="0" y2="80"/>';
    for (var w = 0; w < 8; w++) paths += trace(w);
    svg.setAttribute('viewBox', '0 0 ' + n + ' 80');
    svg.innerHTML = '<clipPath id="sweep"><rect x="-2" y="-4" width="' + (n + 4) + '" height="88"/></clipPath>' + marks + '<g clip-path="url(#sweep)">' + paths + '</g>';
    letters.textContent = '';
    for (c = 0; c < text.length; c++) {
      var box = document.createElement('div'), big = document.createElement('b'), bits = document.createElement('span');
      big.textContent = text[c];
      bits.textContent = text.charCodeAt(c).toString(2).padStart(8, '0');
      box.style.left = c * 100 / text.length + '%';
      box.style.width = 100 / text.length + '%';
      box.append(big, bits);
      letters.append(box);
    }
  }

  function point(i) {
    at = Math.max(0, Math.min(samples.length - 1, i));
    var c = Math.floor(at / CHAR), k = at % CHAR, slot = Math.floor(k / DIV);
    var level = (samples[at] >> 2) & 1;
    var what = k === CHAR - 1 ? 'idle' : slot === 0 ? 'start bit' : slot === 9 ? 'stop bit' : 'bit ' + (slot - 1) + ' of "' + text[c] + '"';
    cursor.style.left = (at + 0.5) * 100 / samples.length + '%';
    read.textContent = 'Sample ' + at + ': tx is ' + level + ', ' + what;
    screen.setAttribute('aria-valuenow', at);
    screen.setAttribute('aria-valuemax', samples.length - 1);
    screen.setAttribute('aria-valuetext', read.textContent);
  }

  function capture(value) {
    cancelAnimationFrame(timer); clearTimeout(timer);
    text = value; draw();
    if (calm) { point(12); return; }
    var rect = svg.querySelector('rect'), n = samples.length, began;
    rect.setAttribute('width', 0);
    scope.classList.add('waiting');
    read.textContent = 'Armed. Waiting for start to go from 0 to 1.';
    timer = setTimeout(function () {
      scope.classList.remove('waiting');
      timer = requestAnimationFrame(function step(now) {
        began = began || now;
        var p = Math.min(1, (now - began) / 1300);
        rect.setAttribute('width', p * (n + 4));
        [].forEach.call(letters.children, function (el, c) { el.style.visibility = p * n >= (c + 1) * CHAR - 1 ? 'visible' : 'hidden'; });
        point(Math.round(p * n));
        if (p < 1) timer = requestAnimationFrame(step); else point(Math.min(n - 1, 12));
      });
    }, 500);
  }

  scope.querySelector('.scope-names').innerHTML = names.map(function (n) { return '<li>' + n + '</li>'; }).join('') + '<li class="scope-got">received</li>';
  scope.querySelector('form').addEventListener('submit', function (e) {
    e.preventDefault();
    var clean = input.value.replace(/[^\x21-\x7e]/g, '').slice(0, 5) || 'HELLO';
    input.value = clean;
    capture(clean);
  });
  screen.addEventListener('pointermove', function (e) {
    if (scope.classList.contains('waiting')) return;
    var r = screen.getBoundingClientRect();
    point(Math.floor((e.clientX - r.left) / r.width * samples.length));
  });
  screen.addEventListener('pointerdown', function (e) {
    var r = screen.getBoundingClientRect();
    point(Math.floor((e.clientX - r.left) / r.width * samples.length));
  });
  screen.addEventListener('keydown', function (e) {
    var move = { ArrowLeft: -1, ArrowRight: 1, PageDown: -DIV, PageUp: DIV, Home: -1e6, End: 1e6 }[e.key];
    if (move) { e.preventDefault(); point(at + move); }
  });
  capture('HELLO');
})();
