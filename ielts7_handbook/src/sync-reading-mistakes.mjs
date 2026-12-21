import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { getTenantAccessToken, listWikiChildren, listAllBlocks } from './feishu-api.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const WORKSPACE = path.resolve(ROOT, '..');
const OUT_JSON = path.join(ROOT, 'data', 'reading-mistake-drills.json');
const PDF_DIR = path.join(WORKSPACE, 'information', '真题', '剑雅真题【4-19】', '[真题]4-19');
const READING_NODE = 'ZY2UwoOlXicel6kiAilcw4BEn3g';

function blockText(b) {
  const obj = b.text || b.heading1 || b.heading2 || b.heading3 || b.bullet || b.ordered || b.quote;
  if (!obj || !Array.isArray(obj.elements)) return '';
  return obj.elements.map(e => e.text_run?.content || '').join('').trim();
}

function stripParaPrefix(raw) {
  return String(raw || '')
    .replace(/^(?:Para(?:graph)?\s*\d+(?:\s*S\d+)?\s*[—–\-:：]\s*|P\d+(?:\s*S\d+)?\s*[—–\-:：]\s*)/i, '')
    .replace(/（[^）]*）\s*$/g, '')
    .trim();
}

function parseAcceptedAnswers(rawAns) {
  const cleaned = String(rawAns || '').trim();
  if (/^(TRUE|FALSE|NOT GIVEN)$/i.test(cleaned)) return [cleaned.toUpperCase()];
  if (/^(YES|NO|NOT GIVEN)$/i.test(cleaned)) return [cleaned.toUpperCase()];
  const headingMatch = cleaned.match(/^([A-H])\s*\.\s*/);
  if (headingMatch) return [headingMatch[1].toUpperCase(), cleaned];
  return cleaned
    .split(/\s*\/\s*/)
    .map(s => s.trim())
    .filter(Boolean);
}

function detectType(qText, ansList) {
  const a0 = String(ansList[0] || '').toUpperCase();
  if (a0 === 'TRUE' || a0 === 'FALSE') return 'tfng';
  if (a0 === 'YES' || a0 === 'NO') return 'ynng';
  if (a0 === 'NOT GIVEN') {
    if (/YES\s*\/\s*NO/i.test(qText)) return 'ynng';
    return 'tfng';
  }
  if (/^[A-H]$/.test(a0) && ansList.length >= 2 && /^[A-H]\./.test(ansList[1])) return 'heading';
  return 'fill';
}

function parseDoc(code, title, addedAt, lines) {
  const items = [];
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^(Q\d+)\s*\|\s*正确答案[：:]\s*(.+)$/);
    if (!m) continue;
    const qNum = m[1];
    const rawAns = m[2].trim();
    const fields = {};
    let j = i + 1;
    while (j < lines.length && !/^Q\d+\s*\|/.test(lines[j]) && !/^[一二三四五六七]、/.test(lines[j])) {
      const lm = lines[j].match(/^([^：:]{2,18})[：:]\s*(.+)$/);
      if (lm) {
        const k = lm[1].trim();
        fields[k] = lm[2].trim();
      }
      j++;
    }
    const userRaw = fields['你的作答'] || '';
    if (!/✘|✗|×/.test(userRaw)) {
      i = j - 1;
      continue;
    }
    const ansList = parseAcceptedAnswers(rawAns);
    const qText = fields['题干'] || '';
    const qType = detectType(qText, ansList);
    const originRaw = fields['对应原文'] || '';
    const wrongLocRaw = fields['你的定位句/误选出处'] || fields['误选出处'] || '';
    const paraMatch = originRaw.match(/(?:Para(?:graph)?\s*(\d+|[A-G]))/i);
    const bookMatch = code.match(/C(\d+)T(\d+)P(\d+)/i);
    const sourceFmt = bookMatch ? `C${bookMatch[1]}-T${bookMatch[2]}-P${bookMatch[3]}` : code;

    items.push({
      id: `rm_${code.toLowerCase()}_${qNum.toLowerCase()}`,
      source: sourceFmt,
      code: code.toUpperCase(),
      book: bookMatch ? Number(bookMatch[1]) : 0,
      passageTitle: title,
      qNum,
      addedAt,
      type: qType,
      question: qText,
      questionZh: fields['参考译文'] || '',
      accepted: ansList,
      displayAnswer: rawAns,
      userPrevAnswer: userRaw.replace(/\s*[✘✗×]\s*$/, '').trim(),
      paraRef: paraMatch ? `Para ${paraMatch[1]}` : '',
      answerSentence: stripParaPrefix(originRaw),
      wrongSentence: stripParaPrefix(wrongLocRaw),
      paragraph: '',
      originZh: fields['原文译文'] || '',
      synonyms: fields['同义替换'] || '',
      locCompare: fields['正确 vs 你的定位对照'] || '',
      analysis: fields['深度解析'] || ''
    });
    i = j - 1;
  }
  return items;
}

