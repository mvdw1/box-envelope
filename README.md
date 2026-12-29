# Box envelope

Create a paper wrapper for a rectangular box and export a full-size SVG for laser cutting.

## Browser editor

Keep [index.html](index.html) and [envelope.js](envelope.js) together. Open index.html locally or serve both files from the same directory. The editor runs entirely in the browser.

1. Enter the inside width, height and depth in millimeters, including clearance. For example, use 124 × 98 × 22 mm for a 122 × 96 × 20 mm box with 2 mm added to each dimension.
2. Choose whether to include corner tabs. Expand **Advanced** to adjust overlap, rounding, flap angle and tab dimensions. Negative overlap leaves a gap.
3. Drag the 3D preview to rotate it and use the fold slider to check coverage. The preview approximates folding and ignores paper thickness and collisions.
4. Check the minimum paper size, allow for machine margins and select **Download SVG**.

## Examples

See [examples](examples/) for box templates with and without tabs and credit-card wrappers with rounded and sharp corners.

### Example Wrapping a card game box

The photos show the same wrapper from both sides. Fold the walls up along the green fold lines, tuck the corner tabs inside the side walls and close the shorter flaps first. A sticker holds the two remaining flaps together.

| Box and flat cutout | Inside of the wrapper |
| --- | --- |
| ![A card game box beside the tree-patterned cutout](examples/card-game-box/flat.jpg) | ![Raised walls and corner tabs with the plain side facing up](examples/card-game-box/folds.jpg) |
| **Folding the flaps** | **Sealed wrapper** |
| ![Two patterned flaps folded over the box](examples/card-game-box/box.jpg) | ![Finished wrapper closed with a small sticker](examples/card-game-box/wrapped.jpg) |

## Laser cutting

**Fire safety** — Follow your laser cutter’s safety instructions. Paper is flammable, so stay with the machine and watch the entire cut (through laser safety glasses or other protective means of course).

Set green fold lines to dotted or perforated and cut red lines through the paper. Test speed and power on scrap paper of the same type.

In our tests, heavier craft paper (around 230 gsm) gave the best results. Lightweight wrapping paper tended to curl.

Air assist can shift the paper, so it’s especially important to hold the sheet flat when using it. On a magnetic mesh bed, place small magnets at the corners and near the center of the piece, clear of the laser path. If you can’t use magnets, secure the corners with painter’s tape.

## Python CLI

The original command-line generator uses Python 3 and svgwrite (tested with 1.4.1). On Debian or Ubuntu, install it with `sudo apt install python3-svgwrite`.

Arguments are width, height, depth in millimeters, tabs (1 for enabled or 0 for disabled) and an optional output filename. The CLI uses its original flap geometry.

```sh
python3 box-envelope.py 124 98 22 1 box-124_98_22_with_tabs.svg
```

## Testing

Run `node --test tests/envelope.test.js` with Node.js 20 or newer to check the geometry and compare the SVG output with the examples. No npm packages are required.

To check browser interactions, run `python3 -m http.server 8000 --bind 127.0.0.1` from the repository root and open [the browser test](http://127.0.0.1:8000/tests/browser.html). It should display **PASS** above the editor.

## License

[GPLv3](LICENSE)
