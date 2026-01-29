class FEAApp {
    constructor() {
        this.canvas = document.getElementById('canvas');
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        this.visualizer = new Visualizer(this.canvas);
        this.geometry = generateSpring(300, 15, 0.2, 100);
        this.femSolver = new FEMSolver(this.geometry, {
            stiffness: 0.5,  // 0-1 range works best with Verlet integration
            youngModulus: 200,
            area: 1
        });
        
        // Drag-to-force tracking
        this.isDragging = false;
        this.draggedNodeIndex = -1;
        this.dragStartX = 0;
        this.dragStartY = 0;
        this.dragCurrentX = 0;
        this.dragCurrentY = 0;
        
        this.setupEventListeners();
        this.animate();
    }

    setupEventListeners() {
        window.addEventListener('resize', () => {
            this.canvas.width = window.innerWidth;
            this.canvas.height = window.innerHeight;
        });

        // Mouse down: start drag
        this.canvas.addEventListener('mousedown', (event) => {
            const x = event.clientX - 50;
            const y = event.clientY - 50;

            // Find closest node to click
            let closest = -1;
            let minDistance = Infinity;
            for (let i = 1; i < this.geometry.length; i++) {  // Skip first node (fixed)
                const dist = Math.hypot(
                    this.femSolver.deformedGeometry[i].x - x,
                    this.femSolver.deformedGeometry[i].y - y
                );

                if (dist < minDistance && dist < 20) {  // Only within 20px
                    minDistance = dist;
                    closest = i;
                }
            }

            if (closest !== -1) {
                this.isDragging = true;
                this.draggedNodeIndex = closest;
                this.dragStartX = x;
                this.dragStartY = y;
            }
        });

        // Mouse move: update drag position
        this.canvas.addEventListener('mousemove', (event) => {
            this.dragCurrentX = event.clientX - 50;
            this.dragCurrentY = event.clientY - 50;
        });

        // Mouse up: apply force and end drag
        this.canvas.addEventListener('mouseup', () => {
            if (this.isDragging && this.draggedNodeIndex !== -1) {
                // Calculate force vector from drag
                const forceX = (this.dragCurrentX - this.dragStartX) * 2;
                const forceY = (this.dragCurrentY - this.dragStartY) * 2;
                
                // Apply the force as velocity
                this.femSolver.applyForce(this.draggedNodeIndex, forceX, forceY);
            }

            this.isDragging = false;
            this.draggedNodeIndex = -1;
        });
    }

    draw() {
        this.visualizer.clear();
        this.visualizer.drawSpring(
            this.femSolver.deformedGeometry, 
            this.femSolver.strainValues
        );
        this.visualizer.drawPoints(this.femSolver.deformedGeometry, 2);
        
        // Draw force vector if dragging
        if (this.isDragging && this.draggedNodeIndex !== -1) {
            const node = this.femSolver.deformedGeometry[this.draggedNodeIndex];
            this.visualizer.drawForceVector(
                node.x + 50,
                node.y + 50,
                this.dragCurrentX,
                this.dragCurrentY
            );
        }
    }
    
    // Animation loop
    animate() {
        // Update physics
        this.femSolver.update();
        
        // Draw
        this.draw();
        
        // Continue loop
        requestAnimationFrame(() => this.animate());
    }
}

window.addEventListener('load', () => {
    new FEAApp();
});