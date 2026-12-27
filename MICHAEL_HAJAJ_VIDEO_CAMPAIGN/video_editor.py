"""Production pipeline: voice, 3D rendering, Hebrew typography, audio and export."""
import asyncio
import base64
import io
import json
import mimetypes
import os
import re
import ssl
import subprocess
import time
import wave
from functools import lru_cache

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, features

import config as C
from scenes import VIDEOS

W, H, FPS, SR = C.VIDEO_WIDTH, C.VIDEO_HEIGHT, C.FPS, C.AUDIO_SR


class MissingAssetError(RuntimeError):
    pass


def require(*paths):
    """Fail loudly if a needed file is missing or empty."""
    bad = [str(p) for p in paths if not p.exists() or p.stat().st_size == 0]
    if bad:
        raise MissingAssetError("missing or empty files: " + ", ".join(bad))


def video_dir(video):
    d = C.ROOT / video["id"]
    for sub in ("", "scene_images", "scene_videos", "work"):
        (d / sub).mkdir(parents=True, exist_ok=True)
    return d


def ffmpeg(*args):
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *map(str, args)], check=True)


# ---------------------------------------------------------------- audio helpers
def read_wav(path):
    with wave.open(str(path)) as f:
        a = np.frombuffer(f.readframes(f.getnframes()), np.int16).astype(np.float32) / 32768
        return a.reshape(-1, f.getnchannels())


def write_wav(path, data):
    data = np.atleast_2d(data.T).T
    with wave.open(str(path), "wb") as f:
        f.setnchannels(data.shape[1])
        f.setsampwidth(2)
        f.setframerate(SR)
        f.writeframes((np.clip(data, -1, 1) * 32767).astype(np.int16).tobytes())


# ---------------------------------------------------------------- voice over
async def _tts(text, rate, mp3):
    import edge_tts
    import edge_tts.communicate as com_mod
    if os.path.exists(C.CA_BUNDLE):
        com_mod._SSL_CTX = ssl.create_default_context(cafile=C.CA_BUNDLE)
    for attempt in range(8):
        try:
            com = edge_tts.Communicate(text, C.VOICE, rate=f"{rate:+d}%", boundary="WordBoundary",
                                       proxy=os.environ.get("HTTPS_PROXY"))
            words, audio = [], bytearray()
            async for x in com.stream():
                if x["type"] == "audio":
                    audio.extend(x["data"])
                elif x["type"] == "WordBoundary":
                    words.append([x["text"], x["offset"] / 1e7, (x["offset"] + x["duration"]) / 1e7])
            if audio and words:
                mp3.write_bytes(bytes(audio))
                return words
        except Exception as e:  # the service drops connections now and then
            print(f"   tts retry {attempt + 1}: {type(e).__name__}")
        await asyncio.sleep(3 + attempt)
    raise MissingAssetError(f"no narration received for: {text}")


def generate_voiceover(video):
    """One narration file per scene, sped up only if it does not fit; plus voiceover.wav."""
    d = video_dir(video)
    result, start = [], 0.0
    full = np.zeros(int((sum(s["duration"] for s in video["scenes"]) + C.END_CARD_DURATION) * SR), np.float32)
    for i, sc in enumerate(video["scenes"], 1):
        mp3, wav, meta = (d / "work" / f"voice_{i}.{e}" for e in ("mp3", "wav", "json"))
        cached = json.loads(meta.read_text()) if meta.exists() else None
        if not (cached and cached["text"] == sc["narration"] and wav.exists()):
            rate = C.VOICE_RATE
            while True:
                words = asyncio.run(_tts(sc["narration"], rate, mp3))
                length = words[-1][2]
                if length + C.VOICE_LEAD + 0.25 <= sc["duration"]:
                    break
                if rate >= C.MAX_VOICE_RATE:
                    raise MissingAssetError(f"{video['id']} scene {i}: narration does not fit {sc['duration']}s")
                rate += 4
            ffmpeg("-i", mp3, "-af", "highpass=f=70,acompressor=threshold=-20dB:ratio=2.2:attack=8:release=180",
                   "-ar", SR, "-ac", 1, "-c:a", "pcm_s16le", wav)
            cached = {"text": sc["narration"], "rate": rate, "words": words}
            meta.write_text(json.dumps(cached, ensure_ascii=False))
        require(wav)
        a = read_wav(wav)[:, 0]
        o = int((start + C.VOICE_LEAD) * SR)
        a = a[: len(full) - o]
        full[o:o + len(a)] += a
        result.append({**cached, "start": start})
        start += sc["duration"]
    write_wav(d / "voiceover.wav", full)
    return result


