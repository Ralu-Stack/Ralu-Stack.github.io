// Blue background: each square is one byte of a real capture from my logic
// analyzer (a counter that starts at 5), shaded by its value.
(function () {
  var STEP = 18, REACH = 110;
  [].forEach.call(document.querySelectorAll('.field'), function (canvas) {
    // Fixed here too, so the canvas can never resize itself in a loop.
    canvas.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%';
    var box = canvas.parentNode;
    box.style.position = 'relative';
    var c = canvas.getContext('2d'), w, h, cols, rows;
    function draw(mx, my) {
      c.clearRect(0, 0, w, h);
      for (var r = 0, i = 0; r < rows; r++) for (var k = 0; k < cols; k++, i++) {
        var x = k * STEP, y = r * STEP;
        var fade = 0.3 + 0.7 * Math.max(0, 1 - y / (h * 0.62));   // calmer behind the text
        c.fillStyle = 'rgba(2, 8, 80,' + (0.27 * fade * (1 - ((i + 5) % 256) / 255)).toFixed(3) + ')';
        c.fillRect(x, y, STEP - 1, STEP - 1);
        if (mx !== undefined) {
          var near = 1 - Math.hypot(x + STEP / 2 - mx, y + STEP / 2 - my) / REACH;
          if (near > 0) { c.fillStyle = 'rgba(150, 175, 255,' + (near * 0.34).toFixed(3) + ')'; c.fillRect(x, y, STEP - 1, STEP - 1); }
        }
      }
    }
    function size() {
      var d = Math.min(window.devicePixelRatio || 1, 2);
      if (w === box.clientWidth && h === box.clientHeight) return;
      w = box.clientWidth; h = box.clientHeight;
      canvas.width = w * d; canvas.height = h * d;
      c.setTransform(d, 0, 0, d, 0, 0);
      cols = Math.ceil(w / STEP); rows = Math.ceil(h / STEP);
      draw();
    }
    new ResizeObserver(size).observe(box);
    if (window.matchMedia('(hover: hover)').matches) {
      box.addEventListener('pointermove', function (e) { var r = canvas.getBoundingClientRect(); draw(e.clientX - r.left, e.clientY - r.top); });
      box.addEventListener('pointerleave', function () { draw(); });
    }
  });
})();

// Spottr's busyness score: people / 150, out of 10, rounded up, never below 1 or above 10.
(function () {
  var gym = document.querySelector('.gym'), CAPACITY = 150, USUAL = 30, STAY = 0.75;
  var slider = gym.querySelector('input'), bar = gym.querySelector('.gym-bar'), graph = gym.querySelector('svg');
  var past = [2, 3, 3, 4], times = ['9:45', '10:45', '11:45', '12:45', '1:45'];
  function score(people) { return Math.max(1, Math.min(10, Math.ceil(people * 10 / CAPACITY))); }
  function show() {
    var people = +slider.value, now = score(people), y = function (s) { return 160 - s * 14; };
    gym.querySelector('b').textContent = now;
    gym.querySelector('output').textContent = people + ' of ' + CAPACITY;
    bar.innerHTML = '';
    for (var i = 1; i <= 10; i++) bar.innerHTML += '<i' + (i <= now ? ' class="on"' : '') + '></i>';
    var s = '', line = [];
    [0, 5, 10].forEach(function (v) { s += '<line class="grid" x1="26" x2="540" y1="' + y(v) + '" y2="' + y(v) + '"/><text x="0" y="' + (y(v) + 5) + '">' + v + '</text>'; });
    past.concat(now).forEach(function (v, i) { s += '<rect class="bar" x="' + (36 + i * 56) + '" y="' + y(v) + '" width="36" height="' + v * 14 + '"/>'; });
    for (i = 0; i < 5; i++) {
      var v = i ? score(Math.max(people * Math.pow(STAY, i), USUAL)) : now, x = 54 + (4 + i) * 56;
      line.push(x + ',' + y(v));
      if (i) s += '<circle cx="' + x + '" cy="' + y(v) + '" r="5"/>';
    }
    s += '<polyline class="guess" points="' + line.join(' ') + '"/>';
    times.forEach(function (t, i) { s += '<text text-anchor="middle" x="' + (54 + i * 112) + '" y="184">' + (i === 2 ? 'Now' : t) + '</text>'; });
    graph.innerHTML = s;
  }
  slider.addEventListener('input', show);
  show();
})();

