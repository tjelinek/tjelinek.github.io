# Self-critique (rubric, reference/style.md §4)

Faithfulness against pipeline.json: 10 nodes and 11 edges, all present with their labels; the two lanes kept.
Directions checked: frame to crop to mask to render-and-compare to pose; model down into render-and-compare;
frame to YOLO; YOLO to crop ("box when lost") and to render-and-compare ("search seed"), both dashed (occasional).
The offline lane shows no image of the validation flight (film strip is drawn, reference crops are non-val).

Changes from the original beyond restyling (reported): the category legend is dropped (the node titles carry the
category colours); the "eval: absolute rotation error vs heading-corrected GT" line of the output node is dropped
(evaluation is not part of the method and GT must not look like an input); the output sub-label is now what the
pose is (page section 1).

Scores: reads at size 4 (6.2 pt sub-labels, about 12 px on the page; the gate wants larger, the web layout cannot
hold fewer columns), takeaway 5, faithful 5, correct 5, links 5 (colour key carried into titles, arrows, overlays),
economy 4 (sub-labels are the original's detail lines, kept on purpose), craft 4.

Fixed during the pass: YOLO title crowding the mask sub-label (moved down); mask/render key cramped (split to the
two corners); pose axes low contrast on the dark crop (white under-stroke); image ppi (real pixel sizes passed).

## Revision 2
Reference flights now show real frames of three reference flights (none a validation flight), with the labelled box;
the Astra mesh node shows the rendered mesh. First mesh render was upside down (object +y is up in the splat views,
not -y); fixed and checked against a numpy projection. The splat renders moved 4 mm right to make room (forced).
revdiff: changes only inside the two requested regions; the faint red outlines elsewhere are JPEG/resampling of the
published "before" image, not edits.
