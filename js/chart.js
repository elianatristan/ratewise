// chart.js
// The TrendChart object draws a line chart on the <canvas> element.

const TrendChart = {
    // Wipes the chart clean
    clear(canvas) {
        const ctx = canvas.getContext("2d");
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    },

    // Draws the line. "points" is a list like [{ date: "2026-11-01", rate: 0.9 }, ...]
    draw(canvas, points) {
        const ctx = canvas.getContext("2d"); // ctx is our "pen"
        const width = canvas.width;
        const height = canvas.height;
        const padding = 40; // empty space around the edges

        this.clear(canvas);

        // CONDITIONAL: we need at least 2 points to draw a line
        if (points.length < 2) {
            ctx.fillStyle = "#64748b";
            ctx.font = "16px sans-serif";
            ctx.fillText("Not enough data to draw a chart.", padding, height / 2);
            return;
        }

        // LOOP: find the lowest and highest rate so the line fits the box
        let min = points[0].rate;
        let max = points[0].rate;
        for (const point of points) {
            if (point.rate < min) min = point.rate;
            if (point.rate > max) max = point.rate;
        }
        const range = max - min || 1; // "|| 1" avoids dividing by zero if all rates are equal

        // Helpers that turn a point into a spot on the canvas
        const getX = (index) => padding + (index / (points.length - 1)) * (width - padding * 2);
        const getY = (rate) => height - padding - ((rate - min) / range) * (height - padding * 2);

        // Draw the gray axis lines (left side and bottom)
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padding, padding);
        ctx.lineTo(padding, height - padding);
        ctx.lineTo(width - padding, height - padding);
        ctx.stroke();

        // Green if the rate went up, red if it went down
        const wentUp = points[points.length - 1].rate >= points[0].rate;
        ctx.strokeStyle = wentUp ? "#16a34a" : "#dc2626";
        ctx.lineWidth = 3;

        // LOOP: connect the dots
        ctx.beginPath();
        for (let i = 0; i < points.length; i++) {
            const x = getX(i);
            const y = getY(points[i].rate);
            if (i === 0) {
                ctx.moveTo(x, y); // first point: just place the pen
            } else {
                ctx.lineTo(x, y); // other points: draw a line to it
            }
        }
        ctx.stroke();

        // Labels: high and low on top, first and last date along the bottom
        ctx.fillStyle = "#334155";
        ctx.font = "13px sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(`High ${max.toFixed(4)}`, padding + 5, padding - 10);
        ctx.fillText(points[0].date, padding, height - 15);
        ctx.textAlign = "right";
        ctx.fillText(points[points.length - 1].date, width - padding, height - 15);
        ctx.fillText(`Low ${min.toFixed(4)}`, width - padding, padding - 10);
    }
};