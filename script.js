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
let initialNumber = 0;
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
        initialNumber = 0;
        secondNumber = 0;
        currentOperation = "0";
        screenReset = true;
        return;
    }
    calcScreen.textContent = parseFloat(value.toFixed(11));
}

plusSign.addEventListener("click", function() {
    if (calcScreen.textContent === "Error") return;
    if(initialNumber !== 0) {
        secondNumber = parseFloat(calcScreen.textContent);
        displayResult(operate(initialNumber, secondNumber, currentOperation));
        if (calcScreen.textContent === "Error") return;
    }
    initialNumber = parseFloat(calcScreen.textContent);
    currentOperation = "add";
    screenReset = true;
})

subtractSign.addEventListener("click", function() {
    if (calcScreen.textContent === "Error") return;
    if(initialNumber !== 0) {
        secondNumber = parseFloat(calcScreen.textContent);
        displayResult(operate(initialNumber, secondNumber, currentOperation));
        if (calcScreen.textContent === "Error") return;
    }
    initialNumber = parseFloat(calcScreen.textContent);
    currentOperation = "subtract";
    screenReset = true;
})

multiplySign.addEventListener("click", function() {
    if (calcScreen.textContent === "Error") return;
    if(initialNumber !== 0) {
        secondNumber = parseFloat(calcScreen.textContent);
        displayResult(operate(initialNumber, secondNumber, currentOperation));
        if (calcScreen.textContent === "Error") return;
    }
    initialNumber = parseFloat(calcScreen.textContent);
    currentOperation = "multiply";
    screenReset = true;
})

divideSign.addEventListener("click", function() {
    if (calcScreen.textContent === "Error") return;
    if(initialNumber !== 0) {
        secondNumber = parseFloat(calcScreen.textContent);
        displayResult(operate(initialNumber, secondNumber, currentOperation));
        if (calcScreen.textContent === "Error") return;
    }
    initialNumber = parseFloat(calcScreen.textContent);
    currentOperation = "divide";
    screenReset = true;
})

equalsSign.addEventListener("click", function() {
    if (calcScreen.textContent === "Error") return;
    secondNumber = parseFloat(calcScreen.textContent);
    displayResult(operate(initialNumber, secondNumber, currentOperation));
    initialNumber = 0;
    secondNumber = 0;
    currentOperation = "0";
    screenReset = true;
})

clearScreen.addEventListener("click", function() {
    calcScreen.textContent = "0";
    screenReset = true;
})

clearMemory.addEventListener("click", function() {
    calcScreen.textContent = "0";
    initialNumber = 0;
    secondNumber = 0;
    currentOperation = "0";
    screenReset = true;
})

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
})
