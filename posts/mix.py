# מחבר את כל שקפי הפוסט לסרטון אחד (full.mp4) עם מנגינת רקע שנחלשת כשהקריין מדבר
# הרצה: python3 posts/mix.py <שם-הפוסט>
import os, subprocess, sys, tempfile

here = os.path.dirname(os.path.abspath(__file__))
post = os.path.join(here, sys.argv[1])
run = lambda *a: subprocess.run(a, check=True, capture_output=True, text=True).stdout
slides = sorted((f for f in os.listdir(post) if f[:-4].isdigit() and f.endswith('.mp4')), key=lambda f: int(f[:-4]))

with tempfile.TemporaryDirectory() as tmp:
    lst, joined, music = tmp + '/list.txt', tmp + '/joined.mp4', tmp + '/music.wav'
    open(lst, 'w').write(''.join(f"file '{post}/{f}'\n" for f in slides))
    run('ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', joined)
    d = float(run('ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', joined))
    run(sys.executable, here + '/music.py', str(d), music)
    graph = ('[0:a]asplit=2[v][key];'
             '[1:a]aformat=channel_layouts=stereo:sample_rates=48000,volume=0.3,'
             f'afade=t=in:d=1.5,afade=t=out:st={d - 2.5}:d=2.5[m];'
             '[m][key]sidechaincompress=threshold=0.03:ratio=4:release=500[d];'
             '[v][d]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[a]')
    if not run('ffprobe', '-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=index', '-of', 'csv=p=0', joined).strip():
        # אין קריינות – רק מנגינה
        graph = f'[1:a]aformat=channel_layouts=stereo:sample_rates=48000,volume=0.7,afade=t=in:d=1,afade=t=out:st={d - 2.5}:d=2.5[a]'
    run('ffmpeg', '-y', '-loglevel', 'error', '-i', joined, '-i', music, '-filter_complex', graph,
        '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', post + '/full.mp4')
    print(f'{sys.argv[1]}/full.mp4 {d:.0f}s')
