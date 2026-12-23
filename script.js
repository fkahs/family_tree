const personForm = document.getElementById('personForm');
const photoInput = document.getElementById('photoInput');
const nameInput = document.getElementById('nameInput');
const genderInput = document.getElementById('genderInput');
const partnerSelect = document.getElementById('partnerSelect');
const parent1Select = document.getElementById('parent1Select');
const parent2Select = document.getElementById('parent2Select');
const bloodInput = document.getElementById('bloodInput');
const diseaseInput = document.getElementById('diseaseInput');
const noteInput = document.getElementById('noteInput');

const geneModeRadios = document.querySelectorAll('input[name="geneMode"]');
const manualGeneArea = document.getElementById('manualGeneArea');
const autoGeneArea = document.getElementById('autoGeneArea');
const autoResultBox = document.getElementById('autoResultBox');

const canvasArea = document.getElementById('canvasArea');
const nodesLayer = document.getElementById('nodesLayer');
const linesLayer = document.getElementById('linesLayer');
const saveImgBtn = document.getElementById('saveImgBtn');
const clearBtn = document.getElementById('clearBtn');

const editModal = document.getElementById('editModal');
const editForm = document.getElementById('editForm');
const editPhotoInput = document.getElementById('editPhotoInput');
const editNameInput = document.getElementById('editNameInput');
const editGenderInput = document.getElementById('editGenderInput');
const editBloodInput = document.getElementById('editBloodInput');
const editDiseaseInput = document.getElementById('editDiseaseInput');
const editParent1Select = document.getElementById('editParent1Select');
const editParent2Select = document.getElementById('editParent2Select');
const editNoteInput = document.getElementById('editNoteInput');
const cancelEditBtn = document.getElementById('cancelEditBtn');

const NODE_W = 124;
const CIRCLE_SIZE = 88;
const TRUNK_COLOR = '#8b6a47';
const TRUNK_WIDTH = 8;

let people = [];
let partnerLinks = [];
let nextId = 1;
let selectedId = null;
let editingId = null;
let linkingState = null;

const defaultMaleImg = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' fill='%23dbeafe'/%3E%3Ctext x='50' y='65' font-size='48' text-anchor='middle' fill='%232563eb'%3E%E7%94%B7%3C/text%3E%3C/svg%3E";
const defaultFemaleImg = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' fill='%23fce7f3'/%3E%3Ctext x='50' y='65' font-size='48' text-anchor='middle' fill='%23db2777'%3E%E5%A5%B3%3C/text%3E%3C/svg%3E";

geneModeRadios.forEach((radio) => {
    radio.addEventListener('change', (e) => {
        const isAuto = e.target.value === 'auto';
        if (manualGeneArea) manualGeneArea.style.display = isAuto ? 'none' : 'block';
        if (autoGeneArea) autoGeneArea.style.display = isAuto ? 'block' : 'none';
        if (isAuto) updateAutoPreview();
    });
});

parent1Select?.addEventListener('change', updateAutoPreview);
parent2Select?.addEventListener('change', updateAutoPreview);

function crossGenes(g1, g2) {
    const out = [];
    for (const a of g1) {
        for (const b of g2) {
            const pair = [a, b].sort((x, y) => {
                if (x === 'O' && y !== 'O') return 1;
                if (y === 'O' && x !== 'O') return -1;
                if (x === 'd' && y === 'N') return 1;
                if (y === 'd' && x === 'N') return -1;
                return x.localeCompare(y);
            }).join('');
            out.push(pair);
        }
    }
    return out;
}

function getProbText(arr) {
    const counts = {};
    arr.forEach((x) => { counts[x] = (counts[x] || 0) + 1; });
    return Object.entries(counts)
        .map(([k, v]) => `${k}(${Math.round((v / arr.length) * 100)}%)`)
        .join(', ');
}

