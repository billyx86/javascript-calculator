const plusSign = document.getElementById("+");
const subtractSign = document.getElementById("-");
const multiplySign = document.getElementById("x");
const divideSign = document.getElementById("/");
const equalsSign = document.getElementById("=");

const clearScreen = document.getElementById("C");
const clearMemory = document.getElementById("AC");
const signButton = document.getElementById("sign");

const calcScreen = document.getElementById("calcScreen");
const numberButton = document.querySelectorAll(".num-button");
const decimalButton = document.querySelector(".decimal-button");

let screenReset = false;
let currentOperation = "0";
// null marks "no pending operand" so 0 can be chained as a valid first operand (#11).
let initialNumber = null;
let secondNumber = 0;

function add(num1, num2) {
    return num1 + num2;
}

function subtract(num1, num2) {
    return num1 - num2;
}

function multiply(num1, num2) {
    return num1 * num2;
}

function divide(num1, num2) {
    return num1 / num2;
}

function operate(num1, num2, operation) {
    switch(operation) {
        case "add":
            return add(num1, num2);
        case "subtract":
            return subtract(num1, num2);
        case "multiply":
            return multiply(num1, num2);
        case "divide":
            return divide(num1, num2);
        default:
            return calcScreen.textContent;
    }
}

// Writes a computed result to the screen. A non-finite value (division by
// zero) shows "Error" and resets the calculator state; a non-numeric value
// means no operation was pending, so the current entry is just normalised.
function displayResult(value) {
    if (typeof value !== "number") {
        calcScreen.textContent = parseFloat(value);
        return;
    }
    if (!isFinite(value)) {
        calcScreen.textContent = "Error";
        initialNumber = null;
        secondNumber = 0;
        currentOperation = "0";
        screenReset = true;
        return;
    }
    calcScreen.textContent = parseFloat(value.toFixed(11));
}

// Applies any pending operation before storing the next operator. Uses null
// instead of 0 as the empty sentinel so zero-operand chaining works (#11).
function applyOperator(op) {
    if (calcScreen.textContent === "Error") return;
    if (initialNumber !== null) {
        secondNumber = parseFloat(calcScreen.textContent);
        displayResult(operate(initialNumber, secondNumber, currentOperation));
        if (calcScreen.textContent === "Error") return;
    }
    initialNumber = parseFloat(calcScreen.textContent);
    currentOperation = op;
    screenReset = true;
}

plusSign.addEventListener("click", function() {
    applyOperator("add");
});

subtractSign.addEventListener("click", function() {
    applyOperator("subtract");
});

multiplySign.addEventListener("click", function() {
    applyOperator("multiply");
});

divideSign.addEventListener("click", function() {
    applyOperator("divide");
});

equalsSign.addEventListener("click", function() {
    if (calcScreen.textContent === "Error") return;
    secondNumber = parseFloat(calcScreen.textContent);
    displayResult(operate(initialNumber, secondNumber, currentOperation));
    initialNumber = null;
    secondNumber = 0;
    currentOperation = "0";
    screenReset = true;
});

clearScreen.addEventListener("click", function() {
    calcScreen.textContent = "0";
    screenReset = true;
});

clearMemory.addEventListener("click", function() {
    calcScreen.textContent = "0";
    initialNumber = null;
    secondNumber = 0;
    currentOperation = "0";
    screenReset = true;
});

signButton.addEventListener("click", function() {
    if (calcScreen.textContent === "Error" || calcScreen.textContent === "0") return;
    calcScreen.textContent = parseFloat((-parseFloat(calcScreen.textContent)).toFixed(11));
})

for (let i = 0; i < numberButton.length; i++) {
    numberButton[i].addEventListener("click", function() {
        if (calcScreen.textContent.length <= 18 || screenReset === true) {
                if(calcScreen.textContent === "0" || screenReset) {
                calcScreen.textContent = numberButton[i].textContent;
                screenReset = false;
            } else {
                calcScreen.textContent += numberButton[i].textContent;
            }
        }
    });
}

decimalButton.addEventListener("click", function() {
    if (calcScreen.textContent === "Error") {
        calcScreen.textContent = "0";
        screenReset = true;
    }
    if(!calcScreen.textContent.includes(".")) {
        calcScreen.textContent += decimalButton.textContent;
        screenReset = false;
    }
});

// Maps physical keyboard keys to existing calculator button ids (#10).
const KEY_TO_BUTTON_ID = {
    "0": "0",
    "1": "1",
    "2": "2",
    "3": "3",
    "4": "4",
    "5": "5",
    "6": "6",
    "7": "7",
    "8": "8",
    "9": "9",
    ".": ".",
    "+": "+",
    "-": "-",
    "/": "/",
    "*": "x",
    "x": "x",
    "X": "x",
    "Enter": "=",
    "=": "=",
    "Escape": "AC",
    "Delete": "C",
    "c": "C",
    "C": "C"
};

function press(id) {
    document.getElementById(id)?.click();
}

document.addEventListener("keydown", function(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) {
        return;
    }
    const target = event.target;
    if (target) {
        const tag = target.tagName ? target.tagName.toUpperCase() : "";
        if (
            tag === "INPUT" ||
            tag === "TEXTAREA" ||
            target.isContentEditable ||
            target.contentEditable === "true"
        ) {
            return;
        }
    }
    if (!Object.prototype.hasOwnProperty.call(KEY_TO_BUTTON_ID, event.key)) {
        return;
    }
    event.preventDefault();
    press(KEY_TO_BUTTON_ID[event.key]);
});
