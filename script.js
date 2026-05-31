// ========== ГИГАНТСКИЕ КРУЖКИ + СИСТЕМА УРОВНЕЙ (+1 УДАР, -1 ПРОПУСК) ==========
// ПОБЕДА/ПОРАЖЕНИЕ ТОЛЬКО ПОСЛЕ 2 МИНУТ

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// UI элементы
const playerLevelSpan = document.getElementById('playerLevelValue');
const targetLevelSpan = document.getElementById('targetLevelValue');
const speedSpan = document.getElementById('speedValue');
const timerSpan = document.getElementById('timerValue');
const moneySpan = document.getElementById('moneyValue');

const resetBtn = document.getElementById('resetBtn');
const restartWithBonus = document.getElementById('restartWithBonus');

// ---------- ИГРОВЫЕ ПАРАМЕТРЫ ----------
let gameActive = true;
let gameTimeLeft = 120;
let gameTimerInterval = null;
let playerLevel = 1;
const TARGET_LEVEL = 10;
let playerMoney = 0;
let gameFinished = false;
let victoryRewardGiven = false;

let currentBallSpeed = 4.0;

function updateSpeedFromLevel() {
    currentBallSpeed = 3.5 + (playerLevel - 1) * 0.32;
    if (currentBallSpeed > 16) currentBallSpeed = 16;
    let len = Math.hypot(ball.vx, ball.vy);
    if (len > 0.01) {
        let angle = Math.atan2(ball.vy, ball.vx);
        ball.vx = Math.cos(angle) * currentBallSpeed;
        ball.vy = Math.sin(angle) * currentBallSpeed;
    }
    speedSpan.innerText = currentBallSpeed.toFixed(1);
}

function addLevel() {
    if (!gameActive || gameFinished) return;
    playerLevel = Math.min(playerLevel + 1, 25);
    updateUI();
    updateSpeedFromLevel();
}

function loseLevel() {
    if (!gameActive || gameFinished) return;
    playerLevel = Math.max(playerLevel - 1, 1);
    updateUI();
    updateSpeedFromLevel();
}

function finishGame() {
    if (gameFinished) return;
    gameActive = false;
    gameFinished = true;
    if (gameTimerInterval) {
        clearInterval(gameTimerInterval);
        gameTimerInterval = null;
    }
    if (playerLevel >= TARGET_LEVEL && !victoryRewardGiven) {
        victoryRewardGiven = true;
        addMoney(150);
    }
    updateUI();
}

function addMoney(amount) {
    playerMoney += amount;
    updateMoneyUI();
    savePurchases();
}

// ---------- ПАРАМЕТРЫ ГИГАНТСКИХ КЛЮШЕК ----------
const PLAYER_BODY_RADIUS = 28;
const GIANT_STICK_LENGTH = 68;
const GIANT_TIP_RADIUS = 20;

let playerX = 65;
let playerY_center = canvas.height / 2;
let aiX = canvas.width - 65;
let aiY_center = canvas.height / 2;
let playerStickAngle = 0.4;
let mouseTargetY = playerY_center;
const AI_MOVE_SPEED = 4.8;

let ball = {
    x: canvas.width/2, y: canvas.height/2,
    vx: 3.8, vy: 2.0, radius: 9
};

// ========== СИСТЕМА ПОКУПОК НАВСЕГДА (localStorage) ==========
const allShopItems = [
    { id: 'cap_red', name: '🧢 Красная кепка', desc: 'Стильный головной убор', price: 60, category: 'cap', value: 'red' },
    { id: 'cap_black', name: '🖤 Чёрная кепка', desc: 'Классика', price: 70, category: 'cap', value: 'black' },
    { id: 'cap_gold', name: '👑 Золотая кепка', desc: 'Для чемпионов', price: 120, category: 'cap', value: 'gold' },
    { id: 'form_classic', name: '👕 Классическая форма', desc: 'Белая тенниска', price: 50, category: 'form', value: 'classic' },
    { id: 'form_red', name: '🔴 Красная форма', desc: 'Яркий стиль', price: 65, category: 'form', value: 'red_form' },
    { id: 'form_black', name: '⚫ Чёрная форма', desc: 'Элегантность', price: 80, category: 'form', value: 'black_form' },
    { id: 'boots_speed', name: '👟 Скоростные боты', desc: 'Кроссовки-молнии', price: 90, category: 'boots', value: 'speed' },
    { id: 'boots_gold', name: '✨ Золотые боты', desc: 'Роскошь', price: 130, category: 'boots', value: 'gold' },
    { id: 'stick_gold', name: '🏒 Клюшка с золотой стружкой', desc: 'Блестящий эффект', price: 150, category: 'stick', value: 'gold_stick' },
    { id: 'stick_rainbow', name: '🌈 Радужная клюшка', desc: 'Все цвета радуги', price: 160, category: 'stick', value: 'rainbow' },
    { id: 'stick_flame', name: '🔥 Огненная клюшка', desc: 'Пылающий край', price: 140, category: 'stick', value: 'flame' },
    { id: 'mask_hockey', name: '🥅 Хоккейная маска', desc: 'Страшный вид', price: 100, category: 'mask', value: 'hockey' }
];

