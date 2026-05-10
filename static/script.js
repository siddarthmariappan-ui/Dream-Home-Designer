const roomTypes = [
    { id: 'bedroom', name: 'Bedroom', icon: 'fa-bed', color: '#ff7b54' },
    { id: 'kitchen', name: 'Kitchen', icon: 'fa-fire-burner', color: '#ffb26b' },
    { id: 'bathroom', name: 'Bathroom', icon: 'fa-bath', color: '#ffd56b' },
    { id: 'hall', name: 'Hall', icon: 'fa-couch', color: '#939b62' },
    { id: 'dining', name: 'Dining Room', icon: 'fa-utensils', color: '#e0c097' },
    { id: 'balcony', name: 'Balcony', icon: 'fa-wind', color: '#8b8a8b' },
    { id: 'garden', name: 'Garden', icon: 'fa-leaf', color: '#4caf50' },
    { id: 'pool', name: 'Swimming Pool', icon: 'fa-water', color: '#03a9f4' },
    { id: 'guest', name: 'Guest Room', icon: 'fa-people-arrows', color: '#9c27b0' }
];

let state = {
    step: 0,
    totalSqft: 0,
    pricePerSqft: 16000,
    rooms: [] // { uuid, typeId, sqft }
};

document.addEventListener('DOMContentLoaded', () => {
    initSelect();
    updateUI();
});

function initSelect() {
    const select = document.getElementById('room-type-select');
    roomTypes.forEach(rt => {
        const opt = document.createElement('option');
        opt.value = rt.id;
        opt.innerText = rt.name;
        select.appendChild(opt);
    });
}

function goToStep(step) {
    // Before going to step 3, validate and predict
    if (step === 3) {
        if (!validateNoExceed()) {
            alert('Cannot proceed. You have exceeded your total square footage limit.');
            return;
        }
        predictPrice(); // Start prediction, then go to step
    }

    state.step = step;
    
    // Hide all steps
    document.querySelectorAll('.step-section').forEach(el => {
        el.classList.remove('active');
        el.classList.add('hidden');
    });

    // Show target step
    const target = document.getElementById(`step-${['landing', 'size', 'rooms', 'summary'][step]}`);
    if (target) {
        target.classList.remove('hidden');
        // Small delay for fade in animation
        setTimeout(() => target.classList.add('active'), 50);
    }
}

function validateSizeAndProceed() {
    const input = document.getElementById('total-sqft').value;
    const priceInput = document.getElementById('price-per-sqft').value;
    
    const size = parseFloat(input);
    const price = parseFloat(priceInput);
    
    if (!size || isNaN(size) || size < 100) {
        alert("Please enter a valid house size (min 100 sq ft).");
        return;
    }
    if (!price || isNaN(price) || price < 1) {
        alert("Please enter a valid price per sq ft.");
        return;
    }
    
    state.totalSqft = size;
    state.pricePerSqft = price;
    
    document.getElementById('display-total-sqft').innerText = size;
    updateUI();
    goToStep(2);
}

function addRoom() {
    const typeId = document.getElementById('room-type-select').value;
    const sqftRaw = document.getElementById('room-sqft-input').value;
    const sqft = parseFloat(sqftRaw);

    if (!sqft || isNaN(sqft) || sqft < 10) {
        alert('Please enter a valid square footage for the room.');
        return;
    }

    state.rooms.push({
        uuid: Date.now().toString() + Math.random().toString(),
        typeId,
        sqft
    });

    document.getElementById('room-sqft-input').value = '';
    updateUI();
}

function removeRoom(uuid) {
    state.rooms = state.rooms.filter(r => r.uuid !== uuid);
    updateUI();
}

function validateNoExceed() {
    const used = state.rooms.reduce((acc, r) => acc + r.sqft, 0);
    return used <= state.totalSqft;
}

