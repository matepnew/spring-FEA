class Visualizer {
    constructor(canvasElement) {
        this.canvas = canvasElement; 
        this.ctx = canvasElement.getContext('2d');
        this.offsetX = 50;
        this.offsetY = 50;
    }

    clear() {
        this.ctx.fillStyle = '#101010';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }

    // Convert strain value to a color (green = no strain, red = high strain)
    strainToColor(strain) {
        // Clamp strain to -1 to 1 range for color mapping
        const s = Math.max(-1, Math.min(1, strain));
        
        if (s >= 0) {
            // Positive strain (stretched): green -> yellow -> red
            const red = Math.floor(255 * s);
            const green = 255;
            return `rgb(${red}, ${green}, 0)`;
        } else {
            // Negative strain (compressed): green -> cyan -> blue
            const blue = Math.floor(255 * (-s));
            const green = 255;
            return `rgb(0, ${green}, ${blue})`;
        }
    }

    drawSpring(points, strainValues = []) {
        if (points.length === 0) return;

        // Draw each segment with a color based on strain
        for (let i = 0; i < points.length - 1; i++) {
            this.ctx.beginPath();
            this.ctx.moveTo(
                points[i].x + this.offsetX,
                points[i].y + this.offsetY
            );
            this.ctx.lineTo(
                points[i + 1].x + this.offsetX,
                points[i + 1].y + this.offsetY
            );
            
            // Color based on strain if available
            if (strainValues.length > i) {
                this.ctx.strokeStyle = this.strainToColor(strainValues[i]);
            } else {
                this.ctx.strokeStyle = 'blue';  // Fallback color
            }
            
            this.ctx.lineWidth = 2;
            this.ctx.stroke();
        }
    }

    drawPoints(points, size = 3) {
        this.ctx.fillStyle = 'red';

        for (let i = 0; i < points.length; i++) {
            this.ctx.beginPath();
            this.ctx.arc(
                points[i].x + this.offsetX,
                points[i].y + this.offsetY,
                size,
                0,
                Math.PI * 2
            );
            this.ctx.fill();
        }
    }
    
    // Draw a force vector arrow from node to cursor
    drawForceVector(fromX, fromY, toX, toY) {
        const headlen = (Math.hypot(toX - fromX, toY - fromY) * 0.1);  // Arrow head length
        const angle = Math.atan2(toY - fromY, toX - fromX);

        // Draw line
        this.ctx.strokeStyle = 'white';
        this.ctx.lineWidth = 3;
        this.ctx.beginPath();
        this.ctx.moveTo(fromX, fromY);
        this.ctx.lineTo(toX, toY);
        this.ctx.stroke();

        // Draw arrow head
        this.ctx.fillStyle = 'white';
        this.ctx.beginPath();
        this.ctx.moveTo(toX, toY);
        this.ctx.lineTo(toX - headlen * Math.cos(angle - Math.PI / 6), toY - headlen * Math.sin(angle - Math.PI / 6));
        this.ctx.lineTo(toX - headlen * Math.cos(angle + Math.PI / 6), toY - headlen * Math.sin(angle + Math.PI / 6));
        this.ctx.closePath();
        this.ctx.fill();
    }
}