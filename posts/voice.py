# יוצר קריינות לפוסט מתוך narration.json (טקסט מנוקד). הרצה: python posts/voice.py <שם-הפוסט>
# דורש: pip install edge-tts
import json, os, shutil, subprocess, sys

d = os.path.join(os.path.dirname(os.path.abspath(__file__)), sys.argv[1])
os.makedirs(d + '/voice', exist_ok=True)
tts = os.environ.get('EDGE_TTS') or shutil.which('edge-tts')
proxy = ['--proxy', os.environ['HTTPS_PROXY']] if os.environ.get('HTTPS_PROXY') else []
for i, text in enumerate(json.load(open(d + '/narration.json', encoding='utf-8')), 1):
    subprocess.run([tts, '--voice', 'he-IL-AvriNeural', '--rate=+0%', *proxy, '--text', text, '--write-media', f'{d}/voice/{i}.mp3'], check=True)
