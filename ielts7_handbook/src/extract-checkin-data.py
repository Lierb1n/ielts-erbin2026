#!/usr/bin/env python3
"""
Extract structured daily check-in materials from information/ into
ielts7_handbook/data/checkin-materials.json.
"""
import json
import os
import re
import fitz

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
INFO_DIR = os.path.join(ROOT, "information", "打卡资料")
OUT_PATH = os.path.join(ROOT, "ielts7_handbook", "data", "checkin-materials.json")


def clean_ws(s):
    s = (s or "").replace("\xa0", " ").replace("\u3000", " ")
    s = re.sub(r"[ \t]+", " ", s)
    return s.strip()


def extract_speaking_900():
    path = os.path.join(INFO_DIR, "口语", "《雅思口语必备900句》.pdf")
    doc = fitz.open(path)
    items = []
    cur_topic = "话题1 自己"
    buf = []

    def flush():
        if not buf:
            return
        raw = clean_ws(" ".join(buf))
        buf.clear()
        if not raw:
            return
        # Remove leading/trailing bullets or junk
        raw = raw.lstrip("•·- ").strip()
        # Split English and Chinese: find first CJK char outside parens if possible
        # Pattern: English text followed by Chinese translation
        m = re.search(r"([A-Za-z0-9\"'.,?!;:\-—()/\s’‘“”]+?)([\u4e00-\u9fff（(].*)$", raw)
        if not m:
            return
        en = clean_ws(m.group(1))
        zh = clean_ws(m.group(2))
        # Fix spaces before punctuation or inside Chinese lines
        en = re.sub(r"\s+([,.?!;:])", r"\1", en)
        en = re.sub(r"([A-Za-z])-\s+([A-Za-z])", r"\1-\2", en)
        zh = re.sub(r"(?<=[\u4e00-\u9fff，。！？；：、（）])\s+(?=[\u4e00-\u9fff，。！？；：、（）])", "", zh)
        if len(en) >= 4 and len(zh) >= 2:
            items.append({
                "id": len(items) + 1,
                "topic": cur_topic,
                "en": en,
                "zh": zh
            })

    for page in doc:
        text = page.get_text()
        for raw_line in text.splitlines():
            line = clean_ws(raw_line)
            if not line or line == "《雅思口语900 句》":
                continue
            # Topic header
            if line.startswith("\uf075") or re.match(r"^话题\s*\d+", line):
                flush()
                cur_topic = clean_ws(line.lstrip("\uf075 ").strip())
                continue
            if line.startswith("\uf06c") or line.startswith(""):
                flush()
                rest = clean_ws(line.lstrip("\uf06c "))
                if rest:
                    buf.append(rest)
            else:
                if buf:
                    buf.append(line)
                elif re.match(r"^[A-Z\"']", line):
                    buf.append(line)
    flush()
    return items


def extract_speaking_connectors():
    path = os.path.join(INFO_DIR, "口语", "雅思口语连接词汇总.pdf")
    doc = fitz.open(path)
    # Use block/column grouping on page 1
    page = doc[0]
    blocks = []
    for b in page.get_text("dict")["blocks"]:
        if b["type"] != 0:
            continue
        lines = []
        for l in b["lines"]:
            t = clean_ws("".join(s["text"] for s in l["spans"]))
            if t:
                lines.append(t)
        if lines:
            blocks.append((b["bbox"][0], b["bbox"][1], lines))
    # Known category titles in order
    cats = ["Sequence", "Addition", "Consequence", "Contrast", "Certainly",
            "Condition", "Example", "Reason", "Definition", "Time", "Summary"]
    text = page.get_text()
    # Parse by column/y using spans
    spans = []
    for b in page.get_text("dict")["blocks"]:
        if b["type"] != 0:
            continue
        for l in b["lines"]:
            t = clean_ws("".join(s["text"] for s in l["spans"]))
            if t and t not in ("COMMON CONNECTIVE WORDS", "ZIMA"):
                spans.append((l["bbox"][0], l["bbox"][1], t))
    headers = [sp for sp in spans if sp[2] in cats]
    groups = {c: [] for c in cats}
    for x, y, t in spans:
        if t in cats:
            continue
        # Find header in same column above y (allow wide column width up to 110pt)
        cand = [h for h in headers if h[1] < y and abs(h[0] - x) < 110]
        if cand:
            h = max(cand, key=lambda item: item[1])
            cleaned = clean_ws(t.lstrip("•· "))
            if cleaned:
                groups[h[2]].append(cleaned)
    result = []
    for c in cats:
        merged = []
        for x, y, t in sorted(spans, key=lambda s: (s[1], s[0])):
            if t in cats:
                continue
            cand = [h for h in headers if h[1] < y and (h[0] - 25) <= x <= (h[0] + 115)]
            if not cand:
                continue
            # Prefer horizontal closeness + nearest vertical above
            h = min(cand, key=lambda item: (abs(item[0] - x) * 2 + (y - item[1])))
            if h[2] != c:
                continue
            if t.startswith("•"):
                merged.append(clean_ws(t.lstrip("• ")))
            elif merged:
                merged[-1] = clean_ws(merged[-1] + " " + t)
        if merged:
            result.append({"category": c, "words": merged})
    return result


