# Interactive brain model

A self-contained, interactive 3D model of the human brain for teaching
introductory psychology. Open `index.html` in any modern browser.

- Colour the surface by hemisphere, lobe, gyrus, function or network.
- Look inside: glass brain, midline cut, or the deep structures alone.
- Pull the pieces apart with the slider.
- Select any part to read what it does, what damage to it causes and which
  medications act there.
- Systems tab: HPA axis, limbic system, dopamine pathways and other circuits,
  drawn with animated arrows.
- Medications tab: where each class of drug acts.
- Quiz tab: "find it" and "name it" rounds.

## Putting it on a website

The folder is plain static files with no build step and no outside requests.
Upload the whole `brain-model` folder as it is, for example to
`/psy200/brain-model/` on the course site, and link to that address. It also
runs straight from a hard drive or flash drive by opening `index.html`.

Link straight to a part by adding its id after `#`, for example
`.../brain-model/#hippocampus`, `#hpa-axis` or `#ssris`. The "Copy link" button
in the details panel gives you these addresses.

The data file is about 3.7 MB; with the gzip or zstd compression most web
servers apply it downloads as roughly 2 MB.

## Editing the words

All teaching text is in two plain files:

- `content-structures.js`: every structure (name, summary, what it does,
  effects of damage, a "remember" line) and the outline shown under Parts.
- `content-systems.js`: circuits, pathways and networks, and the medication
  classes with the places each one acts.

Change the text between the quotation marks and reload the page.

## Files

| File | What it is |
| --- | --- |
| `index.html`, `styles.css` | The page and its appearance |
| `viewer.js` | 3D drawing, picking, labels, pathways |
| `app.js` | Lists, details panel, search, quiz, links |
| `content-*.js` | The teaching text |
| `data/brain-data.js` | The 3D shapes (generated) |
| `vendor/three.min.js` | three.js r160 |
| `tools/build_brain_data.py` | Rebuilds `data/brain-data.js` from the public atlases |
| `licenses/` | Licences and credits for the data and software |

## Sources and limits

Shapes come from public research atlases (FreeSurfer fsaverage, the
Desikan-Killiany and Yeo 2011 atlases, the MNI152 template and the MASSP 2.0
atlas); see `licenses/NOTICE.txt`. Keep the `licenses` folder with the model
when you copy it. A few small structures are simplified shapes at their known
locations, and pathway arrows are schematic. The descriptions are simplified
for an introductory course and are not medical advice.
