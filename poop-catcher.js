document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');

    // UI Elements
    const scoreEl = document.getElementById('score');
    const missesEl = document.getElementById('misses');
    const gameOverEl = document.getElementById('game-over');
    const finalScoreEl = document.getElementById('final-score');
    const restartButton = document.getElementById('restart-button');
    const difficultyButtons = document.querySelectorAll('.difficulty-btn');

    // --- Asset Loading ---
    let images = {};
    let imagesLoaded = 0;
    const imageNames = ['toilet', 'poop', 'toy1', 'toy2', 'toy3', 'toy4', 'toy5'];
    const TOY_COUNT = 5;

    imageNames.forEach(name => {
        images[name] = new Image();
        images[name].onload = () => {
            imagesLoaded++;
            if (imagesLoaded === imageNames.length) {
                handleResize();
            }
        };
        images[name].onerror = () => {
            imagesLoaded++;
            images[name].failed = true;
            if (imagesLoaded === imageNames.length) {
                handleResize();
            }
        };
        images[name].src = `${name}.png`;
    });

    // --- Game Variables ---
    let player, items, score, misses, gameOver, keys, itemSpawnTimer;
    let difficulty = 2;
    
    const ORIGINAL_CANVAS_WIDTH = 800;
    const ORIGINAL_CANVAS_HEIGHT = 600; // For proper scaling
    let scaleFactor = 1; // Unified scaling factor

    const PLAYER_WIDTH_ORIGINAL = 130 * 1.5;
    const PLAYER_HEIGHT_ORIGINAL = 100 * 1.5;
    const POOP_WIDTH_ORIGINAL = 40 * 1.5;
    const POOP_HEIGHT_ORIGINAL = 40 * 1.5;
    const TOY_WIDTH_ORIGINAL = 40 * 1.5;
    const TOY_HEIGHT_ORIGINAL = 40 * 1.5;

    // --- Mobile Detection ---
    function isMobilePortrait() {
        const isMobile = /Mobi|Android/i.test(navigator.userAgent);
        const isPortrait = window.matchMedia("(orientation: portrait)").matches;
        return isMobile && isPortrait;
    }

    function init() {
        let playerWidth = PLAYER_WIDTH_ORIGINAL * scaleFactor;
        let playerHeight;
        if (!images.toilet.failed && images.toilet.naturalWidth > 0) {
            playerHeight = playerWidth * (images.toilet.naturalHeight / images.toilet.naturalWidth);
        } else {
            playerHeight = PLAYER_HEIGHT_ORIGINAL * scaleFactor;
        }

        player = {
            x: canvas.width / 2 - playerWidth / 2,
            y: canvas.height - playerHeight - 10,
            width: playerWidth,
            height: playerHeight,
            speed: 8 * scaleFactor
        };

        items = [];
        score = 0;
        misses = 0;
        gameOver = false;
        keys = {};
        itemSpawnTimer = 100;
        scoreEl.textContent = `分數: 0`;
        missesEl.textContent = `失誤: 0`;
        gameOverEl.classList.add('hidden');
    }

    function update() {
        if (gameOver) return;

        if (keys['ArrowLeft'] && player.x > 0) player.x -= player.speed;
        if (keys['ArrowRight'] && player.x < canvas.width - player.width) player.x += player.speed;

        itemSpawnTimer--;
        if (itemSpawnTimer <= 0) {
            spawnItem();
            itemSpawnTimer = Math.random() * 80 + 40;
        }

        for (let i = items.length - 1; i >= 0; i--) {
            const item = items[i];
            item.y += item.speed;

            if (item.y > canvas.height) {
                if (item.type === 'good') {
                    misses++;
                    missesEl.textContent = `失誤: ${misses}`;
                    if (misses >= 10) endGame();
                }
                items.splice(i, 1);
                continue;
            }

            if (
                item.x < player.x + player.width &&
                item.x + item.width > player.x &&
                item.y < player.y + player.height &&
                item.y + item.height > player.y
            ) {
                if (item.type === 'good') {
                    score++;
                    scoreEl.textContent = `分數: ${score}`;
                } else {
                    misses++;
                    missesEl.textContent = `失誤: ${misses}`;
                    if (misses >= 10) {
                        endGame();
                    }
                }
                items.splice(i, 1);
                continue;
            }
        }

        draw();
        window.gameLoopId = requestAnimationFrame(update);
    }
    
    function spawnItem() {
        let minSpeed, maxSpeed;
        switch(difficulty) {
            case 1: // 呆呆
                minSpeed = 1.6; 
                maxSpeed = 2.67; 
                break;
            case 3: // 高速
                minSpeed = 3.6; 
                maxSpeed = 6; 
                break;
            default: // 預設
                minSpeed = 2.4; 
                maxSpeed = 4; 
                break;
        }

        if (isMobilePortrait()) {
            minSpeed *= 2;
            maxSpeed *= 2;
        }

        const speed = (Math.random() * (maxSpeed - minSpeed) + minSpeed) * scaleFactor;
        
        if (Math.random() < 0.8) {
            let poopWidth = POOP_WIDTH_ORIGINAL * scaleFactor;
            let poopHeight;
            if (!images.poop.failed && images.poop.naturalWidth > 0) {
                poopHeight = poopWidth * (images.poop.naturalHeight / images.poop.naturalWidth);
            } else {
                poopHeight = POOP_HEIGHT_ORIGINAL * scaleFactor;
            }
            items.push({ x: Math.random() * (canvas.width - poopWidth), y: -poopHeight, width: poopWidth, height: poopHeight, speed: speed, type: 'good', image: images.poop });
        } else {
            const toyNum = Math.floor(Math.random() * TOY_COUNT) + 1;
            const toyImage = images[`toy${toyNum}`];
            
            let toyWidth = TOY_WIDTH_ORIGINAL * scaleFactor;
            let toyHeight;
            if (!toyImage.failed && toyImage.naturalWidth > 0) {
                toyHeight = toyWidth * (toyImage.naturalHeight / toyImage.naturalWidth);
            } else {
                toyHeight = TOY_HEIGHT_ORIGINAL * scaleFactor;
            }
            items.push({ x: Math.random() * (canvas.width - toyWidth), y: -toyHeight, width: toyWidth, height: toyHeight, speed: speed, type: 'bad', image: toyImage, color: '#4a90e2' });
        }
    }

    function draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (player && !images.toilet.failed) {
            ctx.drawImage(images.toilet, player.x, player.y, player.width, player.height);
        } else if (player) {
            ctx.fillStyle = '#CDBA96';
            ctx.fillRect(player.x, player.y, player.width, player.height);
        }

        items.forEach(item => {
            if (!item.image.failed) {
                ctx.drawImage(item.image, item.x, item.y, item.width, item.height);
            } else {
                ctx.fillStyle = item.type === 'good' ? '#8B4513' : item.color;
                ctx.fillRect(item.x, item.y, item.width, item.height);
            }
        });
    }

    function endGame() {
        gameOver = true;
        finalScoreEl.textContent = score;
        gameOverEl.classList.remove('hidden');
        cancelAnimationFrame(window.gameLoopId);
    }
    
    function startGame() {
        cancelAnimationFrame(window.gameLoopId);
        init();
        window.gameLoopId = requestAnimationFrame(update);
    }
    
    function setActiveButton(level) {
        difficultyButtons.forEach(btn => {
            btn.classList.toggle('active', parseInt(btn.dataset.level) === level);
        });
    }

    function handleResize() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;

        const scaleX = canvas.width / ORIGINAL_CANVAS_WIDTH;
        const scaleY = canvas.height / ORIGINAL_CANVAS_HEIGHT;
        
        if (isMobilePortrait()) {
            scaleFactor = scaleX;
        } else {
            scaleFactor = Math.min(scaleX, scaleY);
        }

        setActiveButton(difficulty);
        startGame();
    }

    function handleTouch(event) {
        event.preventDefault();
        const touchX = event.touches[0].clientX;
        const rect = canvas.getBoundingClientRect();
        let newPlayerX = touchX - rect.left - player.width / 2;

        if (newPlayerX < 0) newPlayerX = 0;
        if (newPlayerX > canvas.width - player.width) newPlayerX = canvas.width - player.width;
        
        player.x = newPlayerX;
    }

    // --- Event Listeners ---
    document.addEventListener('keydown', (e) => keys[e.code] = true);
    document.addEventListener('keyup', (e) => keys[e.code] = false);
    restartButton.addEventListener('click', startGame);
    
    canvas.addEventListener('touchstart', handleTouch);
    canvas.addEventListener('touchmove', handleTouch);
    
    difficultyButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            difficulty = parseInt(btn.dataset.level);
            setActiveButton(difficulty);
            startGame();
        });
    });

    window.addEventListener('resize', handleResize);
});