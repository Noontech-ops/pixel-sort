window.PixelSorter = (function() {
  'use strict';

  function brightness(r, g, b) {
    return 0.299 * r + 0.587 * g + 0.114 * b;
  }

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b);
    var h, s, l = (max + min) / 2;
    if (max === min) {
      h = s = 0;
    } else {
      var d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
        case g: h = ((b - r) / d + 2) / 6; break;
        case b: h = ((r - g) / d + 4) / 6; break;
      }
    }
    return { h: h * 360, s: s, l: l };
  }

  function getMetric(r, g, b, mode) {
    if (mode === 'brightness') return brightness(r, g, b);
    var hsl = rgbToHsl(r, g, b);
    if (mode === 'hue') return hsl.h;
    return hsl.s * 255;
  }

  function findSpans(line, lowerThreshold, upperThreshold) {
    var spans = [];
    var i = 0;
    var len = line.length;
    while (i < len) {
      var brt = brightness(line[i].r, line[i].g, line[i].b);
      if (brt >= lowerThreshold && brt <= upperThreshold) {
        var start = i;
        while (i < len) {
          var b2 = brightness(line[i].r, line[i].g, line[i].b);
          if (b2 < lowerThreshold || b2 > upperThreshold) break;
          i++;
        }
        if (i - start > 1) {
          spans.push({ start: start, end: i });
        }
      } else {
        i++;
      }
    }
    return spans;
  }

  function sortSpan(line, start, end, mode, reverse) {
    var segment = line.slice(start, end);
    segment.sort(function(a, b) {
      var ma = getMetric(a.r, a.g, a.b, mode);
      var mb = getMetric(b.r, b.g, b.b, mode);
      return reverse ? mb - ma : ma - mb;
    });
    for (var i = 0; i < segment.length; i++) {
      line[start + i] = segment[i];
    }
  }

  function extractLine(data, width, height, index, horizontal) {
    var line = [];
    if (horizontal) {
      var row = index;
      for (var x = 0; x < width; x++) {
        var off = (row * width + x) * 4;
        line.push({ r: data[off], g: data[off+1], b: data[off+2], a: data[off+3] });
      }
    } else {
      var col = index;
      for (var y = 0; y < height; y++) {
        var off = (y * width + col) * 4;
        line.push({ r: data[off], g: data[off+1], b: data[off+2], a: data[off+3] });
      }
    }
    return line;
  }

  function writeLine(data, width, height, index, horizontal, line) {
    if (horizontal) {
      var row = index;
      for (var x = 0; x < line.length; x++) {
        var off = (row * width + x) * 4;
        data[off] = line[x].r;
        data[off+1] = line[x].g;
        data[off+2] = line[x].b;
        data[off+3] = line[x].a;
      }
    } else {
      var col = index;
      for (var y = 0; y < line.length; y++) {
        var off = (y * width + col) * 4;
        data[off] = line[y].r;
        data[off+1] = line[y].g;
        data[off+2] = line[y].b;
        data[off+3] = line[y].a;
      }
    }
  }

  function sortSync(imageData, options) {
    var mode = options.mode || 'brightness';
    var direction = options.direction || 'right';
    var lowerThreshold = options.lowerThreshold != null ? options.lowerThreshold : 50;
    var upperThreshold = options.upperThreshold != null ? options.upperThreshold : 200;

    var width = imageData.width;
    var height = imageData.height;
    var result = new ImageData(new Uint8ClampedArray(imageData.data), width, height);
    var data = result.data;

    var horizontal = (direction === 'right' || direction === 'left');
    var reverse = (direction === 'left' || direction === 'up');
    var lineCount = horizontal ? height : width;

    for (var i = 0; i < lineCount; i++) {
      var line = extractLine(data, width, height, i, horizontal);
      var spans = findSpans(line, lowerThreshold, upperThreshold);
      for (var s = 0; s < spans.length; s++) {
        sortSpan(line, spans[s].start, spans[s].end, mode, reverse);
      }
      writeLine(data, width, height, i, horizontal, line);
    }

    return result;
  }

  function sortAsync(imageData, options, onProgress) {
    return new Promise(function(resolve) {
      var mode = options.mode || 'brightness';
      var direction = options.direction || 'right';
      var lowerThreshold = options.lowerThreshold != null ? options.lowerThreshold : 50;
      var upperThreshold = options.upperThreshold != null ? options.upperThreshold : 200;

      var width = imageData.width;
      var height = imageData.height;
      var result = new ImageData(new Uint8ClampedArray(imageData.data), width, height);
      var data = result.data;

      var horizontal = (direction === 'right' || direction === 'left');
      var reverse = (direction === 'left' || direction === 'up');
      var lineCount = horizontal ? height : width;
      var processed = 0;
      var chunkSize = Math.max(1, Math.ceil(lineCount / 60));

      function processChunk() {
        var end = Math.min(processed + chunkSize, lineCount);
        for (var i = processed; i < end; i++) {
          var line = extractLine(data, width, height, i, horizontal);
          var spans = findSpans(line, lowerThreshold, upperThreshold);
          for (var s = 0; s < spans.length; s++) {
            sortSpan(line, spans[s].start, spans[s].end, mode, reverse);
          }
          writeLine(data, width, height, i, horizontal, line);
        }
        processed = end;
        if (onProgress) onProgress(processed / lineCount);
        if (processed < lineCount) {
          requestAnimationFrame(processChunk);
        } else {
          resolve(result);
        }
      }

      requestAnimationFrame(processChunk);
    });
  }

  return {
    brightness: brightness,
    rgbToHsl: rgbToHsl,
    getMetric: getMetric,
    findSpans: findSpans,
    sortSpan: sortSpan,
    extractLine: extractLine,
    writeLine: writeLine,
    sortSync: sortSync,
    sortAsync: sortAsync
  };
})();
