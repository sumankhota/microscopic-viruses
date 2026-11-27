# Microscopic Viruses

An illustrated field guide to ten human viruses as interactive 3D cutaways.
Open each particle in section, name its parts, and read about the illness it causes.

**Live site:** https://sumankhota.github.io/microscopic-viruses/

Specimens: SARS-CoV-2, Ebola virus, influenza A virus, rabies virus, dengue virus, measles virus,
human adenovirus, norovirus, rotavirus A and hepatitis B virus.

- Real three.js models (r169, vendored) with drag to orbit, zoom, reset, and toggles for cutaway, labels and rotation.
- Three or four numbered callouts per model. Each leader ends on the visible surface of the part it names
  (found by ray casting every time the camera moves) and its marker hides when that part is occluded.
- Click a marker, its name tag, its row, or the model itself to highlight the part and read what it does.
- Each specimen has an Anatomy tab and an Illness &amp; Symptoms tab that separates the virus from the disease it causes,
  with WHO and/or CDC sources.
- Direct links: `?v=ebola`, `#rabies`, `?v=rotavirus-a&tab=illness`, `?v=hepatitis-b&part=3`.

Models are schematic and illustrative: shapes, colours and counts are simplified and not to scale.
Text is a plain-language educational summary, not medical advice.

Built on the [Inkworks](https://github.com/Moh4696/inkworks-skill) kit: ink-outlined toon parts, flat light,
drafting-sheet styling. No build step; serve the folder statically (`python3 serve.py 9090`).

three.js is MIT licensed (see `vendor/three/LICENSE`).
