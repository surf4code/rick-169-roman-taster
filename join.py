import sys,json,glob,os,subprocess
from PIL import Image,ImageDraw
r=json.load(open('request.json'))
def sheet(files,cols,w,out,qual=88):
    ims=[Image.open(f).convert('RGB') for f in files];h=round(w*ims[0].height/ims[0].width);rows=-(-len(ims)//cols);S=Image.new('RGB',(cols*w,rows*h))
    for i,(f,im) in enumerate(zip(files,ims)):
        S.paste(im.resize((w,h),Image.LANCZOS),((i%cols)*w,(i//cols)*h));n=int(''.join(c for c in os.path.basename(f) if c.isdigit()));ImageDraw.Draw(S).text(((i%cols)*w+5,(i//cols)*h+3),f'{n}  {n/60:.2f}s',fill=(255,255,0))
    S.save(out,quality=qual)
os.makedirs('res',exist_ok=True)
T=open('res/time.txt','w')
for f in sorted(glob.glob('all/log_*.txt')):
    for l in open(f):
        if 'render' in l or 'built' in l or 'TIME' in l or 'Model' in l or 'error' in l or 'EXC' in l: T.write(os.path.basename(f)[4:-4]+' '+l)
T.close()
if sys.argv[1]=='stills':
    fs=sorted(glob.glob('all/f*.jpg')+glob.glob('all/f*.png'));print(len(fs),'pictures');c=r.get('cols',2);per=c*r.get('rows',3);W=r.get('sw',960)
    for i in range(0,len(fs),per): sheet(fs[i:i+per],c,W,f'res/sheet{i//per}.jpg')
else:
    os.makedirs('movie',exist_ok=True);ps=sorted(glob.glob('all/part_*.mp4'));print(len(ps),'pieces')
    open('l.txt','w').write(''.join(f"file '{os.path.abspath(p)}'\n" for p in ps));subprocess.run('ffmpeg -v error -y -f concat -safe 0 -i l.txt -c copy movie/silent.mp4',shell=True,check=True)
    print(subprocess.run('ffprobe -v error -count_packets -show_entries stream=nb_read_packets,duration -of csv=p=0 movie/silent.mp4',shell=True,capture_output=True,text=True).stdout)
    a=r['range'][0]
    if r['h']>=1080 and not r.get('only'): # a light copy for the phone: under 29 MB, two passes
        T=(r['range'][1]-a+1)/60;b=int(min(19e6,27.0e6*8/T));x='-c:v libx264 -preset slow -pix_fmt yuv420p -x264-params aq-mode=3 -color_primaries bt709 -color_trc bt709 -colorspace bt709'
        for p,o in((1,'-f null /dev/null'),(2,'movie/small.mp4')): subprocess.run(f'ffmpeg -v error -y -i movie/silent.mp4 {x} -b:v {b} -maxrate {int(b*2.2)} -bufsize {b*2} -pass {p} {o}',shell=True,check=True)
    os.makedirs('fr',exist_ok=True);subprocess.run('ffmpeg -v error -y -i movie/silent.mp4 -vf "select=not(mod(n\\,10)),scale=480:-2" -vsync 0 -q:v 3 fr/%05d.jpg',shell=True,check=True)
    fs=sorted(glob.glob('fr/*.jpg'));fs2=[]
    for i,f in enumerate(fs): g=f'fr/f{a+i*10:05d}.jpg';os.rename(f,g);fs2.append(g)
    for i in range(0,len(fs2),32): sheet(fs2[i:i+32],4,480,f'res/strip{i//32:02d}.jpg',85)
    subprocess.run("ffmpeg -v error -i movie/silent.mp4 -vf scale=320:-2,signalstats,metadata=print:key=lavfi.signalstats.YDIF:file=res/ydif.txt -f null -",shell=True)
