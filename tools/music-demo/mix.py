"""mix.py: mixes and masters the dry stems into one seamless, loudness-normalised loop.

Per part: filters and EQ, a level set in LUFS, gentle compression, pan, sends to two shared reverbs
(short room, long hall with pre-delay). Strings duck slightly on the kick. No added noise. Master: glue compressor,
mono low end, soft saturation, a slightly darker top, then loudness to -18 LUFS under a -1 dBTP ceiling.
Everything is processed over pre-roll + loop, then exactly one loop is cut out, so the reverb tails of the
end are already present at the start.

Usage: python mix.py [--stems .cache/out/stems] [--out .cache/out]
"""
import argparse
import json
from pathlib import Path

import numpy as np
import pyloudnorm as pyln
import soundfile as sf
from pedalboard import Compressor, HighShelfFilter, Limiter, Pedalboard, PeakFilter, Reverb
from scipy.signal import butter, lfilter, resample_poly, sosfilt, sosfiltfilt

HERE = Path(__file__).parent
SR = 48000
TARGET_LUFS = -18.0
CEILING_DBTP = -1.0

SOFT_TOP = [("shelf", 9000, -2.5, 0.7)]

# Per part: high/low-pass (Hz), EQ moves, compressor (threshold dB, ratio, attack ms, release ms),
# mono sum, pan (-1 left .. 1 right), level (LUFS before the master), reverb sends, kick ducking.
# Version 3, generative ambient: the piano leads, the pad is a bed you barely notice, the music box a glint.
PARTS = {
    "piano": dict(hp=45, eq=[("peak", 300, -2.5, 0.9), ("peak", 3500, -2.5, 0.8), ("shelf", 10000, -1.5, 0.7)], comp=(-30, 1.8, 30, 300),
                  lufs=-21, room=0.15, hall=0.55),
    "pad": dict(hp=120, lp=7000, eq=[("peak", 400, -2.0, 0.8)], lufs=-28, hall=0.4),
    "musicbox": dict(hp=500, eq=[("peak", 3000, -4.0, 1.0)] + SOFT_TOP, pan=0.25, lufs=-31, hall=0.7),
}

ROOM = dict(room_size=0.4, damping=0.6, width=0.9)
HALL = dict(room_size=0.92, damping=0.5, width=1.0, predelay_ms=40)
ROOM_BELOW_DRY_LU = 16  # how far each reverb return sits under the dry mix
HALL_BELOW_DRY_LU = 6  # very wet: the space is half the sound in ambient music
DUCK_DB = 1.0

METER = pyln.Meter(SR)


def lufs(x: np.ndarray) -> float:
    """Integrated loudness of a (2, n) signal."""
    return METER.integrated_loudness(x.T.astype(np.float64))


def db(x: float) -> float:
    """Linear amplitude to dB (plain float, safe for JSON)."""
    return float(20 * np.log10(max(float(x), 1e-12)))


def filt(x: np.ndarray, kind: str, hz: float, order: int = 2, zero_phase: bool = False) -> np.ndarray:
    """Butterworth high- or low-pass along time."""
    sos = butter(order, hz, btype=kind, fs=SR, output="sos")
    return (sosfiltfilt if zero_phase else sosfilt)(sos, x, axis=-1).astype(np.float32)


def pan(x: np.ndarray, p: float) -> np.ndarray:
    """Constant-power balance; p = 0 leaves the signal as it is."""
    a = (p + 1) * np.pi / 4
    return x * np.array([[np.cos(a)], [np.sin(a)]], dtype=np.float32) * np.float32(np.sqrt(2))


def process_part(x: np.ndarray, s: dict, region: slice) -> np.ndarray:
    """One channel strip: filters, EQ, level, compression, pan."""
    if s.get("mono"):
        x = np.repeat(x.mean(axis=0, keepdims=True), 2, axis=0)
    if s.get("hp"):
        x = filt(x, "highpass", s["hp"], order=4)
    if s.get("lp"):
        x = filt(x, "lowpass", s["lp"], order=2)
    eq = [
        PeakFilter(cutoff_frequency_hz=f, gain_db=g, q=q) if kind == "peak"
        else HighShelfFilter(cutoff_frequency_hz=f, gain_db=g, q=q)
        for kind, f, g, q in s.get("eq", [])
    ]
    if eq:
        x = Pedalboard(eq)(x, SR)
    x = x * np.float32(10 ** ((s["lufs"] - lufs(x[:, region])) / 20))
    if s.get("comp"):
        thr, ratio, att, rel = s["comp"]
        x = Pedalboard([Compressor(threshold_db=thr, ratio=ratio, attack_ms=att, release_ms=rel)])(x, SR)
    return pan(x, s.get("pan", 0.0))


def duck_gain(kick: np.ndarray) -> np.ndarray:
    """Gain curve that dips DUCK_DB on each kick (smoothed kick envelope)."""
    env = np.abs(kick.mean(axis=0)).astype(np.float64)
    alpha = np.exp(-1 / (0.06 * SR))
    env = lfilter([1 - alpha], [1, -alpha], env)
    env = np.clip(env / (np.percentile(env, 99.5) + 1e-12), 0, 1)
    return (10 ** (-DUCK_DB * env / 20)).astype(np.float32)


def reverb(send: np.ndarray, cfg: dict) -> np.ndarray:
    """A shared reverb bus: optional pre-delay, Freeverb-style tail, return filtered 300 Hz to 8 kHz."""
    pre = int(cfg.get("predelay_ms", 0) * SR / 1000)
    if pre:
        send = np.concatenate([np.zeros((2, pre), np.float32), send[:, :-pre]], axis=1)
    wet = Pedalboard([Reverb(room_size=cfg["room_size"], damping=cfg["damping"], width=cfg["width"],
                             wet_level=1.0, dry_level=0.0)])(send, SR)
    return filt(filt(wet, "highpass", 300), "lowpass", 8000)


