# Colab: GPU fix + Blender 4.5, then render the ZERO 3D inserts and a contact sheet.
import os, subprocess, glob, sys
R = 'https://raw.githubusercontent.com/surf4code/rick-169-roman-taster/zero-first60/tools/blender/'
for f in ('gpu_egl.py', 'zero_assets.py'):
    subprocess.run(['wget', '-q', '-O', '/content/' + f, R + f], check=True)
B = '/content/blender/blender'
if not os.path.exists('/content/egl_ok'):
    out = subprocess.run([sys.executable, '-u', '/content/gpu_egl.py'], capture_output=True, text=True).stdout
    print(out[-1500:])
    if 'EEVEE_GPU_OK' not in out: raise SystemExit('GPU NOT OK - change runtime to GPU')
    open('/content/egl_ok', 'w').write('1')
only = os.environ.get('ONLY', '')
r = subprocess.run([B, '-b', '--factory-startup', '-noaudio', '-P', '/content/zero_assets.py', '--', '/content/zero_assets', only], capture_output=True, text=True)
print('\n'.join(l for l in (r.stdout + r.stderr).splitlines() if any(k in l for k in ('WROTE', 'FAILED', 'Error', 'rror:', 'ASSETS_DONE', 'Traceback', 'line '))))
subprocess.run('cd /content && rm -f zero_assets/sheet_tmp_*.jpg && python3 - <<"P"\nfrom PIL import Image\nimport glob\nfs=sorted(glob.glob("/content/zero_assets/*.png"))\nW=640;H=360;cols=3;rows=(len(fs)+cols-1)//cols\nS=Image.new("RGB",(W*cols,H*rows),(18,22,40))\nfor i,f in enumerate(fs):\n  im=Image.open(f).convert("RGBA").resize((W,H));bg=Image.new("RGBA",(W,H),(18,22,40,255));bg.alpha_composite(im);S.paste(bg.convert("RGB"),((i%cols)*W,(i//cols)*H))\nS.save("/content/zero_assets_sheet.jpg",quality=88)\nprint("SHEET",len(fs))\nP', shell=True)
subprocess.run('cd /content && rm -f zero_assets.zip && zip -qj zero_assets.zip zero_assets/*.png && ls -la zero_assets.zip', shell=True)
