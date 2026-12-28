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

// What a UART receiver reads when its clock runs a bit fast or slow.
// It times every read from the start bit, so the error adds up along the byte.
(function () {
  var box = document.querySelector('.drift'), slider = box.querySelector('input'), svg = box.querySelector('svg');
  var bits = [0, 1, 0, 1, 0, 0, 1, 0], ones = bits.reduce(function (a, b) { return a + b; });
  var frame = [0].concat(bits, ones % 2, 1), names = ['start', '0', '1', '2', '3', '4', '5', '6', '7', 'parity', 'stop'];
  var W = 47, LEFT = 20;
  function level(t) { return t < 0 || t >= frame.length ? 1 : frame[Math.floor(t)]; }
  function show() {
    var off = +slider.value, y = function (v) { return v ? 26 : 74; }, s = '', d = 'M0 26H' + LEFT, got = [];
    frame.forEach(function (v, i) {
      var x = LEFT + i * W;
      s += '<line class="cut" x1="' + x + '" x2="' + x + '" y1="14" y2="88"/><text text-anchor="middle" x="' + (x + W / 2) + '" y="112">' + names[i] + '</text>';
      d += 'V' + y(v) + 'H' + (x + W);
    });
    s += '<path class="wire" d="' + d + 'V26H560"/>';
    for (var i = 0; i < frame.length; i++) {
      var t = (i + 0.5) * (1 + off / 100), v = level(t), x = LEFT + t * W;
      got.push(v);
      s += '<g' + (Math.floor(t) !== i ? ' class="bad"' : '') + '><line class="read" x1="' + x + '" x2="' + x + '" y1="14" y2="88"/><circle cx="' + x + '" cy="' + y(v) + '" r="6"/></g>';
    }
    svg.innerHTML = s;
    var right = got.slice(1, 9).every(function (v, i) { return v === bits[i]; });
    var parityOk = got.slice(1, 9).reduce(function (a, b) { return a + b; }) % 2 === got[9], stopOk = got[10] === 1;
    box.querySelector('output').textContent = off === 0 ? 'none' : Math.abs(off) + '% too ' + (off > 0 ? 'slow' : 'fast');
    box.querySelector('.drift-say').textContent = right && parityOk && stopOk ? 'Byte read correctly' :
      parityOk && stopOk ? 'Wrong byte, and nothing noticed' :
      (right ? 'Good byte rejected' : 'Wrong byte, caught') + (parityOk ? ': the stop bit is missing' : ' by the parity check');
  }
  slider.addEventListener('input', show);
  show();
})();
