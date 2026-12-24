"""build.py: one command from seed to checked OGG loop: compose (Node), render (FluidSynth), mix, check.

Usage: python build.py [--seed 7]
"""
import argparse
import shutil
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).parent


def main() -> None:
    """Runs the four steps in order and stops at the first failure."""
    ap = argparse.ArgumentParser()
    ap.add_argument("--seed", default="7")
    seed = ap.parse_args().seed
    for stale in ("midi", "stems"):  # parts can change between versions
        shutil.rmtree(HERE / ".cache" / "out" / stale, ignore_errors=True)
    steps = [
        ["node", "compose.ts", "--seed", seed, "--out", ".cache/out/midi"],
        [sys.executable, "render.py"],
        [sys.executable, "mix.py"],
        [sys.executable, "check.py"],
    ]
    for step in steps:
        print(f"\n== {step[1]}")
        subprocess.run(step, cwd=HERE, check=True)


if __name__ == "__main__":
    main()
