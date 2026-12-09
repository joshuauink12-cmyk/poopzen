"""Render original PoopZen soundscapes. Requires NumPy and FFmpeg with libmp3lame."""
from pathlib import Path
import subprocess
import numpy as np

RATE = 32000
ROOT = Path(__file__).resolve().parents[1] / "audio"
ROOT.mkdir(exist_ok=True)
rng = np.random.default_rng(120)
TAU = 2 * np.pi


def clock(seconds):
    return np.arange(round(seconds * RATE)) / RATE


def noise(seconds, low, high, slope=0):
    """Filter circular noise in the frequency domain so the seam has no filter transient."""
    t = clock(seconds)
    f = np.fft.rfftfreq(len(t), 1 / RATE)
    band = (1 - np.exp(-(f / low) ** 2)) * np.exp(-(f / high) ** 2)
    spectrum = np.fft.rfft(rng.normal(size=len(t))) * band / np.maximum(f, low) ** slope
    wave = np.fft.irfft(spectrum, n=len(t))
    return wave / wave.std()


def stereo(wave, seconds, low, high, width):
    side = noise(seconds, low, high) * width
    return np.column_stack((wave + side, wave - side))


def place(scene, wave, start, pan=0):
    indices = (int(start * RATE) + np.arange(len(wave))) % len(scene)
    weights = np.sqrt([(1 - pan) / 2, (1 + pan) / 2])
    scene[indices] += wave[:, None] * weights


def render(name, scene, ceiling=.55):
    scene = scene * (ceiling / max(.001, np.abs(scene).max()))
    subprocess.run([
        "ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-f", "f32le",
        "-ar", str(RATE), "-ac", "2", "-i", "-", "-c:a", "libmp3lame", "-q:a", "4",
        str(ROOT / (name + ".mp3"))
    ], input=scene.astype("<f4").tobytes(), check=True)


def rain():
    seconds = 36
    t = clock(seconds)
    drift = .9 + .09 * np.cos(TAU * t * 3 / seconds) + .05 * np.sin(TAU * t * 7 / seconds)
    scene = stereo((.54 * noise(seconds, 160, 4500, .35) +
                    .25 * noise(seconds, 80, 650, .4)) * drift, seconds, 300, 3600, .16)
    drop = clock(.035)
    for start in rng.uniform(0, seconds, 1150):
        pitch = rng.uniform(620, 2300)
        wave = np.sin(TAU * pitch * (drop - 5 * drop**2)) * np.exp(-155 * drop)
        place(scene, wave * rng.uniform(.04, .20), start, rng.uniform(-.85, .85))
    render("sacred-rain", scene)


def forest():
    seconds = 44
    t = clock(seconds)
    breeze = .57 + .21 * np.sin(TAU * t * 5 / seconds) + .17 * np.cos(TAU * t * 2 / seconds)
    scene = stereo((.8 * noise(seconds, 100, 1100, .6) + .2 * noise(seconds, 700, 3300)) *
                   breeze * .32, seconds, 250, 1500, .036)
    for start in [1.5, 5, 11.6, 14.5, 21, 28.5, 33.2, 39.5, 43]:
        pitch = rng.uniform(1550, 3300)
        pan = rng.uniform(-.8, .8)
        for syllable in range(rng.integers(2, 6)):
            chirp = clock(rng.uniform(.09, .24))
            x = chirp / chirp[-1]
            phase = TAU * np.cumsum(pitch * (.77 + .31 * np.sin(np.pi * x) + .09 * x)) / RATE
            wave = (np.sin(phase) + .15 * np.sin(2 * phase)) * np.sin(np.pi * x)**1.8
            wave *= (.88 + .12 * np.cos(TAU * chirp * 38)) * rng.uniform(.12, .29)
            place(scene, wave, start + syllable * .24, pan)
    render("natural-release", scene, .49)


