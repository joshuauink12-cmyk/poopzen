"""Master the credited source recordings in audio/LICENSE.txt with NumPy and FFmpeg."""
from pathlib import Path
import re
import subprocess
import sys
import numpy as np

RATE = 32000
OUTPUT = Path(__file__).resolve().parents[1] / "audio"
SOURCES = Path(sys.argv[1])


def decode(file, seconds, start=0, low=60, high=7900):
    data = subprocess.check_output([
        "ffmpeg", "-v", "error", "-ss", str(start), "-i", str(SOURCES / file),
        "-t", str(seconds), "-af", f"highpass=f={low},lowpass=f={high}",
        "-ac", "2", "-ar", str(RATE), "-f", "f32le", "-"
    ])
    return np.frombuffer(data, dtype="<f4").reshape(-1, 2).copy()


def loop_seam(samples, seconds=2):
    count = round(seconds * RATE)
    blend = ((1 - np.cos(np.linspace(0, np.pi, count))) / 2)[:, None]
    return np.concatenate([samples[count:-count],
                           samples[-count:] * (1 - blend) + samples[:count] * blend])


def level(samples, rms_db=-23, ceiling=.53):
    rms = max(float(np.sqrt(np.mean(samples**2))), 1e-5)
    gain = min(8, 10**(rms_db/20) / rms)
    # Soft peak compression reduces transients without flattening the whole soundscape.
    return ceiling * np.tanh(samples * gain / ceiling)


def match_loudness(samples, target=-24):
    """Match integrated EBU R128 loudness before the final soft limiter."""
    analysis = subprocess.run([
        "ffmpeg", "-hide_banner", "-nostats", "-f", "f32le", "-ar", str(RATE), "-ac", "2",
        "-i", "-", "-af", "ebur128", "-f", "null", "-"
    ], input=samples.astype("<f4").tobytes(), capture_output=True, check=True)
    summary = analysis.stderr.decode().split("Summary:")[-1]
    measured = float(re.search(r"I:\s*(-?[\d.]+) LUFS",summary)[1])
    amplitude = min(8,10**((target-measured)/20))
    ceiling = .48
    return ceiling * np.tanh(samples * amplitude / ceiling)


def encode(name, samples):
    subprocess.run([
        "ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(RATE), "-ac", "2",
        "-i", "-", "-c:a", "libmp3lame", "-q:a", "4", str(OUTPUT / (name + ".mp3"))
    ], input=samples.astype("<f4").tobytes(), check=True)


for name, filename, seconds, start, low, high, blend in [
    ("sacred-rain", "gentle.wav", 73, 2, 88, 6800, 3),
    ("rainy-window", "window.ogg", 76, 2, 130, 5800, 3),
    ("forest-rain", "forest.wav", 79, 2, 78, 7100, 3),
    ("midnight-storm", "thunder.ogg", 148, 18, 94, 5500, 4),
    ("natural-release", "chorus.ogg", 123, 6, 105, 7700, 3),
    ("let-it-flow", "ocean.ogg", 114, 2, 64, 6700, 4),
    ("sacred-river", "stream.wav", 94, 2, 90, 6900, 3),
    ("cozy-fire", "fire.ogg", 55, 2, 105, 5800, 2),
    ("throne-symphony", "kevin.mp3", 122, 8, 55, 9500, 4),
    ("bamboo-spirit", "flute.mp3", 130, 13, 75, 9200, 4),
    ("deep-zen", "deep.ogg", 132, 4, 55, 8900, 4),
]:
    data = decode(filename,seconds,start,low,high)
    encode(name,match_loudness(level(loop_seam(data,blend)), -25 if name == "midnight-storm" else -24))

# A real singing bowl placed sparingly over an excerpt of the licensed ambient bed.
bed = level(loop_seam(decode("deep.ogg", 94, 25), 4),-29)
bowl = level(decode("bowl.wav", 25, .6, 70, 8000), -25)
shape = np.minimum(np.linspace(0, 25, len(bowl)) * 3, 1)
shape *= np.minimum(np.linspace(25, 0, len(bowl)) / 5, 1)
for second,gain in [(2,.63),(29,.49),(55,.57),(75,.43)]:
    at = (second*RATE + np.arange(len(bowl))) % len(bed)
    bed[at] += bowl * shape[:,None] * gain
encode("inner-peace", match_loudness(level(bed,-24)))

# Original decaying resonances suggest a single water droplet without a hard attack.
t = np.arange(round(.46 * RATE)) / RATE
phase = 2*np.pi*(470*t + 850*(t - (1-np.exp(-19*t))/19))
tone = (np.sin(phase)+.28*np.sin(phase*1.63))*np.exp(-13*t)*(1-np.exp(-t*170))
right = np.roll(tone, 38)
right[:38] = 0
encode("save",np.column_stack([tone,right])*.14)