function updateUI() {
    const usedSqft = state.rooms.reduce((acc, r) => acc + r.sqft, 0);
    
    // Update Tracker
    document.getElementById('used-sqft').innerText = usedSqft;
    document.getElementById('max-sqft').innerText = state.totalSqft;
    
    const fillPercent = state.totalSqft > 0 ? Math.min((usedSqft / state.totalSqft) * 100, 100) : 0;
    const fillEl = document.getElementById('tracker-fill');
    fillEl.style.width = fillPercent + '%';

    const errEl = document.getElementById('error-message');
    const finishBtn = document.getElementById('finish-btn');
    
    if (usedSqft > state.totalSqft) {
        fillEl.style.backgroundColor = 'var(--danger)';
        errEl.style.display = 'block';
        finishBtn.disabled = true;
    } else {
        fillEl.style.backgroundColor = 'var(--primary)';
        errEl.style.display = 'none';
        finishBtn.disabled = false;
    }

    // Update Room List
    const listEl = document.getElementById('rooms-list-detailed');
    if(listEl) {
        listEl.innerHTML = '';
        state.rooms.forEach(room => {
            const rt = roomTypes.find(t => t.id === room.typeId);
            const div = document.createElement('div');
            div.className = 'room-detail-item';
            div.innerHTML = `
                <div class="room-pill" style="border-left-color: ${rt.color}">
                    <i class="fa-solid ${rt.icon}" style="color: ${rt.color}"></i>
                    <span>${rt.name}</span>
                </div>
                <div class="room-size-spec">
                    ${room.sqft} sqft
                    <button class="btn-icon" onclick="removeRoom('${room.uuid}')"><i class="fa-solid fa-trash"></i></button>
                </div>
            `;
            listEl.appendChild(div);
        });
    }

    renderBlueprint();
}

function renderBlueprint() {
    const dcvs = document.getElementById('draft-blueprint-canvas');
    if(!dcvs) return;
    
    dcvs.innerHTML = '';
    
    if (state.rooms.length === 0) {
        dcvs.innerHTML = '<div class="empty-blueprint">Add rooms to generate your floor plan.</div>';
        return;
    }

    state.rooms.forEach(room => {
        const rt = roomTypes.find(t => t.id === room.typeId);
        const el = document.createElement('div');
        el.className = 'blueprint-room';
        el.style.backgroundColor = rt.color + 'aa'; // with opacity
        el.style.borderColor = rt.color;
        
        // Calculate Grid spans based on sqrt for 2D area proxy.
        // Assuming base unit of 50 sqft = 1 cell.
        const cells = Math.max(1, Math.round(room.sqft / 50));
        
        // Let's decide cols & rows based on square root to keep it squarish
        const span = Math.max(1, Math.round(Math.sqrt(cells)));
        el.style.gridColumnEnd = `span ${span}`;
        el.style.gridRowEnd = `span ${span}`;

        el.innerHTML = `
            <i class="fa-solid ${rt.icon}"></i>
            <span class="room-name">${rt.name}</span>
            <span class="room-area">${room.sqft} sqft</span>
        `;
        dcvs.appendChild(el);
    });

    // Mirror to final canvas if it exists
    const fcvs = document.getElementById('final-blueprint-canvas');
    if (fcvs) {
        fcvs.innerHTML = dcvs.innerHTML;
    }
}

async function predictPrice() {
    const loading = document.getElementById('loading-overlay');
    loading.classList.remove('hidden');

    // Aggregate room counts for backend
    let counts = {};
    state.rooms.forEach(r => {
        counts[r.typeId] = (counts[r.typeId] || 0) + 1;
    });

    const payload = {
        sqft: state.totalSqft,
        price_per_sqft: state.pricePerSqft,
        rooms: counts
    };

    try {
        const response = await fetch('/api/predict', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        
        const data = await response.json();
        
        const priceEl = document.getElementById('final-price-value');
        if (data.success) {
            const formatter = new Intl.NumberFormat('en-IN', {
                style: 'currency',
                currency: 'INR',
                maximumFractionDigits: 0
            });
            priceEl.innerText = formatter.format(data.predicted_price);
            document.getElementById('stat-size').innerText = state.totalSqft + ' sq ft';
            document.getElementById('stat-rooms').innerText = state.rooms.length;
        } else {
            priceEl.innerText = "Error";
            alert("Error: " + data.error);
        }
    } catch (e) {
        console.error(e);
        alert("Failed to connect to server.");
    } finally {
        setTimeout(() => {
            loading.classList.add('hidden');
        }, 800); // nice delay to show crunching numbers
    }
}
