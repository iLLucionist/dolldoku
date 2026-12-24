"""check.py: deterministic checks for the rendered loop (the code half of the asset test; your ears are the other).

Checks: same seed gives the same MIDI, exact loop length, no click at the loop seam, loudness / true peak /
loudness range, no clipping before the limiter, mono low end, tonal balance, mono compatibility.
Exits non-zero when a check fails. Usage: python check.py
"""
import hashlib
import json
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import pyloudnorm as pyln
import soundfile as sf
from scipy.signal import butter, resample_poly, sosfilt, welch

HERE = Path(__file__).parent
OUT = HERE / ".cache" / "out"


def db(x: float) -> float:
    """Linear amplitude to dB."""
    return float(20 * np.log10(max(float(x), 1e-12)))


def midi_is_deterministic(seed: int) -> tuple[bool, str]:
    """Composes the seed again into a temp folder and compares every MIDI file's hash."""
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(["node", "compose.ts", "--seed", str(seed), "--out", tmp], cwd=HERE, check=True,
                       capture_output=True)
        digest = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
        built = {p.name: digest(p) for p in (OUT / "midi").glob("*.mid")}
        again = {p.name: digest(p) for p in Path(tmp).glob("*.mid")}
    return built == again and len(built) > 0, f"{len(built)} MIDI files, hashes {'match' if built == again else 'differ'}"


def seam(x: np.ndarray, sr: int) -> tuple[bool, str]:
    """No click: the seam step is within the track's own steps, and no high-frequency burst at the join."""
    step = np.abs(x[0] - x[-1]).max()
    typical = np.percentile(np.abs(np.diff(x, axis=0)), 99.9)
    joined = np.concatenate([x[-sr // 5:], x[: sr // 5]])
    hf = sosfilt(butter(4, 6000, "highpass", fs=sr, output="sos"), joined.mean(axis=1))[sr // 20:]
    win = int(0.002 * sr)
    rms = np.sqrt(np.convolve(hf ** 2, np.ones(win) / win, mode="valid"))
    centre = sr // 5 - sr // 20
    burst = rms[centre - win: centre + win].max() / (np.median(rms) + 1e-12)
    ok = step <= typical and burst < 2.0
    return ok, f"seam step {step:.4f} vs 99.9th pct step {typical:.4f}; HF burst at join {db(burst):+.1f} dB (< +6)"


def loudness(x: np.ndarray, sr: int, target: float, ceiling: float) -> tuple[bool, str]:
    """Integrated loudness, 4x-oversampled true peak, and an approximate loudness range (EBU 3342 style)."""
    meter = pyln.Meter(sr)
    integrated = meter.integrated_loudness(x)
    tp = db(max(np.abs(resample_poly(x[i:i + sr * 10], 4, 1, axis=0)).max() for i in range(0, len(x), sr * 10)))
    short = np.array([meter.integrated_loudness(x[i:i + 3 * sr]) for i in range(0, len(x) - 3 * sr, sr)])
    short = short[np.isfinite(short) & (short > -70)]
    short = short[short > integrated - 20]
    lra = float(np.percentile(short, 95) - np.percentile(short, 10))
    ok = abs(integrated - target) <= 1 and tp <= ceiling and lra <= 6
    return ok, f"{integrated:.1f} LUFS (target {target} ±1), true peak {tp:.2f} dBTP (≤ {ceiling}), LRA ≈ {lra:.1f} LU (≤ 6)"


def no_clipping(stats: dict) -> tuple[bool, str]:
    """Every processed stem and the bus stay under 0 dBFS before the limiter."""
    worst = max(stats["stem_peaks_dbfs"].items(), key=lambda kv: kv[1])
    bus = stats["bus_peak_pre_limiter_dbfs"]
    return worst[1] < 0 and bus < 0, f"loudest stem {worst[0]} {worst[1]} dBFS, bus before limiter {bus} dBFS"


def low_end_mono(x: np.ndarray, sr: int) -> tuple[bool, str]:
    """Below 120 Hz the side channel is at least 20 dB under the mid."""
    sos = butter(4, 120, "lowpass", fs=sr, output="sos")
    mid, side = sosfilt(sos, (x[:, 0] + x[:, 1]) / 2), sosfilt(sos, (x[:, 0] - x[:, 1]) / 2)
    ratio = db(np.sqrt(np.mean(side ** 2)) / np.sqrt(np.mean(mid ** 2)))
    return ratio < -20, f"side vs mid below 120 Hz: {ratio:.1f} dB (< -20)"


def tonal_balance(x: np.ndarray, sr: int) -> tuple[bool, str]:
    """Third-octave spectrum against its own fitted slope: no bump in 2-5 kHz (harshness) or 200-315 Hz (mud)."""
    f, p = welch(x.mean(axis=1), fs=sr, nperseg=16384)
    centres = 1000 * 2 ** (np.arange(-14, 11) / 3)  # ~40 Hz .. 10 kHz
    bands = np.array([10 * np.log10(p[(f >= c / 2 ** (1 / 6)) & (f < c * 2 ** (1 / 6))].sum() + 1e-20) for c in centres])
    fit = (centres >= 100) & (centres <= 10000)
    slope, icept = np.polyfit(np.log2(centres[fit]), bands[fit], 1)
    resid = bands - (slope * np.log2(centres) + icept)
    harsh = resid[(centres >= 2000) & (centres <= 5000)].max()
    mud = resid[(centres >= 200) & (centres <= 315)].max()
    ok = harsh < 6 and mud < 4
    return ok, f"slope {slope:.1f} dB/oct; 2-5 kHz max {harsh:+.1f} dB (< +6); 200-315 Hz max {mud:+.1f} dB (< +4)"


def correlation(x: np.ndarray) -> tuple[bool, str]:
    """Left/right correlation over the whole track (mono compatibility)."""
    r = float(np.corrcoef(x[:, 0], x[:, 1])[0, 1])
    return r > 0.3, f"L/R correlation {r:.2f} (> 0.3)"


def main() -> None:
    """Runs every check, prints a table and writes check-report.json."""
    meta = json.loads((OUT / "midi" / "meta.json").read_text())
    stats = json.loads((OUT / "mix-stats.json").read_text())
    x, sr = sf.read(OUT / "dollhouse-demo-loop.wav", dtype="float64", always_2d=True)
    expected = round(meta["loopBars"] * meta["beatsPerBar"] * 60 / meta["bpm"] * sr)
    ogg_frames = sf.info(OUT / "dollhouse-demo-loop.ogg").frames
    results = {
        "deterministic": midi_is_deterministic(meta["seed"]),
        "exact length": (len(x) == expected and ogg_frames == expected,
                         f"WAV {len(x)}, OGG {ogg_frames}, expected {expected} samples"),
        "loop seam": seam(x, sr),
        "loudness": loudness(x, sr, stats["target_lufs"], stats["ceiling_dbtp"]),
        "no clipping": no_clipping(stats),
        "low end mono": low_end_mono(x, sr),
        "tonal balance": tonal_balance(x, sr),
        "mono compatible": correlation(x),
    }
    for name, (ok, detail) in results.items():
        print(f"{'PASS' if ok else 'FAIL'}  {name:<16} {detail}")
    (OUT / "check-report.json").write_text(json.dumps({k: {"pass": bool(ok), "detail": d} for k, (ok, d) in results.items()}, indent=2))
    sys.exit(0 if all(ok for ok, _ in results.values()) else 1)


if __name__ == "__main__":
    main()