def extract_numbered_synonyms(rel_path):
    path = os.path.join(INFO_DIR, rel_path)
    doc = fitz.open(path)
    full_lines = []
    for page in doc:
        for line in page.get_text().splitlines():
            t = clean_ws(line)
            if not t:
                continue
            if any(skip in t for skip in ["羊驼雅思", "轻松应对努力不白费", "winielts.com", "同义替换词大总结", "雅思听力同义替换汇总"]):
                continue
            if re.match(r"^\d+\s*/\s*\d+$", t) or re.match(r"^-\s*\d+\s*-$", t):
                continue
            full_lines.append(t)
    # Join into items starting with number
    entries = []
    cur = ""
    for ln in full_lines:
        if re.match(r"^\d+\s*[.、:：\s]\s*[\u4e00-\u9fffA-Za-z]", ln) or re.match(r"^\d+\.\s*$", ln):
            if cur:
                entries.append(cur)
            cur = ln
        else:
            if cur:
                if cur.endswith("-"):
                    cur = cur[:-1] + ln
                else:
                    cur = cur + " " + ln
            else:
                cur = ln
    if cur:
        entries.append(cur)

    items = []
    for ent in entries:
        ent = re.sub(r"^\d+\s*[.、]?\s*", "", ent).strip()
        m = re.match(r"^([\u4e00-\u9fff，、；/…\s()（）]+?)[：:]\s*(.+)$", ent)
        if not m:
            m = re.match(r"^([\u4e00-\u9fff，、；/…\s()（）]+?)\s*([A-Za-z].+)$", ent)
        if not m:
            continue
        zh = clean_ws(m.group(1))
        words = clean_ws(m.group(2)).rstrip(",，")
        words = re.sub(r"\s*[,，]\s*", ", ", words)
        if zh and words:
            items.append({"id": len(items) + 1, "zh": zh, "words": words})
    return items


