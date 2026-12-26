# יוצר גרסה אנכית 9:16 (שורטס / סטטוס) לכל full.mp4 – רצועות בצבע הרקע למעלה ולמטה,
# כדי שהכפתורים של האפליקציה לא יסתירו את התוכן. הרצה: python3 posts/story.py <שם-הפוסט>...
import os, subprocess, sys

here = os.path.dirname(os.path.abspath(__file__))
for name in sys.argv[1:]:
    src, out = f'{here}/{name}/full.mp4', f'{here}/{name}/story.mp4'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', src, '-vf', 'pad=1080:1920:0:(oh-ih)/2:color=0x121211,format=yuv420p',
                    '-c:v', 'libx264', '-crf', '20', '-c:a', 'copy', '-movflags', '+faststart', out], check=True)
    print(out)
