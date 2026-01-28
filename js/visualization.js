const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

ctx.beginPath();
ctx.arc(50, 50, 10, 0, Math.PI * 2);
ctx.fillStyle = 'red';
ctx.fill(); 

ctx.beginPath();
ctx.moveTo(0, 0);
ctx.lineTo(100, 100);
ctx.strokeStyle = 'blue';
ctx.stroke();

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

    drawSpring(points) {
        if (points.length === 0) return;

        this.ctx.beginPath();
        this.ctx.moveTo(
            points[0].x + this.offsetX,
            points[0].y + this.offsetY
        );

        for (let i = 1; i < points.length; i++) {
            this.ctx.lineTo(
                points[i].x + this.offsetX,
                points[i].y + this.offsetY
            );
        }   
            
        this.ctx.strokeStyle = 'blue';
        this.ctx.lineWidth = 2;
        this.ctx.stroke();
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
}