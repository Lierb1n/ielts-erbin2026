/**
 * Shared Non-Destructive Real-Time Cloud Sync Engine
 * Used by trainer.html, checkin.html, and vocab.html so all 3 pages share
 * identical pull-merge-push semantics, per-module timestamps, and pre-v2 safety.
 */

export function createSharedSyncMergeScript() {
  return String.raw`
(function (global) {
  'use strict';

  function isObj(v) {
    return Boolean(v && typeof v === 'object' && !Array.isArray(v));
  }

  function cloneJson(v) {
    try {
      return JSON.parse(JSON.stringify(v));
    } catch (e) {
      return v;
    }
  }

  function unionStrings(a, b, limit) {
    var out = [];
    var seen = Object.create(null);
    var lists = [Array.isArray(a) ? a : [], Array.isArray(b) ? b : []];
    for (var i = 0; i < lists.length; i++) {
      var list = lists[i];
      for (var j = 0; j < list.length; j++) {
        var s = list[j];
        if (typeof s !== 'string' || !s) continue;
        if (!seen[s]) {
          seen[s] = true;
          out.push(s);
          if (limit && out.length >= limit) return out;
        }
      }
    }
    return out;
  }

  function mergeCustomWordLists(a, b, maxLen, preferB) {
    var lists = preferB
      ? [Array.isArray(b) ? b : [], Array.isArray(a) ? a : []]
      : [Array.isArray(a) ? a : [], Array.isArray(b) ? b : []];
    var map = Object.create(null);
    var order = [];
    for (var li = 0; li < lists.length; li++) {
      var list = lists[li];
      for (var ji = 0; ji < list.length; ji++) {
        var it = list[ji];
        if (!isObj(it) || !it.word) continue;
        var w = String(it.word || '').trim();
        var lk = w.toLowerCase();
        if (!lk) continue;
        if (!map[lk]) {
          map[lk] = cloneJson(it);
          map[lk].word = w;
          order.push(lk);
        } else {
          var prev = map[lk];
          prev.id = prev.id || it.id || '';
          prev.ipa = prev.ipa || it.ipa || '';
          prev.pos = prev.pos || it.pos || '';
          prev.meaning = prev.meaning || it.meaning || '';
          prev.source = prev.source || it.source || '';
          prev.collocation = prev.collocation || it.collocation || '';
          prev.example_en = prev.example_en || it.example_en || '';
          prev.example_zh = prev.example_zh || it.example_zh || '';
          prev.addedAt = Math.max(Number(prev.addedAt || 0), Number(it.addedAt || 0)) || Date.now();
        }
      }
    }
    var out = [];
    for (var oi = 0; oi < order.length; oi++) {
      out.push(map[order[oi]]);
    }
    out.sort(function (x, y) { return Number(y.addedAt || 0) - Number(x.addedAt || 0); });
    return maxLen && out.length > maxLen ? out.slice(0, maxLen) : out;
  }

  function gsScore(gs) {
    if (!isObj(gs)) return -1;
    var comp = Number(gs.completedGroupCount || 0);
    var gnum = Number(gs.groupNum || 1);
    var stageScore = gs.stage === 'done' ? 40 : (gs.stage === 'quiz' ? 30 : (gs.stage === 'recognize' ? 20 : 10));
    var slashed = Array.isArray(gs.slashedIds) ? gs.slashedIds.length : 0;
    var recog = Array.isArray(gs.recogDoneIds) ? gs.recogDoneIds.length : 0;
    var quiz = Array.isArray(gs.quizPassedIds) ? gs.quizPassedIds.length : 0;
    var ckptStage = gs.checkpointStage && gs.checkpointStage !== 'idle' ? 5 : 0;
    var ckptPass = Array.isArray(gs.checkpointPassedIds) ? gs.checkpointPassedIds.length : 0;
    var rerollTie = gs.stage === 'preview' ? Math.min(9, Number(gs.rerollCount || 0)) * 0.1 : 0;
    return comp * 10000 + gnum * 200 + stageScore + slashed * 2 + recog + quiz * 2 + ckptStage + ckptPass + rerollTie;
  }

  function trScore(tr) {
    if (!isObj(tr)) return 0;
    var cleared = Array.isArray(tr.clearedIds) ? tr.clearedIds.length : 0;
    var progSum = 0;
    if (isObj(tr.progress)) {
      var ks = Object.keys(tr.progress);
      for (var i = 0; i < ks.length; i++) progSum += Number(tr.progress[ks[i]] || 0);
    }
    return cleared * 10 + progSum;
  }

  function mergeDueReview(lDr, rDr, rVocabNewer, todayKey) {
    var lObj = isObj(lDr) ? lDr : null;
    var rObj = isObj(rDr) ? rDr : null;
    if (!lObj && !rObj) return null;
    if (!lObj) return cloneJson(rObj);
    if (!rObj) return cloneJson(lObj);
    var ld = String(lObj.date || '');
    var rd = String(rObj.date || '');
    if (ld !== rd) {
      return cloneJson(rd > ld ? rObj : lObj);
    }
    var lt = Number(lObj.updatedAt || 0);
    var rt = Number(rObj.updatedAt || 0);
    if (rt !== lt) return cloneJson(rt > lt ? rObj : lObj);
    var lp = Array.isArray(lObj.passedIds) ? lObj.passedIds.length : 0;
    var rp = Array.isArray(rObj.passedIds) ? rObj.passedIds.length : 0;
    if (rp !== lp) return cloneJson(rp > lp ? rObj : lObj);
    return cloneJson(rVocabNewer ? rObj : lObj);
  }

  function mergeTodayReview(lTr, rTr, rVocabNewer) {
    if (!isObj(lTr) && !isObj(rTr)) return null;
    if (!isObj(lTr)) return cloneJson(rTr);
    if (!isObj(rTr)) return cloneJson(lTr);
    var lDate = String(lTr.date || '');
    var rDate = String(rTr.date || '');
    if (lDate && rDate && lDate !== rDate) {
      return cloneJson(rDate > lDate ? rTr : lTr);
    }
    var lTs = Number(lTr.updatedAt || 0);
    var rTs = Number(rTr.updatedAt || 0);
    if (rTs > lTs) return cloneJson(rTr);
    if (lTs > rTs) return cloneJson(lTr);
    var lSc = trScore(lTr);
    var rSc = trScore(rTr);
    if (rSc > lSc) return cloneJson(rTr);
    if (lSc > rSc) return cloneJson(lTr);
    return cloneJson(rVocabNewer ? rTr : lTr);
  }

  function mergeCheckin(lDc, rDc, rCheckNewer) {
    if (!isObj(lDc) && !isObj(rDc)) return null;
    if (!isObj(lDc)) return cloneJson(rDc);
    if (!isObj(rDc)) return cloneJson(lDc);
    var pref = rCheckNewer ? rDc : lDc;
    var other = rCheckNewer ? lDc : rDc;

    var logs = {};
    var lLogs = isObj(lDc.logs) ? lDc.logs : {};
    var rLogs = isObj(rDc.logs) ? rDc.logs : {};
    var dateKeys = unionStrings(Object.keys(lLogs), Object.keys(rLogs));
    for (var i = 0; i < dateKeys.length; i++) {
      var dk = dateKeys[i];
      var a = isObj(lLogs[dk]) ? lLogs[dk] : {};
      var b = isObj(rLogs[dk]) ? rLogs[dk] : {};
      var pLog = rCheckNewer ? b : a;
      var oLog = rCheckNewer ? a : b;
      logs[dk] = {
        vocabDone: Boolean(a.vocabDone || b.vocabDone),
        listeningDone: Boolean(a.listeningDone || b.listeningDone),
        listeningPartCode: String(pLog.listeningPartCode || oLog.listeningPartCode || ''),
        readingMicroDone: Boolean(a.readingMicroDone || b.readingMicroDone),
        speakingMicroDone: Boolean(a.speakingMicroDone || b.speakingMicroDone),
        writingMicroDone: Boolean(a.writingMicroDone || b.writingMicroDone),
        classDone: Boolean(a.classDone || b.classDone),
        hwDone: Boolean(a.hwDone || b.hwDone),
        extraDone: Boolean(a.extraDone || b.extraDone),
        chosenSubject: String(pLog.chosenSubject || oLog.chosenSubject || ''),
        speakingTopic: String(pLog.speakingTopic || oLog.speakingTopic || ''),
        wangluTodayTests: Math.max(Number(a.wangluTodayTests || 0), Number(b.wangluTodayTests || 0))
      };
    }

    var cursors = {};
    var lCur = isObj(lDc.cursors) ? lDc.cursors : {};
    var rCur = isObj(rDc.cursors) ? rDc.cursors : {};
    var curKeys = unionStrings(Object.keys(lCur), Object.keys(rCur));
    for (var ci = 0; ci < curKeys.length; ci++) {
      var ck = curKeys[ci];
      cursors[ck] = Math.max(Number(lCur[ck] || 0), Number(rCur[ck] || 0));
    }

    var wanglu = {};
    var lWl = isObj(lDc.wanglu) ? lDc.wanglu : {};
    var rWl = isObj(rDc.wanglu) ? rDc.wanglu : {};
    var wlKeys = unionStrings(Object.keys(lWl), Object.keys(rWl));
    for (var wi = 0; wi < wlKeys.length; wi++) {
      var ch = wlKeys[wi];
      var lw = isObj(lWl[ch]) ? lWl[ch] : {};
      var rw = isObj(rWl[ch]) ? rWl[ch] : {};
      var mergedCh = {};
      var subKeys = unionStrings(Object.keys(lw), Object.keys(rw));
      for (var si = 0; si < subKeys.length; si++) {
        var sk = subKeys[si];
        var lv = lw[sk];
        var rv = rw[sk];
        if (typeof lv === 'boolean' || typeof rv === 'boolean') {
          mergedCh[sk] = Boolean(lv || rv);
        } else if (typeof lv === 'number' && typeof rv === 'number') {
          mergedCh[sk] = Math.max(lv, rv);
        } else {
          mergedCh[sk] = rCheckNewer ? (rv !== undefined ? rv : lv) : (lv !== undefined ? lv : rv);
        }
      }
      wanglu[ch] = mergedCh;
    }

    var mistakesOut = [];
    var seenM = Object.create(null);
    var mLists = [
      Array.isArray(pref.wangluMistakes) ? pref.wangluMistakes : [],
      Array.isArray(other.wangluMistakes) ? other.wangluMistakes : []
    ];
    for (var ml = 0; ml < mLists.length; ml++) {
      for (var mj = 0; mj < mLists[ml].length; mj++) {
        var item = mLists[ml][mj];
        var mKey = isObj(item)
          ? String((item.chapter || '') + '|' + (item.word || item.text || JSON.stringify(item)))
          : String(item || '');
        if (!mKey || seenM[mKey]) continue;
        seenM[mKey] = true;
        mistakesOut.push(cloneJson(item));
      }
    }

    function mergeNestedBoolMap(lMap, rMap) {
      var out = {};
      var lObj = isObj(lMap) ? lMap : {};
      var rObj = isObj(rMap) ? rMap : {};
      var keys = unionStrings(Object.keys(lObj), Object.keys(rObj));
      for (var k = 0; k < keys.length; k++) {
        var hwId = keys[k];
        var a = isObj(lObj[hwId]) ? lObj[hwId] : {};
        var b = isObj(rObj[hwId]) ? rObj[hwId] : {};
        var subKeys = unionStrings(Object.keys(a), Object.keys(b));
        var mergedSub = {};
        for (var s = 0; s < subKeys.length; s++) {
          var sk = subKeys[s];
          if (a[sk] || b[sk]) mergedSub[sk] = true;
        }
        out[hwId] = mergedSub;
      }
      return out;
    }

    var lHw = isObj(lDc.homework) ? lDc.homework : {};
    var rHw = isObj(rDc.homework) ? rDc.homework : {};
    var pHw = rCheckNewer ? rHw : lHw;
    var oHw = rCheckNewer ? lHw : rHw;

    var hwDoneParas = mergeNestedBoolMap(lHw.doneParas, rHw.doneParas);
    var hwDoneSents = mergeNestedBoolMap(lHw.doneSents, rHw.doneSents);

    var hwCompleted = {};
    var lComp = isObj(lHw.completedHomeworks) ? lHw.completedHomeworks : {};
    var rComp = isObj(rHw.completedHomeworks) ? rHw.completedHomeworks : {};
    var compKeys = unionStrings(Object.keys(lComp), Object.keys(rComp));
    for (var ck2 = 0; ck2 < compKeys.length; ck2++) {
      var cid = compKeys[ck2];
      if (lComp[cid] || rComp[cid]) hwCompleted[cid] = true;
    }

    function mergeNestedStringMap(pMap, oMap) {
      var out = {};
      var pObj = isObj(pMap) ? pMap : {};
      var oObj = isObj(oMap) ? oMap : {};
      var hwIds = unionStrings(Object.keys(pObj), Object.keys(oObj));
      for (var i = 0; i < hwIds.length; i++) {
        var hid = hwIds[i];
        var pSub = isObj(pObj[hid]) ? pObj[hid] : {};
        var oSub = isObj(oObj[hid]) ? oObj[hid] : {};
        var sKeys = unionStrings(Object.keys(pSub), Object.keys(oSub));
        var mergedSub = {};
        for (var j = 0; j < sKeys.length; j++) {
          var sk = sKeys[j];
          var val = pSub[sk] !== undefined ? String(pSub[sk] || '') : String(oSub[sk] || '');
          if (val) mergedSub[sk] = val;
        }
        out[hid] = mergedSub;
      }
      return out;
    }

    var hwNotes = mergeNestedStringMap(pHw.notes, oHw.notes);
    var hwSentTrans = mergeNestedStringMap(pHw.sentTrans, oHw.sentTrans);
    var hwSpeakingDrafts = mergeNestedStringMap(pHw.speakingDrafts, oHw.speakingDrafts);
    var hwWritingAnswers = mergeNestedStringMap(pHw.writingAnswers, oHw.writingAnswers);
    var hwSpeakingChecks = mergeNestedBoolMap(lHw.speakingChecks, rHw.speakingChecks);

    var hwArchivedPassages = {};
    var pArch = isObj(pHw.archivedPassages) ? pHw.archivedPassages : {};
    var oArch = isObj(oHw.archivedPassages) ? oHw.archivedPassages : {};
    var archKeys = unionStrings(Object.keys(pArch), Object.keys(oArch));
    for (var aki = 0; aki < archKeys.length; aki++) {
      var ak = archKeys[aki];
      var chosenArch = pArch[ak] !== undefined ? pArch[ak] : oArch[ak];
      if (isObj(chosenArch)) {
        hwArchivedPassages[ak] = {
          archived: Boolean(chosenArch.archived),
          completedAt: String(chosenArch.completedAt || '')
        };
      }
    }

    var hwHandoutNotes = {};
    var pHn = isObj(pHw.handoutNotes) ? pHw.handoutNotes : {};
    var oHn = isObj(oHw.handoutNotes) ? oHw.handoutNotes : {};
    var hnKeys = unionStrings(Object.keys(pHn), Object.keys(oHn));
    for (var hni = 0; hni < hnKeys.length; hni++) {
      var hnk = hnKeys[hni];
      var hnVal = pHn[hnk] !== undefined ? String(pHn[hnk] || '') : String(oHn[hnk] || '');
      if (hnVal) hwHandoutNotes[hnk] = hnVal;
    }

    var hwCaptured = {};
    var lCap = isObj(lHw.capturedWords) ? lHw.capturedWords : {};
    var rCap = isObj(rHw.capturedWords) ? rHw.capturedWords : {};
    var capHwIds = unionStrings(Object.keys(lCap), Object.keys(rCap));
    for (var ci2 = 0; ci2 < capHwIds.length; ci2++) {
      var chid = capHwIds[ci2];
      var pC = isObj(pHw.capturedWords && pHw.capturedWords[chid]) ? pHw.capturedWords[chid] : {};
      var oC = isObj(oHw.capturedWords && oHw.capturedWords[chid]) ? oHw.capturedWords[chid] : {};
      var cKeys = unionStrings(Object.keys(pC), Object.keys(oC));
      var mergedC = {};
      for (var cki = 0; cki < cKeys.length; cki++) {
        var cpk = cKeys[cki];
        var chosenArr = Array.isArray(pC[cpk]) ? pC[cpk] : (Array.isArray(oC[cpk]) ? oC[cpk] : []);
        var seenW = Object.create(null);
        var outArr = [];
        for (var ai = 0; ai < chosenArr.length; ai++) {
          var wItem = chosenArr[ai];
          var wl = isObj(wItem) ? String(wItem.word || '').toLowerCase().trim() : '';
          if (!wl || seenW[wl]) continue;
          seenW[wl] = true;
          outArr.push(cloneJson(wItem));
        }
        mergedC[cpk] = outArr;
      }
      hwCaptured[chid] = mergedC;
    }

    var writingTransDrafts = {};
    var pWt = isObj(pref.writingTransDrafts) ? pref.writingTransDrafts : {};
    var oWt = isObj(other.writingTransDrafts) ? other.writingTransDrafts : {};
    var wtKeys = unionStrings(Object.keys(pWt), Object.keys(oWt));
    for (var wti = 0; wti < wtKeys.length; wti++) {
      var wtk = wtKeys[wti];
      var wtVal = pWt[wtk] !== undefined ? String(pWt[wtk] || '') : String(oWt[wtk] || '');
      if (wtVal) writingTransDrafts[wtk] = wtVal;
    }

    var writingTransAiFeedback = {};
    var pWtaf = isObj(pref.writingTransAiFeedback) ? pref.writingTransAiFeedback : {};
    var oWtaf = isObj(other.writingTransAiFeedback) ? other.writingTransAiFeedback : {};
    var wtafKeys = unionStrings(Object.keys(pWtaf), Object.keys(oWtaf));
    for (var wtafi = 0; wtafi < wtafKeys.length; wtafi++) {
      var wtafk = wtafKeys[wtafi];
      var wtafVal = pWtaf[wtafk] !== undefined ? String(pWtaf[wtafk] || '') : String(oWtaf[wtafk] || '');
      if (wtafVal) writingTransAiFeedback[wtafk] = wtafVal;
    }

    var simonNotes = {};
    var pSn = isObj(pref.simonNotes) ? pref.simonNotes : {};
    var oSn = isObj(other.simonNotes) ? other.simonNotes : {};
    var snKeys = unionStrings(Object.keys(pSn), Object.keys(oSn));
    for (var sni = 0; sni < snKeys.length; sni++) {
      var snk = snKeys[sni];
      var snVal = pSn[snk] !== undefined ? String(pSn[snk] || '') : String(oSn[snk] || '');
      if (snVal) simonNotes[snk] = snVal;
    }

    var simonAiCache = {};
    var pSac = isObj(pref.simonAiCache) ? pref.simonAiCache : {};
    var oSac = isObj(other.simonAiCache) ? other.simonAiCache : {};
    var sacKeys = unionStrings(Object.keys(pSac), Object.keys(oSac));
    for (var saci = 0; saci < sacKeys.length; saci++) {
      var sack = sacKeys[saci];
      var chosenSac = isObj(pSac[sack]) ? pSac[sack] : (isObj(oSac[sack]) ? oSac[sack] : null);
      if (chosenSac) simonAiCache[sack] = cloneJson(chosenSac);
    }

    var lLi = isObj(lDc.listeningIntensive) ? lDc.listeningIntensive : {};
    var rLi = isObj(rDc.listeningIntensive) ? rDc.listeningIntensive : {};
    var pLi = rCheckNewer ? rLi : lLi;
    var oLi = rCheckNewer ? lLi : rLi;
    var lLiRecs = isObj(lLi.records) ? lLi.records : {};
    var rLiRecs = isObj(rLi.records) ? rLi.records : {};
    var liCodes = unionStrings(Object.keys(lLiRecs), Object.keys(rLiRecs));
    var mergedLiRecs = {};
    for (var liIdx = 0; liIdx < liCodes.length; liIdx++) {
      var lCode = liCodes[liIdx];
      var lRec = isObj(lLiRecs[lCode]) ? lLiRecs[lCode] : null;
      var rRec = isObj(rLiRecs[lCode]) ? rLiRecs[lCode] : null;
      if (!lRec && rRec) {
        mergedLiRecs[lCode] = cloneJson(rRec);
      } else if (lRec && !rRec) {
        mergedLiRecs[lCode] = cloneJson(lRec);
      } else if (lRec && rRec) {
        var lRecTs = Number(lRec.updatedAt || 0);
        var rRecTs = Number(rRec.updatedAt || 0);
        var pickR = rRecTs > lRecTs || (rRecTs === lRecTs && rCheckNewer);
        var pRec = pickR ? rRec : lRec;
        var oRec = pickR ? lRec : rRec;
        var recFields = ['wrongNums', 'guessedNums', 'dictation', 'translation', 'errRed', 'errGreen', 'errPurple'];
        var mRec = {
          completed: (lRecTs !== rRecTs) ? Boolean(pRec.completed) : Boolean(lRec.completed || rRec.completed),
          completedAt: String(pRec.completedAt || oRec.completedAt || ''),
          updatedAt: Math.max(lRecTs, rRecTs)
        };
        for (var rf = 0; rf < recFields.length; rf++) {
          var fk = recFields[rf];
          mRec[fk] = pRec[fk] !== undefined ? String(pRec[fk] || '') : String(oRec[fk] || '');
        }
        mergedLiRecs[lCode] = mRec;
      }
    }

    return {
      logs: logs,
      cursors: cursors,
      speakingBatchSize: Number(pref.speakingBatchSize || other.speakingBatchSize || 25),
      reading538Tier: String(pref.reading538Tier || other.reading538Tier || '1'),
      writingTab: String(pref.writingTab || other.writingTab || 'trans'),
      simonKind: String(pref.simonKind || other.simonKind || 't2'),
      wangluStage: String(pref.wangluStage || other.wangluStage || '1.0'),
      wanglu: wanglu,
      wangluMistakes: mistakesOut,
      writingTransDrafts: writingTransDrafts,
      writingTransAiFeedback: writingTransAiFeedback,
      simonNotes: simonNotes,
      simonAiCache: simonAiCache,
      listeningIntensive: {
        activeCode: String(pLi.activeCode || oLi.activeCode || 'C13T1P1'),
        orderMode: String(pLi.orderMode || oLi.orderMode || 'part-first'),
        records: mergedLiRecs
      },
      homework: {
        activeHomeworkId: String(pHw.activeHomeworkId || oHw.activeHomeworkId || ''),
        doneParas: hwDoneParas,
        doneSents: hwDoneSents,
        completedHomeworks: hwCompleted,
        notes: hwNotes,
        sentTrans: hwSentTrans,
        capturedWords: hwCaptured,
        speakingDrafts: hwSpeakingDrafts,
        writingAnswers: hwWritingAnswers,
        speakingChecks: hwSpeakingChecks,
        archivedPassages: hwArchivedPassages,
        handoutNotes: hwHandoutNotes
      }
    };
  }

  function mergeAiConfig(lAi, rAi, rVocabNewer) {
    var lObj = isObj(lAi) ? lAi : {};
    var rObj = isObj(rAi) ? rAi : {};
    var lHas = Boolean(String(lObj.apiKey || '').trim());
    var rHas = Boolean(String(rObj.apiKey || '').trim());
    if (lHas && !rHas) return cloneJson(lObj);
    if (rHas && !lHas) return cloneJson(rObj);
    return cloneJson(rVocabNewer ? rObj : lObj);
  }

  function mergeSimpleStats(lSt, rSt, rVocabNewer, isSentDict) {
    var a = isObj(lSt) ? lSt : {};
    var b = isObj(rSt) ? rSt : {};
    var pref = rVocabNewer ? b : a;
    var out = {
      done: Math.max(Number(a.done || 0), Number(b.done || 0)),
      right: Math.max(Number(a.right || 0), Number(b.right || 0)),
      masteredIds: unionStrings(a.masteredIds, b.masteredIds)
    };
    if (isSentDict) {
      out.starredIds = unionStrings(a.starredIds, b.starredIds);
      out.pool = pref.pool || (rVocabNewer ? a.pool : b.pool) || 'mastered';
      out.diff = pref.diff || (rVocabNewer ? a.diff : b.diff) || 'full';
      out.showZh = typeof pref.showZh === 'boolean' ? pref.showZh : false;
      out.blindDefaultV1 = Boolean(a.blindDefaultV1 || b.blindDefaultV1 || true);
      out.speed = Number(pref.speed || (rVocabNewer ? a.speed : b.speed) || 1.0);
      out.lastWordId = String(pref.lastWordId || (rVocabNewer ? a.lastWordId : b.lastWordId) || '');
    }
    return out;
  }

  function mergeCustomWordLists(a, b, maxLen, preferB) {
    var lists = preferB
      ? [Array.isArray(b) ? b : [], Array.isArray(a) ? a : []]
      : [Array.isArray(a) ? a : [], Array.isArray(b) ? b : []];
    var map = Object.create(null);
    var order = [];
    for (var li = 0; li < lists.length; li++) {
      var list = lists[li];
      for (var ji = 0; ji < list.length; ji++) {
        var it = list[ji];
        if (!isObj(it) || !it.word) continue;
        var w = String(it.word || '').trim();
        var lk = w.toLowerCase();
        if (!lk) continue;
        if (!map[lk]) {
          map[lk] = cloneJson(it);
          map[lk].word = w;
          order.push(lk);
        } else {
          var prev = map[lk];
          prev.id = prev.id || it.id || '';
          prev.ipa = prev.ipa || it.ipa || '';
          prev.pos = prev.pos || it.pos || '';
          prev.meaning = prev.meaning || it.meaning || '';
          prev.source = prev.source || it.source || '';
          prev.collocation = prev.collocation || it.collocation || '';
          prev.example_en = prev.example_en || it.example_en || '';
          prev.example_zh = prev.example_zh || it.example_zh || '';
          prev.addedAt = Math.max(Number(prev.addedAt || 0), Number(it.addedAt || 0)) || Date.now();
        }
      }
    }
    var out = [];
    for (var oi = 0; oi < order.length; oi++) {
      out.push(map[order[oi]]);
    }
    out.sort(function (x, y) { return Number(y.addedAt || 0) - Number(x.addedAt || 0); });
    return maxLen && out.length > maxLen ? out.slice(0, maxLen) : out;
  }

  function mergeReadingStats(lRs, rRs, rVocabNewer) {
    var a = isObj(lRs) ? lRs : {};
    var b = isObj(rRs) ? rRs : {};
    var readIds = unionStrings(a.readIds, b.readIds);

    var passages = [];
    var seenP = Object.create(null);
    var pSources = rVocabNewer
      ? [Array.isArray(b.savedPassages) ? b.savedPassages : [], Array.isArray(a.savedPassages) ? a.savedPassages : []]
      : [Array.isArray(a.savedPassages) ? a.savedPassages : [], Array.isArray(b.savedPassages) ? b.savedPassages : []];
    for (var pi = 0; pi < pSources.length; pi++) {
      for (var pj = 0; pj < pSources[pi].length; pj++) {
        var p = pSources[pi][pj];
        if (!isObj(p) || !p.id || seenP[p.id]) continue;
        seenP[p.id] = true;
        passages.push(cloneJson(p));
        if (passages.length >= 30) break;
      }
      if (passages.length >= 30) break;
    }

    var btOut = {};
    var lBt = isObj(a.backTransRecords) ? a.backTransRecords : {};
    var rBt = isObj(b.backTransRecords) ? b.backTransRecords : {};
    var btKeys = unionStrings(Object.keys(lBt), Object.keys(rBt));
    for (var bi = 0; bi < btKeys.length; bi++) {
      var bk = btKeys[bi];
      var lv = lBt[bk];
      var rv = rBt[bk];
      if (isObj(lv) && isObj(rv)) {
        var lt = Number(lv.updatedAt || 0);
        var rt = Number(rv.updatedAt || 0);
        btOut[bk] = cloneJson((rt > lt || (rt === lt && rVocabNewer)) ? rv : lv);
      } else {
        btOut[bk] = cloneJson(isObj(rv) ? rv : lv);
      }
    }

    return {
      readIds: readIds,
      savedPassages: passages,
      backTransRecords: btOut
    };
  }

  // Independent Reading Vocab Book (看词知意): isolated from core customVocab / statuses.
  function mergeReadingVocab(lList, rList, lDel, rDel, preferB) {
    var delOut = {};
    var lD = isObj(lDel) ? lDel : {};
    var rD = isObj(rDel) ? rDel : {};
    var dKeys = unionStrings(Object.keys(lD), Object.keys(rD));
    for (var di = 0; di < dKeys.length; di++) {
      var dk = dKeys[di];
      var dv = Math.max(Number(lD[dk] || 0), Number(rD[dk] || 0));
      if (dv > 0) delOut[dk] = dv;
    }
    var FIELDS = ['id', 'ipa', 'pos', 'meaning', 'source', 'contextExplain', 'collocation', 'example_en', 'example_zh'];
    var map = Object.create(null);
    var order = [];
    var lists = preferB
      ? [Array.isArray(rList) ? rList : [], Array.isArray(lList) ? lList : []]
      : [Array.isArray(lList) ? lList : [], Array.isArray(rList) ? rList : []];
    for (var li = 0; li < lists.length; li++) {
      var list = lists[li];
      for (var ji = 0; ji < list.length; ji++) {
        var it = list[ji];
        if (!isObj(it) || !it.word) continue;
        var w = String(it.word || '').trim();
        var lk = w.toLowerCase();
        if (!lk) continue;
        if (!map[lk]) {
          map[lk] = cloneJson(it);
          map[lk].word = w;
          order.push(lk);
          continue;
        }
        var prev = map[lk];
        var pTs = Number(prev.updatedAt || prev.addedAt || 0);
        var iTs = Number(it.updatedAt || it.addedAt || 0);
        var winner = iTs > pTs ? cloneJson(it) : prev;
        var loser = iTs > pTs ? prev : it;
        for (var fi = 0; fi < FIELDS.length; fi++) {
          var f = FIELDS[fi];
          if (!winner[f] && loser[f]) winner[f] = loser[f];
        }
        winner.word = winner.word || w;
        winner.known = Boolean(winner.known);
        winner.addedAt = Math.min(Number(prev.addedAt || iTs || Date.now()), Number(it.addedAt || pTs || Date.now()));
        winner.updatedAt = Math.max(pTs, iTs);
        map[lk] = winner;
      }
    }
    var out = [];
    for (var oi = 0; oi < order.length; oi++) {
      var e = map[order[oi]];
      var eTs = Number(e.updatedAt || e.addedAt || 0);
      if (delOut[order[oi]] && delOut[order[oi]] >= eTs) continue;
      e.known = Boolean(e.known);
      out.push(e);
    }
    out.sort(function (x, y) { return Number(y.addedAt || 0) - Number(x.addedAt || 0); });
    if (out.length > 1000) out = out.slice(0, 1000);
    return { list: out, deletedMap: delOut };
  }

  function mergeStates(localRaw, remoteRaw) {
    var l0 = isObj(localRaw) ? localRaw : {};
    var r0 = isObj(remoteRaw) ? remoteRaw : {};
    var merged = mergeStatesCore(l0, r0);
    var lRvTs = Number(l0.readingVocabUpdatedAt || 0);
    var rRvTs = Number(r0.readingVocabUpdatedAt || 0);
    var rv = mergeReadingVocab(l0.readingVocab, r0.readingVocab, l0.readingVocabDeleted, r0.readingVocabDeleted, rRvTs > lRvTs);
    merged.readingVocab = rv.list;
    merged.readingVocabDeleted = rv.deletedMap;
    merged.readingVocabUpdatedAt = Math.max(lRvTs, rRvTs);
    var rvSet = Object.create(null);
    for (var ri = 0; ri < rv.list.length; ri++) rvSet[String(rv.list[ri].word || '').toLowerCase()] = true;
    for (var rk in rv.deletedMap) rvSet[rk] = true;
    if (Array.isArray(merged.customVocab)) {
      var removedIds = [];
      merged.customVocab = merged.customVocab.filter(function (it) {
        var k = String((it && it.word) || '').trim().toLowerCase();
        if (k && rvSet[k]) { if (it.id) removedIds.push(it.id); return false; }
        return true;
      });
      for (var xi = 0; xi < removedIds.length; xi++) {
        if (isObj(merged.statuses)) delete merged.statuses[removedIds[xi]];
        if (isObj(merged.statusMeta)) delete merged.statusMeta[removedIds[xi]];
      }
    }
    merged.updatedAt = Math.max(Number(merged.updatedAt || 0), merged.readingVocabUpdatedAt);
    return merged;
  }

  function mergeStatesCore(localRaw, remoteRaw) {
    var l = isObj(localRaw) ? localRaw : {};
    var r = isObj(remoteRaw) ? remoteRaw : {};

    var lUpdated = Number(l.updatedAt || 0);
    var rUpdated = Number(r.updatedAt || 0);
    var lVocabTs = Number(l.vocabUpdatedAt || lUpdated || 0);
    var rVocabTs = Number(r.vocabUpdatedAt || rUpdated || 0);
    var lCheckTs = Number(l.checkinUpdatedAt || lUpdated || 0);
    var rCheckTs = Number(r.checkinUpdatedAt || rUpdated || 0);

    var rVocabNewer = rVocabTs > lVocabTs;
    var rCheckNewer = rCheckTs > lCheckTs;

    // Pre-v2 safety: never let a pre-v2 client overwrite a cleanSlateV2 client
    if (r.cleanSlateV2 === true && l.cleanSlateV2 !== true) {
      var adopted = cloneJson(r);
      adopted.syncKey = String(l.syncKey || r.syncKey || '').trim();
      adopted.aiConfig = mergeAiConfig(l.aiConfig, r.aiConfig, true);
      adopted.dailyCheckin = mergeCheckin(l.dailyCheckin, r.dailyCheckin, true);
      adopted.customNotebook = mergeCustomWordLists(l.customNotebook, r.customNotebook, 300, true);
      adopted.customVocab = mergeCustomWordLists(l.customVocab, r.customVocab, 500, true);
      adopted.cleanSlateV2 = true;
      adopted.vocabUpdatedAt = rVocabTs;
      adopted.checkinUpdatedAt = Math.max(lCheckTs, rCheckTs);
      adopted.updatedAt = Math.max(rUpdated, adopted.vocabUpdatedAt, adopted.checkinUpdatedAt);
      return adopted;
    }
    if (l.cleanSlateV2 === true && r.cleanSlateV2 !== true) {
      var kept = cloneJson(l);
      kept.syncKey = String(l.syncKey || r.syncKey || '').trim();
      kept.aiConfig = mergeAiConfig(l.aiConfig, r.aiConfig, false);
      kept.dailyCheckin = mergeCheckin(l.dailyCheckin, r.dailyCheckin, false);
      kept.customNotebook = mergeCustomWordLists(l.customNotebook, r.customNotebook, 300, false);
      kept.customVocab = mergeCustomWordLists(l.customVocab, r.customVocab, 500, false);
      kept.cleanSlateV2 = true;
      kept.vocabUpdatedAt = lVocabTs;
      kept.checkinUpdatedAt = Math.max(lCheckTs, rCheckTs);
      kept.updatedAt = Math.max(lUpdated, kept.vocabUpdatedAt, kept.checkinUpdatedAt);
      return kept;
    }

    var vocabPref = rVocabNewer ? r : l;
    var vocabOther = rVocabNewer ? l : r;

    // Merge word statuses + statusMeta + wordStats per word ID
    var lSt = isObj(l.statuses) ? l.statuses : {};
    var rSt = isObj(r.statuses) ? r.statuses : {};
    var lMeta = isObj(l.statusMeta) ? l.statusMeta : {};
    var rMeta = isObj(r.statusMeta) ? r.statusMeta : {};
    var lWs = isObj(l.wordStats) ? l.wordStats : {};
    var rWs = isObj(r.wordStats) ? r.wordStats : {};

    var outStatuses = {};
    var outStatusMeta = {};
    var outWordStats = {};

    var allWordIds = unionStrings(
      unionStrings(Object.keys(lSt), Object.keys(rSt)),
      unionStrings(Object.keys(lMeta), Object.keys(rMeta))
    );

    for (var wi = 0; wi < allWordIds.length; wi++) {
      var wid = allWordIds[wi];
      var lm = Number(lMeta[wid] || 0);
      var rm = Number(rMeta[wid] || 0);
      var lv = lSt[wid];
      var rv = rSt[wid];
      var pickRemote = false;

      if (lm > 0 || rm > 0) {
        if (rm > lm) pickRemote = true;
        else if (lm > rm) pickRemote = false;
        else pickRemote = Boolean((rv && !lv) || (Boolean(lv) === Boolean(rv) && rVocabNewer));
        outStatusMeta[wid] = Math.max(lm, rm);
      } else {
        if (rv && !lv) pickRemote = true;
        else if (lv && !rv) pickRemote = false;
        else pickRemote = rVocabNewer;
        var fallbackTs = Math.max(lVocabTs, rVocabTs);
        if (fallbackTs > 0) outStatusMeta[wid] = fallbackTs;
      }

      var chosenStatus = pickRemote ? rv : lv;
      var lWsObj = isObj(lWs[wid]) ? lWs[wid] : null;
      var rWsObj = isObj(rWs[wid]) ? rWs[wid] : null;
      var lWsTs = Math.max(lm, Number((lWsObj && lWsObj.lastReviewedAt) || 0));
      var rWsTs = Math.max(rm, Number((rWsObj && rWsObj.lastReviewedAt) || 0));
      var pickRemoteWs = rWsTs > lWsTs ? true : (lWsTs > rWsTs ? false : pickRemote);
      var chosenWs = (pickRemoteWs ? rWsObj : lWsObj) || lWsObj || rWsObj;
      if (chosenStatus && chosenStatus !== 'new') {
        outStatuses[wid] = chosenStatus;
      }
      if (isObj(chosenWs)) {
        outWordStats[wid] = cloneJson(chosenWs);
      }
    }

    // Preserve wordStats for words that have stats without non-new status
    var wsKeys = unionStrings(Object.keys(lWs), Object.keys(rWs));
    for (var wsi = 0; wsi < wsKeys.length; wsi++) {
      var wsid = wsKeys[wsi];
      if (outWordStats[wsid] || outStatuses[wsid]) continue;
      if (isObj(lWs[wsid]) && !isObj(rWs[wsid])) outWordStats[wsid] = cloneJson(lWs[wsid]);
      else if (isObj(rWs[wsid]) && !isObj(lWs[wsid])) outWordStats[wsid] = cloneJson(rWs[wsid]);
      else if (isObj(lWs[wsid]) && isObj(rWs[wsid])) {
        var lLast = Number(lWs[wsid].lastReviewedAt || 0);
        var rLast = Number(rWs[wsid].lastReviewedAt || 0);
        var useRemoteWs = rLast > lLast ? true : (lLast > rLast ? false : rVocabNewer);
        outWordStats[wsid] = cloneJson(useRemoteWs ? rWs[wsid] : lWs[wsid]);
      }
    }

    // Merge groupSprint: prefer more-progressed groupSprint; tie-break by vocabUpdatedAt
    var lGsScore = gsScore(l.groupSprint);
    var rGsScore = gsScore(r.groupSprint);
    var chosenGs = null;
    if (rGsScore > lGsScore) chosenGs = cloneJson(r.groupSprint);
    else if (lGsScore > rGsScore) chosenGs = cloneJson(l.groupSprint);
    else chosenGs = cloneJson(rVocabNewer ? (r.groupSprint || l.groupSprint) : (l.groupSprint || r.groupSprint));

    // Merge notebookIds & customNotebook (respect intentional edits when newer; never overwrite with empty uninitialized side)
    var outNbIds = [];
    if (rVocabNewer) {
      outNbIds = Array.isArray(r.notebookIds) ? cloneJson(r.notebookIds) : (Array.isArray(l.notebookIds) ? cloneJson(l.notebookIds) : []);
    } else {
      outNbIds = Array.isArray(l.notebookIds) ? cloneJson(l.notebookIds) : (Array.isArray(r.notebookIds) ? cloneJson(r.notebookIds) : []);
    }
    if (!outNbIds.length && lVocabTs === 0 && Array.isArray(r.notebookIds) && r.notebookIds.length) {
      outNbIds = cloneJson(r.notebookIds);
    } else if (!outNbIds.length && rVocabTs === 0 && Array.isArray(l.notebookIds) && l.notebookIds.length) {
      outNbIds = cloneJson(l.notebookIds);
    }

    var outCustomNb = mergeCustomWordLists(l.customNotebook, r.customNotebook, 300, rVocabNewer);
    var outCustomVocab = mergeCustomWordLists(l.customVocab, r.customVocab, 500, rVocabNewer);

    // Merge confusedPairs
    var outPairs = {};
    var lPairs = isObj(l.confusedPairs) ? l.confusedPairs : {};
    var rPairs = isObj(r.confusedPairs) ? r.confusedPairs : {};
    var pairKeys = unionStrings(Object.keys(lPairs), Object.keys(rPairs));
    for (var pki = 0; pki < pairKeys.length; pki++) {
      var pk = pairKeys[pki];
      var lp = lPairs[pk];
      var rp = rPairs[pk];
      if (isObj(lp) && isObj(rp)) {
        outPairs[pk] = {
          a: lp.a || rp.a || '',
          b: lp.b || rp.b || '',
          kind: (Number(rp.lastAt || 0) > Number(lp.lastAt || 0)) ? (rp.kind || lp.kind) : (lp.kind || rp.kind),
          count: Math.max(Number(lp.count || 0), Number(rp.count || 0)),
          lastAt: Math.max(Number(lp.lastAt || 0), Number(rp.lastAt || 0))
        };
      } else {
        outPairs[pk] = cloneJson(isObj(rp) ? rp : lp);
      }
    }

    // Merge customZhSynonyms
    var outSyns = {};
    var lSyn = isObj(l.customZhSynonyms) ? l.customZhSynonyms : {};
    var rSyn = isObj(r.customZhSynonyms) ? r.customZhSynonyms : {};
    var synKeys = unionStrings(Object.keys(lSyn), Object.keys(rSyn));
    for (var syi = 0; syi < synKeys.length; syi++) {
      var syk = synKeys[syi];
      outSyns[syk] = unionStrings(lSyn[syk], rSyn[syk], 12);
    }

    // Merge speakingNotes
    var outSpNotes = {};
    var lSp = isObj(l.speakingNotes) ? l.speakingNotes : {};
    var rSp = isObj(r.speakingNotes) ? r.speakingNotes : {};
    var spKeys = unionStrings(Object.keys(lSp), Object.keys(rSp));
    for (var spi = 0; spi < spKeys.length; spi++) {
      var spk = spKeys[spi];
      var lNote = String(lSp[spk] || '');
      var rNote = String(rSp[spk] || '');
      if (lNote && !rNote) outSpNotes[spk] = lNote;
      else if (rNote && !lNote) outSpNotes[spk] = rNote;
      else outSpNotes[spk] = rVocabNewer ? rNote : lNote;
    }

    // Merge sentenceHistory
    var outSentHist = [];
    var seenHist = Object.create(null);
    var histSources = rVocabNewer
      ? [Array.isArray(r.sentenceHistory) ? r.sentenceHistory : [], Array.isArray(l.sentenceHistory) ? l.sentenceHistory : []]
      : [Array.isArray(l.sentenceHistory) ? l.sentenceHistory : [], Array.isArray(r.sentenceHistory) ? r.sentenceHistory : []];
    for (var hi = 0; hi < histSources.length; hi++) {
      for (var hj = 0; hj < histSources[hi].length; hj++) {
        var h = histSources[hi][hj];
        if (!isObj(h)) continue;
        var hk = String((h.time || '') + '|' + (h.sentence || ''));
        if (seenHist[hk]) continue;
        seenHist[hk] = true;
        outSentHist.push(cloneJson(h));
        if (outSentHist.length >= 60) break;
      }
      if (outSentHist.length >= 60) break;
    }

    // Today stats
    var lTd = String(l.todayDate || '');
    var rTd = String(r.todayDate || '');
    var outTodayDate = lTd >= rTd ? lTd : rTd;
    var outTodayDone = 0;
    var outTodayRight = 0;
    var outTodayWordOutcomes = {};
    var lOutcomes = (l.todayWordOutcomes && typeof l.todayWordOutcomes === 'object') ? l.todayWordOutcomes : {};
    var rOutcomes = (r.todayWordOutcomes && typeof r.todayWordOutcomes === 'object') ? r.todayWordOutcomes : {};
    if (lTd && lTd === rTd) {
      var baseOutcomes = rVocabNewer ? lOutcomes : rOutcomes;
      var topOutcomes = rVocabNewer ? rOutcomes : lOutcomes;
      Object.keys(baseOutcomes).forEach(function (k) { outTodayWordOutcomes[k] = Boolean(baseOutcomes[k]); });
      Object.keys(topOutcomes).forEach(function (k) {
        if (!Object.prototype.hasOwnProperty.call(outTodayWordOutcomes, k)) {
          outTodayWordOutcomes[k] = Boolean(topOutcomes[k]);
        }
      });
      var outcomeVals = Object.values(outTodayWordOutcomes);
      if (outcomeVals.length > 0) {
        outTodayDone = outcomeVals.length;
        outTodayRight = outcomeVals.filter(Boolean).length;
      } else {
        outTodayDone = Math.max(Number(l.todayDone || 0), Number(r.todayDone || 0));
        outTodayRight = Math.max(Number(l.todayRight || 0), Number(r.todayRight || 0));
      }
    } else if (outTodayDate === rTd && rTd) {
      outTodayWordOutcomes = cloneJson(rOutcomes);
      var rVals = Object.values(outTodayWordOutcomes);
      outTodayDone = rVals.length > 0 ? rVals.length : Number(r.todayDone || 0);
      outTodayRight = rVals.length > 0 ? rVals.filter(Boolean).length : Number(r.todayRight || 0);
    } else {
      outTodayWordOutcomes = cloneJson(lOutcomes);
      var lVals = Object.values(outTodayWordOutcomes);
      outTodayDone = lVals.length > 0 ? lVals.length : Number(l.todayDone || 0);
      outTodayRight = lVals.length > 0 ? lVals.filter(Boolean).length : Number(l.todayRight || 0);
    }

    var outTodayNewIds = [];
    var outTodayReviewIds = [];
    var lNewIds = Array.isArray(l.todayNewIds) ? l.todayNewIds : [];
    var rNewIds = Array.isArray(r.todayNewIds) ? r.todayNewIds : [];
    var lRevIds = Array.isArray(l.todayReviewIds) ? l.todayReviewIds : [];
    var rRevIds = Array.isArray(r.todayReviewIds) ? r.todayReviewIds : [];
    if (lTd && lTd === rTd) {
      outTodayNewIds = unionStrings(lNewIds, rNewIds);
      outTodayReviewIds = unionStrings(lRevIds, rRevIds);
    } else if (outTodayDate === rTd && rTd) {
      outTodayNewIds = unionStrings(rNewIds, []);
      outTodayReviewIds = unionStrings(rRevIds, []);
    } else {
      outTodayNewIds = unionStrings(lNewIds, []);
      outTodayReviewIds = unionStrings(lRevIds, []);
    }

    var lCbReset = Number(l.camBlankResetAt || 0);
    var rCbReset = Number(r.camBlankResetAt || 0);
    var lCbCleared = Array.isArray(l.camBlankCleared) ? l.camBlankCleared : [];
    var rCbCleared = Array.isArray(r.camBlankCleared) ? r.camBlankCleared : [];
    var outCamBlankResetAt = Math.max(lCbReset, rCbReset);
    var outCamBlankCleared = [];
    if (rCbReset > lCbReset) {
      outCamBlankCleared = unionStrings(rCbCleared, []);
    } else if (lCbReset > rCbReset) {
      outCamBlankCleared = unionStrings(lCbCleared, []);
    } else {
      outCamBlankCleared = unionStrings(lCbCleared, rCbCleared);
    }

    var lSwReset = Number(l.swFlashResetAt || 0);
    var rSwReset = Number(r.swFlashResetAt || 0);
    var lSwMastered = Array.isArray(l.swFlashMastered) ? l.swFlashMastered : [];
    var rSwMastered = Array.isArray(r.swFlashMastered) ? r.swFlashMastered : [];
    var outSwFlashResetAt = Math.max(lSwReset, rSwReset);
    var outSwFlashMastered = [];
    if (rSwReset > lSwReset) {
      outSwFlashMastered = unionStrings(rSwMastered, []);
    } else if (lSwReset > rSwReset) {
      outSwFlashMastered = unionStrings(lSwMastered, []);
    } else {
      outSwFlashMastered = unionStrings(lSwMastered, rSwMastered);
    }

    var lRmReset = Number(l.readingMistakeResetAt || 0);
    var rRmReset = Number(r.readingMistakeResetAt || 0);
    var lRmCleared = Array.isArray(l.readingMistakeCleared) ? l.readingMistakeCleared : [];
    var rRmCleared = Array.isArray(r.readingMistakeCleared) ? r.readingMistakeCleared : [];
    var outRmResetAt = Math.max(lRmReset, rRmReset);
    var outRmCleared = [];
    if (rRmReset > lRmReset) {
      outRmCleared = unionStrings(rRmCleared, []);
    } else if (lRmReset > rRmReset) {
      outRmCleared = unionStrings(lRmCleared, []);
    } else {
      outRmCleared = unionStrings(lRmCleared, rRmCleared);
    }

    var outVocabTs = Math.max(lVocabTs, rVocabTs);
    var outCheckTs = Math.max(lCheckTs, rCheckTs);
    var outUpdated = Math.max(lUpdated, rUpdated, outVocabTs, outCheckTs);

    // Merge vocabTierOverrides: wordId -> { tier: 'active'|'reading', updatedAt: number }
    var outTierOverrides = {};
    var lTiers = isObj(l.vocabTierOverrides) ? l.vocabTierOverrides : {};
    var rTiers = isObj(r.vocabTierOverrides) ? r.vocabTierOverrides : {};
    var tierKeys = unionStrings(Object.keys(lTiers), Object.keys(rTiers));
    for (var ti = 0; ti < tierKeys.length; ti++) {
      var tk = tierKeys[ti];
      var lt = isObj(lTiers[tk]) ? lTiers[tk] : null;
      var rt = isObj(rTiers[tk]) ? rTiers[tk] : null;
      if (lt && !rt) outTierOverrides[tk] = cloneJson(lt);
      else if (rt && !lt) outTierOverrides[tk] = cloneJson(rt);
      else if (lt && rt) {
        var ltt = Number(lt.updatedAt || 0);
        var rtt = Number(rt.updatedAt || 0);
        outTierOverrides[tk] = cloneJson((rtt > ltt || (rtt === ltt && rVocabNewer)) ? rt : lt);
      }
    }

    // Merge synPackMastered: packKey -> string[] (additive union)
    var outSynPackMastered = {};
    var lSpm = isObj(l.synPackMastered) ? l.synPackMastered : {};
    var rSpm = isObj(r.synPackMastered) ? r.synPackMastered : {};
    var spmKeys = unionStrings(Object.keys(lSpm), Object.keys(rSpm));
    for (var si = 0; si < spmKeys.length; si++) {
      var sk = spmKeys[si];
      outSynPackMastered[sk] = unionStrings(lSpm[sk], rSpm[sk]);
    }

    return {
      version: Number(vocabPref.version || vocabOther.version || 1),
      cleanSlateV2: Boolean(l.cleanSlateV2 || r.cleanSlateV2),
      reviewPrefsV2: Boolean(l.reviewPrefsV2 || r.reviewPrefsV2),
      syncKey: String(l.syncKey || r.syncKey || '').trim(),
      updatedAt: outUpdated,
      vocabUpdatedAt: outVocabTs,
      checkinUpdatedAt: outCheckTs,
      accent: String(vocabPref.accent || vocabOther.accent || 'en-GB'),
      scope: String(vocabPref.scope || vocabOther.scope || 'learned'),
      dateFilter: cloneJson(vocabPref.dateFilter || vocabOther.dateFilter || { mode: 'all', singleDate: '', startDate: '', endDate: '', onlyUnmastered: false }),
      enabledTypes: cloneJson(vocabPref.enabledTypes || vocabOther.enabledTypes || { en2zh: true, zh2en: true, listen: true }),
      retypeOnMiss: typeof vocabPref.retypeOnMiss === 'boolean' ? vocabPref.retypeOnMiss : (typeof vocabOther.retypeOnMiss === 'boolean' ? vocabOther.retypeOnMiss : true),
      grammarFilter: String(vocabPref.grammarFilter || vocabOther.grammarFilter || 'latest'),
      bindCount: Number(vocabPref.bindCount || vocabOther.bindCount || 2),
      statuses: outStatuses,
      statusMeta: outStatusMeta,
      wordStats: outWordStats,
      confusedPairs: outPairs,
      notebookIds: outNbIds,
      customNotebook: outCustomNb,
      customVocab: outCustomVocab,
      notebookSeeded_20261204: Boolean(l.notebookSeeded_20261204 || r.notebookSeeded_20261204),
      groupSprint: chosenGs,
      dueReview: mergeDueReview(l.dueReview, r.dueReview, rVocabNewer, outTodayDate),
      todayReview: mergeTodayReview(l.todayReview, r.todayReview, rVocabNewer),
      readingStats: mergeReadingStats(l.readingStats, r.readingStats, rVocabNewer),
      aiConfig: mergeAiConfig(l.aiConfig, r.aiConfig, rVocabNewer),
      listeningStats: mergeSimpleStats(l.listeningStats, r.listeningStats, rVocabNewer, false),
      camBlankCleared: outCamBlankCleared,
      camBlankResetAt: outCamBlankResetAt,
      swFlashMastered: outSwFlashMastered,
      swFlashResetAt: outSwFlashResetAt,
      readingMistakeCleared: outRmCleared,
      readingMistakeResetAt: outRmResetAt,
      paraphraseStats: mergeSimpleStats(l.paraphraseStats, r.paraphraseStats, rVocabNewer, false),
      vocabTierOverrides: outTierOverrides,
      synPackMastered: outSynPackMastered,
      speakingNotes: outSpNotes,
      customZhSynonyms: outSyns,
      sentDictation: mergeSimpleStats(l.sentDictation, r.sentDictation, rVocabNewer, true),
      dailyCheckin: mergeCheckin(l.dailyCheckin, r.dailyCheckin, rCheckNewer),
      todayDate: outTodayDate,
      todayDone: outTodayDone,
      todayRight: outTodayRight,
      todayWordOutcomes: outTodayWordOutcomes,
      todayNewIds: outTodayNewIds,
      todayReviewIds: outTodayReviewIds,
      dailyReviewRatio: [1, 2, 3].includes(Number(vocabPref.dailyReviewRatio)) ? Number(vocabPref.dailyReviewRatio) : ([1, 2, 3].includes(Number(vocabOther.dailyReviewRatio)) ? Number(vocabOther.dailyReviewRatio) : 3),
      dailyNewGoal: Math.max(10, Number(vocabPref.dailyNewGoal || vocabOther.dailyNewGoal || 20)),
      backlogFlattenedAt: Math.max(Number(l.backlogFlattenedAt || 0), Number(r.backlogFlattenedAt || 0)),
      todayGateBypassDate: (l.todayGateBypassDate === outTodayDate || r.todayGateBypassDate === outTodayDate) ? outTodayDate : '',
      sentenceHistory: outSentHist
    };
  }

  async function fetchCloudRow(supabaseUrl, anonKey, syncKey) {
    if (!supabaseUrl || !anonKey || !syncKey) {
      return { ok: false, found: false, remote: null, remoteTs: 0, status: 0, error: 'Missing config' };
    }
    try {
      var url = supabaseUrl + '/rest/v1/ielts_progress?sync_key=eq.' + encodeURIComponent(syncKey) + '&select=sync_key,payload,updated_at';
      var res = await fetch(url, {
        method: 'GET',
        cache: 'no-store',
        headers: {
          'apikey': anonKey,
          'Authorization': 'Bearer ' + anonKey,
          'Accept': 'application/json'
        }
      });
      if (!res.ok) {
        return { ok: false, found: false, remote: null, remoteTs: 0, status: res.status, error: 'HTTP ' + res.status };
      }
      var rows = await res.json();
      if (Array.isArray(rows) && rows.length > 0 && isObj(rows[0].payload)) {
        var remote = rows[0].payload;
        var rowTs = rows[0].updated_at ? (Date.parse(rows[0].updated_at) || 0) : 0;
        var remoteTs = Math.max(Number(remote.updatedAt || 0), rowTs);
        return { ok: true, found: true, remote: remote, remoteTs: remoteTs, status: res.status, error: '' };
      }
      return { ok: true, found: false, remote: null, remoteTs: 0, status: res.status, error: '' };
    } catch (err) {
      return { ok: false, found: false, remote: null, remoteTs: 0, status: 0, error: err && err.message ? err.message : 'Network error' };
    }
  }

  async function upsertCloudRow(supabaseUrl, anonKey, syncKey, payload, ts, opts) {
    if (!supabaseUrl || !anonKey || !syncKey) {
      return { ok: false, status: 0, error: 'Missing config' };
    }
    var o = isObj(opts) ? opts : {};
    var bodyStr = JSON.stringify({
      sync_key: syncKey,
      payload: payload,
      updated_at: new Date(ts || Date.now()).toISOString()
    });
    var canKeepalive = Boolean(o.keepalive) && bodyStr.length < 58000;
    try {
      var postOpts = {
        method: 'POST',
        headers: {
          'apikey': anonKey,
          'Authorization': 'Bearer ' + anonKey,
          'Content-Type': 'application/json',
          'Prefer': 'resolution=merge-duplicates,return=minimal'
        },
        body: bodyStr
      };
      if (canKeepalive) postOpts.keepalive = true;

      var res = await fetch(supabaseUrl + '/rest/v1/ielts_progress?on_conflict=sync_key', postOpts);
      if (res.ok) return { ok: true, status: res.status, error: '' };

      if (res.status >= 400 && res.status < 500) {
        var patchOpts = {
          method: 'PATCH',
          headers: {
            'apikey': anonKey,
            'Authorization': 'Bearer ' + anonKey,
            'Content-Type': 'application/json',
            'Prefer': 'return=minimal'
          },
          body: JSON.stringify({
            payload: payload,
            updated_at: new Date(ts || Date.now()).toISOString()
          })
        };
        if (canKeepalive) patchOpts.keepalive = true;
        var patchRes = await fetch(supabaseUrl + '/rest/v1/ielts_progress?sync_key=eq.' + encodeURIComponent(syncKey), patchOpts);
        if (patchRes.ok) return { ok: true, status: patchRes.status, error: '' };
        return { ok: false, status: patchRes.status, error: 'HTTP ' + patchRes.status };
      }
      return { ok: false, status: res.status, error: 'HTTP ' + res.status };
    } catch (err) {
      return { ok: false, status: 0, error: err && err.message ? err.message : 'Network error' };
    }
  }

  function statesDiffer(a, b) {
    if (!isObj(a) || !isObj(b)) return true;
    try {
      if (Number(a.updatedAt || 0) !== Number(b.updatedAt || 0)) return true;
      if (Number(a.vocabUpdatedAt || 0) !== Number(b.vocabUpdatedAt || 0)) return true;
      if (Number(a.checkinUpdatedAt || 0) !== Number(b.checkinUpdatedAt || 0)) return true;
      if (JSON.stringify(a.statuses || {}) !== JSON.stringify(b.statuses || {})) return true;
      if (JSON.stringify(a.groupSprint || {}) !== JSON.stringify(b.groupSprint || {})) return true;
      if (JSON.stringify(a.todayReview || {}) !== JSON.stringify(b.todayReview || {})) return true;
      if (JSON.stringify(a.dueReview || {}) !== JSON.stringify(b.dueReview || {})) return true;
      if (JSON.stringify(a.todayNewIds || []) !== JSON.stringify(b.todayNewIds || [])) return true;
      if (JSON.stringify(a.todayReviewIds || []) !== JSON.stringify(b.todayReviewIds || [])) return true;
      if (Number(a.dailyReviewRatio || 3) !== Number(b.dailyReviewRatio || 3)) return true;
      if (Boolean(a.reviewPrefsV2) !== Boolean(b.reviewPrefsV2)) return true;
      if (JSON.stringify(a.dailyCheckin || null) !== JSON.stringify(b.dailyCheckin || null)) return true;
      if (JSON.stringify(a.sentDictation || {}) !== JSON.stringify(b.sentDictation || {})) return true;
      if (JSON.stringify(a.readingStats || {}) !== JSON.stringify(b.readingStats || {})) return true;
      if (Number(a.readingVocabUpdatedAt || 0) !== Number(b.readingVocabUpdatedAt || 0)) return true;
      if (JSON.stringify(a.readingVocab || []) !== JSON.stringify(b.readingVocab || [])) return true;
      if (JSON.stringify(a.customVocab || []) !== JSON.stringify(b.customVocab || [])) return true;
      if (JSON.stringify(a.vocabTierOverrides || {}) !== JSON.stringify(b.vocabTierOverrides || {})) return true;
      if (JSON.stringify(a.synPackMastered || {}) !== JSON.stringify(b.synPackMastered || {})) return true;
      if (JSON.stringify(a.swFlashMastered || []) !== JSON.stringify(b.swFlashMastered || [])) return true;
      if (Number(a.swFlashResetAt || 0) !== Number(b.swFlashResetAt || 0)) return true;
      return false;
    } catch (e) {
      return true;
    }
  }

  global.__IELTS_SYNC__ = {
    mergeStates: mergeStates,
    fetchCloudRow: fetchCloudRow,
    upsertCloudRow: upsertCloudRow,
    statesDiffer: statesDiffer
  };
})(typeof window !== 'undefined' ? window : globalThis);
`;
}
