window.DemoImages = (function() {
  'use strict';

  function createCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function generateSunset(width, height) {
    var c = createCanvas(width, height);
    var ctx = c.getContext('2d');

    var skyGrad = ctx.createLinearGradient(0, 0, 0, height);
    skyGrad.addColorStop(0, '#0d1b2a');
    skyGrad.addColorStop(0.3, '#1b2838');
    skyGrad.addColorStop(0.45, '#415a77');
    skyGrad.addColorStop(0.55, '#e07b39');
    skyGrad.addColorStop(0.65, '#d4622b');
    skyGrad.addColorStop(0.72, '#c2185b');
    skyGrad.addColorStop(0.8, '#4a148c');
    skyGrad.addColorStop(1, '#1a0533');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    var sunY = height * 0.58;
    var sunR = height * 0.12;
    var sunGrad = ctx.createRadialGradient(width/2, sunY, 0, width/2, sunY, sunR * 2.5);
    sunGrad.addColorStop(0, 'rgba(255,220,100,0.9)');
    sunGrad.addColorStop(0.3, 'rgba(255,160,50,0.6)');
    sunGrad.addColorStop(0.7, 'rgba(200,80,40,0.2)');
    sunGrad.addColorStop(1, 'rgba(200,80,40,0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, width, height);

    ctx.beginPath();
    ctx.arc(width/2, sunY, sunR, 0, Math.PI * 2);
    var diskGrad = ctx.createRadialGradient(width/2, sunY, 0, width/2, sunY, sunR);
    diskGrad.addColorStop(0, '#fffbe0');
    diskGrad.addColorStop(0.8, '#ffb347');
    diskGrad.addColorStop(1, '#ff7043');
    ctx.fillStyle = diskGrad;
    ctx.fill();

    for (var i = 0; i < 6; i++) {
      var lineY = sunY - sunR + (i * sunR * 2 / 5);
      if (lineY > sunY) {
        ctx.globalAlpha = 0.15 + i * 0.08;
        ctx.fillStyle = '#0d1b2a';
        ctx.fillRect(0, lineY, width, 2 + i);
        ctx.globalAlpha = 1;
      }
    }

    var waterY = height * 0.72;
    for (var y = waterY; y < height; y++) {
      var alpha = (y - waterY) / (height - waterY);
      ctx.fillStyle = 'rgba(10,15,30,' + (0.3 + alpha * 0.5) + ')';
      ctx.fillRect(0, y, width, 1);
    }

    var reflGrad = ctx.createLinearGradient(width/2, waterY, width/2, height);
    reflGrad.addColorStop(0, 'rgba(255,180,80,0.3)');
    reflGrad.addColorStop(0.5, 'rgba(255,100,50,0.1)');
    reflGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = reflGrad;
    ctx.fillRect(width * 0.3, waterY, width * 0.4, height - waterY);

    return c;
  }

  function generateGeometric(width, height) {
    var c = createCanvas(width, height);
    var ctx = c.getContext('2d');

    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, width, height);

    var colors = ['#e94560', '#0f3460', '#16213e', '#533483', '#e94560', '#00b4d8', '#90e0ef'];
    var cx = width / 2, cy = height / 2;
    var maxR = Math.min(width, height) * 0.45;

    for (var ring = 7; ring >= 1; ring--) {
      var r = maxR * (ring / 7);
      var sides = ring + 3;
      ctx.beginPath();
      for (var s = 0; s <= sides; s++) {
        var angle = (s / sides) * Math.PI * 2 - Math.PI / 2;
        var px = cx + r * Math.cos(angle);
        var py = cy + r * Math.sin(angle);
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = colors[ring % colors.length];
      ctx.globalAlpha = 0.7;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(255,255,255,0.15)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    for (var d = 0; d < 12; d++) {
      var angle = (d / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + maxR * 1.2 * Math.cos(angle), cy + maxR * 1.2 * Math.sin(angle));
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    var seed = 42;
    function seededRandom() {
      seed = (seed * 16807 + 0) % 2147483647;
      return (seed - 1) / 2147483646;
    }

    for (var i = 0; i < 50; i++) {
      var sx = seededRandom() * width;
      var sy = seededRandom() * height;
      var sr = seededRandom() * 3 + 1;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,' + (seededRandom() * 0.3 + 0.1) + ')';
      ctx.fill();
    }

    return c;
  }

  function generateNoise(width, height) {
    var c = createCanvas(width, height);
    var ctx = c.getContext('2d');
    var imgData = ctx.createImageData(width, height);
    var data = imgData.data;

    var perm = new Array(512);
    var seed = 7;
    function seededRandom() {
      seed = (seed * 16807 + 0) % 2147483647;
      return (seed - 1) / 2147483646;
    }
    var p = [];
    for (var i = 0; i < 256; i++) p[i] = i;
    for (var i = 255; i > 0; i--) {
      var j = Math.floor(seededRandom() * (i + 1));
      var t = p[i]; p[i] = p[j]; p[j] = t;
    }
    for (var i = 0; i < 512; i++) perm[i] = p[i & 255];

    function fade(t) { return t * t * t * (t * (t * 6 - 15) + 10); }
    function lerp(a, b, t) { return a + t * (b - a); }
    function grad(hash, x, y) {
      var h = hash & 3;
      var u = h < 2 ? x : y;
      var v = h < 2 ? y : x;
      return ((h & 1) ? -u : u) + ((h & 2) ? -v : v);
    }

    function perlin(x, y) {
      var xi = Math.floor(x) & 255, yi = Math.floor(y) & 255;
      var xf = x - Math.floor(x), yf = y - Math.floor(y);
      var u = fade(xf), v = fade(yf);
      var aa = perm[perm[xi] + yi], ab = perm[perm[xi] + yi + 1];
      var ba = perm[perm[xi + 1] + yi], bb = perm[perm[xi + 1] + yi + 1];
      return lerp(lerp(grad(aa, xf, yf), grad(ba, xf - 1, yf), u),
                   lerp(grad(ab, xf, yf - 1), grad(bb, xf - 1, yf - 1), u), v);
    }

    for (var y = 0; y < height; y++) {
      for (var x = 0; x < width; x++) {
        var nx = x / width * 6, ny = y / height * 6;
        var v1 = perlin(nx, ny) * 1.0;
        var v2 = perlin(nx * 2, ny * 2) * 0.5;
        var v3 = perlin(nx * 4, ny * 4) * 0.25;
        var val = (v1 + v2 + v3 + 1) / 2;
        val = Math.max(0, Math.min(1, val));

        var r, g, b;
        if (val < 0.3) {
          r = 20 + val * 200; g = 60 + val * 300; b = 80 + val * 400;
        } else if (val < 0.55) {
          var t = (val - 0.3) / 0.25;
          r = 80 + t * 120; g = 150 + t * 60; b = 200 - t * 100;
        } else if (val < 0.75) {
          var t = (val - 0.55) / 0.2;
          r = 200 + t * 55; g = 210 - t * 60; b = 100 - t * 50;
        } else {
          var t = (val - 0.75) / 0.25;
          r = 255; g = 150 - t * 80; b = 50 + t * 60;
        }

        var off = (y * width + x) * 4;
        data[off] = Math.max(0, Math.min(255, r));
        data[off+1] = Math.max(0, Math.min(255, g));
        data[off+2] = Math.max(0, Math.min(255, b));
        data[off+3] = 255;
      }
    }

    ctx.putImageData(imgData, 0, 0);
    return c;
  }

  return {
    sunset: function(w, h) { return generateSunset(w || 640, h || 420); },
    geometric: function(w, h) { return generateGeometric(w || 640, h || 420); },
    noise: function(w, h) { return generateNoise(w || 640, h || 420); }
  };
})();
