(function() {
  'use strict';

  var state = {
    originalCanvas: null,
    sortedImageData: null,
    mode: 'brightness',
    direction: 'right',
    lowerThreshold: 50,
    upperThreshold: 200,
    processing: false,
    sliderPos: 0.5,
    debounceTimer: null
  };

  var dom = {};

  function init() {
    dom.uploadZone = document.getElementById('upload-zone');
    dom.fileInput = document.getElementById('file-input');
    dom.workspace = document.getElementById('workspace');
    dom.canvasOriginal = document.getElementById('canvas-original');
    dom.canvasSorted = document.getElementById('canvas-sorted');
    dom.comparisonSlider = document.getElementById('comparison-slider');
    dom.sliderHandle = document.getElementById('slider-handle');
    dom.imageInfo = document.getElementById('image-info');
    dom.progressBar = document.getElementById('progress-bar');
    dom.progressFill = document.getElementById('progress-fill');
    dom.progressText = document.getElementById('progress-text');
    dom.thresholdLower = document.getElementById('threshold-lower');
    dom.thresholdUpper = document.getElementById('threshold-upper');
    dom.thresholdLowerVal = document.getElementById('threshold-lower-val');
    dom.thresholdUpperVal = document.getElementById('threshold-upper-val');
    dom.themeToggle = document.getElementById('theme-toggle');
    dom.btnNew = document.getElementById('btn-new');
    dom.btnSave = document.getElementById('btn-save');
    dom.demosBar = document.getElementById('demos-bar');
    dom.canvasContainer = document.getElementById('canvas-container');

    setupTheme();
    setupUpload();
    setupControls();
    setupComparison();
    setupDemos();
  }

  function setupTheme() {
    var saved = null;
    try { saved = localStorage.getItem('pixel-sort-theme'); } catch(e) {}
    if (saved) {
      document.documentElement.setAttribute('data-theme', saved);
    } else {
      document.documentElement.setAttribute('data-theme', 'dark');
    }

    dom.themeToggle.addEventListener('click', function() {
      var current = document.documentElement.getAttribute('data-theme');
      var next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem('pixel-sort-theme', next); } catch(e) {}
    });
  }

  function setupUpload() {
    dom.uploadZone.addEventListener('click', function() { dom.fileInput.click(); });
    dom.uploadZone.addEventListener('keydown', function(e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); dom.fileInput.click(); }
    });

    dom.fileInput.addEventListener('change', function(e) {
      if (e.target.files && e.target.files[0]) loadImageFile(e.target.files[0]);
    });

    dom.uploadZone.addEventListener('dragenter', function(e) {
      e.preventDefault(); dom.uploadZone.classList.add('drag-over');
    });
    dom.uploadZone.addEventListener('dragover', function(e) {
      e.preventDefault(); dom.uploadZone.classList.add('drag-over');
    });
    dom.uploadZone.addEventListener('dragleave', function(e) {
      e.preventDefault(); dom.uploadZone.classList.remove('drag-over');
    });
    dom.uploadZone.addEventListener('drop', function(e) {
      e.preventDefault();
      dom.uploadZone.classList.remove('drag-over');
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        loadImageFile(e.dataTransfer.files[0]);
      }
    });

    dom.btnNew.addEventListener('click', function() {
      dom.workspace.classList.add('hidden');
      dom.uploadZone.classList.remove('hidden');
      dom.demosBar.classList.remove('hidden');
      state.originalCanvas = null;
      state.sortedImageData = null;
      dom.fileInput.value = '';
    });

    dom.btnSave.addEventListener('click', saveResult);
  }

  function loadImageFile(file) {
    if (!file.type.startsWith('image/')) return;
    var reader = new FileReader();
    reader.onload = function(e) {
      var img = new Image();
      img.onload = function() { loadImage(img); };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  function loadImage(img) {
    var maxDim = 1920;
    var w = img.width, h = img.height;
    if (w > maxDim || h > maxDim) {
      var scale = maxDim / Math.max(w, h);
      w = Math.round(w * scale);
      h = Math.round(h * scale);
    }

    var tempCanvas = document.createElement('canvas');
    tempCanvas.width = w;
    tempCanvas.height = h;
    var tempCtx = tempCanvas.getContext('2d');
    tempCtx.drawImage(img, 0, 0, w, h);

    state.originalCanvas = tempCanvas;

    dom.canvasOriginal.width = w;
    dom.canvasOriginal.height = h;
    dom.canvasOriginal.getContext('2d').drawImage(tempCanvas, 0, 0);

    dom.canvasSorted.width = w;
    dom.canvasSorted.height = h;

    dom.imageInfo.textContent = w + ' x ' + h;

    dom.uploadZone.classList.add('hidden');
    dom.demosBar.classList.add('hidden');
    dom.workspace.classList.remove('hidden');

    requestAnimationFrame(function() {
      fitCanvasToContainer(w, h);
      state.sliderPos = 0.5;
      updateSliderVisual();
      runSort();
    });
  }

  function setupControls() {
    document.querySelectorAll('.mode-btn').forEach(function(btn) {
      btn.addEventListener('click', function() {
        document.querySelectorAll('.mode-btn').forEach(function(b) { b.classList.remove('active'); });
        btn.classList.add('active');
        state.mode = btn.dataset.mode;
        debouncedSort();
      });
    });

    document.querySelectorAll('.dir-btn').forEach(function(btn) {
      btn.addEventListener('click', function() {
        document.querySelectorAll('.dir-btn').forEach(function(b) { b.classList.remove('active'); });
        btn.classList.add('active');
        state.direction = btn.dataset.dir;
        debouncedSort();
      });
    });

    dom.thresholdLower.addEventListener('input', function() {
      state.lowerThreshold = parseInt(this.value);
      dom.thresholdLowerVal.textContent = this.value;
      if (state.lowerThreshold > state.upperThreshold) {
        state.upperThreshold = state.lowerThreshold;
        dom.thresholdUpper.value = state.upperThreshold;
        dom.thresholdUpperVal.textContent = state.upperThreshold;
      }
      debouncedSort();
    });

    dom.thresholdUpper.addEventListener('input', function() {
      state.upperThreshold = parseInt(this.value);
      dom.thresholdUpperVal.textContent = this.value;
      if (state.upperThreshold < state.lowerThreshold) {
        state.lowerThreshold = state.upperThreshold;
        dom.thresholdLower.value = state.lowerThreshold;
        dom.thresholdLowerVal.textContent = state.lowerThreshold;
      }
      debouncedSort();
    });
  }

  function fitCanvasToContainer(w, h) {
    var ratio = w / h;
    var main = document.querySelector('main');
    var containerWidth = main.clientWidth - 32;
    var displayW = Math.min(containerWidth, w);
    var displayH = displayW / ratio;
    var maxH = window.innerHeight * 0.7;
    if (displayH > maxH) {
      displayH = maxH;
      displayW = displayH * ratio;
    }

    dom.canvasOriginal.style.width = displayW + 'px';
    dom.canvasOriginal.style.height = displayH + 'px';
    dom.canvasSorted.style.width = displayW + 'px';
    dom.canvasSorted.style.height = displayH + 'px';
    dom.canvasContainer.style.height = displayH + 'px';
    dom.canvasContainer.style.width = displayW + 'px';
    dom.canvasContainer.style.margin = '0 auto';
  }

  function debouncedSort() {
    if (state.debounceTimer) clearTimeout(state.debounceTimer);
    state.debounceTimer = setTimeout(runSort, 200);
  }

  function runSort() {
    if (!state.originalCanvas || state.processing) return;
    state.processing = true;

    var ctx = state.originalCanvas.getContext('2d');
    var imageData = ctx.getImageData(0, 0, state.originalCanvas.width, state.originalCanvas.height);
    var totalPixels = imageData.width * imageData.height;

    var options = {
      mode: state.mode,
      direction: state.direction,
      lowerThreshold: state.lowerThreshold,
      upperThreshold: state.upperThreshold
    };

    var startTime = performance.now();

    if (totalPixels > 1000000) {
      dom.progressBar.classList.remove('hidden');
      dom.progressFill.style.width = '0%';

      PixelSorter.sortAsync(imageData, options, function(progress) {
        dom.progressFill.style.width = (progress * 100) + '%';
        dom.progressText.textContent = Math.round(progress * 100) + '%';
      }).then(function(result) {
        finishSort(result, startTime);
        dom.progressBar.classList.add('hidden');
      });
    } else {
      var result = PixelSorter.sortSync(imageData, options);
      finishSort(result, startTime);
    }
  }

  function finishSort(result, startTime) {
    var elapsed = performance.now() - startTime;
    var sortedCtx = dom.canvasSorted.getContext('2d');
    sortedCtx.putImageData(result, 0, 0);
    state.sortedImageData = result;
    state.processing = false;

    var w = result.width, h = result.height;
    dom.imageInfo.textContent = w + ' x ' + h + ' — ' + elapsed.toFixed(0) + 'ms';
    updateClip();
  }

  function setupComparison() {
    var dragging = false;

    function getPos(e) {
      var rect = dom.canvasContainer.getBoundingClientRect();
      var clientX = e.touches ? e.touches[0].clientX : e.clientX;
      return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    }

    function onStart(e) {
      e.preventDefault();
      dragging = true;
      state.sliderPos = getPos(e);
      updateSliderVisual();
      updateClip();
    }

    function onMove(e) {
      if (!dragging) return;
      e.preventDefault();
      state.sliderPos = getPos(e);
      updateSliderVisual();
      updateClip();
    }

    function onEnd() { dragging = false; }

    dom.comparisonSlider.addEventListener('mousedown', onStart);
    dom.canvasContainer.addEventListener('mousedown', onStart);
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onEnd);
    dom.comparisonSlider.addEventListener('touchstart', onStart, { passive: false });
    document.addEventListener('touchmove', onMove, { passive: false });
    document.addEventListener('touchend', onEnd);
  }

  function updateSliderVisual() {
    var pct = state.sliderPos * 100;
    dom.comparisonSlider.style.left = pct + '%';
  }

  function updateClip() {
    var pct = state.sliderPos * 100;
    dom.canvasOriginal.style.clipPath = 'inset(0 ' + (100 - pct) + '% 0 0)';
    dom.canvasSorted.style.clipPath = 'none';
  }

  function saveResult() {
    if (!state.sortedImageData) return;
    var link = document.createElement('a');
    link.download = 'pixel-sorted.png';
    link.href = dom.canvasSorted.toDataURL('image/png');
    link.click();
  }

  function setupDemos() {
    document.querySelectorAll('.demo-btn').forEach(function(btn) {
      btn.addEventListener('click', function() {
        var demoName = btn.dataset.demo;
        var demoCanvas = DemoImages[demoName](640, 420);
        var img = new Image();
        img.onload = function() { loadImage(img); };
        img.src = demoCanvas.toDataURL();
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
