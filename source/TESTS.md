# Browser test notes

Tested in desktop Chromium over a local HTTP test server using the bundled index.html.

- Built-in sample at 6 fps → PDF → H.264 MP4. Verified 12 frames and 2 seconds with ffprobe.
- Separate 640 × 360, 24 fps, 3.5-second H.264 test pattern sampled at 6 fps → two A4 pages → 21 frames at 720 × 404, 3.5 seconds.
- Rendered those PDF pages as JPEGs, applied digital perspective distortion and compression, loaded page 2 before page 1. Missing page blocked export. Adding page 1 restored the right order and allowed 21-frame output.
- Attempted duplicate page 1 and a page from another project. Both were rejected.
- Manual mode with a 3 × 6 grid and four simulated corner clicks produced 18 frames. This exercises manual cropping, not the accuracy of a particular legacy layout.
- At a viewport width of 375 CSS pixels, the tested scan view had no horizontal overflow.

Still to check on your equipment: physical printing and camera capture, old custom layouts, browser-specific codecs, mobile memory limits, direct local-file use, and the final hosted URL. The test environment's browser policy blocked file URLs. Use HTTPS if needed.
