// game.js

// Variables globales del juego
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Configuración del juego
const GAME_CONFIG = {
    gravity: 0.8,
    jumpForce: -15,
    groundLevel: canvas.height - 60,
    initialSpeed: 4,
    speedIncrement: 0.1,
    obstacleSpawnRate: 0.008,
    minObstacleDistance: 150,
    levelUpScore: 666
};

// Estado del juego
let gameState = {
    isRunning: false,
    score: 0,
    level: 1,
    speed: GAME_CONFIG.initialSpeed,
    highScore: localStorage.getItem('skeletonRunnerHighScore') || 0
};

// Objetos del juego
let player = {
    x: 100,
    y: GAME_CONFIG.groundLevel,
    width: 40,
    height: 50,
    velocityY: 0,
    isJumping: false,
    animationFrame: 0
};

let obstacles = [];
let particles = [];

// Referencias DOM
const startScreen = document.getElementById('start-screen');
const gameOverScreen = document.getElementById('game-over');
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');
const saveScoreBtn = document.getElementById('save-score');
const playerNameInput = document.getElementById('player-name');
const currentScoreEl = document.getElementById('current-score');
const currentLevelEl = document.getElementById('current-level');
const highScoreEl = document.getElementById('high-score');
const finalScoreEl = document.getElementById('final-score');
const finalLevelEl = document.getElementById('final-level');

// Inicializar el juego
function init() {
    updateHighScoreDisplay();
    loadLeaderboard();
    
    // Event listeners
    startBtn.addEventListener('click', startGame);
    restartBtn.addEventListener('click', restartGame);
    saveScoreBtn.addEventListener('click', saveScore);
    
    // Controles del jugador
    document.addEventListener('keydown', handleKeyPress);
    
    // Iniciar el bucle de renderizado
    gameLoop();
}

// Manejo de controles
function handleKeyPress(event) {
    if ((event.code === 'Space' || event.code === 'ArrowUp') && gameState.isRunning) {
        event.preventDefault();
        jump();
    }
}

// Función de salto
function jump() {
    if (!player.isJumping) {
        player.velocityY = GAME_CONFIG.jumpForce;
        player.isJumping = true;
    }
}

// Iniciar juego
function startGame() {
    resetGame();
    gameState.isRunning = true;
    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
}

// Reiniciar juego
function restartGame() {
    resetGame();
    gameState.isRunning = true;
    gameOverScreen.classList.add('hidden');
}

// Resetear estado del juego
function resetGame() {
    gameState.score = 0;
    gameState.level = 1;
    gameState.speed = GAME_CONFIG.initialSpeed;
    
    player.x = 100;
    player.y = GAME_CONFIG.groundLevel;
    player.velocityY = 0;
    player.isJumping = false;
    player.animationFrame = 0;
    
    obstacles = [];
    particles = [];
    
    updateScore();
}

// Actualizar display del high score
function updateHighScoreDisplay() {
    highScoreEl.textContent = gameState.highScore;
}

// Guardar puntuación
async function saveScore() {
    const playerName = playerNameInput.value.trim();
    if (!playerName) {
        alert('¡Ingresa tu nombre para guardar la puntuación!');
        return;
    }
    
    const scoreData = {
        name: playerName,
        score: gameState.score,
        level: gameState.level,
        date: new Date().toISOString()
    };
    
    try {
        // Intentar guardar en servidor (implementa más adelante la API)
        // await saveScoreToServer(scoreData);
        
        // Por ahora, guardar localmente
        saveScoreLocally(scoreData);
        
        saveScoreBtn.textContent = '¡Guardado!';
        saveScoreBtn.disabled = true;
        
        // Actualizar leaderboard después
        setTimeout(() => {
            loadLeaderboard();
            saveScoreBtn.textContent = 'Guardar Puntuación';
            saveScoreBtn.disabled = false;
        }, 1000);
        
    } catch (error) {
        console.error('Error al guardar puntuación:', error);
        saveScoreLocally(scoreData);
    }
}

// Guardar puntuación localmente
function saveScoreLocally(scoreData) {
    let scores = JSON.parse(localStorage.getItem('skeletonRunnerScores')) || [];
    scores.push(scoreData);
    scores.sort((a, b) => b.score - a.score);
    scores = scores.slice(0, 10);
    localStorage.setItem('skeletonRunnerScores', JSON.stringify(scores));
}

