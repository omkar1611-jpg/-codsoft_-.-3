/**
 * Calcify — Modern Calculator Logic
 * Features:
 *  - Event listeners for button clicks and keyboard input
 *  - Operator chaining with if-else decision logic
 *  - Live expression display with result preview
 *  - Calculation history panel
 *  - Ripple press animations
 *  - Percentage and negation operations
 *  - Keyboard support (digits, operators, Enter, Backspace, Escape)
 */

'use strict';

/* ============================================================
   State
   ============================================================ */
const state = {
  expression:      '',   // Full expression string shown in top display
  currentInput:    '',   // Number currently being typed
  previousResult:  null, // Last computed result (for chaining)
  operator:        null, // Active operator: '+', '-', '*', '/'
  justCalculated:  false,// Flag: last action was "=" 
  activeOpBtn:     null, // Reference to highlighted operator button
  history:         [],   // Array of {expr, result} objects
};

/* ============================================================
   DOM References
   ============================================================ */
const exprDisplay   = document.getElementById('expression');
const resultDisplay = document.getElementById('result');
const historyList   = document.getElementById('history-list');
const historyEmpty  = document.getElementById('history-empty');
const histClearBtn  = document.getElementById('history-clear');
const displaySection = document.querySelector('.display-section');

/* ============================================================
   Utility Helpers
   ============================================================ */

/**
 * Format a number for display: limit decimal digits, handle very
 * large / small numbers with exponential notation.
 */
function formatNumber(num) {
  if (!isFinite(num)) return num > 0 ? '∞' : num < 0 ? '-∞' : 'Error';
  if (isNaN(num)) return 'Error';

  // Use exponential for very large or very small values
  if (Math.abs(num) > 1e12 || (Math.abs(num) < 1e-7 && num !== 0)) {
    return parseFloat(num.toExponential(6)).toString();
  }

  // Strip trailing zeros after decimal point
  let str = parseFloat(num.toPrecision(12)).toString();
  return str;
}

/**
 * Adjust result font size based on string length.
 */
function adjustFontSize(str) {
  resultDisplay.classList.remove('large', 'medium', 'small');
  const len = str.length;
  if      (len <= 8)  resultDisplay.classList.add('large');
  else if (len <= 12) resultDisplay.classList.add('medium');
  else                resultDisplay.classList.add('small');
}

/**
 * Update both display lines.
 */
function updateDisplay(expr, result) {
  exprDisplay.textContent   = expr   || '0';
  resultDisplay.textContent = result || '';
  adjustFontSize((result || expr || '0').toString());
}

/**
 * Animate a button press (CSS class trick).
 */
function animateBtn(btn) {
  if (!btn) return;
  btn.classList.add('pressed');
  btn.addEventListener('animationend', () => btn.classList.remove('pressed'), { once: true });
}

/**
 * Highlight the active operator button.
 */
function setActiveOperator(btnEl) {
  // Remove highlight from previous
  if (state.activeOpBtn) state.activeOpBtn.classList.remove('active');
  state.activeOpBtn = btnEl || null;
  if (btnEl) btnEl.classList.add('active');
}

/**
 * Clear operator highlight.
 */
function clearActiveOperator() {
  setActiveOperator(null);
}

/* ============================================================
   Core Calculator Logic
   ============================================================ */

/**
 * Convert display symbol to actual arithmetic operator.
 */
function symbolToOp(sym) {
  if (sym === '÷') return '/';
  if (sym === '×') return '*';
  if (sym === '−') return '-';
  return sym; // '+' stays '+'
}

/**
 * Perform the arithmetic operation using if-else logic.
 * @param {number} a - Left operand
 * @param {string} op - Operator string: '+', '-', '*', '/'
 * @param {number} b - Right operand
 * @returns {number}
 */
function compute(a, op, b) {
  if (op === '+') {
    return a + b;
  } else if (op === '-') {
    return a - b;
  } else if (op === '*') {
    return a * b;
  } else if (op === '/') {
    if (b === 0) return NaN; // Division by zero
    return a / b;
  }
  return b;
}

/**
 * Handle a digit or decimal point press.
 */
function inputDigit(digit) {
  // If we just pressed "=", start fresh with the digit
  if (state.justCalculated) {
    state.expression     = '';
    state.previousResult = null;
    state.operator       = null;
    state.currentInput   = '';
    state.justCalculated = false;
    clearActiveOperator();
  }

  // Prevent multiple decimal points
  if (digit === '.' && state.currentInput.includes('.')) return;

  // Limit input to 15 characters
  if (state.currentInput.replace('-', '').replace('.', '').length >= 15) return;

  // Prevent leading zeros (except "0.")
  if (digit !== '.' && state.currentInput === '0') {
    state.currentInput = digit;
  } else {
    state.currentInput += digit;
  }

  // If no currentInput yet, start with digit
  if (!state.currentInput) state.currentInput = digit;

  updateDisplay(buildExpression(), '');
}

