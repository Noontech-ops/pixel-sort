# Pixel Sort

**Glitch art pixel sorting in your browser.** Drop a photo, sort its pixels by brightness, hue, or saturation, and create stunning glitch art — no uploads, no servers, everything runs locally.

[**Try it live**](https://noontech-ops.github.io/pixel-sort/)

## What is pixel sorting?

Pixel sorting is a glitch art technique that rearranges pixels within an image based on their color properties. The algorithm scans each row (or column), finds runs of pixels within a brightness threshold, and sorts them — creating distinctive streaks where bright areas flow while dark areas anchor in place.

## Features

- **3 sort modes** — brightness (luminance), hue (color angle), saturation (color intensity)
- **4 directions** — left, right, up, down
- **Dual threshold** — lower and upper bounds control which pixels get sorted
- **Real-time preview** — see results update as you adjust sliders
- **Before/after comparison** — drag the slider to compare original vs sorted
- **Demo images** — try it immediately with 3 built-in procedural images
- **Large image support** — chunked async processing with progress bar for images over 1MP
- **Save as PNG** — download your creation
- **Dark/light mode** — respects system preference, manual toggle

## How it works

1. Load an image (drag-and-drop, browse, or pick a demo)
2. The image is scanned row by row (or column by column for vertical sorts)
3. Within each line, "spans" of pixels whose brightness falls between the two thresholds are identified
4. Each span is sorted by the chosen metric (brightness, hue, or saturation)
5. The sorted pixels replace the originals, creating the glitch effect

Lower threshold ↑ = fewer pixels qualify → shorter streaks  
Upper threshold ↓ = fewer pixels qualify → shorter streaks  
Wide range = long dramatic streaks

## Tech

Static site — vanilla HTML, CSS, JavaScript. Canvas API for pixel manipulation. No build step, no dependencies.

## License

MIT
