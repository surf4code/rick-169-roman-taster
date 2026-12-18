# usage: bash style_colab.sh <sha>   (after run_show_colab.py <sha> build)
cd /content/show && wget -q -O style_test.py https://raw.githubusercontent.com/surf4code/rick-169-roman-taster/$1/tools/vroid/style_test.py
/content/blender/blender -b --factory-startup -noaudio -P /content/show/style_test.py -- /content/show /content/show/stills > /content/show/style.log 2>&1
grep -E "WROTE|rror|Traceback|line " /content/show/style.log | tail -20
cp /content/show/b2.html /content/show/stills/ 2>/dev/null; ls /content/show/stills
