# יוצר קריינות לפוסט מתוך narration.json (טקסט מנוקד). הרצה: python posts/voice.py <שם-הפוסט>
# אפשר להקליט רק שקפים מסוימים: python posts/voice.py <שם-הפוסט> 3 7
# דורש: pip install edge-tts
import json, os, shutil, subprocess, sys, time

d = os.path.join(os.path.dirname(os.path.abspath(__file__)), sys.argv[1])
os.makedirs(d + '/voice', exist_ok=True)
tts = os.environ.get('EDGE_TTS') or shutil.which('edge-tts')
proxy = ['--proxy', os.environ['HTTPS_PROXY']] if os.environ.get('HTTPS_PROXY') else []
for i, text in enumerate(json.load(open(d + '/narration.json', encoding='utf-8')), 1):
    if sys.argv[2:] and str(i) not in sys.argv[2:]:
        continue
    # השירות מתנתק לפעמים – מנסים שוב
    for attempt in range(6):
        r = subprocess.run([tts, '--voice', 'he-IL-AvriNeural', '--rate=+18%', *proxy, '--text', text, '--write-media', f'{d}/voice/{i}.mp3', '--write-subtitles', f'{d}/voice/{i}.srt'], stderr=subprocess.DEVNULL)
        if r.returncode == 0:
            break
        time.sleep(5 * (attempt + 1))
    else:
        sys.exit(f'TTS failed on slide {i}')
