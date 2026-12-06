// api.js
// The Api object talks to the free Frankfurter exchange-rate service.
// No API key is needed.

const Api = {
    // The main web address every request starts with
    baseUrl: "https://api.frankfurter.dev/v1",

    // Gets the list of currencies, like { USD: "US Dollar", EUR: "Euro", ... }
    async getCurrencies() {
        const response = await fetch(`${this.baseUrl}/currencies`);

        // If the server says something went wrong, stop and report an error
        if (!response.ok) {
            throw new Error("Could not load the currency list.");
        }
        return response.json();
    },

    // Gets today's rate: how much 1 "from" is worth in "to"
    async getRate(from, to) {
        const response = await fetch(`${this.baseUrl}/latest?base=${from}&symbols=${to}`);

        if (!response.ok) {
            throw new Error("Could not load the exchange rate.");
        }

        const data = await response.json();
        // data looks like: { base: "USD", date: "2026-11-30", rates: { EUR: 0.91 } }
        return { rate: data.rates[to], date: data.date };
    },

    // Gets the rates for the last 30 days (for the chart)
    async getHistory(from, to) {
        // Work out the date 30 days ago
        const start = new Date();
        start.setDate(start.getDate() - 30);
        const startText = start.toISOString().slice(0, 10); // turns it into "2026-11-01"

        const response = await fetch(`${this.baseUrl}/${startText}..?base=${from}&symbols=${to}`);

        if (!response.ok) {
            throw new Error("Could not load the rate history.");
        }

        const data = await response.json();
        // data.rates looks like: { "2026-11-01": { EUR: 0.90 }, "2026-11-02": { EUR: 0.91 }, ... }

        // LOOP: turn that into a simple list of points for the chart
        const points = [];
        for (const date in data.rates) {
            points.push({ date: date, rate: data.rates[date][to] });
        }
        return points;
    }
};