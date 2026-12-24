"""render.py: renders each part's MIDI file to a dry 48 kHz stem.

The piano goes through sfizz with the Salamander Grand Piano (a real, multi-sampled Yamaha C5); the
other parts go through FluidSynth with the GeneralUser GS SoundFont. Built-in reverb and chorus are off,
so all space comes from the mixer.

Usage: python render.py [--midi .cache/out/midi] [--stems .cache/out/stems]
"""
import argparse
import subprocess
from pathlib import Path

HERE = Path(__file__).parent
CACHE = HERE / ".cache"
FLUIDSYNTH = next(CACHE.glob("fs/*/bin/fluidsynth.exe"))
SOUNDFONT = CACHE / "GeneralUser-GS.sf2"
SFIZZ = CACHE / "sfizz" / "bin" / "Release" / "sfizz_render.exe"
SAMPLE_RATE = 48000

# Parts rendered with an SFZ instrument instead of the SoundFont.
SFZ_PARTS = {"piano": "salamander"}


def sfz_for(folder: str) -> Path:
    """The main .sfz file of a downloaded instrument folder."""
    files = sorted((CACHE / folder).rglob("*.sfz"), key=lambda p: (len(p.parts), p.name))
    if not files:
        raise FileNotFoundError(f"no .sfz under {CACHE / folder}")
    return files[0]


def render_fluidsynth(midi: Path, wav: Path) -> None:
    """Renders one MIDI file to a stereo float WAV, effects off."""
    subprocess.run(
        [
            str(FLUIDSYNTH), "-n", "-i", "-q",
            "-R", "0", "-C", "0",
            "-r", str(SAMPLE_RATE), "-g", "0.5",
            "-O", "float", "-T", "wav", "-F", str(wav),
            "-o", "synth.polyphony=256",
            str(SOUNDFONT), str(midi),
        ],
        check=True,
    )


def render_sfz(midi: Path, wav: Path, sfz: Path) -> None:
    """Renders one MIDI file through an SFZ instrument with sfizz, best resampling quality."""
    subprocess.run(
        [str(SFIZZ), "--sfz", str(sfz), "--midi", str(midi), "--wav", str(wav),
         "-s", str(SAMPLE_RATE), "-q", "3", "-p", "256"],
        check=True,
        stdout=subprocess.DEVNULL,
    )


def main() -> None:
    """Renders every .mid in the MIDI folder to the stems folder."""
    ap = argparse.ArgumentParser()
    ap.add_argument("--midi", default=str(CACHE / "out" / "midi"))
    ap.add_argument("--stems", default=str(CACHE / "out" / "stems"))
    args = ap.parse_args()
    stems = Path(args.stems)
    stems.mkdir(parents=True, exist_ok=True)
    for midi in sorted(Path(args.midi).glob("*.mid")):
        wav = stems / f"{midi.stem}.wav"
        if midi.stem in SFZ_PARTS:
            sfz = sfz_for(SFZ_PARTS[midi.stem])
            render_sfz(midi, wav, sfz)
            print(f"rendered {midi.stem} (sfizz, {sfz.name})")
        else:
            render_fluidsynth(midi, wav)
            print(f"rendered {midi.stem} (FluidSynth)")


if __name__ == "__main__":
    main()
