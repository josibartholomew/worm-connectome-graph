# C. elegans connectome simulator

An interactive graph-theory simulator of the nervous system of *Caenorhabditis elegans*, a one-millimetre roundworm and the first animal to have its whole wiring diagram (connectome) mapped. Each neuron is a node and each synaptic connection is a weighted, directed edge. Pick a start neuron, a target and any neurons to remove, then watch a signal spread through the network on a ring view and on a rotatable 3D model of the worm.

![Screenshot of the simulator](screenshot.png)

## What it does

- **Signal spread.** A breadth-first search sends a signal outward one connection per step, animated on both views.
- **Shortest path.** Finds the route with the fewest connections between two neurons and shows the cell types along it (sensory, interneuron, motor).
- **Walk counting.** Counts the walks of length *k* between two neurons. A walk may revisit neurons. This is the (start, target) entry of the *k*-th power of the adjacency matrix.
- **Minimum connection weight.** Ignores connections lighter than the chosen weight, so you can look at only the stronger wiring.
- **Neuron removal.** Deletes neurons and recomputes everything, with a before/after comparison. This is the digital analogue of laser-ablation experiments.
- **3D worm.** A rotatable, zoomable model with a body, pharynx, intestine, nerve cords and nerve ring. Synapses are drawn along the ventral nerve cord. Neurons are colour-coded by type.

Nothing runs until you press **Send signal**. Use **Pick on map** next to Start, Target or Remove, then click neurons on either view.

## Run it

No build step and no dependencies. Download or clone the repository and open `index.html` in a browser.

To serve it locally instead:

```
python3 -m http.server
```

then visit http://localhost:8000.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page structure |
| `style.css` | Styling, including light and dark themes |
| `app.js` | Graph algorithms (BFS, walk counting), 3D rendering and controls |
| `data.js` | Neuron names, positions and connections |

## Data sources

- **Connectivity** is the hermaphrodite connectome of Cook et al. (2019), read with OpenWorm's [Connectome Toolbox](https://openworm.org/ConnectomeToolbox/) (`cect` Python package, MIT licensed). Chemical synapses and gap junctions between the same pair of neurons are summed into one weighted, directed connection. The weight counts electron-microscope sections of connectivity, so it reflects both the number and the size of synapses.
- **Neuron positions** are from OpenWorm's [CElegansNeuroML](https://github.com/openworm/CElegansNeuroML). That repository says its 3D model was produced by Christian Grove and Paul Sternberg at the VirtualWorm project (WormBase) and released into the public domain.
- **Cell types** (sensory, interneuron, motor, pharyngeal) are assigned from neuron names following the standard White et al. and WormAtlas conventions. Some neurons play more than one role, and a few assignments are judgement calls.

Cook, S. J., Jarrell, T. A., Brittin, C. A., Wang, Y., Bloniarz, A. E., Yakovlev, M. A., Nguyen, K. C. Q., Tang, L. T.-H., Bayer, E. A., Duerr, J. S., Bülow, H. E., Hobert, O., Hall, D. H. & Emmons, S. W. Whole-animal connectomes of both *Caenorhabditis elegans* sexes. *Nature* **571**, 63-71 (2019). https://doi.org/10.1038/s41586-019-1352-7

The app shows 300 of the 302 neurons. CANL and CANR are in the connectome (they have 10 connections between them) but the position data used here has no location for them, so they are left out.

## Limitations

This is a map of what *could* connect to what, not a simulation of neurons firing.

- A path existing does not mean a behaviour survives. For example, removing PVCL and PVCR still leaves a graph route between PLML and AVBL, yet laboratory ablation experiments show PVC is important for the tail-touch response.
- Every connection is treated as the same kind of link. Excitatory versus inhibitory synapses, synapse size, timing and neuromodulation are not modelled.
- Connection weight is only a rough proxy for connection strength.
- The body, pharynx and intestine shapes are illustrative approximations fitted around the neuron positions, not anatomical measurements.
- Positions are approximate, and the worm is shown in the posture of the source data.

## Publish with GitHub Pages

In the repository go to **Settings, then Pages**, choose the `main` branch and the root folder, and save. The app is then served at `https://YOUR-USERNAME.github.io/REPOSITORY-NAME/`.

## License

The code is released under the MIT License (see `LICENSE`). The data in `data.js` comes from the sources above and is subject to their own terms.