function enrichParagraphsFromPdfs(items) {
  const byBook = new Map();
  for (const it of items) {
    if (!it.book) continue;
    if (!byBook.has(it.book)) byBook.set(it.book, []);
    byBook.get(it.book).push({ id: it.id, answerSentence: it.answerSentence, wrongSentence: it.wrongSentence });
  }

  const pyScript = `
import json, os, re, sys
import fitz
fitz.TOOLS.mupdf_display_errors(False)

pdf_path, req_json, out_json = sys.argv[1], sys.argv[2], sys.argv[3]
reqs = json.loads(open(req_json, encoding="utf-8").read())
doc = fitz.open(pdf_path)

# Extract paragraph blocks from every page using PDF layout blocks
paras = []
for pi in range(len(doc)):
    for blk in doc[pi].get_text("blocks"):
        if blk[6] != 0:
            continue
        txt = re.sub(r"-\\s*\\n\\s*", "", blk[4])
        p = re.sub(r"\\s+", " ", txt).strip()
        if 80 <= len(p) <= 2200:
            paras.append(p)

# Fallback: also split full page text on sentence-ending line breaks
def toks(s):
    return [t for t in re.findall(r"[a-z0-9]+", s.lower()) if len(t) >= 3]

def pick_best(sent):
    st = toks(sent)
    if not st:
        return ""
    st_set = set(st)
    best_p, best_s = "", 0.0
    for p in paras:
        pt = toks(p)
        if len(pt) < 15:
            continue
        pt_set = set(pt)
        overlap = len(st_set & pt_set) / max(1, len(st_set))
        if overlap > best_s:
            best_s = overlap
            best_p = p
    return best_p if best_s >= 0.55 else ""

out = {}
for r in reqs:
    p = pick_best(r["answerSentence"])
    if p:
        out[r["id"]] = p
open(out_json, "w", encoding="utf-8").write(json.dumps(out, ensure_ascii=False))
`;

  for (const [book, reqs] of byBook.entries()) {
    const pdfPath = path.join(PDF_DIR, `【${book}】剑桥雅思真题${book}.pdf`);
    if (!fs.existsSync(pdfPath)) {
      console.warn(`⚠️ PDF not found for Book ${book}: ${pdfPath}`);
      continue;
    }
    const tmp = path.join(os.tmpdir(), `ielts_rm_${book}_${Date.now()}.json`);
    const tmpOut = path.join(os.tmpdir(), `ielts_rm_out_${book}_${Date.now()}.json`);
    fs.writeFileSync(tmp, JSON.stringify(reqs), 'utf8');
    try {
      execFileSync('python', ['-c', pyScript, pdfPath, tmp, tmpOut], { stdio: 'pipe' });
      const map = JSON.parse(fs.readFileSync(tmpOut, 'utf8') || '{}');
      let hit = 0;
      for (const it of items) {
        if (map[it.id]) {
          it.paragraph = map[it.id];
          hit++;
        }
      }
      console.log(`Book ${book}: enriched ${hit}/${reqs.length} full paragraphs from PDF`);
    } catch (err) {
      console.warn(`⚠️ PDF extraction failed for Book ${book}:`, err.message);
    } finally {
      fs.rmSync(tmp, { force: true });
      fs.rmSync(tmpOut, { force: true });
    }
  }

  // Fallback: if any PDF was image-scanned or unmatched, assemble readable context from answer/wrong sentences
  let fallbackCnt = 0;
  for (const it of items) {
    if (!it.paragraph) {
      fallbackCnt++;
      const parts = [];
      if (it.wrongSentence && it.wrongSentence !== it.answerSentence) parts.push(it.wrongSentence);
      if (it.answerSentence) parts.push(it.answerSentence);
      it.paragraph = parts.join(' ');
    }
  }
  if (fallbackCnt) console.log(`ℹ️ Used Feishu sentence context fallback for ${fallbackCnt} item(s).`);
}

async function main() {
  const cred = JSON.parse(fs.readFileSync(path.join(os.homedir(), '.ielts_feishu_cred.json'), 'utf8'));
  const token = await getTenantAccessToken();
  const readingSubs = await listWikiChildren(token, cred.wikiSpaceId, READING_NODE);
  const hwNode = readingSubs.find(n => n.title.includes('课后作业'));
  if (!hwNode) throw new Error('Could not find 📝 课后作业 under 📖 阅读');

  const docs = await listWikiChildren(token, cred.wikiSpaceId, hwNode.node_token);
  const allItems = [];
  const completedPassages = [];

  for (const d of docs) {
    if (!/逐题|错题复盘/.test(d.title)) continue;
    const cm = d.title.match(/C\d+T\d+P\d+/i);
    const dm = d.title.match(/(\d{4}-\d{2}-\d{2})/);
    const code = cm ? cm[0].toUpperCase() : d.title;
    const addedAt = dm ? dm[1] : '';
    const titleMatch = d.title.match(/[（(]([^）)]+)[）)]/);
    const passageTitle = titleMatch ? titleMatch[1] : d.title;

    const blocks = await listAllBlocks(token, d.obj_token);
    const lines = blocks.map(blockText).filter(Boolean);
    const items = parseDoc(code, passageTitle, addedAt, lines);
    console.log(`Feishu [${code}] ${passageTitle}: ${items.length} wrong question(s)`);
    if (items.length) {
      completedPassages.push(code);
      allItems.push(...items);
    }
  }

  enrichParagraphsFromPdfs(allItems);

  const out = {
    version: 1,
    updatedAt: new Date().toISOString().slice(0, 10),
    completedPassages,
    items: allItems
  };
  fs.writeFileSync(OUT_JSON, JSON.stringify(out, null, 2), 'utf8');
  console.log(`✔ Wrote ${allItems.length} reading mistake drills -> ${OUT_JSON}`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
