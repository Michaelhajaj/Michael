"""Produce the whole campaign:  python main.py  [--only 1,3] [--skip-render] [--stills]"""
import argparse
import json
import subprocess
from concurrent.futures import ProcessPoolExecutor

import config as C
import qa
import video_editor as E
from scenes import VIDEOS


def render_scene(job):
    vi, i, stills_only = job
    video = VIDEOS[vi]
    with E.Renderer() as r:
        E.generate_scene_image(video, i, r)
        if not stills_only:
            E.generate_scene_video(video, i, r)
    print(f"  scene ready: {video['id']} #{i}", flush=True)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--only", help="video numbers, e.g. 1,3")
    ap.add_argument("--skip-render", action="store_true", help="reuse existing scene videos")
    ap.add_argument("--stills", action="store_true", help="only render the scene images")
    ap.add_argument("--workers", type=int, default=3)
    a = ap.parse_args()
    ids = [int(x) - 1 for x in a.only.split(",")] if a.only else range(len(VIDEOS))

    for vi in ids:
        total = sum(s["duration"] for s in VIDEOS[vi]["scenes"]) + C.END_CARD_DURATION
        assert len(VIDEOS[vi]["scenes"]) == 6 and C.MIN_DURATION <= total <= C.MAX_DURATION, VIDEOS[vi]["id"]

    if not a.stills:
        print("voice over")
        for vi in ids:
            E.generate_voiceover(VIDEOS[vi])

    if not a.skip_render:
        print("3D rendering")
        with ProcessPoolExecutor(a.workers) as pool:
            list(pool.map(render_scene, [(vi, i, a.stills) for vi in ids for i in range(1, 7)]))
    if a.stills:
        return

    print("editing and export")
    with ProcessPoolExecutor(2) as pool:
        list(pool.map(E.render_video, [VIDEOS[vi] for vi in ids]))

    if not a.only:
        qa.build_preview()
        qa.write_captions()
    qa.report()


if __name__ == "__main__":
    main()
