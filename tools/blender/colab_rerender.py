# %run in Colab (GPU already set up by run_assets_colab.py): re-render the ZERO inserts at a commit and show the sheet.
import subprocess, sys, glob
sha = sys.argv[1] if len(sys.argv) > 1 else 'zero-first60'
only = sys.argv[2] if len(sys.argv) > 2 else ''
subprocess.run(['wget', '-q', '-O', '/content/zero_assets.py', 'https://raw.githubusercontent.com/surf4code/rick-169-roman-taster/%s/tools/blender/zero_assets.py' % sha], check=True)
r = subprocess.run(['/content/blender/blender', '-b', '--factory-startup', '-noaudio', '-P', '/content/zero_assets.py', '--', '/content/zero_assets', only], capture_output=True, text=True)
print('\n'.join(l for l in (r.stdout + r.stderr).splitlines() if any(k in l for k in ('WROTE', 'FAILED', 'rror:', 'Traceback', 'ASSETS_DONE'))))
from PIL import Image
fs = sorted(glob.glob('/content/zero_assets/*.png')); W, H = 640, 360; cols = 3; rows = (len(fs) + cols - 1) // cols
S = Image.new('RGB', (W * cols, H * rows), (18, 22, 40))
for i, f in enumerate(fs):
    bg = Image.new('RGBA', (W, H), (18, 22, 40, 255)); bg.alpha_composite(Image.open(f).convert('RGBA').resize((W, H)))
    S.paste(bg.convert('RGB'), ((i % cols) * W, (i // cols) * H))
S.save('/content/zero_assets_sheet.jpg', quality=88)
subprocess.run('cd /content && rm -f zero_assets.zip && zip -qj zero_assets.zip zero_assets/*.png', shell=True)
from IPython.display import display; display(S.resize((1200, int(1200 * S.height / S.width))))
