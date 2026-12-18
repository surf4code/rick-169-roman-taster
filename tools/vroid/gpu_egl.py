# Make EEVEE use the NVIDIA GPU in headless Colab/Kaggle containers.
# Containers ship only CUDA libs; EEVEE needs the NVIDIA OpenGL/EGL user-space libs
# of the SAME driver version. We pull them out of NVIDIA's own driver installer.
import os, subprocess, glob, json, time

def sh(c):
    r = subprocess.run(c, shell=True, capture_output=True, text=True)
    return (r.stdout + r.stderr).strip()

def setup_egl():
    ver = sh("nvidia-smi --query-gpu=driver_version --format=csv,noheader").splitlines()[0].strip()
    print('DRIVER', ver)
    libdir = '/usr/lib/x86_64-linux-gnu'
    if glob.glob(libdir + '/libEGL_nvidia.so.' + ver):
        print('EGL_NVIDIA already present')
    else:
        run = '/tmp/nv.run'
        for u in ['https://us.download.nvidia.com/tesla/%s/NVIDIA-Linux-x86_64-%s.run' % (ver, ver),
                  'https://us.download.nvidia.com/XFree86/Linux-x86_64/%s/NVIDIA-Linux-x86_64-%s.run' % (ver, ver)]:
            sh('wget -q -O %s %s' % (run, u))
            if os.path.exists(run) and os.path.getsize(run) > 50e6:
                print('GOT', u); break
        else:
            print('NO_DRIVER_RUN'); return False
        sh('rm -rf /tmp/nv && sh %s -x --target /tmp/nv' % run)
        n = 0
        for f in glob.glob('/tmp/nv/lib*.so.' + ver):
            dst = os.path.join(libdir, os.path.basename(f))
            if not os.path.exists(dst):
                sh('cp %s %s' % (f, dst)); n += 1
        for base in ['libEGL_nvidia', 'libGLX_nvidia', 'libGLESv2_nvidia', 'libGLESv1_CM_nvidia']:
            p = '%s/%s.so.%s' % (libdir, base, ver)
            if os.path.exists(p):
                sh('ln -sf %s %s/%s.so.0' % (p, libdir, base))
        os.makedirs('/usr/share/glvnd/egl_vendor.d', exist_ok=True)
        json.dump({"file_format_version": "1.0.0", "ICD": {"library_path": "libEGL_nvidia.so.0"}},
                  open('/usr/share/glvnd/egl_vendor.d/10_nvidia.json', 'w'))
        icd = glob.glob('/tmp/nv/nvidia_icd.json*')
        if icd:
            os.makedirs('/usr/share/vulkan/icd.d', exist_ok=True)
            txt = open(icd[0]).read().replace('__NV_VK_ICD__', 'libGLX_nvidia.so.0')
            open('/usr/share/vulkan/icd.d/nvidia_icd.json', 'w').write(txt)
        sh('ldconfig')
        print('COPIED', n)
    print(sh('apt-get install -y -qq libegl1 libgl1 libopengl0 libglvnd0 > /dev/null 2>&1; echo apt_ok'))
    return True

TEST = r'''
import bpy, time, gpu
s = bpy.context.scene
s.render.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE'
s.render.resolution_x, s.render.resolution_y = 1920, 1080
bpy.ops.mesh.primitive_monkey_add(location=(0, 0, 1.5))
bpy.ops.object.shade_smooth()
s.render.filepath = '/tmp/egl_test.png'
for i in range(2):
    t = time.time(); bpy.ops.render.render(write_still=True); print('RENDER_T', i, round(time.time() - t, 2))
print('GPU_R', gpu.platform.vendor_get(), '|', gpu.platform.renderer_get(), '|', gpu.platform.backend_type_get())
'''

def test(blender):
    open('/tmp/egl_t.py', 'w').write(TEST)
    out = sh('%s -b --factory-startup -noaudio -P /tmp/egl_t.py 2>&1' % blender)
    keep = [l for l in out.splitlines() if any(k in l for k in ('RENDER_T', 'GPU_R', 'rror', 'EGL', 'GPU', 'llvmpipe'))]
    print('\n'.join(keep[-20:]))
    return 'NVIDIA' in out.upper() and 'llvmpipe' not in out

if __name__ == '__main__':
    B = globals().get('BLENDER', '/content/blender/blender')
    if not os.path.exists(B):
        d = os.path.dirname(B)
        v = sh("curl -s https://download.blender.org/release/Blender4.5/ | grep -o 'blender-4\\.5\\.[0-9]*-linux-x64\\.tar\\.xz' | sort -V | tail -1")
        sh('wget -q https://download.blender.org/release/Blender4.5/%s -O /tmp/%s && mkdir -p %s && tar -xf /tmp/%s -C %s --strip-components=1' % (v, v, d, v, d))
        print('BLENDER', v, os.path.exists(B))
    print('--- before ---'); test(B)
    setup_egl()
    print('--- after ---'); ok = test(B)
    print('EEVEE_GPU_OK' if ok else 'EEVEE_GPU_FAIL')
