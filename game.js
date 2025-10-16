// --- CONFIGURATION ---
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;
const SHIP_SPEED = 5;
const LOVE_RAY_SPEED = 7;
const HEART_SPEED = 1.5;
const HEART_SIZE_MIN = 30;
const HEART_SIZE_MAX = 50;
const HEART_SPAWN_INTERVAL = 1500; // 1.5 seconds in milliseconds
const GAME_DURATION = 60000; // 60 seconds (1 minute)
const FIRE_COOLDOWN = 200; // 200ms between shots

// --- GAME SETUP ---
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreDisplay = document.getElementById('score-display');
const gameOverScreen = document.getElementById('game-over-screen');
const finalScoreDisplay = document.getElementById('final-score');

let score = 0;
let isGameOver = false;
let lastSpawnTime = 0;
let lastFireTime = 0; // New: For controlling fire rate
let gameStartTime = Date.now();

// --- GAME OBJECT ARRAYS ---
let loveRays = [];
let hearts = [];
let explosions = [];

// --- PLAYER OBJECT (Love Ship) ---
const player = {
    x: CANVAS_WIDTH / 2 - 15,
    y: CANVAS_HEIGHT - 40,
    width: 30,
    height: 30,
    color: '#FF69B4', // Pink
    
    draw: function() {
        ctx.fillStyle = this.color;
        // Draw a simple triangle (Love Ship)
        ctx.beginPath();
        ctx.moveTo(this.x + this.width / 2, this.y);
        ctx.lineTo(this.x, this.y + this.height);
        ctx.lineTo(this.x + this.width, this.y + this.height);
        ctx.closePath();
        ctx.fill();
    },

    move: function(direction) {
        if (direction === 'left' && this.x > 0) {
            this.x -= SHIP_SPEED;
        } else if (direction === 'right' && this.x < CANVAS_WIDTH - this.width) {
            this.x += SHIP_SPEED;
        }
    },

    shoot: function() {
        const now = Date.now();
        if (now - lastFireTime > FIRE_COOLDOWN) {
            // Create a new Love Ray
            const ray = {
                x: this.x + this.width / 2 - 2, // Centered
                y: this.y,
                width: 4,
                height: 15,
                color: '#FFD700' // Gold/Sparkle color
            };
            loveRays.push(ray);
            lastFireTime = now; // Reset fire timer
        }
    }
};

// --- KEYBOARD INPUT HANDLING ---
let keys = {};
document.addEventListener('keydown', (e) => {
    keys[e.code] = true;
});
document.addEventListener('keyup', (e) => {
    keys[e.code] = false;
});

// --- HELPER FUNCTION: DRAW HEART SHAPE ---

function drawHeart(ctx, x, y, size, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    
    // Adjust x, y to be the top-left point of the heart's bounding box
    const topX = x + size / 2;
    const topY = y + size * 0.2;
    const peakY = y + size;

    // Start near the peak
    ctx.moveTo(topX, topY);
    
    // Left half (two Bezier curves)
    ctx.bezierCurveTo(
        x + size * 0.9, y - size * 0.2, 
        x - size * 0.4, y + size * 0.1, 
        x + size * 0.5, peakY            
    );
    
    // Right half (two Bezier curves)
    ctx.bezierCurveTo(
        x + size * 1.4, y + size * 0.1,  
        x + size * 0.1, y - size * 0.2,  
        topX, topY                      
    );
    
    ctx.closePath();
    ctx.fill();
}


// --- ENEMY/PROJECTILE LOGIC ---

function spawnHeart() {
    const size = Math.random() * (HEART_SIZE_MAX - HEART_SIZE_MIN) + HEART_SIZE_MIN;
    const heart = {
        x: Math.random() * (CANVAS_WIDTH - size),
        y: -size,
        size: size,
        color: '#FF0000', // Red
        speed: HEART_SPEED + Math.random() * 0.5,
    };
    hearts.push(heart);
}

function updateLoveRays() {
    loveRays.forEach(ray => {
        ray.y -= LOVE_RAY_SPEED;
    });
    // Remove rays that are off-screen
    loveRays = loveRays.filter(ray => ray.y > 0);
}

