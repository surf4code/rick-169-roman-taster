import glob, os, time
fs = sorted(glob.glob('/content/show/frames/f*.png')); done = [f for f in fs if os.path.getsize(f) > 0]
print('DONE', len(done), '/ 1440', time.ctime())
if len(done) > 2:
    ts = sorted(os.path.getmtime(f) for f in done)[-20:]; print('s/frame', round((ts[-1] - ts[0]) / max(len(ts) - 1, 1), 2))
print(open('/content/show/frames.log').read()[-600:] if os.path.exists('/content/show/frames.log') else '')