function updateAutoPreview() {
    if (!autoResultBox) return;
    const p1 = people.find((p) => p.id == parent1Select?.value);
    const p2 = people.find((p) => p.id == parent2Select?.value);
    if (!p1 || !p2) {
        autoResultBox.innerHTML = '부모 2명을 선택하면 유전 확률을 계산합니다.';
        return;
    }
    autoResultBox.innerHTML = `
        <b>[유전 확률 예측]</b><br>
        • 혈액형: ${getProbText(crossGenes(p1.blood, p2.blood))}<br>
        • 유전병: ${getProbText(crossGenes(p1.disease, p2.disease))}
    `;
}

function getBloodShort(g) {
    if (g === 'AA' || g === 'AO') return 'A형';
    if (g === 'BB' || g === 'BO') return 'B형';
    if (g === 'AB') return 'AB형';
    return 'O형';
}

function getDiseaseShort(d) {
    if (d === 'dd') return '발현';
    if (d === 'Nd') return '보인';
    return '정상';
}

function togglePartnerLink(idA, idB) {
    if (!idA || !idB || idA === idB) return;
    const idx = partnerLinks.findIndex(
        (l) => (l.a === idA && l.b === idB) || (l.a === idB && l.b === idA)
    );
    if (idx >= 0) partnerLinks.splice(idx, 1);
    else partnerLinks.push({ a: idA, b: idB });
    drawLines();
}

personForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const mode = document.querySelector('input[name="geneMode"]:checked')?.value || 'manual';
    let blood = bloodInput?.value || 'OO';
    let disease = diseaseInput?.value || 'NN';
    const partnerId = partnerSelect?.value ? Number(partnerSelect.value) : null;
    const p1Id = parent1Select?.value ? Number(parent1Select.value) : null;
    const p2Id = parent2Select?.value ? Number(parent2Select.value) : null;

    if (mode === 'auto') {
        const p1 = people.find((p) => p.id === p1Id);
        const p2 = people.find((p) => p.id === p2Id);
        if (!p1 || !p2) {
            alert('자동 계산을 위해 부모 2명을 선택해주세요.');
            return;
        }
        const bList = crossGenes(p1.blood, p2.blood);
        const dList = crossGenes(p1.disease, p2.disease);
        blood = bList[Math.floor(Math.random() * bList.length)];
        disease = dList[Math.floor(Math.random() * dList.length)];
    }

    const gender = genderInput?.value || 'male';
    const file = photoInput?.files?.[0];

    const createPerson = (imgSrc) => {
        const person = {
            id: nextId++,
            name: (nameInput?.value || '').trim(),
            gender,
            photo: imgSrc,
            hasCustomPhoto: Boolean(file),
            blood,
            disease,
            note: (noteInput?.value || '').trim(),
            parents: [p1Id, p2Id].filter(Boolean),
            x: 50 + (people.length % 5) * 150,
            y: 45 + Math.floor(people.length / 5) * 185
        };
        people.push(person);
        if (partnerId) togglePartnerLink(partnerId, person.id);
        if (p1Id && p2Id) {
            const exists = partnerLinks.some(
                (l) => (l.a === p1Id && l.b === p2Id) || (l.a === p2Id && l.b === p1Id)
            );
            if (!exists) partnerLinks.push({ a: p1Id, b: p2Id });
        }

        selectedId = person.id;
        updateDropdowns();
        render();
        personForm.reset();
        if (photoInput) photoInput.value = '';
        if (manualGeneArea) manualGeneArea.style.display = 'block';
        if (autoGeneArea) autoGeneArea.style.display = 'none';
    };

    if (file) {
        const reader = new FileReader();
        reader.onload = (ev) => createPerson(ev.target.result);
        reader.readAsDataURL(file);
    } else {
        createPerson(gender === 'male' ? defaultMaleImg : defaultFemaleImg);
    }
});

