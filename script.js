
/* =====================================
   CONFIGURATION
===================================== */

// Time between apple spawn attempts (milliseconds)
const APPLE_SPAWN_RATE = 3000;

// Snake movement speed (milliseconds)
// Lower = faster
const SNAKE_SPEED = 150;

// Time allowed to eat each apple (milliseconds)
const APPLE_TIME_LIMIT = 10000;

// Maximum calculator digits
const MAX_DIGITS = 30;

// Target number range
const TARGET_MIN = 50;
const TARGET_MAX = 500;


/* =====================================
   CALCULATOR
===================================== */

const currentDisplay = document.getElementById("current");
const previousDisplay = document.getElementById("previous");

let currentValue = "0";
let previousValue = null;
let operator = null;
let shouldReset = false;


// Calculator maximum digit warning
const warningStyle = document.createElement("style");

warningStyle.textContent = `
    .current.warning {
        color: #ff3333 !important;
        animation: warningFlash 0.5s infinite alternate;
    }

    @keyframes warningFlash {
        from { opacity: 1; }
        to { opacity: 0.4; }
    }
`;

document.head.appendChild(warningStyle);


function checkMaxWarning() {
    const isMaxed =
        currentValue.replace("-", "").length >= MAX_DIGITS;

    currentDisplay.classList.toggle("warning", isMaxed);
}


function updateDisplay() {
    currentDisplay.textContent = currentValue;

    if (previousValue !== null && operator !== null) {
        const symbols = {
            "+": "+",
            "-": "−",
            "*": "×",
            "/": "÷"
        };

        previousDisplay.textContent =
            `${previousValue} ${symbols[operator]}`;
    } else {
        previousDisplay.textContent = "";
    }

    checkMaxWarning();

    requestAnimationFrame(() => {
        const display = document.getElementById("calculatorDisplay");

        if (display) {
            display.scrollTo({
                left: display.scrollWidth,
                behavior: "smooth"
            });
        }
    });
}


function inputNumber(number) {
    if (currentValue === "Error" || shouldReset) {
        currentValue = number;
        shouldReset = false;
    } else if (
        currentValue.replace("-", "").length < MAX_DIGITS
    ) {
        currentValue = currentValue === "0"
            ? number
            : currentValue + number;
    }

    updateDisplay();
}


function inputDecimal() {
    if (currentValue === "Error" || shouldReset) {
        currentValue = "0.";
        shouldReset = false;
    } else if (!currentValue.includes(".")) {
        currentValue += ".";
    }

    updateDisplay();
}


function chooseOperator(nextOperator) {
    if (currentValue === "Error") return;

    if (operator !== null && !shouldReset) {
        calculate(false);

        if (currentValue === "Error") return;
    }

    previousValue = currentValue;
    operator = nextOperator;
    shouldReset = true;

    updateDisplay();
}


function calculate(checkWin = true) {
    if (operator === null || previousValue === null) return;

    const first = parseFloat(previousValue);
    const second = parseFloat(currentValue);

    let result;

    switch (operator) {
        case "+":
            result = first + second;
            break;

        case "-":
            result = first - second;
            break;

        case "*":
            result = first * second;
            break;

        case "/":
            if (second === 0) {
                currentValue = "Error";
                previousValue = null;
                operator = null;
                shouldReset = true;

                updateDisplay();
                return;
            }

            result = first / second;
            break;
    }

    if (!Number.isFinite(result)) {
        currentValue = "Error";
        previousValue = null;
        operator = null;
        shouldReset = true;

        updateDisplay();
        return;
    }

    result = Number(result.toPrecision(11));

    currentValue = String(result);
    previousValue = null;
    operator = null;
    shouldReset = true;

    updateDisplay();

    if (checkWin) {
        checkGameAnswer(result);
    }
}


function clearCalculator() {
    currentValue = "0";
    previousValue = null;
    operator = null;
    shouldReset = false;

    updateDisplay();
}


function toggleSign() {
    if (currentValue === "Error" || currentValue === "0") return;

    currentValue = String(parseFloat(currentValue) * -1);

    updateDisplay();
}


function percentage() {
    if (currentValue === "Error") return;

    currentValue = String(parseFloat(currentValue) / 100);

    updateDisplay();
}


function backspace() {
    if (currentValue === "Error" || shouldReset) {
        currentValue = "0";
        shouldReset = false;
    } else {
        currentValue = currentValue.slice(0, -1);

        if (currentValue === "" || currentValue === "-") {
            currentValue = "0";
        }
    }

    updateDisplay();
}


/* =====================================
   SNAKE GAME ELEMENTS
===================================== */

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const targetDisplay = document.getElementById("target");
const appleDisplay = document.getElementById("appleCount");
const statusDisplay = document.getElementById("gameStatus");

const overlay = document.getElementById("gameOverlay");
const overlayText = document.getElementById("overlayText");