let ownedItems = new Set();
let equipped = {
    cap: null,
    form: 'classic',
    boots: null,
    stick: null,
    mask: null
};

function loadPurchases() {
    try {
        const saved = localStorage.getItem('tennis3_owned_items');
        if (saved) ownedItems = new Set(JSON.parse(saved));
        const savedEquipped = localStorage.getItem('tennis3_equipped');
        if (savedEquipped) equipped = JSON.parse(savedEquipped);
    } catch(e) {}
    for (let cat in equipped) {
        if (equipped[cat] && !ownedItems.has(getItemIdByCategoryValue(cat, equipped[cat]))) {
            equipped[cat] = null;
        }
    }
}

function getItemIdByCategoryValue(category, value) {
    let found = allShopItems.find(i => i.category === category && i.value === value);
    return found ? found.id : null;
}

function savePurchases() {
    localStorage.setItem('tennis3_owned_items', JSON.stringify([...ownedItems]));
    localStorage.setItem('tennis3_equipped', JSON.stringify(equipped));
}

function buyItem(item) {
    if (ownedItems.has(item.id)) return false;
    if (playerMoney >= item.price) {
        playerMoney -= item.price;
        ownedItems.add(item.id);
        savePurchases();
        updateMoneyUI();
        renderShop();
        return true;
    }
    return false;
}

function equipItem(item) {
    if (!ownedItems.has(item.id)) return false;
    equipped[item.category] = item.value;
    savePurchases();
    renderShop();
    return true;
}

function updateMoneyUI() {
    moneySpan.innerText = playerMoney;
}

function getFormColor() {
    if (equipped.form === 'red_form') return '#E34234';
    if (equipped.form === 'black_form') return '#2C2C2C';
    return '#FFFFFF';
}

function getCapColor() {
    if (equipped.cap === 'red') return '#DD3333';
    if (equipped.cap === 'black') return '#222222';
    if (equipped.cap === 'gold') return '#FFD700';
    return null;
}

function getBootsColor() {
    if (equipped.boots === 'gold') return '#FFAA33';
    if (equipped.boots === 'speed') return '#44AAFF';
    return null;
}

function getStickStyle() {
    if (equipped.stick === 'gold_stick') return 'gold';
    if (equipped.stick === 'rainbow') return 'rainbow';
    if (equipped.stick === 'flame') return 'flame';
    return 'default';
}

function getPlayerStickEnd() {
    let handX = playerX + 20;
    let handY = playerY_center - 8;
    let angle = playerStickAngle;
    let endX = handX + Math.cos(angle) * GIANT_STICK_LENGTH;
    let endY = handY + Math.sin(angle) * GIANT_STICK_LENGTH;
    return { x: endX, y: endY };
}

function getAIStickEnd() {
    let handX = aiX - 20;
    let handY = aiY_center - 8;
    let angle = Math.PI - 0.4;
    let endX = handX + Math.cos(angle) * GIANT_STICK_LENGTH;
    let endY = handY + Math.sin(angle) * GIANT_STICK_LENGTH;
    return { x: endX, y: endY };
}

function updatePlayer() {
    let targetCenter = mouseTargetY;
    playerY_center = playerY_center + (targetCenter - playerY_center) * 0.32;
    playerY_center = Math.min(canvas.height - PLAYER_BODY_RADIUS - 8, Math.max(PLAYER_BODY_RADIUS + 8, playerY_center));
    playerStickAngle = 0.4 + (mouseTargetY - playerY_center) * 0.006;
    playerStickAngle = Math.min(0.85, Math.max(-0.15, playerStickAngle));
}

function updateAI() {
    let targetY = ball.y;
    let diff = targetY - aiY_center;
    let step = AI_MOVE_SPEED + (currentBallSpeed - 4) * 0.1;
    step = Math.min(step, 7.5);
    if (diff > 5) aiY_center += step;
    else if (diff < -5) aiY_center -= step;
    aiY_center = Math.min(canvas.height - PLAYER_BODY_RADIUS - 8, Math.max(PLAYER_BODY_RADIUS + 8, aiY_center));
}