// Cargar leaderboard
function loadLeaderboard() {
    const leaderboardList = document.getElementById('leaderboard-list');
    try {
        const scores = JSON.parse(localStorage.getItem('skeletonRunnerScores')) || [];
        displayLeaderboard(scores);
    } catch (error) {
        console.error('Error al cargar leaderboard:', error);
        leaderboardList.innerHTML = '<div class="loading">Error al cargar puntuaciones</div>';
    }
}

// Mostrar leaderboard
function displayLeaderboard(scores) {
    const leaderboardList = document.getElementById('leaderboard-list');
    if (scores.length === 0) {
        leaderboardList.innerHTML = '<div class="loading">No hay puntuaciones aún</div>';
        return;
    }
    leaderboardList.innerHTML = scores.map((score, index) => `
        <div class="leaderboard-entry">
            <div class="player-info">
                <strong>${index + 1}. ${score.name}</strong>
            </div>
            <div class="score-info">
                <div>Puntos: ${score.score}</div>
                <div>Nivel: ${score.level}</div>
            </div>
        </div>
    `).join('');
}

// API al servidor (puedes implementarla más tarde)
async function saveScoreToServer(scoreData) {
    const response = await fetch('/api/scores', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(scoreData)
    });
    if (!response.ok) {
        throw new Error('Error al guardar en servidor');
    }
    return response.json();
}

async function loadScoresFromServer() {
    const response = await fetch('/api/scores');
    if (!response.ok) {
        throw new Error('Error al cargar desde servidor');
    }
    const scores = await response.json();
    displayLeaderboard(scores);
}

// Bucle principal del juego
function gameLoop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBackground();
    
    if (gameState.isRunning) {
        updatePlayer();
        spawnObstacles();
        updateObstacles();
        updateParticles();
        checkCollisions();
        gameState.score += 1;
        if (gameState.score % 10 === 0) {
            updateScore();
        }
    }
    
    drawPlayer();
    drawObstacles();
    drawParticles();
    drawHUD();
    
    requestAnimationFrame(gameLoop);
}

// Ajuste de canvas en dispositivos
function resizeCanvas() {
    const container = canvas.parentElement;
    const rect = container.getBoundingClientRect();
    if (window.innerWidth <= 768) {
        canvas.style.width = '100%';
        canvas.style.height = 'auto';
    }
}
window.addEventListener('resize', resizeCanvas);

// Prevenir scroll en móviles
document.addEventListener('touchstart', function(e) {
    if (e.target === canvas) {
        e.preventDefault();
    }
}, { passive: false });
document.addEventListener('touchend', function(e) {
    if (e.target === canvas && gameState.isRunning) {
        jump();
    }
}, { passive: false });

// Inicializar cuando HTML esté cargado
document.addEventListener('DOMContentLoaded', init);

// Función para actualizar puntuación / nivel
function updateScore() {
    currentScoreEl.textContent = gameState.score;
    currentLevelEl.textContent = gameState.level;
    const newLevel = Math.floor(gameState.score / GAME_CONFIG.levelUpScore) + 1;
    if (newLevel > gameState.level) {
        gameState.level = newLevel;
        gameState.speed += GAME_CONFIG.speedIncrement;
        createLevelUpParticles();
    }
}

// Crear partículas de subida de nivel
function createLevelUpParticles() {
    for (let i = 0; i < 10; i++) {
        particles.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            velocityX: (Math.random() - 0.5) * 4,
            velocityY: (Math.random() - 0.5) * 4,
            life: 60,
            color: '#ff6b35'
        });
    }
}

// Actualizar jugador
function updatePlayer() {
    if (!gameState.isRunning) return;
    player.velocityY += GAME_CONFIG.gravity;
    player.y += player.velocityY;
    if (player.y >= GAME_CONFIG.groundLevel) {
        player.y = GAME_CONFIG.groundLevel;
        player.velocityY = 0;
        player.isJumping = false;
    }
    player.animationFrame = (player.animationFrame + 0.2) % 4;
}

// Generar obstáculos
function spawnObstacles() {
    if (!gameState.isRunning) return;
    const lastObstacle = obstacles[obstacles.length - 1];
    if (lastObstacle && (canvas.width - lastObstacle.x) < GAME_CONFIG.minObstacleDistance) {
        return;
    }
    const spawnChance = GAME_CONFIG.obstacleSpawnRate + (gameState.level * 0.001);
    if (Math.random() < spawnChance) {
        obstacles.push({
            x: canvas.width,
            y: GAME_CONFIG.groundLevel + 30 - 25,
            width: 30,
            height: 25,
            type: Math.random() > 0.6 ? 'rock' : 'spikes'
        });
    }
}

