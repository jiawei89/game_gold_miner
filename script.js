class GoldMinerGame {
    constructor() {
        this.score = 0;
        this.level = 1;
        this.target = 500;
        this.time = 60;
        this.gameState = 'menu'; // menu, playing, paused, gameover, levelComplete
        this.hook = null;
        this.items = [];
        this.hookAngle = 0;
        this.hookDirection = 1;
        this.hookExtending = false;
        this.hookRetracting = false;
        this.caughtItem = null;
        this.gameTimer = null;
        this.rotationInterval = null;
        this.hookSpeed = 2;
        this.hookPower = 1;
        this.bombs = 0;

        this.initializeElements();
        this.setupEventListeners();
        this.generateItems();

        // 在菜单状态下也开始摆动
        this.startHookRotation();
    }

    initializeElements() {
        this.hookElement = document.getElementById('hook');
        this.hookLine = document.getElementById('hookLine');
        this.hookClaw = document.getElementById('hookClaw');
        this.underground = document.getElementById('underground');
        this.scoreElement = document.getElementById('score');
        this.levelElement = document.getElementById('level');
        this.targetElement = document.getElementById('target');
        this.timeElement = document.getElementById('time');
        this.gameOverlay = document.getElementById('gameOverlay');
        this.shopOverlay = document.getElementById('shopOverlay');
    }

    setupEventListeners() {
        document.addEventListener('keydown', (e) => this.handleKeyDown(e));
        document.addEventListener('click', (e) => this.handleClick(e));
        document.addEventListener('touchstart', (e) => this.handleTouch(e));
    }

    handleKeyDown(e) {
        if (this.gameState === 'playing') {
            if (e.code === 'Space' && !this.hookExtending && !this.hookRetracting) {
                this.extendHook();
            } else if (e.code === 'KeyB' && this.bombs > 0 && this.caughtItem) {
                this.useBomb();
            }
        }
    }

    handleClick(e) {
        if (this.gameState === 'playing' && !this.hookExtending && !this.hookRetracting) {
            this.extendHook();
        }
    }

    handleTouch(e) {
        e.preventDefault();
        if (this.gameState === 'playing' && !this.hookExtending && !this.hookRetracting) {
            this.extendHook();
        }
    }

    startGame() {
        this.gameState = 'playing';
        this.gameOverlay.style.display = 'none';
        this.startHookRotation();
        this.startTimer();
        this.updateUI();
    }

    startHookRotation() {
        this.hookElement.classList.remove('hook-rotating'); // 移除CSS动画
        this.rotationInterval = setInterval(() => {
            this.hookAngle += this.hookDirection * 1;
            if (this.hookAngle >= 30) {
                this.hookAngle = 30;
                this.hookDirection = -1;
            } else if (this.hookAngle <= -30) {
                this.hookAngle = -30;
                this.hookDirection = 1;
            }

            // 实时更新钩子角度
            this.hookElement.style.transform = `translateX(-50%) rotate(${this.hookAngle}deg)`;
        }, 30);
    }

    stopHookRotation() {
        clearInterval(this.rotationInterval);
        this.hookElement.classList.remove('hook-rotating');
    }

    extendHook() {
        if (this.hookExtending || this.hookRetracting) return;

        this.stopHookRotation();
        this.hookExtending = true;
        this.hookElement.classList.add('hook-extending');

        // 固定当前角度
        const finalAngle = this.hookAngle;
        this.hookElement.style.transform = `translateX(-50%) rotate(${finalAngle}deg)`;

        const maxLength = window.innerHeight - 200;
        let currentLength = 100;

        // 计算发射方向
        const angleRad = (finalAngle * Math.PI) / 180;
        const startX = window.innerWidth / 2;
        const startY = 80; // 钩子起始Y位置

        const extendInterval = setInterval(() => {
            currentLength += this.hookSpeed * 5;
            this.hookLine.style.height = currentLength + 'px';

            // 计算钩子末端位置
            const hookEndX = startX + Math.sin(angleRad) * currentLength;
            const hookEndY = startY + Math.cos(angleRad) * currentLength;

            // 检查边界
            if (hookEndX < 0 || hookEndX > window.innerWidth || hookEndY > window.innerHeight - 50) {
                clearInterval(extendInterval);
                this.hookExtending = false;
                this.hookElement.classList.remove('hook-extending');
                this.retractHook();
                return;
            }

            // 检查碰撞
            const collision = this.checkCollisionAtPosition(hookEndX, hookEndY);
            if (collision || currentLength >= maxLength) {
                clearInterval(extendInterval);
                this.hookExtending = false;
                this.hookElement.classList.remove('hook-extending');

                if (collision) {
                    this.caughtItem = collision;
                    this.attachItemToHook(collision);
                }

                this.retractHook();
            }
        }, 16);
    }

    retractHook() {
        this.hookRetracting = true;
        this.hookElement.classList.add('hook-retracting');

        const retractInterval = setInterval(() => {
            let currentLength = parseInt(this.hookLine.style.height);
            const retractSpeed = this.caughtItem ? this.getRetractSpeed(this.caughtItem) : this.hookSpeed * 3;

            currentLength -= retractSpeed;
            this.hookLine.style.height = Math.max(100, currentLength) + 'px';

            if (currentLength <= 100) {
                clearInterval(retractInterval);
                this.hookRetracting = false;
                this.hookElement.classList.remove('hook-retracting');

                // 重置钩子角度
                this.hookElement.style.transform = 'translateX(-50%)';

                if (this.caughtItem) {
                    this.collectItem(this.caughtItem);
                    this.caughtItem = null;
                }

                this.startHookRotation();
            }
        }, 16);
    }

    checkCollisionAtPosition(x, y) {
        for (let item of this.items) {
            if (item.element && item.element.parentNode) {
                const itemRect = item.element.getBoundingClientRect();
                const itemCenterX = itemRect.left + itemRect.width / 2;
                const itemCenterY = itemRect.top + itemRect.height / 2;

                const distance = Math.sqrt(
                    Math.pow(x - itemCenterX, 2) +
                    Math.pow(y - itemCenterY, 2)
                );

                if (distance < 30) {
                    return item;
                }
            }
        }
        return null;
    }

    checkCollision() {
        const hookRect = this.hookClaw.getBoundingClientRect();
        const hookCenterX = hookRect.left + hookRect.width / 2;
        const hookCenterY = hookRect.top + hookRect.height / 2;

        for (let item of this.items) {
            if (item.element && item.element.parentNode) {
                const itemRect = item.element.getBoundingClientRect();
                const itemCenterX = itemRect.left + itemRect.width / 2;
                const itemCenterY = itemRect.top + itemRect.height / 2;

                const distance = Math.sqrt(
                    Math.pow(hookCenterX - itemCenterX, 2) +
                    Math.pow(hookCenterY - itemCenterY, 2)
                );

                if (distance < 30) {
                    return item;
                }
            }
        }
        return null;
    }

    attachItemToHook(item) {
        // 立即从地面移除物品
        if (item.element && item.element.parentNode === this.underground) {
            item.element.remove();
        }

        // 从物品数组中移除
        this.items = this.items.filter(i => i !== item);

        // 创建钩子上的物品副本
        const hookItem = document.createElement('div');
        hookItem.className = item.type.replace('-', ' ');
        hookItem.classList.add('caught-item');

        // 设置物品在钩子上的位置
        hookItem.style.position = 'absolute';
        hookItem.style.bottom = '-40px';
        hookItem.style.left = '50%';
        hookItem.style.transform = 'translateX(-50%)';

        this.hookClaw.appendChild(hookItem);

        // 更新被抓取物品的引用
        item.element = hookItem;
    }

    getRetractSpeed(item) {
        const baseSpeed = this.hookSpeed;
        const weightMultiplier = {
            'gold-small': 1.2,
            'gold': 0.8,
            'gold-large': 0.5,
            'stone': 0.3,
            'stone-large': 0.2,
            'diamond': 1.5,
            'bomb': 0.7
        };

        return baseSpeed * (weightMultiplier[item.type] || 1) * this.hookPower;
    }

    collectItem(item) {
        const points = this.getItemValue(item);
        this.score += points;

        // 创建粒子效果
        this.createParticles(item.element);

        // 移除钩子上的物品元素
        if (item.element && item.element.parentNode) {
            item.element.remove();
        }

        // 立即更新UI显示新分数
        this.updateUI();
        this.checkLevelComplete();

        // 显示得分提示
        this.showScorePopup(points);
    }

    showScorePopup(points) {
        const popup = document.createElement('div');
        popup.textContent = `+${points}`;
        popup.style.position = 'fixed';
        popup.style.left = '50%';
        popup.style.top = '30%';
        popup.style.transform = 'translateX(-50%)';
        popup.style.color = '#FFD700';
        popup.style.fontSize = '24px';
        popup.style.fontWeight = 'bold';
        popup.style.zIndex = '999';
        popup.style.pointerEvents = 'none';
        popup.style.textShadow = '2px 2px 4px rgba(0, 0, 0, 0.8)';
        popup.style.animation = 'scorePopup 1s ease-out forwards';

        document.body.appendChild(popup);

        setTimeout(() => {
            if (popup.parentNode) {
                popup.remove();
            }
        }, 1000);
    }

    getItemValue(item) {
        const values = {
            'gold-small': 50,
            'gold': 100,
            'gold-large': 200,
            'stone': 10,
            'stone-large': 20,
            'diamond': 500,
            'bomb': 30
        };

        return values[item.type] || 0;
    }

    useBomb() {
        if (this.bombs > 0 && this.caughtItem) {
            this.bombs--;

            // 移除抓取的物品
            if (this.caughtItem.element && this.caughtItem.element.parentNode) {
                this.caughtItem.element.remove();
            }

            // 清空当前抓取的物品
            this.caughtItem = null;

            // 爆炸效果
            this.createExplosion();

            // 立即更新UI
            this.updateUI();

            // 显示炸药使用提示
            this.showBombPopup();
        }
    }

    showBombPopup() {
        const popup = document.createElement('div');
        popup.textContent = '炸药！';
        popup.style.position = 'fixed';
        popup.style.left = '50%';
        popup.style.top = '30%';
        popup.style.transform = 'translateX(-50%)';
        popup.style.color = '#FF4500';
        popup.style.fontSize = '24px';
        popup.style.fontWeight = 'bold';
        popup.style.zIndex = '999';
        popup.style.pointerEvents = 'none';
        popup.style.textShadow = '2px 2px 4px rgba(0, 0, 0, 0.8)';
        popup.style.animation = 'scorePopup 1s ease-out forwards';

        document.body.appendChild(popup);

        setTimeout(() => {
            if (popup.parentNode) {
                popup.remove();
            }
        }, 1000);
    }

    createParticles(element) {
        const rect = element.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        for (let i = 0; i < 8; i++) {
            const particle = document.createElement('div');
            particle.className = 'particle';
            particle.style.left = centerX + 'px';
            particle.style.top = centerY + 'px';
            particle.style.transform = `translate(-50%, -50%) rotate(${i * 45}deg)`;

            document.body.appendChild(particle);

            setTimeout(() => {
                if (particle.parentNode) {
                    particle.remove();
                }
            }, 1000);
        }
    }

    createExplosion() {
        // 简单的爆炸效果
        const explosion = document.createElement('div');
        explosion.style.position = 'fixed';
        explosion.style.left = '50%';
        explosion.style.top = '50%';
        explosion.style.width = '100px';
        explosion.style.height = '100px';
        explosion.style.background = 'radial-gradient(circle, #FF4500 0%, #FF0000 50%, transparent 100%)';
        explosion.style.borderRadius = '50%';
        explosion.style.transform = 'translate(-50%, -50%) scale(0)';
        explosion.style.animation = 'explosion 0.5s ease-out forwards';
        explosion.style.pointerEvents = 'none';
        explosion.style.zIndex = '999';

        document.body.appendChild(explosion);

        setTimeout(() => {
            if (explosion.parentNode) {
                explosion.remove();
            }
        }, 500);
    }

    generateItems() {
        this.items = [];
        const itemCount = 8 + this.level * 2;

        for (let i = 0; i < itemCount; i++) {
            this.createRandomItem();
        }
    }

    createRandomItem() {
        const types = ['gold-small', 'gold', 'gold-large', 'stone', 'stone-large', 'diamond', 'bomb'];
        const weights = [25, 20, 10, 20, 15, 5, 5]; // 权重

        const randomType = this.getWeightedRandom(types, weights);
        const item = this.createItem(randomType);
        this.items.push(item);
    }

    getWeightedRandom(items, weights) {
        const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
        let random = Math.random() * totalWeight;

        for (let i = 0; i < items.length; i++) {
            random -= weights[i];
            if (random <= 0) {
                return items[i];
            }
        }
        return items[items.length - 1];
    }

    createItem(type) {
        const element = document.createElement('div');
        const underground = document.getElementById('underground');

        // 设置基本类名
        element.className = type.replace('-', ' ');

        // 随机位置
        const x = Math.random() * (window.innerWidth - 80) + 40;
        const y = Math.random() * (window.innerHeight - 400) + 200;

        element.style.left = x + 'px';
        element.style.top = y + 'px';

        underground.appendChild(element);

        return {
            element: element,
            type: type,
            x: x,
            y: y
        };
    }

    startTimer() {
        this.gameTimer = setInterval(() => {
            this.time--;
            this.updateUI();

            if (this.time <= 0) {
                this.endGame();
            }
        }, 1000);
    }

    updateUI() {
        this.scoreElement.textContent = this.score;
        this.levelElement.textContent = this.level;
        this.targetElement.textContent = this.target;
        this.timeElement.textContent = this.time;
    }

    checkLevelComplete() {
        if (this.score >= this.target) {
            this.completeLevel();
        }
    }

    completeLevel() {
        clearInterval(this.gameTimer);
        this.gameState = 'levelComplete';

        document.getElementById('overlayMessage').textContent = `恭喜！第${this.level}关完成！`;
        document.getElementById('startBtn').textContent = '下一关';
        document.getElementById('shopBtn').style.display = 'inline-block';
        this.gameOverlay.style.display = 'flex';

        // 升级
        this.level++;
        this.target += 300;
        this.time = 60;
    }

    endGame() {
        clearInterval(this.gameTimer);
        this.gameState = 'gameover';

        const message = this.score >= this.target ?
            `恭喜通关！最终得分：${this.score}` :
            `游戏结束！得分：${this.score}，目标：${this.target}`;

        document.getElementById('overlayMessage').textContent = message;
        document.getElementById('startBtn').textContent = '重新开始';
        document.getElementById('shopBtn').style.display = 'none';
        this.gameOverlay.style.display = 'flex';
    }

    resetGame() {
        this.score = 0;
        this.level = 1;
        this.target = 500;
        this.time = 60;
        this.hookAngle = 0;
        this.hookDirection = 1;
        this.hookExtending = false;
        this.hookRetracting = false;
        this.caughtItem = null;
        this.hookSpeed = 2;
        this.hookPower = 1;
        this.bombs = 0;

        // 清理现有物品
        this.items.forEach(item => {
            if (item.element && item.element.parentNode) {
                item.element.remove();
            }
        });

        // 重置钩子
        this.hookLine.style.height = '100px';
        this.hookElement.style.transform = 'translateX(-50%)';

        // 停止所有钩子动画
        this.stopHookRotation();

        this.generateItems();
        this.updateUI();

        // 重新开始摆动
        this.startHookRotation();
    }

    nextLevel() {
        // 清理现有物品
        this.items.forEach(item => {
            if (item.element && item.element.parentNode) {
                item.element.remove();
            }
        });

        // 重置钩子
        this.hookLine.style.height = '100px';
        this.hookElement.style.transform = 'translateX(-50%)';
        this.hookAngle = 0;
        this.hookDirection = 1;
        this.hookExtending = false;
        this.hookRetracting = false;
        this.caughtItem = null;

        // 停止所有钩子动画
        this.stopHookRotation();

        this.generateItems();
        this.updateUI();
        this.startGame();
    }
}