function handleCollisionsAndScoring() {
    if (ball.y - ball.radius <= 0) { ball.y = ball.radius; ball.vy = -ball.vy; }
    if (ball.y + ball.radius >= canvas.height) { ball.y = canvas.height - ball.radius; ball.vy = -ball.vy; }
    
    let playerTip = getPlayerStickEnd();
    let aiTip = getAIStickEnd();
    let distToPlayer = Math.hypot(ball.x - playerTip.x, ball.y - playerTip.y);
    let distToAI = Math.hypot(ball.x - aiTip.x, ball.y - aiTip.y);
    
    if (distToPlayer < ball.radius + GIANT_TIP_RADIUS && !gameFinished && gameActive) {
        let angleToTip = Math.atan2(ball.y - playerTip.y, ball.x - playerTip.x);
        let newVx = Math.cos(angleToTip) * currentBallSpeed + 3.5;
        let newVy = Math.sin(angleToTip) * currentBallSpeed + (Math.random() - 0.5) * 1.8;
        ball.vx = Math.abs(newVx);
        ball.vy = newVy;
        let len = Math.hypot(ball.vx, ball.vy);
        if (len > 0) { ball.vx = (ball.vx/len)*currentBallSpeed; ball.vy = (ball.vy/len)*currentBallSpeed; }
        ball.x = playerTip.x + ball.radius;
        addLevel();
    }
    
    if (distToAI < ball.radius + GIANT_TIP_RADIUS && !gameFinished && gameActive) {
        let angleToTip = Math.atan2(ball.y - aiTip.y, ball.x - aiTip.x);
        let newVx = Math.cos(angleToTip) * currentBallSpeed - 3.5;
        let newVy = Math.sin(angleToTip) * currentBallSpeed + (Math.random() - 0.5) * 1.8;
        ball.vx = -Math.abs(newVx);
        ball.vy = newVy;
        let len = Math.hypot(ball.vx, ball.vy);
        if (len > 0) { ball.vx = (ball.vx/len)*currentBallSpeed; ball.vy = (ball.vy/len)*currentBallSpeed; }
        ball.x = aiTip.x - ball.radius;
    }
    
    if (ball.x + ball.radius < 0 && !gameFinished && gameActive) {
        resetBallAfterMiss();
        loseLevel();
    }
    else if (ball.x - ball.radius > canvas.width && !gameFinished && gameActive) {
        resetBallAfterMiss();
    }
}

function resetBallAfterMiss() {
    ball.x = canvas.width/2;
    ball.y = canvas.height/2;
    let direction = (Math.random() > 0.5) ? 1 : -1;
    ball.vx = direction * currentBallSpeed * 0.9;
    ball.vy = (Math.random() - 0.5) * 3.8;
    let len = Math.hypot(ball.vx, ball.vy);
    if (len > 0) { ball.vx = (ball.vx/len)*currentBallSpeed; ball.vy = (ball.vy/len)*currentBallSpeed; }
}

function tryManualHit() {
    if (!gameActive || gameFinished) return;
    let playerTip = getPlayerStickEnd();
    let dist = Math.hypot(ball.x - playerTip.x, ball.y - playerTip.y);
    if (dist < ball.radius + GIANT_TIP_RADIUS + 15) {
        let angleToTip = Math.atan2(ball.y - playerTip.y, ball.x - playerTip.x);
        let newVx = Math.cos(angleToTip) * currentBallSpeed + 3.5;
        let newVy = Math.sin(angleToTip) * currentBallSpeed + (Math.random() - 0.5) * 1.8;
        ball.vx = Math.abs(newVx);
        ball.vy = newVy;
        let len = Math.hypot(ball.vx, ball.vy);
        if (len > 0) { ball.vx = (ball.vx/len)*currentBallSpeed; ball.vy = (ball.vy/len)*currentBallSpeed; }
        ball.x = playerTip.x + ball.radius;
        addLevel();
    }
}

function updateUI() {
    playerLevelSpan.innerText = playerLevel;
    targetLevelSpan.innerText = TARGET_LEVEL;
    timerSpan.innerText = `${Math.floor(gameTimeLeft/60).toString().padStart(2,'0')}:${(gameTimeLeft%60).toString().padStart(2,'0')}`;
    speedSpan.innerText = currentBallSpeed.toFixed(1);
}