function updateDropdowns() {
    if (!partnerSelect || !parent1Select || !parent2Select) return;
    const pv = partnerSelect.value;
    const p1v = parent1Select.value;
    const p2v = parent2Select.value;
    const opts = '<option value="">-- 선택 안함 --</option>' + people.map((p) =>
        `<option value="${p.id}">[${p.gender === 'male' ? '男' : '女'}] ${p.name}</option>`
    ).join('');
    partnerSelect.innerHTML = opts;
    parent1Select.innerHTML = opts;
    parent2Select.innerHTML = opts;
    partnerSelect.value = pv;
    parent1Select.value = p1v;
    parent2Select.value = p2v;
}

function openEditModal(person) {
    editingId = person.id;
    if (editPhotoInput) editPhotoInput.value = '';
    editNameInput.value = person.name;
    editGenderInput.value = person.gender;
    editBloodInput.value = person.blood;
    editDiseaseInput.value = person.disease;
    editNoteInput.value = person.note || '';

    const candidates = people.filter((p) => p.id !== person.id);
    const opts = '<option value="">-- 선택 안함 --</option>' + candidates.map((p) =>
        `<option value="${p.id}">[${p.gender === 'male' ? '男' : '女'}] ${p.name}</option>`
    ).join('');
    editParent1Select.innerHTML = opts;
    editParent2Select.innerHTML = opts;
    editParent1Select.value = person.parents?.[0] ? String(person.parents[0]) : '';
    editParent2Select.value = person.parents?.[1] ? String(person.parents[1]) : '';

    editModal.classList.remove('hidden');
}

function closeEditModal() {
    editingId = null;
    editModal.classList.add('hidden');
}

cancelEditBtn?.addEventListener('click', closeEditModal);
editModal?.addEventListener('click', (e) => {
    if (e.target === editModal) closeEditModal();
});

editForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const person = people.find((p) => p.id === editingId);
    if (!person) return;

    const applyChanges = (newPhoto, photoChanged) => {
        const prevGender = person.gender;
        person.name = editNameInput.value.trim();
        person.gender = editGenderInput.value;
        person.blood = editBloodInput.value;
        person.disease = editDiseaseInput.value;
        person.note = editNoteInput.value.trim();

        const p1 = editParent1Select.value ? Number(editParent1Select.value) : null;
        const p2 = editParent2Select.value ? Number(editParent2Select.value) : null;
        person.parents = [p1, p2].filter((id) => id && id !== person.id);

        if (photoChanged) {
            person.photo = newPhoto;
            person.hasCustomPhoto = true;
        } else if (!person.hasCustomPhoto && prevGender !== person.gender) {
            person.photo = person.gender === 'male' ? defaultMaleImg : defaultFemaleImg;
        }

        updateDropdowns();
        render();
        closeEditModal();
    };

    const file = editPhotoInput?.files?.[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (ev) => applyChanges(ev.target.result, true);
        reader.readAsDataURL(file);
    } else {
        applyChanges(person.photo, false);
    }
});

function render() {
    if (!nodesLayer) return;
    nodesLayer.innerHTML = '';
    people.forEach((p) => {
        const node = document.createElement('div');
        node.className = `person-node ${p.gender} ${p.disease === 'dd' ? 'affected' : ''} ${p.id === selectedId ? 'selected' : ''}`;
        node.style.left = `${p.x}px`;
        node.style.top = `${p.y}px`;
        node.dataset.id = p.id;
        node.tabIndex = 0;

        node.innerHTML = `
            <div class="circle-wrap">
                <span class="gender-badge">${p.gender === 'male' ? '男' : '女'}</span>
                <button type="button" class="delete-btn" onclick="deletePerson(${p.id})">×</button>
                <img src="${p.photo}" class="person-photo" alt="${p.name}">
                <button type="button" class="link-handle" title="드래그해 가로선 연결">🔗</button>
            </div>
            <div class="person-meta">
                <div class="person-name">${p.name}</div>
                <div class="person-gene">${getBloodShort(p.blood)} · ${getDiseaseShort(p.disease)}</div>
                ${p.note ? `<div class="person-note">${p.note}</div>` : ''}
            </div>
        `;

        bindNodeEvents(node, p);
        nodesLayer.appendChild(node);
    });
    drawLines();
}