// 商店功能
function openShop() {
    document.getElementById('shopOverlay').style.display = 'flex';
}

function closeShop() {
    document.getElementById('shopOverlay').style.display = 'none';
}

function buyItem(item) {
    const prices = {
        'strength': 100,
        'speed': 200,
        'bomb': 150
    };

    if (game.score >= prices[item]) {
        game.score -= prices[item];

        switch(item) {
            case 'strength':
                game.hookPower += 0.5;
                alert('力量增强！拉取速度更快了！');
                break;
            case 'speed':
                game.hookSpeed += 1;
                alert('速度提升！钩子移动更快了！');
                break;
            case 'bomb':
                game.bombs += 3;
                alert('获得3个炸药！按B键使用！');
                break;
        }

        game.updateUI();
    } else {
        alert('金币不足！');
    }
}

// 游戏控制函数
function startGame() {
    if (game.gameState === 'menu' || game.gameState === 'gameover') {
        game.resetGame();
        game.startGame();
    } else if (game.gameState === 'levelComplete') {
        game.nextLevel();
    }
}

// 添加爆炸动画CSS
const explosionStyle = document.createElement('style');
explosionStyle.textContent = `
    @keyframes explosion {
        0% { transform: translate(-50%, -50%) scale(0); opacity: 1; }
        100% { transform: translate(-50%, -50%) scale(3); opacity: 0; }
    }
`;
document.head.appendChild(explosionStyle);

// 初始化游戏
let game;
window.addEventListener('load', () => {
    game = new GoldMinerGame();
});