# ---------------------------------------------------------------- 3D rendering
class Renderer:
    """Real-time 3D engine (three.js) running in headless Chromium, driven frame by frame."""

    def __enter__(self):
        from playwright.sync_api import sync_playwright
        self.pw = sync_playwright().start()
        kw = {"args": ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-proxy-server"]}
        if os.path.exists(C.CHROMIUM):
            kw["executable_path"] = C.CHROMIUM
        self.browser = self.pw.chromium.launch(**kw)
        self.page = self.browser.new_page(viewport={"width": W, "height": H})
        self.errors = []
        self.page.on("pageerror", lambda e: self.errors.append(str(e)))
        self.page.on("console", lambda m: m.type == "error" and self.errors.append(m.text))
        self.page.route("http://app/**", self._serve)
        self.page.goto("http://app/index.html")
        self.page.wait_for_function("window.ready === true", timeout=60000)
        return self

    def __exit__(self, *a):
        self.browser.close()
        self.pw.stop()

    @staticmethod
    def _serve(route):
        rel = route.request.url.split("http://app/")[1].split("?")[0]
        path = C.RENDERER_DIR / rel
        if not path.is_file():
            return route.fulfill(status=404)
        kind = "text/javascript" if path.suffix == ".js" else mimetypes.guess_type(str(path))[0]
        route.fulfill(body=path.read_bytes(), content_type=kind)

    def open(self, scene_id, camera):
        self.page.evaluate("([i, p]) => window.initScene(i, p)", [scene_id, {"cam": camera}])

    def frame(self, p, t):
        r = self.page.evaluate("([p, t]) => window.renderFrame(p, t)", [p, t])
        if self.errors:
            raise RuntimeError("renderer: " + self.errors[0])
        img = Image.open(io.BytesIO(base64.b64decode(r["img"].split(",")[1]))).convert("RGB")
        return img, r["labels"]


def scene_key(video, i):
    return f"v{int(video['id'][:2])}s{i}"


def add_camera_motion(scene):
    """Camera path for a scene: its keyframes plus a slow push so no shot is ever static."""
    cam = [list(k) for k in scene["camera"]]
    last = cam[-1]
    pos, tgt = np.array(last[1], float), np.array(last[2], float)
    cam[-1] = [0.93, last[1], last[2], last[3]]
    cam.append([1.0, (pos + (tgt - pos) * 0.025).tolist(), last[2], last[3]])
    return cam


def generate_scene_image(video, i, renderer, p=0.86):
    """Original still of one scene (with its annotations)."""
    sc = video["scenes"][i - 1]
    renderer.open(scene_key(video, i), add_camera_motion(sc))
    img, labels = renderer.frame(p, p * sc["duration"])
    out = video_dir(video) / "scene_images" / f"scene_{i:02d}.jpg"
    draw_labels(img, labels).save(out, quality=92)
    return out


def generate_scene_video(video, i, renderer):
    """Animate one scene: every frame is a fresh 3D render."""
    sc = video["scenes"][i - 1]
    out = video_dir(video) / "scene_videos" / f"scene_{i:02d}.mp4"
    n = round(sc["duration"] * FPS)
    renderer.open(scene_key(video, i), add_camera_motion(sc))
    tmp = out.with_suffix(".part.mp4")
    enc = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                            "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-c:v", C.VIDEO_CODEC, "-preset", "medium",
                            "-crf", "19", "-pix_fmt", "yuv420p", str(tmp)], stdin=subprocess.PIPE)
    for f in range(n):
        p = f / (n - 1)
        img, labels = renderer.frame(p, f / FPS)
        enc.stdin.write(draw_labels(img, labels).tobytes())
    enc.stdin.close()
    if enc.wait():
        raise RuntimeError(f"ffmpeg failed for {out}")
    tmp.rename(out)
    return out


# ---------------------------------------------------------------- Hebrew typography
@lru_cache(None)
def font(weight, size):
    path = C.FONT_DIR / f"Heebo-{weight}.ttf"
    require(path)
    return ImageFont.truetype(str(path), size, layout_engine=ImageFont.Layout.RAQM)


if not features.check("raqm"):
    raise RuntimeError("Pillow needs libraqm for right-to-left Hebrew")