/**
 * Build the full expression string for the top display.
 */
function buildExpression() {
  let expr = '';

  // Append the already-committed part
  if (state.previousResult !== null) {
    expr += formatNumber(state.previousResult);
  }

  // Append operator symbol
  if (state.operator) {
    const sym = opToSymbol(state.operator);
    expr += ` ${sym} `;
  }

  // Append current typed number
  expr += state.currentInput;

  return expr || '0';
}

/**
 * Convert actual operator back to display symbol.
 */
function opToSymbol(op) {
  if (op === '/') return '÷';
  if (op === '*') return '×';
  if (op === '-') return '−';
  return '+';
}

/**
 * Handle an operator button press.
 */
function inputOperator(symbol, btnEl) {
  const op = symbolToOp(symbol);
  const currentNum = parseFloat(state.currentInput) || 0;

  // If there is a pending operator and new input, chain the calculation
  if (state.operator && state.currentInput && !state.justCalculated) {
    const prev = state.previousResult !== null ? state.previousResult : 0;
    const result = compute(prev, state.operator, currentNum);
    state.previousResult = result;
    state.currentInput   = '';
    state.expression     = formatNumber(result) + ` ${symbol} `;
  } else if (state.justCalculated) {
    // Continue chaining from the last result
    state.previousResult = state.previousResult !== null
      ? state.previousResult
      : currentNum;
    state.currentInput   = '';
    state.expression     = formatNumber(state.previousResult) + ` ${symbol} `;
    state.justCalculated = false;
  } else {
    // First operator press
    state.previousResult = currentNum;
    state.currentInput   = '';
    state.expression     = formatNumber(currentNum) + ` ${symbol} `;
  }

  state.operator = op;
  clearActiveOperator();
  setActiveOperator(btnEl);
  updateDisplay(state.expression, '');
  displaySection.classList.remove('error');
}

/**
 * Handle the equals ("=") action.
 */
function calculate() {
  const currentNum = parseFloat(state.currentInput);
  const prevNum    = state.previousResult;

  // Nothing to calculate
  if (state.operator === null || isNaN(currentNum)) {
    if (!isNaN(parseFloat(state.currentInput))) {
      // Just display the number
      updateDisplay(state.currentInput, formatNumber(parseFloat(state.currentInput)));
    }
    return;
  }

  const a = prevNum !== null ? prevNum : 0;
  const b = currentNum;
  const result = compute(a, state.operator, b);

  const exprString = `${formatNumber(a)} ${opToSymbol(state.operator)} ${formatNumber(b)}`;
  const formatted  = isNaN(result) ? 'Error' : formatNumber(result);

  // Update display
  updateDisplay(exprString + ' =', formatted);

  // Error state
  if (isNaN(result)) {
    displaySection.classList.add('error');
  } else {
    displaySection.classList.remove('error');
  }

  // Save to history
  if (!isNaN(result)) {
    addHistory(exprString, formatted);
  }

  // Update state
  state.previousResult = isNaN(result) ? null : result;
  state.operator       = null;
  state.currentInput   = isNaN(result) ? '' : formatted;
  state.justCalculated = true;
  clearActiveOperator();
}

/**
 * Handle AC (All Clear).
 */
function clearAll() {
  state.expression     = '';
  state.currentInput   = '';
  state.previousResult = null;
  state.operator       = null;
  state.justCalculated = false;
  clearActiveOperator();
  displaySection.classList.remove('error');
  updateDisplay('0', '');
}

/**
 * Handle Backspace (delete last character).
 */
function backspace() {
  if (state.justCalculated) {
    clearAll();
    return;
  }

  if (state.currentInput.length > 0) {
    state.currentInput = state.currentInput.slice(0, -1);
    if (state.currentInput === '-') state.currentInput = '';
  }

  updateDisplay(buildExpression() || '0', '');
}

/**
 * Handle % (percentage).
 */
function applyPercent() {
  const num = parseFloat(state.currentInput);
  if (isNaN(num)) return;

  let percentVal;

  // If there is a pending operator, percentage is relative to the previous number
  if (state.operator && state.previousResult !== null) {
    if (state.operator === '+' || state.operator === '-') {
      percentVal = (state.previousResult * num) / 100;
    } else {
      percentVal = num / 100;
    }
  } else {
    percentVal = num / 100;
  }

  state.currentInput = formatNumber(percentVal);
  state.justCalculated = false;
  updateDisplay(buildExpression(), '');
}