def extract_reading_538():
    path = os.path.join(INFO_DIR, "阅读", "阅读考点词真经538.pdf")
    doc = fitz.open(path)
    items = []
    cur_tier = 1
    tier_ranks = {1: 0, 2: 0, 3: 0}

    for page in doc:
        page_text = page.get_text()
        if "第1 类考点词" in page_text or "第 1 类考点词" in page_text:
            cur_tier = 1
        elif "第二类考点词" in page_text or "第2 类考点词" in page_text:
            cur_tier = 2
        elif "第3 类考点词" in page_text or "第三类考点词" in page_text:
            cur_tier = 3

        # Collect spans by y
        spans = []
        for b in page.get_text("dict")["blocks"]:
            if b["type"] != 0:
                continue
            for l in b["lines"]:
                for s in l["spans"]:
                    t = s["text"].strip()
                    if t:
                        spans.append((s["bbox"][0], s["bbox"][1], t))

        # Find y where table header "常考中文词义" appears if any
        header_y = 0
        for x, y, t in spans:
            if "常考中文词义" in t or "雅思阅读真题命题方式" in t:
                header_y = max(header_y, y + 10)
        # Filter spans below header and skip bottom page numbers
        table_spans = [sp for sp in spans if sp[1] > header_y and sp[1] < 785]

        # Detect word-column x range:
        # Tier 1 & 2 have rank at x ~ 105..142, word at x ~ 148..220, zh at x ~ 220..308, para at x >= 308
        # Tier 3 has word at x ~ 100..205, zh at x ~ 205..310, para at x >= 310
        word_x_min = 145 if cur_tier in (1, 2) else 95
        word_x_max = 218 if cur_tier in (1, 2) else 204
        zh_x_max = 307 if cur_tier in (1, 2) else 310

        # Anchor each row by headword span in word column
        anchors = []
        for x, y, t in sorted(table_spans, key=lambda s: (s[1], s[0])):
            if word_x_min <= x <= word_x_max and re.search(r"[A-Za-z]", t):
                # Merge same-line word spans if any
                if anchors and abs(y - anchors[-1][1]) < 4.5:
                    anchors[-1] = (anchors[-1][0], anchors[-1][1], anchors[-1][2] + " " + t)
                else:
                    anchors.append((x, y, t))

        if not anchors:
            continue

        # Assign all non-rank spans to nearest anchor vertically (within row band)
        for idx, (ax, ay, aword) in enumerate(anchors):
            y_low = (anchors[idx - 1][1] + ay) / 2 if idx > 0 else header_y
            y_high = (ay + anchors[idx + 1][1]) / 2 if idx + 1 < len(anchors) else 790
            rank_parts = []
            zh_parts = []
            para_parts = []
            for x, y, t in sorted(table_spans, key=lambda s: (round(s[1] / 6), s[0])):
                if not (y_low <= y < y_high):
                    continue
                if x < word_x_min:
                    if re.match(r"^\d+$", t):
                        rank_parts.append(t)
                elif word_x_min <= x <= word_x_max:
                    continue
                elif x < zh_x_max:
                    zh_parts.append(t)
                else:
                    para_parts.append(t)

            word = clean_ws(aword).rstrip("* ")
            if not word or word in ("考点词",):
                continue
            tier_ranks[cur_tier] += 1
            rank = int(rank_parts[0]) if rank_parts else tier_ranks[cur_tier]
            zh = clean_ws(" ".join(zh_parts))
            zh = re.sub(r"(?<=[\u4e00-\u9fff，。；、（）.])\s+(?=[\u4e00-\u9fff，。；、（）.])", "", zh)
            zh = re.sub(r"([a-z])\s*\.\s*", r"\1. ", zh)
            para = clean_ws(" ".join(para_parts))
            para = re.sub(r"\s*,\s*", ", ", para)
            para = re.sub(r"\s+([,;])", r"\1", para)
            items.append({
                "id": len(items) + 1,
                "tier": cur_tier,
                "rank": rank,
                "word": word,
                "zh": zh,
                "paraphrases": para
            })
    return items


def extract_reading_long50():
    path = os.path.join(INFO_DIR, "阅读", "雅思50句长难句分析(题+答案）.pdf")
    doc = fitz.open(path)
    lines = []
    for page in doc:
        for ln in page.get_text().splitlines():
            t = clean_ws(ln)
            if t and t != "阅读长难句":
                lines.append(t)

    # Track Day markers and split by numbered items 1..50
    items = []
    cur_day = "Day 1"
    blocks = []
    cur_block = None

    for ln in lines:
        if ln == "严禁复制":
            continue
        ln = ln.replace("严禁复制", "").strip()
        if not ln:
            continue
        if re.match(r"^Day\s*\d+$", ln, re.I):
            cur_day = ln
            continue
        m = re.match(r"^(\d{1,2})\.\s*([A-Z\"'].*)$", ln)
        if m and 1 <= int(m.group(1)) <= 50 and (not cur_block or "【" in "\n".join(cur_block["lines"])):
            if cur_block:
                blocks.append(cur_block)
            cur_block = {"num": len(blocks) + 1, "day": cur_day, "lines": [m.group(2)]}
        elif cur_block:
            cur_block["lines"].append(ln)
    if cur_block:
        blocks.append(cur_block)

    for b in blocks:
        body = "\n".join(b["lines"])
        tags = []
        for tag in ("【单词】", "【结构】", "【翻译】"):
            m_tag = re.search(re.escape(tag), body)
            if m_tag:
                tags.append((m_tag.start(), m_tag.end(), tag))
        tags.sort()
        if not tags:
            continue
        en = clean_ws(body[:tags[0][0]].replace("\n", " "))
        sec = {}
        for i, (st, ed, tag) in enumerate(tags):
            nx = tags[i + 1][0] if i + 1 < len(tags) else len(body)
            sec[tag] = body[ed:nx].strip()
        vocab = clean_ws(sec.get("【单词】", "").replace("\n", " ； "))
        struct_raw = sec.get("【结构】", "")
        struct_lines = [clean_ws(x) for x in struct_raw.splitlines() if clean_ws(x)]
        struct_clean = []
        for sl in struct_lines:
            if en[:25].lower() in sl.lower() and len(sl) > 35 and not any("\u4e00" <= c <= "\u9fff" for c in sl):
                continue
            struct_clean.append(sl)
        structure = "\n".join(struct_clean)
        zh = clean_ws(sec.get("【翻译】", "").replace("\n", ""))
        items.append({
            "id": b["num"],
            "day": b["day"],
            "en": en,
            "vocab": vocab,
            "structure": structure,
            "zh": zh
        })
    return items


