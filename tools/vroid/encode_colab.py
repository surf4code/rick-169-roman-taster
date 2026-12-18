# Colab: frames -> 1080p24 H.264 with title card + fades (no audio; the mix is muxed on the laptop).
import os, subprocess, glob, urllib.request
W = '/content/show'; F = W + '/frames'
n = len(glob.glob(F + '/f*.png')); print('FRAMES', n)
font = W + '/Cinzel.ttf'
if not os.path.exists(font):
    urllib.request.urlretrieve('https://github.com/google/fonts/raw/main/ofl/cinzel/Cinzel%5Bwght%5D.ttf', font)
dur = n / 24.0
title = ("drawtext=fontfile=%s:text='ZERO':fontsize=170:fontcolor=white:x=(w-text_w)/2:y=h*0.40-text_h/2:"
         "shadowcolor=0x6fd8ff@0.55:shadowx=0:shadowy=0:borderw=2:bordercolor=0x9fe8ff@0.35:"
         "alpha='if(lt(t,55.6),0,if(lt(t,56.8),(t-55.6)/1.2,1))'") % font
sub = ("drawtext=fontfile=%s:text='Akira  &  Lyra':fontsize=46:fontcolor=0xdfe9ff:x=(w-text_w)/2:y=h*0.40+110:"
       "alpha='if(lt(t,56.4),0,if(lt(t,57.4),(t-56.4)/1.0,1))'") % font
vf = '%s,%s,fade=t=in:st=0:d=0.8,fade=t=out:st=%.2f:d=1.0,format=yuv420p' % (title, sub, dur - 1.0)
os.makedirs(W + '/stills', exist_ok=True)
out = W + '/stills/zero_vroid_video.mp4'
r = subprocess.run(['ffmpeg', '-y', '-v', 'error', '-framerate', '24', '-i', F + '/f%04d.png', '-vf', vf, '-c:v', 'libx264', '-preset', 'slow', '-crf', '15',
                    '-profile:v', 'high', '-movflags', '+faststart', out], capture_output=True, text=True)
print(r.stderr[-2000:]); print('ENCODED', out, os.path.getsize(out) if os.path.exists(out) else 0)