def direction(s):
    return "ltr" if re.search("[A-Za-z]", s) and not re.search("[\u0590-\u05ff]", s) else "rtl"


def text_w(s, f):
    return f.getlength(s, direction=direction(s))


def draw_text(d, xy, s, f, fill, anchor="mm", shadow=True):
    kw = dict(font=f, anchor=anchor, direction=direction(s))
    if shadow:
        d.text((xy[0], xy[1] + 3), s, fill=(0, 0, 0, 170), **kw)
    d.text(xy, s, fill=fill, **kw)


def wrap_words(words, f, max_w):
    lines, cur = [], []
    for w in words:
        if cur and text_w(" ".join(x[0] for x in cur + [w]), f) > max_w:
            lines.append(cur)
            cur = []
        cur.append(w)
    lines.append(cur)
    # balance two lines so the second is not a lonely word
    if len(lines) == 2:
        while len(lines[0]) > len(lines[1]) + 1:
            cand = [lines[0][:-1], [lines[0][-1]] + lines[1]]
            if text_w(" ".join(x[0] for x in cand[1]), f) > max_w:
                break
            lines = cand
    return lines


def draw_rtl_line(d, words, f, cy):
    """Words are (text, is_gold); laid out right to left, centred."""
    space = f.getlength(" ")
    widths = [text_w(w, f) for w, _ in words]
    x = (W + sum(widths) + space * (len(words) - 1)) / 2
    for (w, gold), wd in zip(words, widths):
        draw_text(d, (x, cy), w, f, C.GOLD if gold else C.WHITE, anchor="rm")
        x -= wd + space


def gold_words(marked):
    out, gold = [], False
    for tok in marked.split():
        start = tok.startswith("*")
        gold = gold or start
        out.append((tok.replace("*", ""), gold))
        if re.search(r"\*[^\w]*$", tok) and not (start and tok.count("*") == 1):
            gold = False
    return out


def draw_labels(img, labels):
    """Engineering call-outs anchored to 3D points."""
    if not labels:
        return img
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    f = font(600, 40)
    for l in labels:
        a = int(255 * l["a"])
        col = {"gold": C.GOLD, "white": C.WHITE, "red": C.RED}[l["color"]]
        tw = text_w(l["text"], f)
        bw, bh = tw + 44, 68
        x, y = l["x"], l["y"]
        lx = min(max(x + l["dx"], 50 + bw / 2), W - 50 - bw / 2)
        ly = min(max(y + l["dy"], 500), 1330)
        d.line([(x, y), (lx, ly)], fill=col + (a,), width=3)
        d.ellipse([x - 8, y - 8, x + 8, y + 8], fill=col + (a,), outline=(17, 24, 32, a), width=2)
        d.rounded_rectangle([lx - bw / 2, ly - bh / 2, lx + bw / 2, ly + bh / 2], 10,
                            fill=C.BG + (int(a * .9),), outline=col + (a,), width=2)
        d.text((lx, ly), l["text"], font=f, fill=C.WHITE + (a,), anchor="mm", direction=direction(l["text"]))
    return Image.alpha_composite(img.convert("RGBA"), layer).convert("RGB")


# ---------------------------------------------------------------- subtitles
def generate_subtitles(video, voice):
    """Word-timed cues (at most two lines) from the narration; writes subtitles.srt."""
    cues = []
    for sc, v in zip(video["scenes"], voice):
        tokens = sc["narration"].split()
        words = v["words"]
        if len(tokens) != len(words):  # spread evenly if the service split differently
            a, b = words[0][1], words[-1][2]
            step = (b - a) / len(tokens)
            words = [[t, a + k * step, a + (k + 1) * step] for k, t in enumerate(tokens)]
        chunk = []
        chunks = []
        for k, (tok, w) in enumerate(zip(tokens, words)):
            chunk.append((tok, w[1], w[2]))
            left = len(tokens) - k - 1
            if (tok[-1] in ".?!" or (tok[-1] in ",:" and len(chunk) >= 3 and left > 1)
                    or len(chunk) >= 7 and left > 2):
                chunks.append(chunk)
                chunk = []
        if chunk:
            chunks.append(chunk)
        base = v["start"] + C.VOICE_LEAD
        for j, ch in enumerate(chunks):
            end = chunks[j + 1][0][1] if j + 1 < len(chunks) else ch[-1][2] + 0.45
            cues.append((base + ch[0][1], min(base + end, v["start"] + sc["duration"] - .05),
                         " ".join(t for t, _, _ in ch)))

    def ts(t):
        ms = round(t * 1000)
        return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"

    srt = "".join(f"{i}\n{ts(a)} --> {ts(b)}\n{t}\n\n" for i, (a, b, t) in enumerate(cues, 1))
    (video_dir(video) / "subtitles.srt").write_text(srt, encoding="utf-8")
    return cues


