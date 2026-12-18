"""PoopZen original loops, CC0 1.0. No samples. Run with NumPy and FFmpeg."""
from pathlib import Path
import numpy as np
import subprocess, re

out = Path(__file__).resolve().parents[1] / 'audio'
rate, length = 32000, 84
t = np.arange(rate*length)/rate
tau = 2*np.pi
rng = np.random.default_rng(1284)


def noise(low, high, slope):
    # Periodic noise with smooth band limits and independent stereo detail.
    f = np.fft.rfftfreq(len(t), 1/rate)
    envelope = (f+1)**(-slope)*(1-np.exp(-(f/low)**4))/(1+(f/high)**4)
    wave = np.fft.irfft(envelope*np.exp(1j*rng.uniform(0,tau,len(f))))
    return wave/wave.std()


def air(low, high, slope):
    mid = noise(low, high, slope)
    return np.array([mid+.45*noise(low, high, slope) for _ in range(2)])


def swell(n, phase=0):
    return .5+.5*np.cos(tau*n*t/length+phase)


def write(name, stereo):
    args = ['ffmpeg','-hide_banner','-nostats','-y','-f','f32le','-ar',str(rate),'-ac','2','-i','-']
    raw = stereo.T.astype('<f4').tobytes()
    analysis = subprocess.run(args+['-af','ebur128','-f','null','-'],input=raw,capture_output=True,check=True)
    level = float(re.findall(rb'I:\s*(-?[\d.]+) LUFS',analysis.stderr)[-1])
    gain = min(10**((-24-level)/20),.65/np.max(np.abs(stereo)))
    subprocess.run(args+['-af',f'volume={gain}','-c:a','libmp3lame','-q:a','4',str(out/(name+'.mp3'))], input=raw, check=True)


write('brown-noise', air(48, 4800, 1))
write('soft-wind', air(135, 940, .53)*(.65+.25*swell(5)+.2*swell(9,1))+
      .24*air(920, 4200, .25)*(.25+swell(7,3)*swell(4)))
space = .06*air(72, 560, .7)
for i, hz in enumerate([110, 165, 220, 247, 330, 370, 494, 660]):
    for channel in range(2):
        freq = hz+(2*channel-1)*(i+1)/length
        space[channel] += np.sin(tau*freq*t+.34*swell(7+i))*(.16+swell(i%3+1,i*2.7))/(1+i*.58)
# Place the codec boundary near a quiet zero crossing in both channels.
cut = np.argmin(np.max(abs(space),axis=0)+3*np.max(abs(space-np.roll(space,1,axis=1)),axis=0))
write('deep-space', np.roll(space,-cut,axis=1))
garden = .34*air(390, 3500, .45)*(.8+.2*swell(11))
for i, (at, hz) in enumerate([(3,392),(6,587),(17,659),(24,880),(26,587),(39,440),(48,392),(51,294),(65,587),(72,440)]):
    age = (t-at)%length
    note = sum(np.sin(tau*hz*h*age)*np.exp(-age*d)*amp
               for h,d,amp in [(1,.58,1),(2.01,1.3,.28),(3.96,2.4,.09)])
    garden[i%2] += 1.7*note*(1-np.exp(-age*18))
    garden[1-i%2] += np.roll(note*(1-np.exp(-age*18)),850)
write('japanese-garden', garden)
