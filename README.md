# Box envelope

Create a paper wrapper for a rectangular box, a wedge or a regular polygonal box and export a full-size SVG for laser cutting.

## Browser editor

Keep [index.html](index.html), [envelope.js](envelope.js), [net.js](net.js), [wedge.js](wedge.js) and [polygon.js](polygon.js) together. Open index.html locally or serve all five files from the same directory. The editor runs entirely in the browser.

1. Choose **Box**, **Wedge** or **Polygon**. For a rectangular box, enter the inside width, height and depth in millimeters, including clearance. For example, use 124 × 98 × 22 mm for a 122 × 96 × 20 mm box with 2 mm added to each dimension.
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

## Wedge wrapper

Choose **Wedge** for a box with a rectangular base and a thin edge at the tip. Use millimeters and include clearance for the paper. A and B run along the same triangular side, from opposite corners of the tall base to the same tip. Width is the distance across the box. Base height is the third edge of the triangle.

The [180 / 180 / 124 / 44 mm example](examples/wedge-180-180-124-44.svg) needs **272 × 334.06 mm** before margins. Lay the box on face A in the middle of the sheet. Fold the small corner tabs inward, raise the base and triangular sides, tuck the short base and tip flaps in and close the orange flaps over face B. They fold along the long edges and meet down the length of the box with 10 mm of overlap by default.

**Base setback** and **Tip setback** pull the free corners of both long flaps toward the middle, leaving their hinges full length. The default 15 mm at each end gives a 150 mm free edge on the 180 mm example. With 24 mm end flaps, this leaves 9 mm of coverage past each setback before rounding. Increase one setback to expose more of that end flap. Set both to zero to restore straight ends. Keep the setbacks smaller than the end flap depth for coverage.

Enable **Advanced → Set side flap lengths** to set the two long flaps independently. Each length is the nominal reach across face B at the base before setbacks. On a 124 mm wide box, two 67 mm flaps overlap by 10 mm. A 40 mm flap and an 84 mm flap meet off-centre. Shorter totals leave a gap. On a tapered wrapper, each flap changes by half the width difference at the tip, keeping the seam consistent along the straight part of the free edge. Turning the option off restores the original overlap setting.

Under **Advanced**, adjust overlap, corner tab size, flap rounding and end flap depth, or enable **Different tip width** for a centered taper. The entered long edges are the actual measured edges, including any sideways slope. The short flaps reach 24 mm onto face B by default. Set their depth to zero to omit them independently of the triangular corner tabs. Rounding trims the outer corners of the four closing flaps while leaving the hinge ends sharp. The tip is a straight line of positive width. The editor checks whether the triangle is possible, the flaps fit, the tabs clear the edges and the flattened panels intersect. The model assumes negligible paper thickness. Try a paper mock-up before cutting expensive stock.

## Polygon wrapper

Choose **Polygon** for a straight-sided box with a regular base. Set **Sides** to 6 for a [hexagonal chocolate box](examples/polygon-6-70-40.svg) or 8 for an [octagonal box](examples/polygon-8-70-40.svg). Both examples use a 70 mm edge and a 40 mm height. The editor supports 4 to 12 equal sides.

Measure one edge between neighbouring corners and the height from bottom to lid. Include clearance. Check the dimensions below the flat preview against the box. For example, a hexagon with 70 mm edges measures about 121.24 mm between opposite flat sides and 140 mm between opposite corners.

Place the box on the centre panel, raise the walls and tuck each optional tab inside the next wall. Fold the rounded flaps over the lid in sequence and secure the centre with a sticker. Under **Advanced**, adjust the rounding and how far each flap reaches past the centre. The default 5 mm gives 10 mm of overlap between opposite flaps. Try a paper mock-up to check the fit, especially where several layers meet.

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

Run `node --test tests/*.test.js` with Node.js 20 or newer to check the geometry and compare the SVG output with the examples. No npm packages are required.

To check browser interactions, run `python3 -m http.server 8000 --bind 127.0.0.1` from the repository root and open [the browser test](http://127.0.0.1:8000/tests/browser.html). It should display **PASS** above the editor.

## License

[GPLv3](LICENSE)