// Actualizar obstáculos
function updateObstacles() {
    if (!gameState.isRunning) return;
    for (let i = obstacles.length - 1; i >= 0; i--) {
        obstacles[i].x -= gameState.speed;
        if (obstacles[i].x + obstacles[i].width < 0) {
            obstacles.splice(i, 1);
            gameState.score += 10;
            updateScore();
        }
    }
}

// Verificar colisiones
function checkCollisions() {
    if (!gameState.isRunning) return;
    for (let obstacle of obstacles) {
        if (
            player.x < obstacle.x + obstacle.width &&
            player.x + player.width > obstacle.x &&
            player.y < obstacle.y + obstacle.height &&
            player.y + player.height > obstacle.y
        ) {
            gameOver();
            return;
        }
    }
}

// Actualizar partículas
function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        let p = particles[i];
        p.x += p.velocityX;
        p.y += p.velocityY;
        p.life--;
        if (p.life <= 0) {
            particles.splice(i, 1);
        }
    }
}

// Dibujar fondo
function drawBackground() {
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, '#2d1b2d');
    gradient.addColorStop(0.5, '#1a0d1a');
    gradient.addColorStop(1, '#0d0d0d');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.fillStyle = '#4d2d1a';
    for (let i = 0; i < 8; i++) {
        let x = (i * 100) + 50;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x - 15, 40);
        ctx.lineTo(x + 15, 40);
        ctx.closePath();
        ctx.fill();
    }
    
    ctx.fillStyle = '#2d1a0d';
    ctx.fillRect(0, GAME_CONFIG.groundLevel + 30, canvas.width, 30);
    
    ctx.strokeStyle = '#8B4513';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, GAME_CONFIG.groundLevel + 30);
    ctx.lineTo(canvas.width, GAME_CONFIG.groundLevel + 30);
    ctx.stroke();
}

// Dibujar jugador
function drawPlayer() {
    ctx.save();
    ctx.translate(player.x + player.width/2, player.y + player.height/2);
    if (!player.isJumping) {
        ctx.rotate(Math.sin(player.animationFrame) * 0.05);
    }
    // Cabeza
    ctx.fillStyle = '#f8f8f8';
    ctx.strokeStyle = '#cccccc';
    ctx.lineWidth = 2;
    ctx.fillRect(-15, -player.height/2, 30, 25);
    ctx.strokeRect(-15, -player.height/2, 30, 25);
    // Ojos
    ctx.fillStyle = '#000000';
    ctx.fillRect(-12, -player.height/2 + 5, 8, 8);
    ctx.fillRect(4, -player.height/2 + 5, 8, 8);
    ctx.fillStyle = '#333333';
    ctx.fillRect(-11, -player.height/2 + 6, 2, 2);
    ctx.fillRect(5, -player.height/2 + 6, 2, 2);
    // Nariz
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.moveTo(0, -player.height/2 + 15);
    ctx.lineTo(-3, -player.height/2 + 20);
    ctx.lineTo(3, -player.height/2 + 20);
    ctx.closePath();
    ctx.fill();
    // Boca
    ctx.fillStyle = '#000000';
    ctx.fillRect(-8, -player.height/2 + 22, 16, 3);
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 6; i++) {
        let toothX = -7 + (i * 2.5);
        ctx.fillRect(toothX, -player.height/2 + 22, 2, 2);
    }
    // Torso
    ctx.fillStyle = '#f0f0f0';
    ctx.strokeStyle = '#cccccc';
    ctx.lineWidth = 2;
    ctx.fillRect(-player.width/2, -10, player.width, 35);
    ctx.strokeRect(-player.width/2, -10, player.width, 35);
    ctx.strokeStyle = '#999999';
    ctx.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
        let ribY = -5 + (i * 6);
        ctx.beginPath();
        ctx.moveTo(-15, ribY);
        ctx.lineTo(15, ribY);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, ribY, 12, 0, Math.PI);
        ctx.stroke();
    }
    ctx.strokeStyle = '#aaaaaa';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(0, 22);
    ctx.stroke();
    // Brazos
    ctx.fillStyle = '#f0f0f0';
    ctx.strokeStyle = '#cccccc';
    ctx.lineWidth = 1;
    let leftArmOffset = Math.sin(player.animationFrame) * 2;
    ctx.fillRect(-player.width/2 - 12, -5 + leftArmOffset, 10, 20);
    ctx.strokeRect(-player.width/2 - 12, -5 + leftArmOffset, 10, 20);
    let rightArmOffset = Math.sin(player.animationFrame + Math.PI) * 2;
    ctx.fillRect(player.width/2 + 2, -5 + rightArmOffset, 10, 20);
    ctx.strokeRect(player.width/2 + 2, -5 + rightArmOffset, 10, 20);
    // Piernas
    let leftLegOffset = Math.sin(player.animationFrame) * 3;
    ctx.fillRect(-12, 25, 10, 20 + leftLegOffset);
    ctx.strokeRect(-12, 25, 10, 20 + leftLegOffset);
    let rightLegOffset = Math.sin(player.animationFrame + Math.PI) * 3;
    ctx.fillRect(2, 25, 10, 20 + rightLegOffset);
    ctx.strokeRect(2, 25, 10, 20 + rightLegOffset);
    // Pies
    ctx.fillStyle = '#e0e0e0';
    ctx.fillRect(-12, 45 + leftLegOffset, 12, 5);
    ctx.strokeRect(-12, 45 + leftLegOffset, 12, 5);
    ctx.fillRect(2, 45 + rightLegOffset, 12, 5);
    ctx.strokeRect(2, 45 + rightLegOffset, 12, 5);
    ctx.restore();
}