def extract_writing_trans100():
    path = os.path.join(INFO_DIR, "写作", "100句翻译 -答案.doc")
    raw = open(path, "rb").read().decode("utf-16le", errors="ignore")
    lines = []
    for l in raw.split("\r"):
        s = l.strip()
        if len(s) < 2:
            continue
        if any(ord(c) < 32 and c not in "\t\n" for c in s):
            continue
        # Reject OLE2 binary junk outside standard Unicode/CJK/fullwidth ranges
        if any(0xD800 <= ord(c) <= 0xF8FF or ord(c) > 0xFFEF for c in s):
            continue
        if any("\u4e00" <= c <= "\u9fff" or "a" <= c.lower() <= "z" for c in s):
            lines.append(clean_ws(s))

    # Also read prompt-only doc as fallback for Chinese prompts
    q_path = os.path.join(INFO_DIR, "写作", "100句翻译.doc")
    q_raw = open(q_path, "rb").read().decode("utf-16le", errors="ignore")
    q_map = {}
    for l in q_raw.split("\r"):
        s = clean_ws(l)
        m = re.match(r"^翻译\s*(\d+)\s*[：:]\s*(.+)$", s)
        if m:
            q_map[int(m.group(1))] = m.group(2)

    groups = {}
    cur_id = None
    for ln in lines:
        m = re.match(r"^翻译\s*(\d+)\s*[：:]\s*(.*)$", ln)
        if m:
            cur_id = int(m.group(1))
            if cur_id not in groups:
                groups[cur_id] = {"zh": clean_ws(m.group(2)), "lines": []}
            continue
        if cur_id is not None:
            groups[cur_id]["lines"].append(ln)

    items = []
    for num in sorted(groups.keys()):
        g = groups[num]
        zh = g["zh"] or q_map.get(num, "")
        correct = []
        expanded = []
        structure = []
        notes = []
        mode = None
        for ln in g["lines"]:
            if re.match(r"^正确的句子\s*[：:]", ln):
                mode = "correct"
                val = clean_ws(re.sub(r"^正确的句子\s*[：:]\s*", "", ln))
                if val:
                    correct.append(val)
            elif re.match(r"^错误的句子\s*[：:]", ln) or re.match(r"^错误\s*\d*\s*[：: ]", ln):
                mode = "wrong"
            elif re.match(r"^句子结构\s*[：:]", ln):
                mode = "structure"
                val = clean_ws(re.sub(r"^句子结构\s*[：:]\s*", "", ln))
                if val:
                    structure.append(val)
            elif re.match(r"^(?:可以用|可扩充|扩展|扩充|参考扩充|高分表达|地道表达)", ln) or "扩充" in ln[:12]:
                mode = "expanded"
                val = clean_ws(re.sub(r"^[^：:]+[：:]\s*", "", ln)) if "：" in ln[:15] or ":" in ln[:15] else ln
                if val and val != ln or ("：" not in ln[:15] and ":" not in ln[:15]):
                    if re.search(r"[A-Za-z]{3,}", val):
                        expanded.append(val)
            elif re.match(r"^(?:注|注意|提示|语法|词汇)\s*[：:]", ln):
                mode = "note"
                val = clean_ws(re.sub(r"^[^：:]+[：:]\s*", "", ln))
                if val:
                    notes.append(val)
            else:
                if mode == "correct":
                    correct.append(ln)
                elif mode == "expanded":
                    expanded.append(ln)
                elif mode == "structure":
                    structure.append(ln)
                elif mode == "note":
                    notes.append(ln)
                elif re.search(r"[A-Za-z]{4,}", ln) and mode != "wrong":
                    if not correct:
                        correct.append(ln)
                    else:
                        expanded.append(ln)
        items.append({
            "id": num,
            "zh": zh,
            "correct": " / ".join(correct),
            "expanded": " ".join(expanded),
            "structure": " ".join(structure),
            "note": " ".join(notes)
        })
    return items


