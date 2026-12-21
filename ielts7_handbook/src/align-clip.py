import hashlib
import json
import os
import re
import subprocess
import sys
from pathlib import Path

os.environ.setdefault("HF_HOME", r"D:\Antigravity\Tools\audio-align\hf_cache")
CACHE_DIR = Path(r"D:\Antigravity\Tools\audio-align\cache")
CACHE_DIR.mkdir(parents=True, exist_ok=True)
HF_CACHE = r"D:\Antigravity\Tools\audio-align\hf_cache"

from faster_whisper import WhisperModel
import imageio_ffmpeg

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
_MODEL = None


def get_model():
    global _MODEL
    if _MODEL is None:
        print("Loading faster-whisper base.en (CPU int8)...", flush=True)
        _MODEL = WhisperModel(
            "base.en",
            device="cpu",
            compute_type="int8",
            download_root=HF_CACHE,
        )
    return _MODEL


def norm_tok(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "", s.lower())


def decode_audio_16k(mp3_path: str):
    import numpy as np
    cmd = [
        FFMPEG,
        "-nostdin",
        "-threads",
        "0",
        "-i",
        mp3_path,
        "-f",
        "s16le",
        "-ac",
        "1",
        "-acodec",
        "pcm_s16le",
        "-ar",
        "16000",
        "-loglevel",
        "error",
        "-",
    ]
    out = subprocess.check_output(cmd)
    return np.frombuffer(out, np.int16).astype(np.float32) / 32768.0


def transcribe_words(mp3_path: str):
    st = os.stat(mp3_path)
    key = hashlib.sha1(f"{mp3_path}|{st.st_size}|{int(st.st_mtime)}".encode("utf-8")).hexdigest()[:16]
    cache_file = CACHE_DIR / f"{key}.json"
    if cache_file.exists():
        return json.loads(cache_file.read_text(encoding="utf-8"))

    print(f"Transcribing {Path(mp3_path).name}...", flush=True)
    model = get_model()
    audio_np = decode_audio_16k(mp3_path)
    segments, _ = model.transcribe(
        audio_np,
        language="en",
        word_timestamps=True,
        vad_filter=True,
        beam_size=1,
    )
    words = []
    for seg in segments:
        if not seg.words:
            continue
        for w in seg.words:
            tok = norm_tok(w.word)
            if tok:
                words.append({"w": tok, "raw": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3)})
    cache_file.write_text(json.dumps(words, ensure_ascii=False), encoding="utf-8")
    print(f"Cached {len(words)} words -> {cache_file.name}", flush=True)
    return words


def find_span(words, sentence: str):
    target = [norm_tok(t) for t in re.split(r"\s+", sentence) if norm_tok(t)]
    if not target or not words:
        return None
    m = len(target)
    wtoks = [w["w"] for w in words]
    n = len(wtoks)
    best_score = 0.0
    best_span = None

    # Sliding window around target length (allow small insertion/deletion)
    win_min = max(1, m - 3)
    win_max = min(n, m + 4)
    target_set = set(target)

    for i in range(n):
        if i > 0 and wtoks[i] not in target_set and (i + 1 < n and wtoks[i + 1] not in target_set):
            continue
        for wlen in range(win_min, win_max + 1):
            j = i + wlen
            if j > n:
                break
            cand = wtoks[i:j]
            # Order-aware LCS ratio
            ti = 0
            hits = 0
            for c in cand:
                for k in range(ti, m):
                    if target[k] == c:
                        hits += 1
                        ti = k + 1
                        break
            if hits == 0:
                continue
            score = (2.0 * hits) / (m + wlen)
            # Bonus for matching first and last anchor tokens
            if cand[0] == target[0]:
                score += 0.05
            if cand[-1] == target[-1]:
                score += 0.05
            if score > best_score:
                best_score = score
                best_span = (words[i]["s"], words[j - 1]["e"], round(score, 3))

    if best_span and best_span[2] >= 0.58:
        return best_span
    return None


def slice_mp3(src_mp3: str, start_s: float, end_s: float, out_mp3: str):
    pad_s = max(0.0, start_s - 0.35)
    dur = max(0.8, (end_s + 0.45) - pad_s)
    Path(out_mp3).parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        FFMPEG,
        "-y",
        "-ss",
        f"{pad_s:.3f}",
        "-t",
        f"{dur:.3f}",
        "-i",
        src_mp3,
        "-ac",
        "1",
        "-ar",
        "22050",
        "-b:a",
        "64k",
        "-loglevel",
        "error",
        out_mp3,
    ]
    subprocess.run(cmd, check=True)


def main():
    if len(sys.argv) < 2:
        print("Usage: align-clip.py <manifest.json>", file=sys.stderr)
        sys.exit(2)
    items = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    by_src = {}
    for it in items:
        by_src.setdefault(it["sourceMp3"], []).append(it)

    ok_count = 0
    miss = []
    for src, group in by_src.items():
        words = transcribe_words(src)
        for it in group:
            span = find_span(words, it["sentence"])
            if not span:
                miss.append((it["id"], it["source"], it["sentence"]))
                print(f"MISS [{it['id']}] {it['sentence']}", flush=True)
                continue
            s, e, score = span
            slice_mp3(src, s, e, it["outMp3"])
            ok_count += 1
            print(f"OK [{it['id']}] {s:.2f}s-{e:.2f}s (score={score}) -> {Path(it['outMp3']).name}", flush=True)

    print(f"SUMMARY: {ok_count}/{len(items)} clipped, {len(miss)} missed", flush=True)
    if miss:
        sys.exit(1)


if __name__ == "__main__":
    main()