// Dibujar obstáculos
function drawObstacles() {
    for (let obstacle of obstacles) {
        if (obstacle.type === 'rock') {
            ctx.fillStyle = '#404040';
            ctx.strokeStyle = '#2a2a2a';
            ctx.lineWidth = 2;
            ctx.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
            ctx.strokeRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
            ctx.fillStyle = '#555555';
            ctx.fillRect(obstacle.x + 3, obstacle.y + 3, obstacle.width - 6, obstacle.height - 6);
            ctx.strokeStyle = '#1a1a1a';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(obstacle.x + 5, obstacle.y + 2);
            ctx.lineTo(obstacle.x + 15, obstacle.y + obstacle.height - 3);
            ctx.moveTo(obstacle.x + obstacle.width - 5, obstacle.y + 5);
            ctx.lineTo(obstacle.x + 8, obstacle.y + obstacle.height - 2);
            ctx.stroke();
            ctx.fillStyle = '#666666';
            ctx.fillRect(obstacle.x + 8, obstacle.y + 5, 2, 2);
            ctx.fillRect(obstacle.x + 20, obstacle.y + 15, 2, 2);
        } else {
            ctx.fillStyle = '#6d4423';
            ctx.strokeStyle = '#4a2f18';
            ctx.lineWidth = 1;
            for (let i = 0; i < 2; i++) {
                let x = obstacle.x + (i * 15) + 5;
                let spikeHeight = obstacle.height + (i % 2 === 0 ? 5 : -3);
                ctx.beginPath();
                ctx.moveTo(x, obstacle.y + obstacle.height);
                ctx.lineTo(x + 5, obstacle.y + obstacle.height - spikeHeight);
                ctx.lineTo(x + 10, obstacle.y + obstacle.height);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#4a2f18';
                ctx.beginPath();
                ctx.moveTo(x + 5, obstacle.y + obstacle.height);
                ctx.lineTo(x + 5, obstacle.y + obstacle.height - spikeHeight);
                ctx.lineTo(x + 10, obstacle.y + obstacle.height);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = '#6d4423';
            }
        }
    }
}

// Dibujar partículas
function drawParticles() {
    for (let p of particles) {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.life / 60;
        ctx.fillRect(p.x, p.y, 3, 3);
        ctx.globalAlpha = 1;
    }
}

// Dibujar HUD
function drawHUD() {
    ctx.fillStyle = '#000000';
    ctx.font = '16px "Press Start 2P", monospace';
    ctx.fillText(`Velocidad: ${gameState.speed.toFixed(1)}`, 21, 31);
    ctx.fillStyle = '#ff6b35';
    ctx.fillText(`Velocidad: ${gameState.speed.toFixed(1)}`, 20, 30);
}

// Game Over
function gameOver() {
    gameState.isRunning = false;
    if (gameState.score > gameState.highScore) {
        gameState.highScore = gameState.score;
        localStorage.setItem('skeletonRunnerHighScore', gameState.highScore);
        updateHighScoreDisplay();
    }
    finalScoreEl.textContent = gameState.score;
    finalLevelEl.textContent = gameState.level;
    gameOverScreen.classList.remove('hidden');
    playerNameInput.value = '';
}