// 5 factorial, the way the CPU's hex displays show it.
(function () {
  var box = document.querySelector('.cpu'), steps = [1, 2, 6, 24, 120], at = 4;
  // segments a to g of a seven-segment digit
  var shape = ['M10 0H50L42 9H18Z', 'M53 3V50L44 45V13Z', 'M53 56V103L44 93V61Z', 'M10 106H50L42 97H18Z', 'M7 56V103L16 93V61Z', 'M7 3V50L16 45V13Z', 'M12 53L19 48H41L48 53L41 58H19Z'];
  var lit = { 0: 'abcdef', 1: 'bc', 2: 'abged', 6: 'afgedc', 7: 'abc', 8: 'abcdefg' };
  function show() {
    var hex = steps[at].toString(16).padStart(2, '0');
    box.querySelector('.digits').innerHTML = [0, 1].map(function (d) {
      return '<g transform="translate(' + (8 + d * 74) + ' 9)">' + shape.map(function (p, i) {
        return '<path' + (lit[hex[d]].indexOf('abcdefg'[i]) >= 0 ? ' class="on"' : '') + ' d="' + p + '"/>';
      }).join('') + '</g>';
    }).join('');
    box.querySelector('.cpu-sum').textContent = at ? steps[at - 1] + ' \u00d7 ' + (at + 1) + ' = ' + steps[at] : 'Start at 1';
    box.querySelector('.steps').innerHTML = steps.map(function (s, i) { return '<li' + (i === at ? ' class="on"' : '') + '>' + s + '</li>'; }).join('');
    box.querySelector('button').textContent = at === 4 ? 'Run 5! again' : 'Next step';
  }
  box.querySelector('button').addEventListener('click', function () { at = (at + 1) % 5; show(); });
  show();
})();

// My UART tests, one square per byte. run() gives the same wire and the same
// received byte as the SystemVerilog does in simulation, with and without each bug.
(function () {
  var box = document.querySelector('.bytes'), grid = box.querySelector('.bytes-grid'), svg = box.querySelector('svg');
  var picks = [].slice.call(box.querySelectorAll('.bytes-pick button'));
  var why = [
    'The design as it is now.',
    'A bug I ran into and fixed.',
    'Broken on purpose, to check my test.'
  ];
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var bug = 0, at = 66, timer = 0, cells = [];

  function run(v, bug) {
    var wire = [0], got = v;
    for (var b = 0; b < 8; b++) wire.push((v >> b) & 1);
    wire.push(bug === 1 ? wire[8] : 1);
    if (bug === 2) for (got = 0, b = 0; b < 8; b++) got |= ((v >> b) & 1) << (7 - b);
    return { wire: wire, got: got, ok: got === v && wire[9] === 1, before: bug === 1 && v ? (v - 1) >> 7 : 1 };
  }
  window.uartRun = run;
  function hex(v) { return (v < 16 ? '0' : '') + v.toString(16).toUpperCase(); }

  for (var i = 0; i < 256; i++) cells.push(grid.appendChild(document.createElement('i')));

  function point(v) {
    cells[at].classList.remove('at');
    at = Math.max(0, Math.min(255, v));
    cells[at].classList.add('at');
    var r = run(at, bug), y = function (b) { return b ? 16 : 60; }, W = 52, L = 20, d = 'M0 ' + y(r.before) + 'H' + L, s = '';
    r.wire.forEach(function (b, i) {
      var x = L + i * W, bad = i === 9 && !b;
      s += '<line class="cut" x1="' + x + '" x2="' + x + '" y1="4" y2="72"/><text text-anchor="middle" x="' + (x + W / 2) + '" y="98"' + (bad ? ' class="bad"' : '') + '>' + (i === 0 ? 'start' : i === 9 ? 'stop' : b) + '</text>';
      d += 'V' + y(b) + 'H' + (x + W);
    });
    svg.innerHTML = s + '<path d="' + d + 'H560"/>';
    var say = 'Sent ' + hex(at) + ', ' + (r.wire[9] ? 'got ' + hex(r.got) : 'bad stop bit');
    box.querySelector('.bytes-say').textContent = say;
    grid.setAttribute('aria-valuenow', at);
    grid.setAttribute('aria-valuetext', say + (r.ok ? ', passed' : ', failed'));
  }

  function count(n) { box.querySelector('b').textContent = n; }
  function test(which) {
    cancelAnimationFrame(timer);
    bug = which;
    picks.forEach(function (p, i) { p.setAttribute('aria-pressed', i === bug); });
    box.querySelector('.bytes-why').textContent = why[bug];
    var done = 0, passed = 0, from = 0;
    cells.forEach(function (c) { c.className = ''; });
    point(at);
    function step(now) {
      from = from || now;
      var upto = calm ? 256 : Math.min(256, Math.ceil((now - from) / 1100 * 256));
      for (; done < upto; done++) {
        var ok = run(done, bug).ok;
        passed += ok;
        cells[done].classList.add(ok ? 'ok' : 'no');
      }
      count(passed);
      if (done < 256) timer = requestAnimationFrame(step);
    }
    timer = requestAnimationFrame(step);
  }

  picks.forEach(function (p, i) { p.addEventListener('click', function () { test(i); }); });
  function hit(e) {
    var r = grid.getBoundingClientRect();
    var c = Math.max(0, Math.min(15, Math.floor((e.clientX - r.left) / r.width * 16)));
    var w = Math.max(0, Math.min(15, Math.floor((e.clientY - r.top) / r.height * 16)));
    point(w * 16 + c);
  }
  grid.addEventListener('pointermove', hit);
  grid.addEventListener('pointerdown', hit);
  grid.addEventListener('keydown', function (e) {
    var go = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -16, ArrowDown: 16 }[e.key];
    if (!go) return;
    e.preventDefault();
    if (at + go >= 0 && at + go < 256) point(at + go);
  });
  test(0);
})();