function startTimer() {
    if (gameTimerInterval) clearInterval(gameTimerInterval);
    gameTimerInterval = setInterval(() => {
        if (!gameActive) return;
        if (gameTimeLeft <= 0.5) {
            gameTimeLeft = 0;
            updateUI();
            finishGame();
        } else {
            gameTimeLeft -= 1;
            updateUI();
        }
    }, 1000);
}

function resetGame(keepMoney = true) {
    gameActive = true;
    gameFinished = false;
    victoryRewardGiven = false;
    gameTimeLeft = 120;
    playerLevel = 1;
    if (!keepMoney) {
        playerMoney = 0;
        ownedItems.clear();
        equipped = { cap: null, form: 'classic', boots: null, stick: null, mask: null };
        savePurchases();
    }
    updateMoneyUI();
    currentBallSpeed = 4.0;
    ball = { x: canvas.width/2, y: canvas.height/2, vx: 4.0, vy: (Math.random() - 0.5)*2.5, radius: 9 };
    let len = Math.hypot(ball.vx, ball.vy);
    if (len > 0) { ball.vx = (ball.vx/len)*currentBallSpeed; ball.vy = (ball.vy/len)*currentBallSpeed; }
    playerY_center = canvas.height/2;
    aiY_center = canvas.height/2;
    mouseTargetY = playerY_center;
    updateUI();
    speedSpan.innerText = currentBallSpeed.toFixed(1);
    if (gameTimerInterval) clearInterval(gameTimerInterval);
    startTimer();
    renderShop();
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#2f6b47';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#fff6b0';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 15]);
    for (let i = 0; i < canvas.width; i += 40) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, canvas.height); ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(canvas.width/2, 0); ctx.lineTo(canvas.width/2, canvas.height);
    ctx.strokeStyle = '#ffdf88'; ctx.lineWidth = 3; ctx.stroke();
    
    let formColor = getFormColor();
    ctx.fillStyle = formColor;
    ctx.shadowBlur = 3;
    ctx.beginPath();
    ctx.arc(playerX, playerY_center, PLAYER_BODY_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    
    if (getBootsColor()) {
        ctx.fillStyle = getBootsColor();
        ctx.beginPath(); ctx.ellipse(playerX-12, playerY_center+18, 10, 6, 0, 0, Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(playerX+12, playerY_center+18, 10, 6, 0, 0, Math.PI*2); ctx.fill();
    }
    
    if (getCapColor()) {
        ctx.fillStyle = getCapColor();
        ctx.beginPath(); ctx.ellipse(playerX, playerY_center-22, 20, 8, 0, 0, Math.PI*2); ctx.fill();
        ctx.fillRect(playerX-15, playerY_center-28, 30, 10);
    }
    
    if (equipped.mask === 'hockey') {
        ctx.fillStyle = '#CCCCCC';
        ctx.fillRect(playerX-18, playerY_center-18, 36, 28);
        ctx.fillStyle = '#333';
        ctx.fillRect(playerX-8, playerY_center-12, 5, 8);
        ctx.fillRect(playerX+3, playerY_center-12, 5, 8);
    } else {
        ctx.fillStyle = '#332211';
        ctx.beginPath(); ctx.arc(playerX-8, playerY_center-8, 3.5, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = 'white';
        ctx.beginPath(); ctx.arc(playerX-10, playerY_center-9, 1.5, 0, Math.PI*2); ctx.fill();
    }
    
    let handX = playerX + 20, handY = playerY_center - 8;
    let tip = getPlayerStickEnd();
    let stickStyle = getStickStyle();
    ctx.lineWidth = 10;
    if (stickStyle === 'gold') ctx.strokeStyle = '#FFD700';
    else if (stickStyle === 'rainbow') ctx.strokeStyle = '#FF44FF';
    else if (stickStyle === 'flame') ctx.strokeStyle = '#FF5500';
    else ctx.strokeStyle = '#D2691E';
    ctx.beginPath(); ctx.moveTo(handX, handY); ctx.lineTo(tip.x, tip.y); ctx.stroke();
    ctx.fillStyle = stickStyle === 'gold' ? '#FFAA33' : (stickStyle === 'rainbow' ? '#FF88FF' : (stickStyle === 'flame' ? '#FF3300' : '#DD8844'));
    ctx.beginPath(); ctx.arc(tip.x, tip.y, GIANT_TIP_RADIUS, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#FFEEAA66';
    ctx.beginPath(); ctx.arc(tip.x-3, tip.y-3, 5, 0, Math.PI*2); ctx.fill();
    
    ctx.fillStyle = '#6688AA';
    ctx.beginPath(); ctx.arc(aiX, aiY_center, PLAYER_BODY_RADIUS, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#1a1a33';
    ctx.beginPath(); ctx.arc(aiX+8, aiY_center-8, 3.5, 0, Math.PI*2); ctx.fill();
    
    let aiHandX = aiX - 20, aiHandY = aiY_center - 8;
    let aiTip = getAIStickEnd();
    ctx.strokeStyle = '#6688AA';
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(aiHandX, aiHandY); ctx.lineTo(aiTip.x, aiTip.y); ctx.stroke();
    ctx.fillStyle = '#88AAFF';
    ctx.beginPath(); ctx.arc(aiTip.x, aiTip.y, GIANT_TIP_RADIUS, 0, Math.PI*2); ctx.fill();
    
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI*2);
    let grad = ctx.createRadialGradient(ball.x-2, ball.y-2, 2, ball.x, ball.y, ball.radius);
    grad.addColorStop(0, '#FFE070'); grad.addColorStop(1, '#E08E20');
    ctx.fillStyle = grad; ctx.fill();
    ctx.shadowBlur = 0;
    
    if (gameFinished) {
        if (playerLevel >= TARGET_LEVEL) {
            ctx.font = "bold 26px 'Segoe UI'";
            ctx.fillStyle = "#FFD966";
            ctx.shadowBlur = 6;
            ctx.fillText("🏆 ПОБЕДА! +150 монет 🏆", canvas.width/2-180, canvas.height/2);
        } else {
            ctx.font = "bold 26px 'Segoe UI'";
            ctx.fillStyle = "#FF6666";
            ctx.fillText("💀 ПОРАЖЕНИЕ! Уровень ниже 10 💀", canvas.width/2-190, canvas.height/2);
            ctx.font = "18px sans-serif";
            ctx.fillStyle = "#FFAA88";
            ctx.fillText(`Твой уровень: ${playerLevel} | Нужно было: ${TARGET_LEVEL}`, canvas.width/2-170, canvas.height/2+45);
        }
    }
}

function renderShop() {
    const container = document.getElementById('shopItemsContainer');
    container.innerHTML = '';
    allShopItems.forEach(item => {
        const owned = ownedItems.has(item.id);
        const isEquipped = (equipped[item.category] === item.value);
        const div = document.createElement('div');
        div.className = 'shop-item';
        div.innerHTML = `
            <div class="shop-item-info">
                <div class="shop-item-name">${item.name} ${isEquipped ? '✅' : ''}</div>
                <div class="shop-item-desc">${item.desc}</div>
                <div class="shop-item-price">💰 ${item.price}</div>
            </div>
            <button class="buy-btn ${owned ? 'owned' : ''}" data-id="${item.id}">
                ${owned ? (isEquipped ? 'Экипировано' : 'Экипировать') : 'Купить'}
            </button>
        `;
        container.appendChild(div);
    });
    
    document.querySelectorAll('.buy-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = btn.dataset.id;
            const item = allShopItems.find(i => i.id === id);
            if (!item) return;
            const owned = ownedItems.has(id);
            if (!owned) {
                buyItem(item);
            } else {
                equipItem(item);
                renderShop();
            }
        });
    });
}