// New timer elements
const timerDisplay = document.getElementById("appleTimer");
const timerBox = document.getElementById("timerBox");

const GRID_SIZE = 15;
const CELL_SIZE = canvas.width / GRID_SIZE;

let snake = [];
let apple = null;

let direction = { x: 1, y: 0 };
let nextDirection = { x: 1, y: 0 };

let targetNumber = 0;
let applesCollected = 0;

let gameRunning = false;

let gameTimer = null;
let appleSpawnInterval = null;
let countdownInterval = null;

let appleSpawnTime = null;


/* =====================================
   GAME INITIALIZATION
===================================== */

function startGame() {
    stopTimers();

    snake = [
        { x: 7, y: 7 },
        { x: 6, y: 7 },
        { x: 5, y: 7 }
    ];

    apple = null;

    direction = { x: 1, y: 0 };
    nextDirection = { x: 1, y: 0 };

    applesCollected = 0;

    targetNumber = Math.floor(
        Math.random() * (TARGET_MAX - TARGET_MIN + 1)
    ) + TARGET_MIN;

    clearCalculator();

    targetDisplay.textContent = targetNumber;
    appleDisplay.textContent = applesCollected;

    statusDisplay.textContent = "PLAYING";

    timerDisplay.textContent = "10.0";

    timerBox.classList.remove(
        "safe",
        "warning",
        "danger",
        "critical"
    );

    timerBox.classList.add("safe");

    overlay.classList.add("hidden");

    gameRunning = true;

    spawnApple();

    drawGame();

    gameTimer = setInterval(moveSnake, SNAKE_SPEED);

    appleSpawnInterval = setInterval(
        trySpawnApple,
        APPLE_SPAWN_RATE
    );
}


/* =====================================
   STOP TIMERS
===================================== */

function stopTimers() {
    clearInterval(gameTimer);
    clearInterval(appleSpawnInterval);
    clearInterval(countdownInterval);

    gameTimer = null;
    appleSpawnInterval = null;
    countdownInterval = null;

    appleSpawnTime = null;
}


/* =====================================
   APPLE SPAWNING
===================================== */

function spawnApple() {
    if (!gameRunning) return;

    let available = [];

    for (let x = 0; x < GRID_SIZE; x++) {
        for (let y = 0; y < GRID_SIZE; y++) {

            const occupied = snake.some(
                part => part.x === x && part.y === y
            );

            if (!occupied) {
                available.push({ x, y });
            }
        }
    }

    if (available.length === 0) {
        endGame("YOU WIN!");
        return;
    }

    apple = available[
        Math.floor(Math.random() * available.length)
    ];

    // Start a fresh countdown
    updateAppleCountdown();
}


function trySpawnApple() {
    if (!gameRunning) return;

    if (apple === null) {
        spawnApple();
        drawGame();
    }
}


/* =====================================
   APPLE COUNTDOWN
===================================== */

function updateAppleCountdown() {
    clearInterval(countdownInterval);

    // Record when this apple appeared
    appleSpawnTime = Date.now();

    function refreshTimer() {
        if (!gameRunning || apple === null) {
            clearInterval(countdownInterval);
            return;
        }

        const elapsed = Date.now() - appleSpawnTime;

        const remaining = Math.max(
            0,
            APPLE_TIME_LIMIT - elapsed
        );

        const seconds = remaining / 1000;

        timerDisplay.textContent = seconds.toFixed(1);

        const percentage = remaining / APPLE_TIME_LIMIT;

        timerBox.classList.remove(
            "safe",
            "warning",
            "danger",
            "critical"
        );

        // GREEN: Plenty of time
        if (percentage > 0.6) {
            timerBox.classList.add("safe");

        // ORANGE: Warning
        } else if (percentage > 0.35) {
            timerBox.classList.add("warning");

        // RED: Danger
        } else if (percentage > 0.15) {
            timerBox.classList.add("danger");

        // FLASHING RED: Critical
        } else {
            timerBox.classList.add("critical");
        }

        // Time has expired
        if (remaining <= 0) {
            clearInterval(countdownInterval);
            countdownInterval = null;

            endGame("TIME'S UP!");
        }
    }

    // Update immediately
    refreshTimer();

    // Refresh every 50 milliseconds
    if (gameRunning && apple !== null) {
        countdownInterval = setInterval(
            refreshTimer,
            50
        );
    }
}


/* =====================================
   SNAKE MOVEMENT
===================================== */

function changeDirection(x, y) {
    if (!gameRunning) return;

    // Prevent reversing directly
    if (x === -direction.x && y === -direction.y) {
        return;
    }

    nextDirection = { x, y };
}