def ocean():
    seconds = 42
    t = clock(seconds)
    rolling = (1 + np.cos(TAU * t * 6 / seconds + .45 * np.sin(TAU * t * 2 / seconds))) / 2
    periods = .75 + .23 * np.sin(TAU * t / seconds)
    surf = noise(seconds, 180, 4000, .35) * (.12 + rolling**2 * periods)
    swell = noise(seconds, 39, 460, .55) * (.23 + .60 * np.sqrt(rolling))
    render("let-it-flow", stereo(.42 * surf + .55 * swell, seconds, 105, 1500, .14))


def pitched(note, seconds, bowl=False):
    t = clock(seconds)
    frequency = 440 * 2**((note - 69) / 12)
    if bowl:
        ratios = [1, 2.71, 4.94, 8.19]
        strengths = [1, .40, .15, .06]
        attack = 1 - np.exp(-t * 29)
    else:
        ratios = np.arange(1, 8) * (1 + .0007 * np.arange(1, 8)**2)
        strengths = [1, .38, .23, .13, .08, .045, .023]
        attack = 1 - np.exp(-t * 190)
    wave = np.zeros_like(t)
    for index, (ratio, strength) in enumerate(zip(ratios, strengths)):
        phase = TAU * frequency * ratio * t
        beating = .78 * np.sin(phase) + .22 * np.sin(phase * 1.002)
        decay = (1.8 if bowl else 1.25) / (1 + .34 * index)
        wave += strength * beating * np.exp(-t / decay)
    tail = np.minimum(1, (seconds - t) * 2)
    return wave * attack * tail


def music():
    seconds = 48
    scene = np.zeros((len(clock(seconds)), 2))
    chords = [[48, 55, 62, 64, 67], [45, 52, 60, 64, 71], [41, 48, 57, 64, 67], [43, 50, 59, 62, 69],
              [48, 55, 60, 64, 74], [45, 52, 59, 64, 67], [41, 48, 57, 62, 69], [43, 50, 55, 62, 67]]
    for index, chord in enumerate(chords):
        for offset, note, velocity in zip([0, .10, 1.09, 2.24, 3.64], chord, [.23, .14, .21, .19, .13]):
            note_wave = pitched(note, 5) * velocity
            pan = np.clip((note - 60) / 36, -.55, .55)
            start = index * 6 + offset
            for delay, gain, position in [(0, 1, pan), (.042, .17, -pan), (.129, .12, .45), (.224, .08, -.5)]:
                place(scene, note_wave * gain, start + delay, position)
    render("throne-symphony", scene, .48)

    scene[:] = 0
    for start, note, pan, volume in [(0, 45, -.25, .6), (7.5, 52, .35, .29), (14, 57, -.2, .26),
                                     (20, 45, .05, .43), (28, 48, .3, .46), (36.2, 52, -.32, .35),
                                     (42, 57, .15, .23)]:
        wave = pitched(note, 11, bowl=True) * volume
        place(scene, wave, start, pan)
        place(scene, wave * .16, start + .20, -pan)
    render("inner-peace", scene, .47)


def effects():
    for name, notes, duration, volume in [
        ("start", [65, 69], 1.1, .29), ("complete", [67, 71, 74], 1.6, .32),
        ("inhale", [67], .52, .18), ("exhale", [62], .52, .18), ("save", [74, 79], .46, .23)
    ]:
        scene = np.zeros((len(clock(duration)), 2))
        for index, note in enumerate(notes):
            offset = index * .12
            wave = pitched(note, duration - offset, bowl=True)
            place(scene, wave, offset)
        render(name, scene, volume)
    t = clock(.62)
    phase = TAU * (99 * t - 55 * t*t + 1.1 * np.sin(23 * t))
    buzz = np.sin(phase) + .46 * np.sin(phase * 2) + .22 * np.sin(phase * 3)
    puff = noise(.62, 65, 1050, .45)
    envelope = np.sin(np.pi * t / .62)**1.3 * (.75 + .25 * np.sin(TAU * t * 17))
    scene = stereo((buzz + .42 * puff) * envelope, .62, 155, 1100, 0)
    render("fart", scene, .32)


if __name__ == "__main__":
    rain()
    forest()
    ocean()
    music()
    effects()
