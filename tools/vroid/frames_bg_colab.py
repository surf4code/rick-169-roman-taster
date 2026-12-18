# Colab: start the full frame render in the background (resumable: existing frames are skipped).
import subprocess, os, sys
sha = sys.argv[1]; rng = sys.argv[2] if len(sys.argv) > 2 else '0-1439'
R = 'https://raw.githubusercontent.com/surf4code/rick-169-roman-taster/%s/tools/vroid/' % sha
W = '/content/show'
for f in ('vrm_show.py', 'show_data.json', 'encode_colab.py'):
    subprocess.run(['wget', '-q', '-O', W + '/' + f, R + f], check=True)
os.makedirs(W + '/frames', exist_ok=True)
cmd = 'cd %s && SAMPLES=24 nohup /content/blender/blender -b --factory-startup -noaudio -P vrm_show.py -- %s %s/frames frames %s/show_data.json %s > %s/frames.log 2>&1 &' % (W, W, W, W, rng, W)
subprocess.run(cmd, shell=True); print('STARTED', rng)
