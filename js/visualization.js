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

    strainToColor(strain) {
        if (strain >= 0) {
            const normalized = Math.max(0, Math.min(1, strain / 1.5)); 
            
            let red, green;
            if (normalized < 0.5) {
                red = Math.floor(255 * normalized * 2);
                green = 255;
            } else {
                red = 255;
                green = Math.floor(255 * (1 - (normalized - 0.5) * 2));
            }
            return `rgb(${red}, ${green}, 0)`;
        } else {
            const normalized = Math.max(0, Math.min(1, -strain / 1.5));  
            
            const blue = Math.floor(255 * normalized);
            const green = 255 - Math.floor(128 * normalized);
            return `rgb(0, ${green}, ${blue})`;
        }
    }

    drawSpring(points, strainValues = []) {
        if (points.length === 0) return;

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

            if (strainValues.length > i) {
                this.ctx.strokeStyle = this.strainToColor(strainValues[i]);
            } else {
                this.ctx.strokeStyle = 'blue'; 
            }
            
            this.ctx.lineWidth = 2;
            this.ctx.stroke();
        }
    }

    drawPoints(points, size = 3, fixedNodes = new Set(), stringIdx = 0) {
        for (let i = 0; i < points.length; i++) {
            const nodeKey = `${stringIdx}_${i}`;
            
            if (fixedNodes.has(nodeKey)) {
                this.ctx.fillStyle = 'yellow';
            } else {
                this.ctx.fillStyle = 'red';
            }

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
    
    drawForceVector(fromX, fromY, toX, toY) {
        const headlen = (Math.hypot(toX - fromX, toY - fromY) * 0.1);  
        const angle = Math.atan2(toY - fromY, toX - fromX);

        this.ctx.strokeStyle = 'white';
        this.ctx.lineWidth = 3;
        this.ctx.beginPath();
        this.ctx.moveTo(fromX, fromY);
        this.ctx.lineTo(toX, toY);
        this.ctx.stroke();

        this.ctx.fillStyle = 'white';
        this.ctx.beginPath();
        this.ctx.moveTo(toX, toY);
        this.ctx.lineTo(toX - headlen * Math.cos(angle - Math.PI / 6), toY - headlen * Math.sin(angle - Math.PI / 6));
        this.ctx.lineTo(toX - headlen * Math.cos(angle + Math.PI / 6), toY - headlen * Math.sin(angle + Math.PI / 6));
        this.ctx.closePath();
        this.ctx.fill();
    }
}