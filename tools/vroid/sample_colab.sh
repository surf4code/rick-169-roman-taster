# 30 s 720p preview on twos, in its own folder; the full render keeps /content/show/frames
pkill -f vrm_show.py; sleep 3; find /content/show/frames -size 0 -delete
cd /content/show; wget -q -O vrm_show.py "$1"
mkdir -p /content/show/sample
for i in 1 2; do SAMPLES=8 STEP=2 RES_PCT=67 nohup /content/blender/blender -b --factory-startup -noaudio -P vrm_show.py -- /content/show /content/show/sample frames /content/show/show_data.json 0-719 > /content/show/sm$i.log 2>&1 & sleep 30; done
