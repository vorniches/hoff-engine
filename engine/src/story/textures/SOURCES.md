# Texture sources

| File | Source | Licence |
|---|---|---|
| metal-panels.png | ambientCG MetalPlates008 | CC0 |
| metal-grime.png | ambientCG MetalPlates013 | CC0 |
| metal-rivets.png | ambientCG MetalPlates006 | CC0 |
| diamond-plate.png | ambientCG DiamondPlate008C | CC0 |
| wallpaper.png | ambientCG Wallpaper001A | CC0 |
| wood-floor.png | ambientCG WoodFloor041 | CC0 |
| wood.png | ambientCG Wood095 | CC0 |
| wood-paneling.png | ambientCG WoodSiding008 | CC0 |
| carpet.png | ambientCG Carpet012 | CC0 |
| fabric.png | ambientCG Fabric026 | CC0 |
| bricks.png | ambientCG Bricks105 | CC0 |
| paving.png | ambientCG PavingStones138 | CC0 |
| grass.png | ambientCG Grass004 | CC0 |
| roof-tiles.png | ambientCG RoofingTiles006 | CC0 |
| plaster.png | ambientCG Plaster001 | CC0 |
| painted-plaster.png | ambientCG PaintedPlaster017 | CC0 |
| ceiling-tiles.png | ambientCG OfficeCeiling001 | CC0 |
| plastic.png | ambientCG Plastic010 | CC0 |
| poster-shuttle.png | [Space Shuttle Columbia launching](https://commons.wikimedia.org/wiki/File:Space_Shuttle_Columbia_launching.jpg), NASA | Public domain |
| view-night.png | Poly Haven, Ladybrand Heritage House (tonemapped panorama, crop) | CC0 |
| view-day.png | Poly Haven, Kloofendal 48d Partly Cloudy (tonemapped panorama, crop) | CC0 |
| cork.png | ambientCG Cork002 | CC0 |
| paper.png | ambientCG Paper001 | CC0 |

## Device faces

Cut from public-domain reference photos by `scripts/device-textures.py` (corners, sizes and painted-out marks are in the script). Download the photos at 1600–1920 px width under the file names the script lists, then run `python3 scripts/device-textures.py <photo-dir>`.

| Files | Photo | Licence |
|---|---|---|
| c64-top, c64-front, c64-side | [Commodore-64-Computer-FL.jpg](https://commons.wikimedia.org/wiki/File:Commodore-64-Computer-FL.jpg), Evan-Amos | Public domain |
| drive-front, drive-top, drive-side | [Commodore-64-1541-Floppy-Drive-01.jpg](https://commons.wikimedia.org/wiki/File:Commodore-64-1541-Floppy-Drive-01.jpg), Evan-Amos | Public domain |
| modem-top, modem-front, handset, rubber-cup | [Acoustic coupler 20041015 175456 1.jpg](https://commons.wikimedia.org/wiki/File:Acoustic_coupler_20041015_175456_1.jpg) | Public domain |
| printer-top, printer-front | [Star-LC-10-printer-01.jpg](https://commons.wikimedia.org/wiki/File:Star-LC-10-printer-01.jpg), Priwo | Public domain |
| monitor-front, monitor-side | [Apple IIe original.jpg](https://commons.wikimedia.org/wiki/File:Apple_IIe_original.jpg) | Public domain |
| clock-face | [Round analog clock (Unsplash).jpg](https://commons.wikimedia.org/wiki/File:Round_analog_clock_(Unsplash).jpg) | CC0 |
| ibm-keyboard | [Ibm 5150 keyboard.jpg](https://commons.wikimedia.org/wiki/File:Ibm_5150_keyboard.jpg) | Public domain |

The photo textures were downsampled from the 1K colour maps to 128 px, given more contrast and reduced to a 24–48 colour palette without dithering. `scripts/photo-texture.py` does this:

```sh
python3 scripts/photo-texture.py Wood095_1K-JPG_Color.jpg src/story/textures/wood.png --colors 32
```

`look/photo.js` finds the images through Vite's `new URL(…, import.meta.url)` glob. A running dev server keeps the list it built at start; after adding a texture, touch `look/photo.js` (or restart the server) so the new file is picked up.
