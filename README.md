<p align="center">
  <img src="docs/readme/banner.jpg" alt="Dollhouse Doku: a lit Victorian dollhouse seen from above at night, its rooms labelled on a lettered and numbered board" width="100%">
</p>

<p align="center">
  <em>A procedurally generated, tilt-shift, isometric murder-mystery logic puzzle.</em><br>
  <sub>Working title · in development · SvelteKit · Svelte 5 · Threlte · Three.js · TypeScript</sub>
</p>

---

Someone has been murdered in the dollhouse, and every doll is a suspect. The house is a grid of rooms,
and the case works like a sudoku: **one person in every row and every column**, nobody on furniture you
can't stand on, and the murderer is the only suspect in the victim's room. Search the house for clues,
note them in your journal, and put each doll where it must have stood. You never need to guess: every
case is generated with exactly one solution, and every step follows from the clues.

## The game

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/readme/iso.jpg" alt="The Victorian dollhouse from above, with the suspects on a shelf beside it">
      <p><b>A dollhouse on a board.</b> A miniature house under a tilt-shift lens. The rows and columns
      are lettered A–E and numbered 1–5, and the suspects wait on a shelf.</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/readme/first-person.jpg" alt="First-person view inside the library: armchairs, bookcases and a toppled chair">
      <p><b>A doll's-eye view.</b> Step inside and look around each room at doll height. The toppled
      chair in the library is not an accident.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/readme/clue.jpg" alt="Inspecting a telegram; sparkles burst as its polaroid flies to the clue counter">
      <p><b>Search for clues.</b> Calling cards, diaries, telegrams: turn each one over and read it.
      Every find is photographed and filed under its suspect.</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/readme/journal.jpg" alt="The open journal: the case's story, the rules and the clues found per suspect">
      <p><b>Keep a journal.</b> The case, its rules and every clue you've found, written in pencil,
      with a floor plan to cross out cells on.</p>
    </td>
  </tr>
  <tr>
    <td colspan="2" valign="top">
      <img src="docs/readme/place-doll.jpg" alt="Holding Miss Hartley in first person and aiming at cell B2, with a minimap of the board">
      <p><b>Place the suspects.</b> Pick up a doll and set it down on the cell where it must have
      stood; the minimap shows where it lands on the board.</p>
    </td>
  </tr>
</table>

## Many houses

Every theme is a different house with its own rooms, cast, lighting and small animations.

<p align="center">
  <img src="docs/readme/houses.jpg" alt="Six themed dollhouses: Victorian, haunted house, snowbound lodge, ryokan, courthouse and museum">
</p>

## Status

Early development. The screenshots come from the look-development prototype, where the look and feel are
being tuned. The case generator and the real game are being built now; see the
[tracker](docs/backlog/TRACKER.md) and the [plan](docs/plan.md). The puzzle's rules are in
[docs/rules.md](docs/rules.md).

## Getting started

You need Node.js (LTS) and Yarn 4 via Corepack. Use Yarn, never npm.

```sh
corepack enable
yarn install
yarn dev
```

| Task                           | Command        |
| ------------------------------ | -------------- |
| Dev server                     | `yarn dev`     |
| Build (static SPA in `build/`) | `yarn build`   |
| Preview the build              | `yarn preview` |
| Tests                          | `yarn test`    |
| Type-check                     | `yarn check`   |
| Lint                           | `yarn lint`    |
| Format                         | `yarn format`  |

Contributors: start with [CLAUDE.md](CLAUDE.md) and the [docs](docs/README.md).

## License

[MIT](LICENSE)
