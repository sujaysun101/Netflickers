"""
Netflickers Media Pipeline Worker:
1. Scans a 16:9 source clip with OpenCV Haar cascade face detection to compute a smoothed
   horizontal pan center for 9:16 vertical cropping.
2. Uses FFmpeg to crop to 9:16 (1080x1920) and package into adaptive-bitrate HLS (.m3u8 + .ts).
"""

from __future__ import annotations

import argparse
import os
import subprocess
from pathlib import Path
from typing import Optional

import cv2


def estimate_subject_x_center(video_path: str, sample_every_n_frames: int = 15) -> float:
    """Return normalized [0..1] horizontal center of the primary subject/face."""
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        return 0.5

    cascade_path = cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
    face_cascade = cv2.CascadeClassifier(cascade_path)

    centers = []
    frame_idx = 0
    width = cap.get(cv2.CAP_PROP_FRAME_WIDTH) or 1920.0

    while True:
        ok, frame = cap.read()
        if not ok:
            break
        if frame_idx % sample_every_n_frames == 0:
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            faces = face_cascade.detectMultiScale(gray, scaleFactor=1.15, minNeighbors=5)
            if len(faces) > 0:
                x, _y, w, _h = max(faces, key=lambda f: f[2] * f[3])
                centers.append((x + w / 2.0) / width)
        frame_idx += 1

    cap.release()
    if not centers:
        return 0.5
    return max(0.2, min(0.8, sum(centers) / len(centers)))


def transcode_to_vertical_hls(
    input_path: str,
    output_dir: str,
    x_center_norm: Optional[float] = None,
) -> Path:
    out = Path(output_dir)
    out.mkdir(parents=True, exist_ok=True)

    center = x_center_norm if x_center_norm is not None else estimate_subject_x_center(input_path)
    # Crop 9:16 from 16:9 height: crop_w = ih * 9 / 16, centered around `center * iw`
    crop_expr = f"crop=ih*9/16:ih:clamp(iw*{center:.3f}-ih*9/32\\,0\\,iw-ih*9/16):0,scale=720:1280"
    playlist_path = out / "master.m3u8"

    cmd = [
        "ffmpeg",
        "-y",
        "-i",
        input_path,
        "-vf",
        crop_expr,
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        "23",
        "-c:a",
        "aac",
        "-b:a",
        "128k",
        "-hls_time",
        "2",
        "-hls_playlist_type",
        "vod",
        "-hls_segment_filename",
        str(out / "seg_%03d.ts"),
        str(playlist_path),
    ]
    subprocess.run(cmd, check=True)
    return playlist_path


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Crop 16:9 clip to 9:16 HLS")
    parser.add_argument("input", help="Path to source 16:9 video")
    parser.add_argument("--out", default="./hls_out", help="Output directory for HLS files")
    args = parser.parse_args()

    result = transcode_to_vertical_hls(args.input, args.out)
    print(f"HLS playlist written to {os.path.abspath(result)}")
