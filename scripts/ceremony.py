"""Original PoopZen miniatures. Run from repository root with NumPy, SciPy and FFmpeg."""
from pathlib import Path
import hashlib, json, re, subprocess
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt

rate = 44100
rng = np.random.default_rng(140)
out = Path('revelation')
out.mkdir(exist_ok=True)
manifest = []
# Partial ratios and weights, attack, decay. No sampled instruments.
voices = {
    'silk': ([1,2,3,4,5], [1,.29,.12,.08,.04], .13,.52),
    'glass': ([1,2.01,3.98,5.04], [1,.23,.08,.03], .014,.32),
    'horn': ([1,2,3,4,5,6], [.75,1,.49,.21,.08,.035], .048,.25),
    'bell': ([.5,1,1.005,1.204,1.502,2,2.68,3.82,5.11], [.37,.65,.34,.15,.11,.34,.105,.08,.05], .008,.52),
    'harp': ([1,2,3.01,4.03,5.05], [1,.47,.21,.16,.09], .006,.22),
    'mist': ([1,1.498,2,3.005,4], [1,.27,.39,.2,.1], .23,.68),
    'pluck': ([1,2,3,4], [1,.46,.24,.1], .012,.105)
}

def note(voice, key, start, gain, pan=0):
    ratios, weights, attack, decay = voices[voice]
    i = round(start*rate)
    t = np.arange(len(mix)-i)/rate
    f = 440*2**((key-69)/12)
    wave = np.zeros(len(t))
    for k,(ratio,weight) in enumerate(zip(ratios,weights)):
        for detune in (-.0016,.0016):
            phase = f*ratio*((1+detune)*t + .00008*np.sin(29*t) - .0005*(1-np.exp(-36*t)))
            wave += weight*np.sin(2*np.pi*phase+rng.uniform(-1,1))*np.exp(-t*(1+.11*k)/decay)
    wave *= gain*(1-np.exp(-t/attack))**2
    mix[i:] += wave[:,None]*np.sqrt([1-pan,1+pan])

def chord(voice,keys,start,step,gain):
    for i,key in enumerate(keys):
        note(voice,key,start+step*i,gain,(-1)**i*.32)

def measure(args,raw=None):
    text = subprocess.run(['ffmpeg','-nostats','-hide_banner',*args,'-af','ebur128=peak=true','-f','null','-'],
                          input=raw,capture_output=True,check=True).stderr.decode().split('Summary:')[-1]
    return [float(re.search(k+r':\s*(-?[\d.]+)',text)[1]) for k in ('I','Peak')]

def render(name,seconds):
    global mix
    mix = np.zeros((round(rate*seconds),2))
    if name=='divine':
        chord('silk',[50,57,66,73,76],0,.04,.65)
        chord('glass',[81,85],.28,.19,.16)
    elif name=='decree':
        note('horn',53,0,.7)
        note('horn',60,.17,.56)
        chord('horn',[46,53,62,65],.39,.012,.51)
        note('harp',34,.4,1.2)
    elif name=='bell':
        note('bell',69,0,1)
        note('bell',81,.052,.13,.23)
    elif name=='discovery':
        chord('harp',[59,66,74,78,85],0,.095,.58)
        chord('silk',[50,57,66,76],.24,.015,.33)
    elif name=='cosmic':
        chord('mist',[39,46,58,65,68],0,.055,.54)
        note('glass',77,.48,.12)
    else:
        chord('pluck',[76,71,67,62],0,.067,.65)
        chord('silk',[48,55,64,71],.21,.025,.5)
        note('harp',36,.28,1.2)
        note('glass',79,.35,.3)
    t=np.arange(len(mix))/rate
    for channel in range(2):
        ir=rng.normal(size=len(t))*np.exp(-8*t)*(t>.02)
        ir=sosfilt(butter(2,5000,fs=rate,output='sos'),ir)
        ir *= .27/np.linalg.norm(ir)
        mix[:,channel]+=fftconvolve(mix.mean(axis=1),ir)[:len(t)]
    mix *= np.sin(np.clip((seconds-t)/.32,0,1)*np.pi/2)[:,None]**2
    mix /= np.max(abs(mix))
    args=['-f','f32le','-ar',str(rate),'-ac','2','-i','-']
    loud,peak=measure(args,mix.astype('<f4').tobytes())
    mix *= 10**(min(-21-loud,-4-peak)/20)
    path=out/(name+'.mp3')
    subprocess.run(['ffmpeg','-v','error','-y',*args,'-c:a','libmp3lame','-b:a','128k',str(path)],
                   input=mix.astype('<f4').tobytes(),check=True)
    loud,peak=measure(['-i',str(path)])
    manifest.append(dict(id=name,seconds=seconds,bytes=path.stat().st_size,lufs=loud,truePeakDb=peak,
                         sha256=hashlib.sha256(path.read_bytes()).hexdigest()))
    print(name,loud,peak)

for title,length in [('divine',1.94),('decree',1.62),('bell',1.88),('discovery',1.73),('cosmic',2),('drop',1.48)]:
    render(title,length)
(out/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
