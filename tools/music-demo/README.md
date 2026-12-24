# music-demo (throwaway spike)

Can background music be written as code and rendered headless to a polished, seamless loop?
This folder answers that with one 4-minute track: seed in, checked OGG out.

| Step | File | Tool |
|------|------|------|
| Compose | `compose.ts` | Node 26 (no packages): seeded MIDI per part |
| Render | `render.py` | FluidSynth 2.6 + GeneralUser GS SoundFont, dry stems |
| Mix and master | `mix.py` | Pedalboard, SciPy, pyloudnorm |
| Check | `check.py` | deterministic checks, exits non-zero on failure |

## Setup (Windows)

- Python 3.13: `winget install -e --id Python.Python.3.13 --scope user`
- `python -m pip install pedalboard pyloudnorm soundfile numpy scipy`
- Into `.cache/` (git-ignored): FluidSynth's official Windows release zip unpacked to `.cache/fs/`,
  and `GeneralUser-GS.sf2` from github.com/mrbumpy409/GeneralUser-GS (free for commercial music use).

## Run

```powershell
python build.py --seed 7
```

Output in `.cache/out/`: `dollhouse-demo-loop.ogg` (the loop), `dollhouse-demo-loop-x3.ogg` (three passes back
to back, to listen for the seam), `.wav`, the stems, `mix-stats.json` and `check-report.json`.

Design and targets: the "Dollhouse Doku background music: demo plan" doc.