/**
 * Handle +/− (negate current number).
 */
function negateInput() {
  const num = parseFloat(state.currentInput);
  if (isNaN(num)) return;

  const negated = num * -1;
  state.currentInput = formatNumber(negated);
  state.justCalculated = false;
  updateDisplay(buildExpression(), '');
}

/* ============================================================
   History Panel
   ============================================================ */

/**
 * Add an entry to the history list.
 */
function addHistory(expr, result) {
  // Prevent duplicate consecutive entries
  if (state.history.length > 0) {
    const last = state.history[state.history.length - 1];
    if (last.expr === expr && last.result === result) return;
  }

  state.history.push({ expr, result });

  // Keep only last 20 entries
  if (state.history.length > 20) state.history.shift();

  renderHistory();
}

/**
 * Re-render the history list DOM.
 */
function renderHistory() {
  historyEmpty.style.display = state.history.length === 0 ? 'block' : 'none';

  // Clear old dynamic items (keep the empty placeholder)
  historyList.querySelectorAll('.history-item').forEach(el => el.remove());

  // Render newest first (reverse loop)
  for (let i = state.history.length - 1; i >= 0; i--) {
    const entry = state.history[i];
    const li = document.createElement('li');
    li.className = 'history-item';
    li.setAttribute('role', 'button');
    li.setAttribute('tabindex', '0');
    li.setAttribute('aria-label', `${entry.expr} = ${entry.result}`);

    li.innerHTML = `
      <div class="h-expr">${entry.expr}</div>
      <div class="h-result">= ${entry.result}</div>
    `;

    // Clicking a history item loads the result back
    li.addEventListener('click', () => {
      state.currentInput   = entry.result;
      state.previousResult = null;
      state.operator       = null;
      state.justCalculated = true;
      clearActiveOperator();
      displaySection.classList.remove('error');
      updateDisplay(entry.result, '');
    });

    li.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') li.click();
    });

    historyList.appendChild(li);
  }
}

/* ============================================================
   Event Listeners — Button Clicks
   ============================================================ */

document.querySelectorAll('.btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    animateBtn(btn);

    const action = btn.dataset.action;
    const value  = btn.dataset.value;

    if (action === 'clear') {
      clearAll();
    } else if (action === 'backspace') {
      backspace();
    } else if (action === 'calculate') {
      calculate();
    } else if (action === 'negate') {
      negateInput();
    } else if (value === '%') {
      applyPercent();
    } else if (['+', '−', '×', '÷'].includes(value)) {
      inputOperator(value, btn);
    } else if (value !== undefined) {
      // Digit or decimal
      inputDigit(value);
    }
  });
});

/* ============================================================
   Event Listeners — Keyboard Support
   ============================================================ */

/**
 * Map keyboard keys to button IDs.
 */
const keyMap = {
  '0': 'btn-0',  '1': 'btn-1',  '2': 'btn-2',  '3': 'btn-3',
  '4': 'btn-4',  '5': 'btn-5',  '6': 'btn-6',  '7': 'btn-7',
  '8': 'btn-8',  '9': 'btn-9',  '.': 'btn-dot',
  '+': 'btn-add',      '-': 'btn-subtract',
  '*': 'btn-multiply', '/': 'btn-divide',
  'Enter': 'btn-equals', '=': 'btn-equals',
  'Backspace': 'btn-backspace',
  'Escape': 'btn-clear', 'Delete': 'btn-clear',
  '%': 'btn-percent',
};

document.addEventListener('keydown', (e) => {
  // Ignore key events when focused on a non-calculator interactive element
  const tag = document.activeElement.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;

  const btnId = keyMap[e.key];
  if (btnId) {
    e.preventDefault();
    const btn = document.getElementById(btnId);
    if (btn) {
      btn.click();
      btn.focus();
    }
  }
});

/* ============================================================
   History Panel Clear Button
   ============================================================ */

histClearBtn.addEventListener('click', () => {
  state.history = [];
  renderHistory();
});

/* ============================================================
   Initialization
   ============================================================ */

/**
 * Initial render on page load.
 * Uses a loop to iterate over all buttons and attach
 * keyboard-accessible roles and event listeners.
 */
(function init() {
  updateDisplay('0', '');
  renderHistory();

  // Ensure all buttons have correct ARIA roles (loop demonstration)
  const allBtns = document.querySelectorAll('.btn');
  for (let i = 0; i < allBtns.length; i++) {
    allBtns[i].setAttribute('role', 'button');
  }

  console.log(`%cCalculator initialized with ${allBtns.length} buttons.`, 'color: #a78bfa; font-weight: bold;');
})();