function updateHearts() {
    hearts.forEach(heart => {
        heart.y += heart.speed;
        
        // Check if heart passed the bottom (reset it)
        if (heart.y > CANVAS_HEIGHT) {
            heart.y = -heart.size;
            heart.x = Math.random() * (CANVAS_WIDTH - heart.size);
        }
    });
}

// --- CORE MECHANIC: DRAW THE 'LOVE' EXPLOSION ---
function createExplosion(x, y) {
    const explosion = {
        x: x,
        y: y,
        text: 'LOVE',
        color: '#FF69B4', // Pink
        size: 70,
        startTime: Date.now(),
        duration: 500 // Lasts for 500 milliseconds (half a second)
    };
    explosions.push(explosion);
}

function updateExplosions() {
    const now = Date.now();
    // Remove explosions that have finished their duration
    explosions = explosions.filter(exp => now - exp.startTime < exp.duration);
}

function drawExplosions() {
    explosions.forEach(exp => {
        // Calculate transparency (fading effect)
        const age = Date.now() - exp.startTime;
        const alpha = 1 - (age / exp.duration);
        
        ctx.fillStyle = `rgba(255, 105, 180, ${alpha})`; // Use RGB for transparency
        ctx.font = `${exp.size}px Impact, fantasy`;
        ctx.textAlign = 'center';
        ctx.fillText(exp.text, exp.x, exp.y);
    });
}

// --- COLLISION DETECTION ---
function checkCollisions() {
    for (let i = loveRays.length - 1; i >= 0; i--) {
        const ray = loveRays[i];
        
        for (let j = hearts.length - 1; j >= 0; j--) {
            const heart = hearts[j];

            // Simplified collision: Checking intersection of the ray with the heart's bounding box
            if (ray.x < heart.x + heart.size &&
                ray.x + ray.width > heart.x &&
                ray.y < heart.y + heart.size &&
                ray.y + ray.height > heart.y) {
                
                // 1. Core Mechanic: Create 'LOVE' explosion
                createExplosion(heart.x + heart.size / 2, heart.y + heart.size / 2);
                
                // 2. Remove the heart and the ray
                hearts.splice(j, 1);
                loveRays.splice(i, 1);
                
                // 3. Update score
                score += 10;
                scoreDisplay.textContent = `Score: ${score}`;
                
                break;
            }
        }
    }
}

// --- GAME LOOP ---

function updateGame() {
    if (isGameOver) return;

    // 1. Move Player
    if (keys['ArrowLeft'] || keys['KeyA']) player.move('left');
    if (keys['ArrowRight'] || keys['KeyD']) player.move('right');
    
    // 2. Shooting (Continuous check, controlled by lastFireTime)
    if (keys['Space']) player.shoot(); // <-- Changed to call shoot function

    // 3. Update Objects
    updateLoveRays();
    updateHearts();
    updateExplosions();
    
    // 4. Spawning
    const now = Date.now();
    if (now - lastSpawnTime > HEART_SPAWN_INTERVAL) {
        spawnHeart();
        lastSpawnTime = now;
    }

    // 5. Collision Check
    checkCollisions();

    // 6. Check Time Limit (Game Over)
    if (now - gameStartTime > GAME_DURATION) {
        endGame();
    }
}

function drawGame() {
    // Clear the canvas
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    
    // Draw background 
    ctx.fillStyle = '#000033'; 
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Draw Player
    player.draw();

    // Draw Love Rays
    loveRays.forEach(ray => {
        ctx.fillStyle = ray.color;
        ctx.fillRect(ray.x, ray.y, ray.width, ray.height);
    });

    // Draw Asteroid Hearts (Using the custom function)
    hearts.forEach(heart => {
        drawHeart(ctx, heart.x, heart.y, heart.size, heart.color);
    });

    // Draw 'LOVE' Explosions (Must be drawn last to be on top)
    drawExplosions();
}

function loop() {
    updateGame();
    drawGame();
    if (!isGameOver) {
        requestAnimationFrame(loop);
    }
}

function endGame() {
    isGameOver = true;
    finalScoreDisplay.textContent = `Your final score is: ${score}`;
    gameOverScreen.classList.remove('hidden');
}

// --- START THE GAME ---
lastSpawnTime = Date.now();
lastFireTime = Date.now(); // Initialize fire timer
spawnHeart(); // Initial heart
loop();