function setupEvents() {
    function getCanvasY(e) {
        const rect = canvas.getBoundingClientRect();
        const scaleY = canvas.height / rect.height;
        let clientY = e.touches ? e.touches[0].clientY : e.clientY;
        let y = (clientY - rect.top) * scaleY;
        return Math.min(canvas.height, Math.max(0, y));
    }
    const onMove = (e) => {
        if (!gameActive || gameFinished) return;
        e.preventDefault();
        mouseTargetY = getCanvasY(e);
    };
    canvas.addEventListener('mousemove', onMove);
    canvas.addEventListener('touchmove', onMove, { passive: false });
    canvas.addEventListener('click', () => tryManualHit());
    canvas.addEventListener('touchstart', (e) => {
        e.preventDefault();
        mouseTargetY = getCanvasY(e);
        tryManualHit();
    });
}

function gameLoop() {
    if (gameActive && !gameFinished) {
        updatePlayer();
        updateAI();
        ball.x += ball.vx;
        ball.y += ball.vy;
        handleCollisionsAndScoring();
    }
    draw();
    requestAnimationFrame(gameLoop);
}

function init() {
    loadPurchases();
    setupEvents();
    resetGame(true);
    renderShop();
    gameLoop();
}

resetBtn.addEventListener('click', () => { resetGame(false); });
restartWithBonus.addEventListener('click', () => { resetGame(true); });

init();