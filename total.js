
// Snapshot storage helpers
function loadSnapshots() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function saveSnapshots(list) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 50)));
    } catch {
        // Storage unavailable (private mode, etc.)
    }
}

function renderSnapshots() {
    const list = loadSnapshots();
    els.snapBody.innerHTML = '';
    const hasItems = list.length > 0;
    els.snapTable.classList.toggle('aqua-hidden', !hasItems);
    els.snapEmpty.classList.toggle('aqua-hidden', hasItems);

    list.forEach((item, idx) => {
        const tr = document.createElement('tr');
        const fields = [
            { text: item.saved, cls: 'aqua-table-mono' },
            { text: item.sport, cls: '' },
            { text: item.clock, cls: 'aqua-table-mono' },
            { text: item.score, cls: 'aqua-table-mono' },
            { text: item.projected, cls: 'aqua-table-mono' },
            { text: item.liveLine, cls: 'aqua-table-mono' },
            { text: item.edge, cls: 'aqua-table-mono' }
        ];
        fields.forEach(({ text, cls }) => {
            const td = document.createElement('td');
            if (cls) td.className = cls;
            td.textContent = text;
            tr.appendChild(td);
        });

        const delTd = document.createElement('td');
        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'aqua-btn aqua-btn--sm';
        delBtn.textContent = '\u00d7';
        delBtn.setAttribute('aria-label', `Remove snapshot ${item.clock}`);
        delBtn.addEventListener('click', () => {
            const next = loadSnapshots();
            next.splice(idx, 1);
            saveSnapshots(next);
            renderSnapshots();
        });
        delTd.appendChild(delBtn);
        tr.appendChild(delTd);

        els.snapBody.appendChild(tr);
    });
}

// --- Shareable URL helpers ---
function generateShareLink(snapshot) {
    const params = new URLSearchParams({
        s: snapshot.sportKey,
        a: snapshot.scoreA,
        b: snapshot.scoreB,
        c: `${snapshot.minVal}:${String(snapshot.secVal).padStart(2, '0')}`,
        p: snapshot.periodShort,
        t: snapshot.projected,
        ol: snapshot.hasLive ? snapshot.liveLineVal.toFixed(1) : '',
        pl: snapshot.hasPre ? (els.pregameLine.value || '') : ''
    });
    return `${window.location.origin}${window.location.pathname}?${params.toString()}`;
}

function applySharedState() {
    const params = new URLSearchParams(window.location.search);
    const sportKey = params.get('s');
    if (!sportKey || !SPORTS[sportKey]) return false;

    els.sport.value = sportKey;
    updateSportUI(true);

    const scoreA = params.get('a');
    const scoreB = params.get('b');
    if (scoreA !== null) els.scoreA.value = scoreA;
    if (scoreB !== null) els.scoreB.value = scoreB;

    const clockStr = params.get('c');
    if (clockStr) {
        const parts = clockStr.split(':');
        els.minutes.value = parts[0] || els.minutes.value;
        els.seconds.value = parts[1] || '0';
    }

    const period = params.get('p');
    if (period) {
        const opts = els.period.querySelectorAll('option');
        for (const opt of opts) {
            if (opt.value === period) {
                els.period.value = period;
                break;
            }
        }
    }

    const liveLine = params.get('ol');
    if (liveLine) els.liveLine.value = liveLine;

    return true;
}

// --- Clipboard helpers ---
async function copyPrediction() {
    if (!lastSnapshotState) return;
    const s = lastSnapshotState;
    const text = `Sports Total Prediction: ${els.predA.textContent} \u2013 ${els.predB.textContent} (${els.predTotal.textContent}) | ${els.info.textContent}`;
    const link = generateShareLink(s);

    let copySuccess = false;
    try {
        await navigator.clipboard.writeText(text);
        copySuccess = true;
    } catch {
        // Fallback for older browsers
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        copySuccess = true;
    }

    if (copySuccess) {
        els.copyResult.textContent = '\u2713 Copied!';
        setTimeout(() => { els.copyResult.textContent = '\ud83d\udccb Copy'; }, 2500);

        // Also copy link to clipboard on second click
        els.copyResult.title = 'Click again to copy shareable link';
        els.copyResult.onclick = () => {
            (async () => {
                try {
                    await navigator.clipboard.writeText(link);
                    els.copyResult.textContent = '\u2713 Link Copied!';
                    setTimeout(() => { els.copyResult.textContent = '\ud83d\udccb Copy'; }, 2500);
                } catch {
                    window.open(link, '_blank');
                }
            })();
        };
    }
}

// --- Event bindings ---
els.sport.addEventListener('change', () => {
    els.overtime.checked = false;
    updateSportUI(true);
    calculate();
});

els.overtime.addEventListener('change', () => {
    updateSportUI(true);
    calculate();
});

els.period.addEventListener('change', calculate);
els.gameScript.addEventListener('change', calculate);
els.paceAdjust.addEventListener('change', calculate);

[els.scoreA, els.scoreB, els.minutes, els.seconds, els.pregameLine, els.liveLine].forEach((input) => {
    input.addEventListener('input', calculate);
    input.addEventListener('change', calculate);
});

els.calc.addEventListener('click', calculate);

els.saveSnap.addEventListener('click', () => {
    calculate();
    if (!lastSnapshotState) return;
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const list = loadSnapshots();
    list.unshift({ saved: timeStr, ...lastSnapshotState, timestamp: now.toISOString() });
    saveSnapshots(list);
    renderSnapshots();
});

els.resetGame.addEventListener('click', () => {
    els.scoreA.value = '0';
    els.scoreB.value = '0';
    els.overtime.checked = false;
    els.pregameLine.value = '';
    els.liveLine.value = '';
    els.gameScript.value = 'auto';
    els.paceAdjust.value = '1.00';
    updateSportUI(true);
    calculate();
});

els.clearSnaps.addEventListener('click', () => {
    saveSnapshots([]);
    renderSnapshots();
});

els.copyResult.addEventListener('click', copyPrediction);

// Init: apply shared state, then calculate
const wasShared = applySharedState();
updateSportUI(true);
calculate();
renderSnapshots();
