function generateString(length = 100, amplitude = 20, frequency = 0.1, numPoints = 200) {
    const points = [];
    for (let i = 0; i < numPoints; i++) {
        const x = (i / numPoints) * length;
        const y = amplitude * Math.sin(x * frequency);
        points.push({ x: x, y: y})
    }

    return points;
}