def extract_writing_task2_expr():
    path = os.path.join(INFO_DIR, "写作", "雅思大作文常用表达.pdf")
    doc = fitz.open(path)
    items = []
    cur_cat = "常用连词"
    for page in doc:
        for raw_ln in page.get_text().splitlines():
            ln = clean_ws(raw_ln)
            if not ln or ln == "大作文常用表达":
                continue
            if re.match(r"^\d+$", ln):
                continue
            # Category headers
            if ln in ("常用连词", "十六大常用表达法") or re.match(r"^[一二三四五六七八九十]+[：:]", ln) or re.match(r"^[\)）]\s*表示", ln):
                cur_cat = clean_ws(ln.lstrip(")）z "))
                continue
            if ln == "z":
                continue
            if ln.startswith(")") or re.match(r"^\d+\)", ln) or re.match(r"^[（(]\d+[）)]", ln) or re.match(r"^第.+关系[：:]", ln) or len(ln) >= 12:
                txt = clean_ws(ln.lstrip(")） "))
                if items and not re.match(r"^(\d+[\)）、.]|[（(]\d+[）)]|第.+关系|表示)", ln) and len(txt) < 40 and not items[-1]["text"].endswith((".", "。", "…")):
                    items[-1]["text"] = clean_ws(items[-1]["text"] + " " + txt)
                else:
                    items.append({"id": len(items) + 1, "category": cur_cat, "text": txt})
    return items


def dedup_faux_bold_page(page):
    """Deduplicate PDF pages where bold words/letters are drawn 4x at slight offsets."""
    chars = []
    raw = page.get_text("rawdict")
    for b in raw["blocks"]:
        if b["type"] != 0:
            continue
        for l in b["lines"]:
            for s in l["spans"]:
                for ch in s.get("chars", []):
                    c = ch.get("c", "")
                    x0, y0, x1, y1 = ch["bbox"]
                    if not c:
                        continue
                    chars.append((x0, y0, x1, y1, c))
    # Sort top-to-bottom, left-to-right
    chars.sort(key=lambda k: (round(k[1] / 5.0), k[0]))
    kept = []
    for x0, y0, x1, y1, c in chars:
        dup = False
        for kx0, ky0, kx1, ky1, kc in kept[-12:]:
            if kc == c and abs(x0 - kx0) < 3.5 and abs(y0 - ky0) < 3.5:
                dup = True
                break
        if not dup:
            kept.append((x0, y0, x1, y1, c))

    # Group into lines by y0
    lines = []
    cur = []
    cur_y = None
    for ch in sorted(kept, key=lambda k: (round(k[1] / 5.0), k[0])):
        if cur_y is None or abs(ch[1] - cur_y) > 5.0:
            if cur:
                lines.append(cur)
            cur = [ch]
            cur_y = ch[1]
        else:
            cur.append(ch)
    if cur:
        lines.append(cur)

    out_lines = []
    for line in lines:
        line.sort(key=lambda k: k[0])
        buf = []
        prev_x1 = None
        for x0, y0, x1, y1, c in line:
            if prev_x1 is not None and x0 - prev_x1 > 2.2:
                if not (buf and buf[-1] == " "):
                    buf.append(" ")
            buf.append(c)
            prev_x1 = x1
        s = clean_ws("".join(buf))
        if s:
            out_lines.append(s)
    return out_lines