def true_peak_db(x: np.ndarray) -> float:
    """True peak via 4x oversampling, in chunks to keep memory low."""
    step = SR * 10
    peaks = [np.abs(resample_poly(x[:, i:i + step], 4, 1, axis=-1)).max() for i in range(0, x.shape[1], step)]
    return db(float(max(peaks)))


def write_ogg(path: Path, x: np.ndarray) -> None:
    """Writes (n, 2) audio as OGG Vorbis in small blocks (libsndfile's encoder crashes on huge writes)."""
    with sf.SoundFile(path, "w", SR, 2, format="OGG", subtype="VORBIS", compression_level=0.4) as f:
        for i in range(0, len(x), 8192):
            f.write(x[i:i + 8192])


def master(bus: np.ndarray, region: slice) -> tuple[np.ndarray, dict]:
    """Glue, mono lows, warmth, tilt, then loudness to TARGET_LUFS with a true-peak ceiling."""
    bus = bus * np.float32(10 ** ((-20 - lufs(bus[:, region])) / 20))
    before = lufs(bus[:, region])
    bus = Pedalboard([Compressor(threshold_db=-24, ratio=2, attack_ms=30, release_ms=200)])(bus, SR)
    glue_lu = before - lufs(bus[:, region])
    mid, side = (bus[0] + bus[1]) / 2, (bus[0] - bus[1]) / 2
    side = filt(side[None, :], "highpass", 160, order=4, zero_phase=True)[0]
    bus = np.stack([mid + side, mid - side])
    bus = (np.tanh(1.2 * bus) / 1.2).astype(np.float32)
    bus = Pedalboard([HighShelfFilter(cutoff_frequency_hz=12000, gain_db=-1.0, q=0.7)])(bus, SR)

    gain_db = TARGET_LUFS - lufs(bus[:, region])
    for _ in range(4):
        pre = bus * np.float32(10 ** (gain_db / 20))
        out = Pedalboard([Limiter(threshold_db=-2.0, release_ms=100)])(pre, SR)
        miss = TARGET_LUFS - lufs(out[:, region])
        if abs(miss) < 0.05:
            break
        gain_db += miss
    tp = true_peak_db(out[:, region])
    if tp > CEILING_DBTP - 0.05:
        out = out * np.float32(10 ** ((CEILING_DBTP - 0.1 - tp) / 20))
    stats = dict(glue_reduction_lu=round(glue_lu, 2), bus_peak_pre_limiter_dbfs=round(db(np.abs(pre[:, region]).max()), 2))
    return out, stats


def main() -> None:
    """Mixes the stems, masters the bus and writes the loop as WAV, OGG and a 3x preview OGG."""
    ap = argparse.ArgumentParser()
    ap.add_argument("--stems", default=str(HERE / ".cache" / "out" / "stems"))
    ap.add_argument("--meta", default=str(HERE / ".cache" / "out" / "midi" / "meta.json"))
    ap.add_argument("--out", default=str(HERE / ".cache" / "out"))
    args = ap.parse_args()
    meta = json.loads(Path(args.meta).read_text())
    bar_s = meta["beatsPerBar"] * 60 / meta["bpm"]
    start = round(meta["prerollBars"] * bar_s * SR)
    n_loop = round(meta["loopBars"] * bar_s * SR)
    total = start + n_loop
    region = slice(start, total)

    def load(name: str) -> np.ndarray:
        """A stem as (2, total): mono widened to stereo, cut or zero-padded to the render length."""
        x = sf.read(Path(args.stems) / f"{name}.wav", dtype="float32", always_2d=True)[0].T
        x = np.repeat(x, 2, axis=0) if x.shape[0] == 1 else x
        return np.pad(x, ((0, 0), (0, max(0, total - x.shape[1]))))[:, :total]
    dry = np.zeros((2, total), np.float32)
    room_send, hall_send = np.zeros_like(dry), np.zeros_like(dry)
    stem_peaks, ducking = {}, None
    for name, s in PARTS.items():
        x = process_part(load(name), s, region)
        if name == "kick":
            ducking = duck_gain(x)
        if s.get("duck"):
            x = x * ducking
        stem_peaks[name] = round(db(np.abs(x).max()), 2)
        dry += x
        room_send += x * np.float32(s.get("room", 0.0))
        hall_send += x * np.float32(s.get("hall", 0.0))
        print(f"mixed {name}")

    dry_lufs = lufs(dry[:, region])
    room = reverb(room_send, ROOM)
    hall = reverb(hall_send, HALL)
    room *= np.float32(10 ** ((dry_lufs - ROOM_BELOW_DRY_LU - lufs(room[:, region])) / 20))
    hall *= np.float32(10 ** ((dry_lufs - HALL_BELOW_DRY_LU - lufs(hall[:, region])) / 20))
    bus = dry + room + hall

    out, stats = master(bus, region)
    loop = out[:, region].T
    dest = Path(args.out)
    sf.write(dest / "dollhouse-demo-loop.wav", loop, SR, subtype="PCM_24")
    write_ogg(dest / "dollhouse-demo-loop.ogg", loop)
    write_ogg(dest / "dollhouse-demo-loop-x3.ogg", np.concatenate([loop] * 3))
    stats.update(stem_peaks_dbfs=stem_peaks, loop_samples=int(loop.shape[0]), sample_rate=SR,
                 target_lufs=TARGET_LUFS, ceiling_dbtp=CEILING_DBTP)
    (dest / "mix-stats.json").write_text(json.dumps(stats, indent=2))
    print(json.dumps(stats, indent=2))


if __name__ == "__main__":
    main()
