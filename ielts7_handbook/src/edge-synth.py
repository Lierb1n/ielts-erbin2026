import asyncio
import json
import os
import sys
import edge_tts

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8")


async def synth_one(sem: asyncio.Semaphore, item: dict, stats: dict, total: int):
    text = item["text"]
    voice = item["voice"]
    out_path = item["outPath"]
    key = item["key"]
    os.makedirs(os.path.dirname(out_path), exist_ok=True)

    if os.path.exists(out_path) and os.path.getsize(out_path) > 256:
        stats["done"] += 1
        if stats["done"] % 100 == 0 or stats["done"] == total:
            print(f"  Synthesized {stats['done']}/{total} clips...", flush=True)
        return None

    last_err = None
    for attempt in range(1, 6):
        async with sem:
            try:
                comm = edge_tts.Communicate(text, voice)
                await comm.save(out_path)
                if os.path.exists(out_path) and os.path.getsize(out_path) > 256:
                    stats["done"] += 1
                    if stats["done"] % 50 == 0 or stats["done"] == total:
                        print(f"  Synthesized {stats['done']}/{total} clips...", flush=True)
                    return None
                raise RuntimeError("Empty audio output")
            except Exception as exc:
                last_err = exc
        await asyncio.sleep(0.8 * attempt)

    return {"key": key, "text": text, "voice": voice, "error": str(last_err)}


async def main():
    if len(sys.argv) < 2:
        print("Usage: edge-synth.py <tasks.json>", file=sys.stderr)
        sys.exit(2)

    with open(sys.argv[1], "r", encoding="utf-8") as f:
        tasks = json.load(f)

    if not tasks:
        print("No synthesis tasks to run.")
        return

    sem = asyncio.Semaphore(5)
    stats = {"done": 0}
    total = len(tasks)
    results = await asyncio.gather(*(synth_one(sem, item, stats, total) for item in tasks))
    failures = [r for r in results if r is not None]
    if failures:
        print(f"ERROR: {len(failures)}/{total} items failed synthesis:", file=sys.stderr)
        for fail in failures[:10]:
            print(f"  - [{fail['voice']}] {fail['key']}: {fail['error']}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    asyncio.run(main())