def extract_writing_task1_expr():
    path = os.path.join(INFO_DIR, "写作", "雅思小作文常用表达.pdf")
    doc = fitz.open(path)
    all_lines = []
    for page in doc:
        all_lines.extend(dedup_faux_bold_page(page))

    items = []
    cur_cat = "陈述数据、情况"
    cur_item = ""

    def flush():
        nonlocal cur_item
        t = clean_ws(cur_item)
        if t and len(t) > 3:
            # Fix accidental double-word artifacts if any
            t = re.sub(r"\b([A-Za-z]{2,14})\s+\1\b", r"\1", t)
            t = re.sub(r"\s+([,.?!;:])", r"\1", t)
            items.append({"id": len(items) + 1, "category": cur_cat, "text": t})
        cur_item = ""

    for ln in all_lines:
        if ln == "雅思小作文万能句式、词汇总结：":
            continue
        if re.match(r"^[一二三四五六七八九十]+[\s、]?(?:陈述|表示|对比|转折|结尾|起伏)", ln) or re.match(r"^\d+\s*[)）]在曲线图", ln) or re.match(r"^[（(]?\d+[）)]\s*(?:流程图|动词型|名词型)", ln):
            flush()
            cur_cat = clean_ws(ln)
            continue
        if re.match(r"^(\d+[.)）、]|[(（]\d+[)）])", ln):
            flush()
            cur_item = ln
        elif ln.startswith("(") and not cur_item:
            cur_item = ln
        else:
            if cur_item:
                cur_item += " " + ln
            else:
                cur_item = ln
    flush()
    return items


def extract_writing_paraphrase():
    path = os.path.join(INFO_DIR, "写作", "Task 2 常用替换词.pdf")
    doc = fitz.open(path)
    items = []
    cur_pos = "名词 n."
    for page in doc:
        spans = []
        for b in page.get_text("dict")["blocks"]:
            if b["type"] != 0:
                continue
            for l in b["lines"]:
                for s in l["spans"]:
                    t = clean_ws(s["text"])
                    if t:
                        spans.append((s["bbox"][0], s["bbox"][1], t))
        # Group spans into y-rows (tolerance 8pt so multi-line cells stay together or merge cleanly)
        # First detect POS headers and Basic/Intermediate/Advanced rows
        spans.sort(key=lambda k: (k[1], k[0]))
        rows = []
        for sp in spans:
            if sp[2] in ("羊驼教育Harris", "TASK2", "常见词汇替换表") or "Basic" in sp[2] or "Intermediate" in sp[2] or "Advanced" in sp[2] or sp[2] == "分":
                continue
            if re.match(r"^(名词|动词|副词|形容词|连词|介词|短语)\s*[a-z.]*$", sp[2]) or sp[2] in ("n.", "v.", "adv.", "adj.", "conj.", "prep.", "phrase"):
                # POS header
                if rows and abs(sp[1] - rows[-1]["y"]) < 6 and rows[-1]["is_pos"]:
                    rows[-1]["pos"] = clean_ws(rows[-1]["pos"] + " " + sp[2])
                else:
                    rows.append({"y": sp[1], "is_pos": True, "pos": sp[2], "cells": []})
                continue
            # Check if x < 105 (row number)
            if sp[0] < 105 and re.match(r"^\d+$", sp[2]):
                rows.append({"y": sp[1], "is_pos": False, "num": int(sp[2]), "cells": []})
            else:
                # Attach to closest non-pos row in y (within 14pt)
                cand = [r for r in rows if not r.get("is_pos") and abs(r["y"] - sp[1]) < 15]
                if cand:
                    best = min(cand, key=lambda r: abs(r["y"] - sp[1]))
                    best["cells"].append(sp)

        for r in rows:
            if r.get("is_pos"):
                cur_pos = r["pos"]
                continue
            basic = []
            mid = []
            adv = []
            for x, y, t in sorted(r["cells"], key=lambda c: (c[1], c[0])):
                if x < 225:
                    basic.append(t)
                elif x < 365:
                    mid.append(t)
                else:
                    adv.append(t)
            b_str = clean_ws(" ".join(basic))
            m_str = clean_ws(" ".join(mid))
            a_str = clean_ws(" ".join(adv))
            if b_str or m_str or a_str:
                items.append({
                    "id": len(items) + 1,
                    "pos": cur_pos,
                    "basic": b_str,
                    "mid": m_str,
                    "adv": a_str
                })
    return items


