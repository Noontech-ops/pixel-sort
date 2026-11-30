(function() {
  'use strict';

  var passed = 0, failed = 0, total = 0;

  function assert(condition, name) {
    total++;
    if (condition) {
      passed++;
      console.log('PASS: ' + name);
    } else {
      failed++;
      console.error('FAIL: ' + name);
    }
  }

  function approxEqual(a, b, eps) {
    return Math.abs(a - b) < (eps || 0.01);
  }

  function makeImageData(w, h, pixels) {
    var data = new Uint8ClampedArray(w * h * 4);
    for (var i = 0; i < pixels.length; i++) {
      data[i * 4] = pixels[i][0];
      data[i * 4 + 1] = pixels[i][1];
      data[i * 4 + 2] = pixels[i][2];
      data[i * 4 + 3] = 255;
    }
    return new ImageData(data, w, h);
  }

  // === Brightness tests ===
  assert(approxEqual(PixelSorter.brightness(255, 255, 255), 255, 1), 'brightness: white = 255');
  assert(approxEqual(PixelSorter.brightness(0, 0, 0), 0, 1), 'brightness: black = 0');
  assert(approxEqual(PixelSorter.brightness(255, 0, 0), 76.245, 1), 'brightness: red ~76');
  assert(approxEqual(PixelSorter.brightness(0, 255, 0), 149.685, 1), 'brightness: green ~150');
  assert(approxEqual(PixelSorter.brightness(0, 0, 255), 29.07, 1), 'brightness: blue ~29');
  assert(PixelSorter.brightness(0, 255, 0) > PixelSorter.brightness(255, 0, 0), 'brightness: green > red');
  assert(PixelSorter.brightness(255, 0, 0) > PixelSorter.brightness(0, 0, 255), 'brightness: red > blue');

  // === HSL conversion tests ===
  var red = PixelSorter.rgbToHsl(255, 0, 0);
  assert(approxEqual(red.h, 0, 1), 'hsl: red hue = 0');
  assert(approxEqual(red.s, 1, 0.01), 'hsl: red saturation = 1');

  var green = PixelSorter.rgbToHsl(0, 255, 0);
  assert(approxEqual(green.h, 120, 1), 'hsl: green hue = 120');

  var blue = PixelSorter.rgbToHsl(0, 0, 255);
  assert(approxEqual(blue.h, 240, 1), 'hsl: blue hue = 240');

  var gray = PixelSorter.rgbToHsl(128, 128, 128);
  assert(approxEqual(gray.s, 0, 0.01), 'hsl: gray saturation = 0');

  var yellow = PixelSorter.rgbToHsl(255, 255, 0);
  assert(approxEqual(yellow.h, 60, 1), 'hsl: yellow hue = 60');

  // === getMetric tests ===
  assert(approxEqual(PixelSorter.getMetric(255, 0, 0, 'brightness'), 76.245, 1), 'getMetric brightness for red');
  assert(approxEqual(PixelSorter.getMetric(255, 0, 0, 'hue'), 0, 1), 'getMetric hue for red');
  assert(approxEqual(PixelSorter.getMetric(255, 0, 0, 'saturation'), 255, 1), 'getMetric saturation for pure red');
  assert(approxEqual(PixelSorter.getMetric(128, 128, 128, 'saturation'), 0, 1), 'getMetric saturation for gray');

  // === Span detection tests ===
  var line1 = [
    { r: 10, g: 10, b: 10 },
    { r: 200, g: 200, b: 200 },
    { r: 180, g: 180, b: 180 },
    { r: 220, g: 220, b: 220 },
    { r: 5, g: 5, b: 5 }
  ];
  var spans1 = PixelSorter.findSpans(line1, 100, 255);
  assert(spans1.length === 1, 'findSpans: 1 span found in [dark, bright, bright, bright, dark]');
  assert(spans1[0].start === 1 && spans1[0].end === 4, 'findSpans: span at indices 1-3');

  var line2 = [
    { r: 200, g: 200, b: 200 },
    { r: 10, g: 10, b: 10 },
    { r: 180, g: 180, b: 180 },
    { r: 220, g: 220, b: 220 },
  ];
  var spans2 = PixelSorter.findSpans(line2, 100, 255);
  assert(spans2.length === 1, 'findSpans: single-pixel run not counted as span');
  assert(spans2[0].start === 2 && spans2[0].end === 4, 'findSpans: span at 2-3');

  var lineAllDark = [
    { r: 10, g: 10, b: 10 },
    { r: 20, g: 20, b: 20 },
    { r: 30, g: 30, b: 30 }
  ];
  var spans3 = PixelSorter.findSpans(lineAllDark, 100, 255);
  assert(spans3.length === 0, 'findSpans: no spans in all-dark line');

  // === Sort correctness test ===
  var img3x1 = makeImageData(3, 1, [
    [200, 200, 200],
    [100, 100, 100],
    [150, 150, 150]
  ]);
  var sorted3x1 = PixelSorter.sortSync(img3x1, {
    mode: 'brightness', direction: 'right',
    lowerThreshold: 50, upperThreshold: 255
  });
  var d = sorted3x1.data;
  var b0 = PixelSorter.brightness(d[0], d[1], d[2]);
  var b1 = PixelSorter.brightness(d[4], d[5], d[6]);
  var b2 = PixelSorter.brightness(d[8], d[9], d[10]);
  assert(b0 <= b1 && b1 <= b2, 'sortSync: 3-pixel row sorted ascending by brightness');

  // === Direction tests ===
  var img2x2 = makeImageData(2, 2, [
    [200, 200, 200], [100, 100, 100],
    [150, 150, 150], [250, 250, 250]
  ]);

  var sortedRight = PixelSorter.sortSync(img2x2, {
    mode: 'brightness', direction: 'right', lowerThreshold: 50, upperThreshold: 255
  });
  var dr = sortedRight.data;
  assert(PixelSorter.brightness(dr[0], dr[1], dr[2]) <= PixelSorter.brightness(dr[4], dr[5], dr[6]),
    'direction right: row 0 sorted ascending');

  var sortedLeft = PixelSorter.sortSync(img2x2, {
    mode: 'brightness', direction: 'left', lowerThreshold: 50, upperThreshold: 255
  });
  var dl = sortedLeft.data;
  assert(PixelSorter.brightness(dl[0], dl[1], dl[2]) >= PixelSorter.brightness(dl[4], dl[5], dl[6]),
    'direction left: row 0 sorted descending');

  // === Vertical sort test ===
  var imgVert = makeImageData(1, 3, [
    [220, 220, 220],
    [80, 80, 80],
    [150, 150, 150]
  ]);
  var sortedDown = PixelSorter.sortSync(imgVert, {
    mode: 'brightness', direction: 'down', lowerThreshold: 50, upperThreshold: 255
  });
  var dv = sortedDown.data;
  var vb0 = PixelSorter.brightness(dv[0], dv[1], dv[2]);
  var vb1 = PixelSorter.brightness(dv[4], dv[5], dv[6]);
  var vb2 = PixelSorter.brightness(dv[8], dv[9], dv[10]);
  assert(vb0 <= vb1 && vb1 <= vb2, 'direction down: column sorted ascending');

  var sortedUp = PixelSorter.sortSync(imgVert, {
    mode: 'brightness', direction: 'up', lowerThreshold: 50, upperThreshold: 255
  });
  var du = sortedUp.data;
  var ub0 = PixelSorter.brightness(du[0], du[1], du[2]);
  var ub2 = PixelSorter.brightness(du[8], du[9], du[10]);
  assert(ub0 >= ub2, 'direction up: column sorted descending');

  // === Threshold exclusion test ===
  var imgThresh = makeImageData(4, 1, [
    [30, 30, 30],
    [200, 200, 200],
    [150, 150, 150],
    [25, 25, 25]
  ]);
  var sortedThresh = PixelSorter.sortSync(imgThresh, {
    mode: 'brightness', direction: 'right',
    lowerThreshold: 100, upperThreshold: 255
  });
  var dt = sortedThresh.data;
  assert(dt[0] === 30 && dt[1] === 30, 'threshold: dark pixels untouched (pixel 0)');
  assert(dt[12] === 25 && dt[13] === 25, 'threshold: dark pixels untouched (pixel 3)');
  var tb1 = PixelSorter.brightness(dt[4], dt[5], dt[6]);
  var tb2 = PixelSorter.brightness(dt[8], dt[9], dt[10]);
  assert(tb1 <= tb2, 'threshold: bright span sorted');

  // === Hue sort test ===
  var imgHue = makeImageData(3, 1, [
    [0, 0, 255],
    [255, 0, 0],
    [0, 255, 0]
  ]);
  var sortedHue = PixelSorter.sortSync(imgHue, {
    mode: 'hue', direction: 'right', lowerThreshold: 0, upperThreshold: 255
  });
  var dh = sortedHue.data;
  var h0 = PixelSorter.rgbToHsl(dh[0], dh[1], dh[2]).h;
  var h1 = PixelSorter.rgbToHsl(dh[4], dh[5], dh[6]).h;
  var h2 = PixelSorter.rgbToHsl(dh[8], dh[9], dh[10]).h;
  assert(h0 <= h1 && h1 <= h2, 'hue sort: sorted ascending by hue angle');

  // === Empty image test ===
  var imgEmpty = makeImageData(1, 1, [[128, 128, 128]]);
  var sortedEmpty = PixelSorter.sortSync(imgEmpty, {
    mode: 'brightness', direction: 'right', lowerThreshold: 50, upperThreshold: 255
  });
  assert(sortedEmpty.data[0] === 128, 'single pixel: unchanged');

  // === extractLine / writeLine roundtrip ===
  var imgRT = makeImageData(3, 2, [
    [10, 20, 30], [40, 50, 60], [70, 80, 90],
    [100, 110, 120], [130, 140, 150], [160, 170, 180]
  ]);
  var lineH = PixelSorter.extractLine(imgRT.data, 3, 2, 0, true);
  assert(lineH.length === 3, 'extractLine horizontal: correct length');
  assert(lineH[0].r === 10 && lineH[2].b === 90, 'extractLine horizontal: correct values');

  var lineV = PixelSorter.extractLine(imgRT.data, 3, 2, 1, false);
  assert(lineV.length === 2, 'extractLine vertical: correct length');
  assert(lineV[0].r === 40 && lineV[1].r === 130, 'extractLine vertical: correct values');

  console.log('\n=== Results: ' + passed + '/' + total + ' passed, ' + failed + ' failed ===');
  if (typeof window !== 'undefined') {
    window.__testResults = { passed: passed, failed: failed, total: total };
  }
})();
