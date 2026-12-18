# encode the 30 s on-twos 720p preview -> /content/show/stills/sample720.mp4
cd /content/show/sample
ls f*.png | sort > list.txt; n=$(wc -l < list.txt); echo FRAMES $n
awk '{print "file \x27" $0 "\x27\nduration 0.0833333"}' list.txt > concat.txt; tail -1 list.txt | awk '{print "file \x27" $0 "\x27"}' >> concat.txt
ffmpeg -y -v error -f concat -safe 0 -i concat.txt -vf "scale=1280:720:flags=lanczos,fps=24,fade=t=in:st=0:d=0.6,fade=t=out:st=29:d=1,format=yuv420p" -t 30 -c:v libx264 -preset slow -crf 17 -movflags +faststart /content/show/stills/sample720.mp4
ls -l /content/show/stills/sample720.mp4