def extract_simon_task2():
    path = os.path.join(INFO_DIR, "写作", "雅思考官Simon写作大作文9分范文合集.pdf")
    doc = fitz.open(path)
    full = "\n".join(page.get_text() for page in doc)
    # Split by headers like "雅思写作考官范文之..." or numbered "1. 题目："
    parts = re.split(r"(?=雅思写作考官范文之)", full)
    items = []
    for p in parts:
        p = p.strip()
        if not p or "题目：" not in p:
            continue
        lines = [clean_ws(x) for x in p.splitlines() if clean_ws(x)]
        title = lines[0]
        # Find 范文：
        rest = "\n".join(lines[1:])
        m = re.search(r"^\d+[.、]?\s*题目[：:]\s*(.+?)\s*范文[：:]\s*(.+)$", rest, re.S)
        if not m:
            continue
        prompt = clean_ws(m.group(1).replace("\n", " "))
        # Keep paragraphs in essay
        essay_raw = m.group(2).strip()
        # Rejoin soft-wrapped lines inside paragraphs: keep break when line ends with punctuation and next starts uppercase
        essay_lines = [clean_ws(x) for x in essay_raw.splitlines() if clean_ws(x)]
        paras = []
        cur = []
        for el in essay_lines:
            cur.append(el)
            if el.endswith((".", "!", "?")) and len(" ".join(cur)) > 120:
                paras.append(" ".join(cur))
                cur = []
        if cur:
            paras.append(" ".join(cur))
        items.append({
            "id": len(items) + 1,
            "title": title.replace("雅思写作考官范文之", "").strip(),
            "prompt": prompt,
            "essay": "\n\n".join(paras)
        })
    return items


def extract_simon_task1():
    path = os.path.join(INFO_DIR, "写作", "Simon小作文范文.pdf")
    doc = fitz.open(path)
    items = []
    for idx, page in enumerate(doc):
        txt = page.get_text().strip()
        if not txt or len(txt) < 120:
            continue
        lines = [clean_ws(x) for x in txt.splitlines() if clean_ws(x)]
        # Join wrapped lines into clean paragraphs
        paras = []
        cur = []
        for ln in lines:
            if re.match(r"^\d+$", ln):
                continue
            cur.append(ln)
            if ln.endswith((".", "!", "?")) and len(" ".join(cur)) > 100:
                paras.append(" ".join(cur))
                cur = []
        if cur:
            paras.append(" ".join(cur))
        essay = "\n\n".join(paras)
        if len(essay) < 100:
            continue
        first_sentence = essay.split(".")[0][:70] + "..."
        items.append({
            "id": len(items) + 1,
            "title": f"Task 1 范文 #{len(items) + 1}",
            "preview": first_sentence,
            "essay": essay
        })
    return items


def main():
    data = {
        "speaking900": extract_speaking_900(),
        "speakingConnectors": extract_speaking_connectors(),
        "readingSynonyms": extract_numbered_synonyms(os.path.join("阅读", "羊驼雅思阅读同义替换词大总结.pdf")),
        "readingCore538": extract_reading_538(),
        "readingLong50": extract_reading_long50(),
        "writingTrans100": extract_writing_trans100(),
        "writingTask2Expr": extract_writing_task2_expr(),
        "writingTask1Expr": extract_writing_task1_expr(),
        "writingParaphrase": extract_writing_paraphrase(),
        "simonTask2": extract_simon_task2(),
        "simonTask1": extract_simon_task1(),
        "listeningSynonyms": extract_numbered_synonyms(os.path.join("听力", "雅思听力同义替换汇总.pdf"))
    }
    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
    size_kb = os.path.getsize(OUT_PATH) / 1024
    print(f"Wrote {OUT_PATH} ({size_kb:.1f} KB)")
    for k, v in data.items():
        print(f"  {k}: {len(v)} items | sample={v[0] if v else None}")


if __name__ == "__main__":
    main()