function getCircleCenter(person) {
    return {
        x: person.x + NODE_W / 2,
        y: person.y + CIRCLE_SIZE / 2
    };
}

function bindNodeEvents(element, person) {
    const handle = element.querySelector('.link-handle');

    handle?.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        const rect = canvasArea.getBoundingClientRect();
        linkingState = { fromId: person.id, x: e.clientX - rect.left, y: e.clientY - rect.top };
        handle.setPointerCapture(e.pointerId);
        drawLines();
    });

    handle?.addEventListener('pointermove', (e) => {
        if (!linkingState) return;
        const rect = canvasArea.getBoundingClientRect();
        linkingState.x = e.clientX - rect.left;
        linkingState.y = e.clientY - rect.top;

        document.querySelectorAll('.person-node').forEach((el) => {
            const r = el.querySelector('.circle-wrap').getBoundingClientRect();
            const hit = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
            el.classList.toggle('drop-target', hit && Number(el.dataset.id) !== linkingState.fromId);
        });
        drawLines();
    });

    const finishLink = (e) => {
        if (!linkingState) return;
        const target = document.querySelector('.person-node.drop-target');
        if (target) togglePartnerLink(linkingState.fromId, Number(target.dataset.id));
        document.querySelectorAll('.person-node').forEach((el) => el.classList.remove('drop-target'));
        linkingState = null;
        if (handle.hasPointerCapture(e.pointerId)) handle.releasePointerCapture(e.pointerId);
        drawLines();
    };
    handle?.addEventListener('pointerup', finishLink);
    handle?.addEventListener('pointercancel', finishLink);

    let dragging = false, movedDist = 0, startX, startY, initX, initY;
    element.addEventListener('pointerdown', (e) => {
        if (e.target.classList.contains('delete-btn') || e.target.classList.contains('link-handle')) return;
        e.stopPropagation();
        selectedId = person.id;
        document.querySelectorAll('.person-node').forEach((n) => n.classList.remove('selected'));
        element.classList.add('selected');

        dragging = true;
        movedDist = 0;
        startX = e.clientX;
        startY = e.clientY;
        initX = person.x;
        initY = person.y;
        element.setPointerCapture(e.pointerId);
        element.style.zIndex = 100;
    });

    element.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        movedDist = Math.hypot(dx, dy);

        const rect = nodesLayer.getBoundingClientRect();
        person.x = Math.max(0, Math.min(initX + dx, rect.width - NODE_W));
        person.y = Math.max(0, Math.min(initY + dy, rect.height - (CIRCLE_SIZE + 46)));
        element.style.left = `${person.x}px`;
        element.style.top = `${person.y}px`;
        drawLines();
    });

    const stop = (e) => {
        if (!dragging) return;
        dragging = false;
        element.style.zIndex = '';
        if (element.hasPointerCapture(e.pointerId)) element.releasePointerCapture(e.pointerId);
        if (movedDist < 6) openEditModal(person);
    };
    element.addEventListener('pointerup', stop);
    element.addEventListener('pointercancel', stop);
}

function addSvgLine(x1, y1, x2, y2, color = TRUNK_COLOR, width = TRUNK_WIDTH, dash = '') {
    if (!linesLayer) return;
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', x1);
    line.setAttribute('y1', y1);
    line.setAttribute('x2', x2);
    line.setAttribute('y2', y2);
    line.setAttribute('stroke', color);
    line.setAttribute('stroke-width', width);
    line.setAttribute('stroke-linecap', 'square');
    if (dash) line.setAttribute('stroke-dasharray', dash);
    linesLayer.appendChild(line);
}

function buildFamilyGroups() {
    const groups = {};
    people.forEach((child) => {
        if (!child.parents || child.parents.length === 0) return;
        const parentIds = [...child.parents].sort((a, b) => a - b);
        const key = parentIds.join('-');
        if (!groups[key]) groups[key] = { parentIds, children: [] };
        groups[key].children.push(child);
    });
    return Object.values(groups);
}