@lru_cache(None)
def subtitle_layer(text):
    f = font(600, 58)
    lines = wrap_words([(w, False) for w in text.split()], f, W - 2 * C.SIDE_MARGIN - 48)
    if len(lines) > 2:
        raise ValueError(f"subtitle needs more than two lines: {text}")
    lh = 84
    box_w = max(text_w(" ".join(w for w, _ in ln), f) for ln in lines) + 56
    top = C.SUBTITLE_BOTTOM - lh * len(lines) - 28
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([(W - box_w) / 2, top, (W + box_w) / 2, C.SUBTITLE_BOTTOM], 18, fill=C.BG + (215,))
    for i, ln in enumerate(lines):
        draw_rtl_line(d, ln, f, top + 14 + lh * i + lh / 2)
    assert (W - box_w) / 2 >= 40, f"subtitle too wide: {text}"
    return img


# ---------------------------------------------------------------- branding
@lru_cache(None)
def monogram(height):
    require(C.LOGO_PATH)
    logo = Image.open(C.LOGO_PATH).convert("RGBA")
    mark = logo.crop((0, 0, logo.width, int(logo.height * .60)))  # crown + MH, without the lettering
    mark = mark.crop(mark.getbbox())
    return mark.resize((round(mark.width * height / mark.height), height), Image.LANCZOS)


@lru_cache(None)
def shade():
    a = np.zeros((H, W), np.float32)
    y = np.arange(H, dtype=np.float32)[:, None]
    a[:] = np.maximum(np.clip((560 - y) / 340, 0, 1) * .86, np.clip((y - 1420) / 380, 0, 1) * .8)
    img = Image.new("RGBA", (W, H), C.BG + (0,))
    img.putalpha(Image.fromarray((a * 255).astype(np.uint8)))
    return img


