# PolyFlex Digital

PolyFlex Digital is a Grade 7 polygon investigation laboratory based on Teaching Through Problem Solving. Students construct polygons, choose what to measure, and use their own observations to support conjectures.

## Run locally

Requires Node.js 20.9 or later.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. Production commands are `npm run build` and `npm start`.

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Open or resume the lab and find challenges |
| `/lab` | Draw, measure, compare, and record discoveries |
| `/challenges` | Browse five problems |
| `/challenges/[id]` | Read the problem and open its lab investigation |
| `/discoveries` | Find and reopen investigations on this device |

## Laboratory

- Place vertices with the Polygon tool and click the first vertex or **Close polygon**. The lab accepts 3–20 vertices per polygon.
- Use **Select & move** to drag a vertex. Open **Construction controls** to edit coordinates and labels, divide an edge, or duplicate a polygon. Use **Compare** to position polygons and review records.
- Use the **Ruler** or **Protractor** as a draggable overlay with a rotation handle. Clicking a side or vertex intentionally measures that feature. Record it with the instrument controls or enter data manually. A reflex guide supports the longer angle around a concave vertex.
- Use **Length lock** on sides and **Angle lock** on vertices. The solver keeps the moved vertex fixed, adjusts neighboring vertices, and rejects positions when it cannot find a valid result within tolerance.
- Focus the canvas and move the keyboard cursor with arrow keys. Use Enter to place a point or close a polygon at its starting point. Tool buttons, coordinate fields, and the construction selector support operation without dragging.
- The notebook supports observations, conjectures, evidence snapshots, and conclusions. Work saves in the current browser and origin. Export JSON to transfer an investigation between devices, or export a canvas as PNG or SVG. The printable report can be saved as PDF through the browser.

## Architecture

- **Presentation** uses the Next.js App Router, React, Lucide icons, and responsive CSS.
- **Interaction** lives in `components/useLab.ts`. It handles construction tools, selection, viewport controls, constraints, and undo/redo. `components/Canvas.tsx` renders the SVG scene and instruments.
- **Geometry** lives in `lib/geometry.ts`. Pure functions calculate angles, distances, intersections, and polygon validity in world coordinates. The numerical constraint solver accepts lengths within 0.01 world units and angles within 0.01 degrees.
- **Investigation** uses the challenge data and typed scene and notebook models in `lib/investigations.ts`.
- **Persistence** uses localStorage. `lib/export.ts` supports canvas snapshots and printable reports. Imported JSON creates a separate investigation.

The initial release supports local investigations. The teacher workspace, accounts, shared classrooms, and submission review are a later phase.

## Tests

```sh
npm test
npm run build
```

The geometry suite covers length conversion, winding-independent angles, reflex vertices, polygon validity, coordinate transforms, and constraints. For a classroom smoke test, draw a polygon, move a vertex, measure and record an edge and an angle, save a note, refresh the same URL, and confirm that the construction and records return.

## Deploy to Vercel

Push this directory to a Git repository. In Vercel, add a project and import the repository. Pick the **Next.js** preset and use this directory as the project root if the repository contains other projects. Keep the default install and build commands. The local release needs no environment variables or database. Browser-local work created on one deployment URL remains associated with that URL.