function drawLines() {
    if (!linesLayer) return;
    linesLayer.innerHTML = '';

    partnerLinks.forEach((l) => {
        const pA = people.find((p) => p.id === l.a);
        const pB = people.find((p) => p.id === l.b);
        if (!pA || !pB) return;

        const cA = getCircleCenter(pA);
        const cB = getCircleCenter(pB);

        if (Math.abs(cA.y - cB.y) < 15) {
            const y = (cA.y + cB.y) / 2;
            addSvgLine(cA.x, y, cB.x, y);
        } else {
            const midX = (cA.x + cB.x) / 2;
            addSvgLine(cA.x, cA.y, midX, cA.y);
            addSvgLine(midX, cA.y, midX, cB.y);
            addSvgLine(midX, cB.y, cB.x, cB.y);
        }
    });

    buildFamilyGroups().forEach((group) => {
        const ps = group.parentIds.map((id) => people.find((p) => p.id === id)).filter(Boolean);
        if (ps.length === 0) return;

        const centers = ps.map(getCircleCenter);
        const rootX = centers.reduce((s, c) => s + c.x, 0) / centers.length;
        const rootY = centers.reduce((s, c) => s + c.y, 0) / centers.length;

        const minChildTopY = Math.min(...group.children.map((c) => c.y));
        const branchY = Math.max(rootY + 24, minChildTopY - 26);

        addSvgLine(rootX, rootY, rootX, branchY);
        const allX = [rootX, ...group.children.map((c) => c.x + NODE_W / 2)];
        addSvgLine(Math.min(...allX), branchY, Math.max(...allX), branchY);
        group.children.forEach((child) => {
            const cx = child.x + NODE_W / 2;
            addSvgLine(cx, branchY, cx, child.y);
        });
    });

    if (linkingState) {
        const src = people.find((p) => p.id === linkingState.fromId);
        if (src) {
            const c = getCircleCenter(src);
            addSvgLine(c.x, c.y, linkingState.x, linkingState.y, '#10b981', 3, '6 4');
        }
    }
}

document.addEventListener('keydown', (e) => {
    if (!editModal.classList.contains('hidden')) {
        if (e.key === 'Escape') closeEditModal();
        return;
    }
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || selectedId === null) return;
    const person = people.find((p) => p.id === selectedId);
    const nodeEl = document.querySelector(`.person-node[data-id="${selectedId}"]`);
    if (!person || !nodeEl || !nodesLayer) return;

    const step = e.shiftKey ? 30 : 10;
    const rect = nodesLayer.getBoundingClientRect();
    let moved = false;
    if (e.key === 'ArrowLeft') { person.x -= step; moved = true; }
    else if (e.key === 'ArrowRight') { person.x += step; moved = true; }
    else if (e.key === 'ArrowUp') { person.y -= step; moved = true; }
    else if (e.key === 'ArrowDown') { person.y += step; moved = true; }
    else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        deletePerson(selectedId);
        return;
    }
    if (moved) {
        e.preventDefault();
        person.x = Math.max(0, Math.min(person.x, rect.width - NODE_W));
        person.y = Math.max(0, Math.min(person.y, rect.height - (CIRCLE_SIZE + 46)));
        nodeEl.style.left = `${person.x}px`;
        nodeEl.style.top = `${person.y}px`;
        drawLines();
    }
});

window.deletePerson = function(id) {
    people = people.filter((p) => p.id !== id);
    partnerLinks = partnerLinks.filter((l) => l.a !== id && l.b !== id);
    people.forEach((p) => { p.parents = p.parents.filter((pid) => pid !== id); });
    if (selectedId === id) selectedId = null;
    updateDropdowns();
    render();
};

