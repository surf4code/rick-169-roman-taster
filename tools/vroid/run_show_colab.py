# Colab (%run): GPU EEVEE + Blender 4.5 + VRM add-on, build Akira/Lyra, then stills or frames of the ZERO VRoid showcase.
# usage: %run run_show_colab.py <sha> <stills|frames|build> [sel]
import os, subprocess, sys, glob, json, urllib.request
sha = sys.argv[1]; mode = sys.argv[2] if len(sys.argv) > 2 else 'stills'; sel = sys.argv[3] if len(sys.argv) > 3 else ''
R = 'https://raw.githubusercontent.com/surf4code/rick-169-roman-taster/%s/' % sha
W = '/content/show'; os.makedirs(W + '/vrm', exist_ok=True)
def get(p, dst):
    subprocess.run(['wget', '-q', '-O', dst, R + p], check=True)
for f in ('gpu_egl.py', 'vrm_build7.py', 'vrm_show.py', 'show_data.json', 'b2.html'):
    get('tools/vroid/' + f, W + '/' + f)
for f in ('akira', 'coat', 'lyra_s8', 'lyra_s6'):
    if not os.path.exists('%s/vrm/%s.vrm' % (W, f)):
        get('tools/vroid/vrm/%s.vrm' % f, '%s/vrm/%s.vrm' % (W, f))
B = '/content/blender/blender'
if not os.path.exists('/content/egl_ok'):
    sys.path.insert(0, W); import gpu_egl
    if not os.path.exists(B):
        v = gpu_egl.sh("curl -s https://download.blender.org/release/Blender4.5/ | grep -o 'blender-4\\.5\\.[0-9]*-linux-x64\\.tar\\.xz' | sort -V | tail -1")
        gpu_egl.sh('wget -q https://download.blender.org/release/Blender4.5/%s -O /tmp/%s && mkdir -p /content/blender && tar -xf /tmp/%s -C /content/blender --strip-components=1' % (v, v, v))
        print('BLENDER', v, os.path.exists(B))
    ok = gpu_egl.setup_egl() and gpu_egl.test(B)
    if not ok: raise SystemExit('EEVEE GPU NOT OK - use a GPU runtime')
    open('/content/egl_ok', 'w').write('1'); print('EEVEE_GPU_OK')
ZIP = W + '/vrm_addon.zip'
if not os.path.exists(ZIP):
    rel = json.load(urllib.request.urlopen('https://api.github.com/repos/saturday06/VRM-Addon-for-Blender/releases/latest'))
    u = next(a['browser_download_url'] for a in rel['assets'] if 'Extension' in a['name'] and a['name'].endswith('.zip'))
    urllib.request.urlretrieve(u, ZIP); print('ADDON', u.rsplit('/', 1)[-1])
def bl(args, env=None, keys=('rror', 'Traceback', 'line ', 'DONE', 'WROTE', 'CHAR', 'AXES', 'ANIM', 'READY', 'FALLBACK', 'COMP', 'IMPORTED', 'ROBE', 'TOOK')):
    e = dict(os.environ); e.update(env or {})
    r = subprocess.run([B, '-b', '--factory-startup', '-noaudio'] + args, capture_output=True, text=True, env=e)
    print('\n'.join(l for l in (r.stdout + r.stderr).splitlines() if any(k in l for k in keys))[-6000:])
for ch, base in (('akira', 'akira'), ('lyra', 'lyra_s8')):
    if not os.path.exists('%s/%s_v7.blend' % (W, ch)) or mode == 'build':
        bl(['-P', W + '/vrm_build7.py', '--', '%s/vrm/%s.vrm' % (W, base), W, ZIP], {'BUILD_ONLY': '1'})
if mode == 'stills':
    out = W + '/stills'; subprocess.run('rm -rf %s && mkdir -p %s' % (out, out), shell=True)
    bl(['-P', W + '/vrm_show.py', '--', W, out, 'stills', W + '/show_data.json', sel], {'SAMPLES': '32'})
    from PIL import Image, ImageDraw
    fs = sorted(glob.glob(out + '/s*.png')); w, h, cols = 640, 360, 3; rows = (len(fs) + cols - 1) // cols
    S = Image.new('RGB', (w * cols, h * rows), (10, 10, 18))
    for i, f in enumerate(fs):
        im = Image.open(f).convert('RGB').resize((w, h)); d = ImageDraw.Draw(im); d.text((10, 8), os.path.basename(f)[:-4], fill=(255, 255, 255))
        S.paste(im, ((i % cols) * w, (i // cols) * h))
    S.save(out + '/sheet.jpg', quality=90)
    for f in fs: Image.open(f).convert('RGB').save(f[:-4] + '.jpg', quality=92)
    subprocess.run('cp %s/b2.html %s/' % (W, out), shell=True)
    from IPython.display import display; display(S.resize((1500, int(1500 * S.height / S.width))))
elif mode == 'frames':
    out = W + '/frames'; os.makedirs(out, exist_ok=True)
    bl(['-P', W + '/vrm_show.py', '--', W, out, 'frames', W + '/show_data.json', sel], {'SAMPLES': '24'})
    print('N_FRAMES', len(glob.glob(out + '/f*.png')))