@lru_cache(None)
def heading_layer(marked, big):
    f = font(900, 88 if big else 70)
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    mark = monogram(120)
    img.alpha_composite(mark, ((W - mark.width) // 2, 70))
    lines = wrap_words(gold_words(marked), f, W - 2 * C.SIDE_MARGIN)
    lh = 112 if big else 92
    for i, ln in enumerate(lines):
        draw_rtl_line(d, ln, f, 290 + lh * i)
    y = 290 + lh * (len(lines) - 1) + lh * .72
    d.rectangle([W / 2 - 70, y, W / 2 + 70, y + 6], fill=C.GOLD)
    return img


def with_alpha(layer, k):
    if k >= .999:
        return layer
    out = layer.copy()
    out.putalpha(layer.getchannel("A").point(lambda a: int(a * k)))
    return out


@lru_cache(None)
def end_card_layers():
    bg = Image.new("RGBA", (W, H), C.BG + (255,))
    d = ImageDraw.Draw(bg)
    for x in range(0, W, 90):
        d.line([(x, 0), (x, H)], fill=(31, 42, 54, 255))
    for y in range(0, H, 90):
        d.line([(0, y), (W, y)], fill=(31, 42, 54, 255))
    halo = Image.new("L", (W, H), 0)
    ImageDraw.Draw(halo).ellipse([90, 280, W - 90, 1560], fill=235)
    bg = Image.composite(Image.new("RGBA", (W, H), C.BG + (255,)), bg, halo.filter(ImageFilter.GaussianBlur(120)))
    d = ImageDraw.Draw(bg)
    d.rectangle([48, 48, W - 48, H - 48], outline=C.GOLD, width=3)

    def layer(fn):
        img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        fn(img, ImageDraw.Draw(img))
        return img

    def l1(img, d):
        m = monogram(300)
        img.alpha_composite(m, ((W - m.width) // 2, 250))
        draw_text(d, (W / 2, 625), "M I C H A E L   H A J A J", font(400, 40), C.GOLD)

    def l2(img, d):
        draw_text(d, (W / 2, 760), C.BUSINESS, font(900, 130), C.WHITE)
        draw_text(d, (W / 2, 900), C.TRADE, font(600, 78), C.GOLD)
        d.rectangle([W / 2 - 150, 978, W / 2 + 150, 982], fill=C.GOLD)
        draw_text(d, (W / 2, 1060), C.SERVICES, font(400, 56), C.WHITE)

    def l3(img, d):
        draw_text(d, (W / 2, 1230), C.OFFER, font(600, 52), C.GRAY)
        d.rounded_rectangle([140, 1310, W - 140, 1490], 90, fill=C.GOLD)
        draw_text(d, (W / 2, 1398), C.PHONE, font(900, 104), C.BG, shadow=False)

    return bg, [layer(l1), layer(l2), layer(l3)]


def end_card_frame(t):
    bg, layers = end_card_layers()
    img = bg.copy()
    for i, l in enumerate(layers):
        k = min(max((t - .15 - i * .35) / .5, 0), 1)
        if k > 0:
            shifted = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            shifted.paste(with_alpha(l, k), (0, int((1 - k) ** 2 * 40)))
            img.alpha_composite(shifted)
    return img.convert("RGB")


def add_branding(frame, t, video, cues):
    """Heading, logo, subtitles and scene transitions over a rendered frame."""
    start = 0.0
    for i, sc in enumerate(video["scenes"]):
        if t < start + sc["duration"] or i == 5:
            break
        start += sc["duration"]
    local = t - start
    img = Image.fromarray(frame).convert("RGBA")
    img.alpha_composite(shade())
    img.alpha_composite(with_alpha(heading_layer(sc["heading"], i == 0), min(1, .15 + local / .45) if i else 1))
    for a, b, text in cues:
        if a <= t < b:
            img.alpha_composite(subtitle_layer(text))
            break
    # dip to the background colour between scenes
    edge = min(local if i else 1, sc["duration"] - local)
    if edge < .2:
        veil = Image.new("RGBA", (W, H), C.BG + (int(235 * (1 - max(edge, 0) / .2)),))
        img.alpha_composite(veil)
    return np.asarray(img.convert("RGB"))


# ---------------------------------------------------------------- music and effects (synthesised)
def _env(n, attack, release):
    e = np.ones(n, np.float32)
    a, r = min(n, int(attack * SR)), min(n, int(release * SR))
    e[:a] *= np.linspace(0, 1, a)
    e[n - r:] *= np.linspace(1, 0, r)
    return e


def _tone(f, dur, decay=0.0, harm=()):
    t = np.arange(int(dur * SR)) / SR
    s = np.sin(2 * np.pi * f * t)
    for k, amp in harm:
        s += amp * np.sin(2 * np.pi * f * k * t)
    return (s * np.exp(-decay * t)).astype(np.float32)


def _noise(dur, lo, hi, seed=1):
    n = int(dur * SR)
    spec = np.fft.rfft(np.random.default_rng(seed).standard_normal(n))
    f = np.fft.rfftfreq(n, 1 / SR)
    spec *= np.exp(-(np.maximum(lo - f, 0) / (lo * .4 + 1)) ** 2 - (np.maximum(f - hi, 0) / (hi * .4)) ** 2)
    x = np.fft.irfft(spec, n)
    return (x / (np.abs(x).max() + 1e-9)).astype(np.float32)


def _add(buf, sig, at, gain):
    o = int(at * SR)
    if o < len(buf):
        s = sig[: len(buf) - o]
        buf[o:o + len(s)] += s * gain


def sound_effect(name, dur):
    out = np.zeros(int(dur * SR), np.float32)
    if name == "whoosh":
        s = _noise(.8, 300, 2600, 3)
        _add(out, s * np.sin(np.linspace(0, np.pi, len(s))) ** 3, .0, .20)
    elif name == "slide":
        s = _noise(.55, 500, 1800, 5)
        for k in range(3):
            _add(out, s * _env(len(s), .2, .2), .5 + k * 1.0, .07)
    elif name == "clank":
        for k in range(5):
            _add(out, _tone(720 + k * 37, .5, 11, ((2.76, .6), (5.4, .3))), .55 + k * .34, .07)
    elif name == "drill":
        t = np.arange(int(.16 * SR)) / SR
        b = (np.sign(np.sin(2 * np.pi * 190 * t)) * .3 + _noise(.16, 900, 4000, 8) * .7).astype(np.float32)
        for k in range(7):
            _add(out, b * _env(len(b), .01, .04), dur * .33 + k * .29, .07)
    elif name == "thuds":
        for k in range(int((dur - .8) / .33)):
            _add(out, _tone(92, .25, 18) + .4 * _noise(.25, 100, 900, k) * _tone(1, .25, 0, ())[:int(.25 * SR)] * 0 +
                 .25 * (_noise(.25, 100, 900, k) * np.exp(-np.arange(int(.25 * SR)) / SR * 25)).astype(np.float32), .2 + k * .33, .2)
    elif name == "click":
        _add(out, _noise(.04, 1500, 6000, 4) * _env(int(.04 * SR), .001, .03), dur * .2, .35)
    elif name == "shimmer":
        for k, f in enumerate((784, 988, 1175, 1568)):
            _add(out, _tone(f, 2.2, 1.8) * _env(int(2.2 * SR), .08, .5), dur * .45 + k * .09, .045)
    elif name == "pulse":
        for k in range(int(dur / .9)):
            _add(out, _tone(230, .45, 7) * _env(int(.45 * SR), .03, .1), .15 + k * .9, .09)
    elif name == "alert":
        for k in range(2):
            _add(out, _tone(330, .35, 6, ((1.5, .7),)), .15 + k * .28, .09)
    elif name == "crack":
        for k in range(14):
            _add(out, _noise(.03, 1200, 7000, 20 + k) * _env(int(.03 * SR), .001, .02), dur * .3 + k * .13 + (k % 3) * .03, .22)
    return out


def music_bed(dur, variant):
    """Original score: slow pad chords, soft bass pulse and a sparse motif."""
    roots = [[50, 46, 53, 48], [45, 41, 48, 43], [52, 48, 55, 50], [47, 43, 50, 45], [49, 45, 52, 47]][variant]
    hz = lambda m: 440 * 2 ** ((m - 69) / 12)
    L = np.zeros(int(dur * SR), np.float32)
    R = L.copy()
    bar = 4.0
    for b in range(int(dur / bar) + 1):
        r = roots[b % 4]
        minor = b % 4 == 0
        chord = [r, r + (3 if minor else 4), r + 7, r + 14]
        for j, m in enumerate(chord):
            for side, det in ((L, -.12), (R, .12)):
                s = _tone(hz(m) + det, bar + 1.2, 0, ((2, .18), (3, .06)))
                _add(side, s * _env(len(s), 1.3, 1.6), b * bar, .030)
        for k in range(8):
            s = _tone(hz(r - 12), .42, 8, ((2, .25),)) * _env(int(.42 * SR), .012, .08)
            for side in (L, R):
                _add(side, s, b * bar + k * .5, .060 if k % 2 == 0 else .032)
        for k, step in enumerate((0, 2, 1, 3)):
            s = _tone(hz(chord[step] + 24), .9, 4.5, ((2, .2),))
            _add(L if k % 2 else R, s, b * bar + .5 + k * 1.0, .022 if b > 0 else 0)
    st = np.stack([L, R], 1)
    st *= _env(len(st), 1.0, 2.0)[:, None]
    return st


def moving_average(x, n):
    """Centred moving average in linear time."""
    c = np.cumsum(np.concatenate([np.zeros(n // 2 + 1), x, np.zeros(n - n // 2)]), dtype=np.float64)
    return ((c[n:n + len(x)] - c[:len(x)]) / n).astype(np.float32)


def add_background_music(video, voice, out_wav):
    """Narration + ducked music + effects, loudness normalised."""
    d = video_dir(video)
    require(d / "voiceover.wav")
    vo = read_wav(d / "voiceover.wav")[:, 0]
    dur = len(vo) / SR
    music = music_bed(dur, int(video["id"][:2]) - 1)
    # duck the music while someone speaks
    level = np.sqrt(np.maximum(moving_average(vo ** 2, int(.05 * SR)), 0))
    gate = (level > .012).astype(np.float32)
    gate = np.clip(moving_average(gate, int(.45 * SR)) * 2.2, 0, 1)
    music *= (1 - .55 * gate)[: len(music), None]
    fx = np.zeros(len(vo), np.float32)
    start = 0.0
    for i, sc in enumerate(video["scenes"]):
        for name in sc["sfx"]:
            _add(fx, sound_effect(name, sc["duration"]), start, 1.0)
        if i:
            _add(fx, sound_effect("whoosh", 1.0), start - .35, .45)
        start += sc["duration"]
    _add(fx, sound_effect("shimmer", 2.5), start - .9, 1.0)
    mix = music[: len(vo)] + (vo + fx)[:, None]
    raw = out_wav.with_suffix(".raw.wav")
    write_wav(raw, mix * min(1, .97 / np.abs(mix).max()))
    target = f"loudnorm=I={C.TARGET_LUFS}:TP=-1.5:LRA=11"
    probe = subprocess.run(["ffmpeg", "-i", str(raw), "-af", target + ":print_format=json", "-f", "null", "-"],
                           capture_output=True, text=True, check=True).stderr
    m = json.loads(probe[probe.rindex("{"):probe.rindex("}") + 1])
    ffmpeg("-i", raw, "-af", target + f":measured_I={m['input_i']}:measured_TP={m['input_tp']}"
           f":measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true",
           "-ar", SR, "-c:a", "pcm_s16le", out_wav)
    raw.unlink()
    return out_wav


# ---------------------------------------------------------------- export
def make_thumbnail(video):
    d = video_dir(video)
    # a clean render (no call-outs) of the most telling moment, so nothing collides with the title
    i, p = {"01": (2, .9), "02": (1, .5), "03": (5, .9), "04": (1, .9), "05": (1, .95)}[video["id"][:2]]
    sc = video["scenes"][i - 1]
    with Renderer() as r:
        r.open(scene_key(video, i), add_camera_motion(sc))
        frame, _ = r.frame(p, p * sc["duration"])
    img = Image.new("RGBA", (W, H), C.BG + (255,))
    img.paste(frame, (0, 140))
    img.alpha_composite(shade())
    img.alpha_composite(shade())
    d_ = ImageDraw.Draw(img)
    mark = monogram(150)
    img.alpha_composite(mark, ((W - mark.width) // 2, 90))
    f = font(900, 108)
    for i, ln in enumerate(wrap_words(gold_words(video["scenes"][0]["heading"]), f, W - 160)):
        draw_rtl_line(d_, ln, f, 360 + i * 135)
    draw_text(d_, (W / 2, 1610), f"{C.BUSINESS}  |  {C.TRADE}", font(600, 52), C.WHITE)
    draw_text(d_, (W / 2, 1700), C.PHONE, font(900, 76), C.GOLD)
    img.convert("RGB").save(d / "thumbnail.jpg", quality=92)


def render_video(video):
    """Assemble with MoviePy. Refuses to export if any scene or narration is missing."""
    from moviepy import AudioFileClip, VideoClip, VideoFileClip, concatenate_videoclips
    d = video_dir(video)
    scene_files = [d / "scene_videos" / f"scene_{i:02d}.mp4" for i in range(1, 7)]
    require(*scene_files, *[d / "work" / f"voice_{i}.wav" for i in range(1, 7)], d / "voiceover.wav")
    t0 = time.time()
    voice = generate_voiceover(video)
    cues = generate_subtitles(video, voice)
    mix = add_background_music(video, voice, d / "work" / "mix.wav")

    clips = [VideoFileClip(str(p)) for p in scene_files]
    for clip, sc in zip(clips, video["scenes"]):
        if abs(clip.duration - sc["duration"]) > 2 / FPS:
            raise MissingAssetError(f"{video['id']}: scene video has wrong length, re-render it")
    body_len = sum(s["duration"] for s in video["scenes"])
    body = concatenate_videoclips(clips).with_duration(body_len)
    body = body.transform(lambda get, t: add_branding(get(t), t, video, cues))
    card = VideoClip(lambda t: np.asarray(end_card_frame(t)), duration=C.END_CARD_DURATION)
    final = concatenate_videoclips([body, card])
    audio = AudioFileClip(str(mix))
    final = final.with_audio(audio.with_duration(min(audio.duration, final.duration)))
    out = d / f"final_video.{C.OUTPUT_FORMAT}"
    final.write_videofile(str(out), fps=FPS, codec=C.VIDEO_CODEC, audio_codec=C.AUDIO_CODEC, audio_bitrate="192k",
                          preset="medium", threads=2, logger=None,
                          temp_audiofile=str(d / "work" / "tmp_audio.m4a"),
                          ffmpeg_params=["-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart"])
    for c in clips:
        c.close()
    make_thumbnail(video)
    print(f"{video['id']}: exported in {time.time() - t0:.0f}s")
    return out