clearBtn?.addEventListener('click', () => {
    if (confirm('모든 가계도 데이터를 삭제할까요?')) {
        people = [];
        partnerLinks = [];
        selectedId = null;
        updateDropdowns();
        render();
    }
});

saveImgBtn?.addEventListener('click', async () => {
    if (people.length === 0) return alert('저장할 인물이 없습니다.');
    const rect = canvasArea.getBoundingClientRect();
    const canvas = document.createElement('canvas');
    canvas.width = rect.width;
    canvas.height = rect.height;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = TRUNK_COLOR;
    ctx.lineWidth = TRUNK_WIDTH;
    ctx.lineCap = 'square';

    const drawC = (x1, y1, x2, y2) => {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
    };

    partnerLinks.forEach((l) => {
        const pA = people.find((p) => p.id === l.a);
        const pB = people.find((p) => p.id === l.b);
        if (!pA || !pB) return;
        const cA = getCircleCenter(pA);
        const cB = getCircleCenter(pB);
        if (Math.abs(cA.y - cB.y) < 15) {
            const y = (cA.y + cB.y) / 2;
            drawC(cA.x, y, cB.x, y);
        } else {
            const midX = (cA.x + cB.x) / 2;
            drawC(cA.x, cA.y, midX, cA.y);
            drawC(midX, cA.y, midX, cB.y);
            drawC(midX, cB.y, cB.x, cB.y);
        }
    });

    buildFamilyGroups().forEach((group) => {
        const ps = group.parentIds.map((id) => people.find((p) => p.id === id)).filter(Boolean);
        if (ps.length === 0) return;
        const centers = ps.map(getCircleCenter);
        const rootX = centers.reduce((s, c) => s + c.x, 0) / centers.length;
        const rootY = centers.reduce((s, c) => s + c.y, 0) / centers.length;
        const minChildTopY = Math.min(...group.children.map((c) => c.y));
        const branchY = Math.max(rootY + 24, minChildTopY - 26);

        drawC(rootX, rootY, rootX, branchY);
        const allX = [rootX, ...group.children.map((c) => c.x + NODE_W / 2)];
        drawC(Math.min(...allX), branchY, Math.max(...allX), branchY);
        group.children.forEach((child) => {
            const cx = child.x + NODE_W / 2;
            drawC(cx, branchY, cx, child.y);
        });
    });

    const loadImg = (src) => new Promise((res) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => res(img);
        img.onerror = () => res(null);
        img.src = src;
    });

    for (const p of people) {
        const cx = p.x + NODE_W / 2;
        const cy = p.y + CIRCLE_SIZE / 2;
        const r = CIRCLE_SIZE / 2;
        const borderColor = p.gender === 'male' ? '#2563eb' : '#db2777';

        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fillStyle = p.disease === 'dd' ? '#fef3c7' : '#eef6e4';
        ctx.fill();
        ctx.clip();

        const img = await loadImg(p.photo);
        if (img) {
            const scale = Math.max(CIRCLE_SIZE / img.width, CIRCLE_SIZE / img.height);
            const dw = img.width * scale;
            const dh = img.height * scale;
            ctx.drawImage(img, cx - dw / 2, cy - dh / 2, dw, dh);
        }
        ctx.restore();

        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = borderColor;
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.fillStyle = '#1e293b';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(p.name, cx, p.y + CIRCLE_SIZE + 18);

        ctx.fillStyle = '#9a3412';
        ctx.font = 'bold 10px sans-serif';
        ctx.fillText(`${getBloodShort(p.blood)} · ${getDiseaseShort(p.disease)}`, cx, p.y + CIRCLE_SIZE + 32);

        if (p.note) {
            ctx.fillStyle = '#475569';
            ctx.font = '10px sans-serif';
            ctx.fillText(p.note.slice(0, 14), cx, p.y + CIRCLE_SIZE + 45);
        }
    }

    const a = document.createElement('a');
    a.download = 'circle-family-tree.png';
    a.href = canvas.toDataURL('image/png');
    a.click();
});