function moveSnake() {
    if (!gameRunning) return;

    direction = { ...nextDirection };

    const head = {
        x: snake[0].x + direction.x,
        y: snake[0].y + direction.y
    };

    const eatingApple =
        apple !== null &&
        head.x === apple.x &&
        head.y === apple.y;

    const bodyToCheck = eatingApple
        ? snake
        : snake.slice(0, -1);


    // Wall collision
    if (
        head.x < 0 ||
        head.x >= GRID_SIZE ||
        head.y < 0 ||
        head.y >= GRID_SIZE
    ) {
        endGame("GAME OVER");
        return;
    }


    // Body collision
    if (bodyToCheck.some(
        part => part.x === head.x && part.y === head.y
    )) {
        endGame("GAME OVER");
        return;
    }


    snake.unshift(head);


    if (eatingApple) {

        applesCollected++;

        appleDisplay.textContent = applesCollected;

        // Remove eaten apple
        apple = null;

        // Stop its countdown
        clearInterval(countdownInterval);

        countdownInterval = null;
        appleSpawnTime = null;

        // Display waiting state until next apple
        timerDisplay.textContent = "WAIT";

        timerBox.classList.remove(
            "safe",
            "warning",
            "danger",
            "critical"
        );

    } else {
        snake.pop();
    }

    drawGame();
}


/* =====================================
   DRAWING
===================================== */

function drawGame() {

    // Background
    ctx.fillStyle = "#b7c99a";

    ctx.fillRect(
        0,
        0,
        canvas.width,
        canvas.height
    );


    // Grid
    ctx.strokeStyle = "#9bad7e";
    ctx.lineWidth = 1;

    for (let i = 0; i <= GRID_SIZE; i++) {

        ctx.beginPath();
        ctx.moveTo(i * CELL_SIZE, 0);
        ctx.lineTo(i * CELL_SIZE, canvas.height);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, i * CELL_SIZE);
        ctx.lineTo(canvas.width, i * CELL_SIZE);
        ctx.stroke();
    }


    // Apple
    if (apple !== null) {

        ctx.fillStyle = "#6b4933";

        ctx.fillRect(
            apple.x * CELL_SIZE + 3,
            apple.y * CELL_SIZE + 3,
            CELL_SIZE - 6,
            CELL_SIZE - 6
        );
    }


    // Snake
    snake.forEach((part, index) => {

        ctx.fillStyle = index === 0
            ? "#203c29"
            : "#54764a";

        ctx.fillRect(
            part.x * CELL_SIZE + 1,
            part.y * CELL_SIZE + 1,
            CELL_SIZE - 2,
            CELL_SIZE - 2
        );
    });
}


/* =====================================
   GAME END / WIN
===================================== */

function endGame(message) {
    if (!gameRunning) return;

    gameRunning = false;

    stopTimers();

    statusDisplay.textContent =
        message === "YOU WIN!" ? "WINNER" : "DEAD";

    overlayText.textContent = message;

    overlay.classList.remove("hidden");
}


function checkGameAnswer(result) {
    if (!gameRunning) return;

    if (result === targetNumber) {
        endGame("YOU WIN!");
    }
}


/* =====================================
   SHARED CALCULATOR / SNAKE INPUT
===================================== */

function handleNumber(number) {

    // 8 = UP
    // 2 = DOWN
    // 4 = LEFT
    // 6 = RIGHT

    switch (number) {

        case "8":
            changeDirection(0, -1);
            break;

        case "2":
            changeDirection(0, 1);
            break;

        case "4":
            changeDirection(-1, 0);
            break;

        case "6":
            changeDirection(1, 0);
            break;
    }

    // Also enter the number into calculator
    inputNumber(number);
}


/* =====================================
   BUTTON EVENTS
===================================== */

document.querySelectorAll("button").forEach(button => {

    button.addEventListener("click", () => {

        if (button.dataset.number !== undefined) {
            handleNumber(button.dataset.number);
        }

        if (button.dataset.operator) {
            chooseOperator(button.dataset.operator);
        }

        switch (button.dataset.action) {

            case "clear":
                clearCalculator();
                break;

            case "sign":
                toggleSign();
                break;

            case "percent":
                percentage();
                break;

            case "backspace":
                backspace();
                break;

            case "decimal":
                inputDecimal();
                break;

            case "equals":
                calculate();
                break;
        }
    });
});


/* =====================================
   START BUTTON
===================================== */

document.getElementById("startGame").addEventListener(
    "click",
    startGame
);


/* =====================================
   KEYBOARD SUPPORT
===================================== */

document.addEventListener("keydown", event => {

    const key = event.key;

    if (/^[0-9]$/.test(key)) {
        handleNumber(key);

    } else if (key === ".") {
        inputDecimal();

    } else if (["+", "-", "*", "/"].includes(key)) {
        chooseOperator(key);

    } else if (key === "Enter" || key === "=") {
        event.preventDefault();
        calculate();

    } else if (key === "Backspace") {
        backspace();

    } else if (key === "Escape") {
        clearCalculator();

    } else if (key === "%") {
        percentage();
    }
});


/* =====================================
   INITIALIZATION
===================================== */

updateDisplay();
drawGame();

timerDisplay.textContent = "10.0";
timerBox.classList.add("safe");
