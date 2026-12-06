// app.js
// Main file: connects the page to Api (data) and TrendChart (drawing).

// ===== 1. GRAB THE PAGE ELEMENTS WE NEED =====
const form = document.getElementById("convertForm");
const amountInput = document.getElementById("amount");
const fromSelect = document.getElementById("fromCurrency");
const toSelect = document.getElementById("toCurrency");
const fromFlag = document.getElementById("fromFlag");
const toFlag = document.getElementById("toFlag");
const swapBtn = document.getElementById("swapBtn");
const message = document.getElementById("message");
const resultAmount = document.getElementById("resultAmount");
const resultRate = document.getElementById("resultRate");
const trendLabel = document.getElementById("trendLabel");
const trendCanvas = document.getElementById("trendChart");
const trendSummary = document.getElementById("trendSummary");
const historyList = document.getElementById("historyList");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");

// ===== 2. APP DATA (variables) =====
let currencies = {};          // filled in from the API: { USD: "US Dollar", ... }
const conversionHistory = []; // list of recent conversions (each one is an object)
const MAX_HISTORY = 5;        // only keep the last 5

// ===== 3. HELPER FUNCTIONS =====

// Shows a message under the form. type is "error", "success" or "loading".
function showMessage(text, type) {
    message.textContent = text;
    message.className = `message ${type}`;
}

// Formats a number as money, like 12.5 -> "$12.50" or "€12.50"
function formatMoney(amount, code) {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: code }).format(amount);
}

// Changes the flag picture to match the chosen currency.
// Most currency codes start with the country code: "USD" -> "us", "MXN" -> "mx"
function updateFlag(select, img) {
    const code = select.value;
    const country = code.slice(0, 2).toLowerCase();
    img.src = `https://flagcdn.com/w40/${country}.png`;
    img.alt = `Flag for ${currencies[code]}`;
}

// LOOP: adds every currency to both dropdowns
function fillDropdowns() {
    for (const code in currencies) {
        const label = `${code} – ${currencies[code]}`;
        fromSelect.add(new Option(label, code));
        toSelect.add(new Option(label, code));
    }
    // Start with US Dollar -> Euro
    fromSelect.value = "USD";
    toSelect.value = "EUR";
}

// ANIMATION: counts the result up from 0 to the final number
function animateResult(finalValue, code) {
    const duration = 600; // milliseconds
    const startTime = performance.now();

    function step(now) {
        const progress = Math.min(Math.max((now - startTime) / duration, 0), 1); // stays between 0 and 1
        resultAmount.textContent = formatMoney(finalValue * progress, code);
        if (progress < 1) {
            requestAnimationFrame(step); // keep going until it's done
        }
    }
    requestAnimationFrame(step);
}

// Shows the history list on the page
function renderHistory() {
    historyList.innerHTML = ""; // clear the old list

    if (conversionHistory.length === 0) {
        const li = document.createElement("li");
        li.textContent = "No conversions yet.";
        historyList.appendChild(li);
        return;
    }

    // LOOP: one list item per conversion
    for (const item of conversionHistory) {
        const li = document.createElement("li");
        li.textContent = `${formatMoney(item.amount, item.from)} = ${formatMoney(item.result, item.to)}`;
        historyList.appendChild(li);
    }
}

// Adds a conversion to the top of the history
function addToHistory(entry) {
    conversionHistory.unshift(entry);           // add to the front
    if (conversionHistory.length > MAX_HISTORY) {
        conversionHistory.pop();                  // remove the oldest
    }
    renderHistory();
}

// ===== 4. MAIN FEATURES =====

// Converts the amount using today's rate
async function convert() {
    const amount = parseFloat(amountInput.value);
    const from = fromSelect.value;
    const to = toSelect.value;

    // CONDITIONALS: check the input before asking the API
    if (isNaN(amount) || amount <= 0) {
        showMessage("Please enter an amount greater than 0.", "error");
        return;
    } else if (from === to) {
        showMessage("Please pick two different currencies.", "error");
        return;
    }

    showMessage("Getting the latest rate...", "loading");

    try {
        const { rate, date } = await Api.getRate(from, to);
        const result = amount * rate;

        animateResult(result, to);
        resultRate.textContent = `1 ${from} = ${rate} ${to} (rate from ${date})`;
        showMessage("Converted!", "success");
        addToHistory({ amount: amount, from: from, to: to, result: result });
    } catch (error) {
        showMessage("Sorry, we couldn't reach the exchange rate service. Check your internet and try again.", "error");
    }
}

// Loads the last 30 days and draws the chart
async function loadTrend() {
    const from = fromSelect.value;
    const to = toSelect.value;
    trendLabel.textContent = `${from} to ${to}, last 30 days`;

    if (from === to) {
        TrendChart.clear(trendCanvas);
        trendSummary.textContent = "Pick two different currencies to see a trend.";
        return;
    }

    try {
        const points = await Api.getHistory(from, to);
        TrendChart.draw(trendCanvas, points);

        // Work out the percent change from the first day to the last day
        const first = points[0].rate;
        const last = points[points.length - 1].rate;
        const change = ((last - first) / first) * 100;

        // CONDITIONAL: describe the direction in words
        let direction;
        if (change > 0) {
            direction = `up ${change.toFixed(2)}%`;
        } else if (change < 0) {
            direction = `down ${Math.abs(change).toFixed(2)}%`;
        } else {
            direction = "unchanged";
        }
        trendSummary.textContent = `The ${from} is ${direction} against the ${to} over the last 30 days.`;
    } catch (error) {
        TrendChart.clear(trendCanvas);
        trendSummary.textContent = "Trend data is not available right now.";
    }
}

// ===== 5. EVENT LISTENERS (no onclick in the HTML!) =====

// Convert button / pressing Enter
form.addEventListener("submit", (event) => {
    event.preventDefault(); // stops the page from reloading
    convert();
});

// Changing the "from" currency
fromSelect.addEventListener("change", () => {
    updateFlag(fromSelect, fromFlag);
    loadTrend();
});

// Changing the "to" currency
toSelect.addEventListener("change", () => {
    updateFlag(toSelect, toFlag);
    loadTrend();
});

// Swap button: flips the two currencies
swapBtn.addEventListener("click", () => {
    const temp = fromSelect.value;
    fromSelect.value = toSelect.value;
    toSelect.value = temp;
    updateFlag(fromSelect, fromFlag);
    updateFlag(toSelect, toFlag);
    convert();
    loadTrend();
});

// Clear history button
clearHistoryBtn.addEventListener("click", () => {
    conversionHistory.length = 0; // empties the list
    renderHistory();
    showMessage("History cleared.", "success");
});

// ===== 6. START THE APP =====
async function start() {
    try {
        currencies = await Api.getCurrencies();
        fillDropdowns();
        updateFlag(fromSelect, fromFlag);
        updateFlag(toSelect, toFlag);
        renderHistory();
        convert();   // show a first result right away
        loadTrend(); // draw the first chart
    } catch (error) {
        showMessage("Could not load currencies. Check your internet connection and refresh the page.", "error");
    }
}

start();