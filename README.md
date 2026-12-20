# Framepress • Paper animation studio

Created by **Josiah Uy**.

Turn a short video into printable pages, draw on the frames, then scan them back into a silent MP4. The browser does all the processing. There is no Python server, FFmpeg installation, account, or terminal required to use this edition.

[Make sheets](https://slicky-0000.github.io/framepress/) · [Open scanner](https://slicky-0000.github.io/framepress/#scan) · [Older pages](#older-pages) · [Publish on GitHub Pages](#publish-on-github-pages)

Browse the artwork by dragging, or use the arrow buttons. Click a print to enlarge it. With the gallery focused, use ← and → to move, Space to pause or play, Enter to enlarge, and Escape to close. The gallery starts paused if your device requests reduced motion.

## Start here

1. On Windows, right-click the downloaded ZIP and choose **Extract All**. Open **index.html** in current desktop Chrome or Edge. If local files are blocked by your browser policy, use the published HTTPS site. On GitHub, use the Pages website instead of the source preview.
2. Click **Try a 2-second sample**. At the default 6 fps you should get 12 frames.
3. Choose **Test these sheets** to send the PDF to the scanner without printing it.
4. Click **Check grid**. The green outlines should enclose each picture. Click **Confirm grid**, then **Rebuild video**.
5. Play the bouncing ball and click **Download MP4**. Download the PDF too if you want to test real paper.

## Saved projects

After generating a PDF, choose **Save on this device**. The PDF and its thumbnail stay in this browser on this device. Open it under **Saved projects** in Scan & rebuild. Adding a new-format scan selects a matching saved project when available. Choose **Open project** to see its original sheet, or **×** to remove the saved copy. Clearing site data can erase these copies. Download your PDFs for backup. The browser does not save your original clip, imported photos or video output.

## Print your own clip

- Click **Print sheets**, choose or drop a video and wait for its preview. Try an H.264 MP4 first. Keep the tab open and active.
- Pick 1–24 frames per second. More frames make smoother motion and require more paper. At 6 fps, 10 seconds gives 60 frames. Choose 2 columns for large drawings or 4 to fit more pictures. Select A4 or Letter. The row count follows the clip shape.
- Check the estimated page count. **Generate print sheets** and **Download PDF**. Save a copy for later. You can also save the PDF locally in this browser.
- Print upright, ideally at actual size. Use fit-to-page if the preview clips any black squares. Keep the QR code, four solid corner marks, hollow grid marks and margins clear. Draw inside the frames.
- Limits per batch are 600 frames and 40 pages. For longer clips, trim them in your device's video editor first. Small batches work better on phones.

## Precision sheets · FP3

- Print at 300 dpi on A4 or Letter. Source quality still depends on the video. Frame numbers and elapsed seconds sit below each image, outside the crop.
- Choose **Full color**, **Black & white**, or **Light tracing guide**. Tracing prints faint grayscale pictures. The scanner retains any visible guide under your drawing. Use full color to reproduce the original.
- Four solid squares anchor the page. A hollow square at each grid intersection lets the scanner fit individual frames to local perspective. A 3-column, 5-row page has 24 hollow squares plus the four solid ones. Avoid drawing across them.
- A readable QR code allows the app to correct quarter-turn rotations and restore page order. The grid count shows how many hollow marks were located. A missing mark may be estimated using its neighbors. Severe folds, glare or missing corners may still require a new photograph.
- Under **Check grid**, orange dots mark detected intersections. Drag the **Crop preview** slider through each frame. Use **Crop inside each frame** to trim thin borders or choose **Full frame** to keep the edges. Trim applies to all pages. Confirm the grid before export.
- Existing FP2 sheets still use their four-corner layout automatically. They do not gain local correction. Use manual setup for sheets with an unreadable code or an older layout.

## Scan and rebuild

1. Choose **Scan & rebuild**. On the hosted HTTPS site, choose **Scan with your phone** to get a link QR. The QR printed on each sheet contains layout information for Framepress. It is read inside the app.
2. Use **Take a photo** or add images or a PDF. Keep the paper upright and flat. Avoid glare and shadows. Include the full sheet and fill most of the camera view. JPEG and PNG are the safest image choices.
3. Pages from this edition sort automatically. Add missing pages. Remove a bad page before replacing it. Clear the list before starting another project. If a batch stops on an invalid page, check which pages loaded and add only the remaining ones.
4. Inspect each grid. To correct it, choose **Pick corners again**. Tap the centers of the four solid outer squares clockwise starting at top left, then top right, bottom right and bottom left. Confirm each grid.
5. Check the frame count and playback speed. Choose **Rebuild video** and download the MP4 before closing or refreshing the tab. The longer side is 720 pixels. The video has no audio. The browser must support H.264 encoding through WebCodecs. If a phone cannot export, copy the photos to a computer and rebuild in Chrome or Edge.

## Older pages

This is a standalone browser implementation. It cannot read a Python project database, contact a retired phone capture link, or restore previous server history. It can crop older regular grids manually, even if their QR codes differ.

1. Clear the scan list. Open **Manual setup** and select **Older or unrecognized sheets** before adding files.
2. Enter the number of columns and rows on a full page. For a 3 × 6 sheet, start with 6% horizontal and 16% vertical gaps. The gap percentage is the space between two pictures divided by the distance from one picture's left edge to the next, or top edge to the next for rows.
3. Add pages in order. Use the up arrow to move a page earlier. Tap the outer corners of the complete rectangular picture grid clockwise from top left. Exclude the header, page markers, and footer. Include the space for any empty final slots.
4. Check the green boxes. If they drift, pick the corners again. If each box includes a border or number, clear the pages, adjust gaps and import again.
5. Enter the original fps and total number of used frames. For example, seven 3 × 6 sheets with two unused slots contain 124 frames. Confirm grids and rebuild. Test one page before committing to a full set.

## Publish on GitHub Pages

1. Sign in to the intended GitHub account. Create a new public repository called **framepress** if the name is available. Public repositories expose uploaded files to everyone. Use a separate repository if the name is taken.
2. Select **uploading an existing file** or **Add file → Upload files**. Drag the extracted **index.html** and **README.md** directly into the repository root. The optional source folder contains editable code. Never upload personal videos, scans, passwords, .data or .venv. Do not upload just the ZIP.
3. Click **Commit changes** on the main branch. Open **Settings → Pages**. Under **Build and deployment** choose **Deploy from a branch**, select **main** and **/(root)**, then **Save**.
4. Wait for Pages to finish, then open **Visit site**. Bookmark that address. Check the sample in a private window. For updates replace index.html in the same location and refresh after deployment.



## Maintenance

The single HTML file includes its dependencies and notices. To edit it, use the optional source folder on a development machine with Node.js 22 and run `npm ci` followed by `npm run build`. Replace the published index.html with source/site/index.html. The hosted app requires no build service. Refer to [test notes](source/TESTS.md) for checks and limitations.
