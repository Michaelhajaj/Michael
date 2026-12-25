# מנגינת רקע מקורית (נוצרת בקוד, בלי זכויות יוצרים). הרצה: python3 posts/music.py <שניות> <קובץ.wav>
import math, sys, wave
from array import array

SR = 44100
seconds, out = float(sys.argv[1]), sys.argv[2]
n = int(SR * seconds)
buf = [0.0] * n
BEAT = 60 / 84
CHORDS = [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 64]]  # Cmaj7 Am7 Fmaj7 G6

def note(midi, start, dur, vol, attack, decay):
    f = 440 * 2 ** ((midi - 69) / 12)
    s, length = int(start * SR), int(dur * SR)
    for i in range(max(0, min(length, n - s))):
        t = i / SR
        env = min(1, t / attack) * math.exp(-t / decay) * min(1, (dur - t) / 0.25)
        w = 2 * math.pi * f * t
        buf[s + i] += vol * env * (math.sin(w) + 0.25 * math.sin(2 * w) + 0.08 * math.sin(3 * w))

bar, t = 0, 0.0
while t < seconds:
    chord = CHORDS[bar % 4]
    for m in chord:
        note(m, t, BEAT * 4.3, 0.05, 0.6, 6)                 # רקע רך
    note(chord[0] - 24, t, BEAT * 4, 0.11, 0.03, 2)          # בס
    for k, idx in enumerate([0, 2, 3, 2, 1, 2, 3, 2]):       # פריטה עדינה
        note(chord[idx] + 12, t + k * BEAT / 2, 1.2, 0.07, 0.008, 0.35)
    bar, t = bar + 1, t + BEAT * 4

peak = max(map(abs, buf)) or 1
with wave.open(out, 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(array('h', (int(v / peak * 0.8 * 32767) for v in buf)).tobytes())
