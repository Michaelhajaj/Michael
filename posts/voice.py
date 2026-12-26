# יוצר קריינות לפוסט מתוך narration.json (טקסט מנוקד). הרצה: python posts/voice.py <שם-הפוסט>
# אפשר להקליט רק שקפים מסוימים: python posts/voice.py <שם-הפוסט> 3 7
# לכל שקף נשמרים voice/N.mp3 ו-voice/N.json (זמן התחלה של כל מילה, לסנכרון האנימציה)
# דורש: pip install edge-tts
import asyncio, json, os, sys, time
import edge_tts

d = os.path.join(os.path.dirname(os.path.abspath(__file__)), sys.argv[1])
os.makedirs(d + '/voice', exist_ok=True)

async def record(i, text):
    tts = edge_tts.Communicate(text, 'en-US-BrianMultilingualNeural', rate='+12%', boundary='WordBoundary', proxy=os.environ.get('HTTPS_PROXY'))
    words = []
    with open(f'{d}/voice/{i}.mp3', 'wb') as f:
        async for c in tts.stream():
            if c['type'] == 'audio':
                f.write(c['data'])
            elif c['type'] == 'WordBoundary':
                words.append([c['offset'] / 1e7, c['text']])
    json.dump(words, open(f'{d}/voice/{i}.json', 'w', encoding='utf-8'), ensure_ascii=False)

for i, text in enumerate(json.load(open(d + '/narration.json', encoding='utf-8')), 1):
    if sys.argv[2:] and str(i) not in sys.argv[2:]:
        continue
    for attempt in range(6):  # השירות מתנתק לפעמים – מנסים שוב
        try:
            asyncio.run(record(i, text))
            break
        except Exception as e:
            print(f'slide {i}: {type(e).__name__}, retrying', file=sys.stderr)
            time.sleep(5 * (attempt + 1))
    else:
        sys.exit(f'TTS failed on slide {i}')
