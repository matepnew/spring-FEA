class FEAApp {
    constructor() {
        this.canvas = document.getElementById('canvas');
        this.visualizer = new Visualizer(this.canvas);
        this.geometry = generateString(175, 15, 0.2, 60);
        this.originalLength = 175;
        this.originalAmplitude = 15;
        this.originalFrequency = 0.2;
        this.originalNumPoints = 60;
        this.femSolver = new FEMSolver(this.geometry, {
            stiffness: 10,
            youngModulus: 200,
            area: 1,
            nodeMass: 1.0
        });
        this.fixedNodes = new Set();  
        this.fixedNodes.add("0_0");  
        
        this.isDragging = false;
        this.draggedNodeIndex = -1;
        this.dragStartX = 0;
        this.dragStartY = 0;
        this.dragCurrentX = 0;
        this.dragCurrentY = 0;
        this.isMoving = false;
        this.moveStartNodeX = 0;
        this.moveStartNodeY = 0;
        this.moveOffsetX = 0;
        this.moveOffsetY = 0;
    
        this.clickDetectionRadius = 20;
        

        this.resizeCanvas();
        this.setupEventListeners();
        this.animate();
    }

    resizeCanvas() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }

    setupEventListeners() {
        window.addEventListener('resize', () => {
            this.resizeCanvas();
        });

        const screenToGeometry = (screenX, screenY) => {
            const rect = this.canvas.getBoundingClientRect();
            const offsetX = this.visualizer.offsetX;
            const offsetY = this.visualizer.offsetY;
            return {
                x: screenX - rect.left - offsetX,
                y: screenY - rect.top - offsetY
            };
        };

        const findClosestNode = (geomX, geomY) => {
            let closest = -1;
            let minDistance = Infinity;
            
            for (let i = 0; i < this.femSolver.deformedGeometry.length; i++) {
                const dist = Math.hypot(
                    this.femSolver.deformedGeometry[i].x - geomX,
                    this.femSolver.deformedGeometry[i].y - geomY
                );

                if (dist < minDistance && dist < this.clickDetectionRadius) {
                    minDistance = dist;
                    closest = i;
                }
            }
            return closest;
        };

        this.canvas.addEventListener('mousedown', (event) => {
            const geom = screenToGeometry(event.clientX, event.clientY);
            const closest = findClosestNode(geom.x, geom.y);

            if (closest !== -1) {
                if (event.button === 0) {
                    this.isMoving = true;
                    this.draggedNodeIndex = closest;
                    this.dragStartX = geom.x;
                    this.dragStartY = geom.y;

                    const node = this.femSolver.deformedGeometry[closest];
                    this.moveStartNodeX = node.x;
                    this.moveStartNodeY = node.y;
                    this.moveOffsetX = 0;
                    this.moveOffsetY = 0;
                }

                else if (event.button === 2) {
                    this.isDragging = true;
                    this.draggedNodeIndex = closest;
                    this.dragStartX = geom.x;
                    this.dragStartY = geom.y;
                }
            }
        });

        this.canvas.addEventListener('mousemove', (event) => {
            const rect = this.canvas.getBoundingClientRect();
            const offsetX = this.visualizer.offsetX;
            const offsetY = this.visualizer.offsetY;
            const currentX = event.clientX - rect.left - offsetX;
            const currentY = event.clientY - rect.top - offsetY;
            this.dragCurrentX = currentX;
            this.dragCurrentY = currentY;

            if (this.isMoving && this.draggedNodeIndex !== -1) {
                this.moveOffsetX = currentX - this.dragStartX;
                this.moveOffsetY = currentY - this.dragStartY;
                const newX = this.moveStartNodeX + this.moveOffsetX;
                const newY = this.moveStartNodeY + this.moveOffsetY;
                const node = this.femSolver.deformedGeometry[this.draggedNodeIndex];
                const prevNode = this.femSolver.previousGeometry[this.draggedNodeIndex];

                if (this.draggedNodeIndex === 0) {
                    this.femSolver.geometry[0].x = newX;
                    this.femSolver.geometry[0].y = newY;
                }
                
                const deltaX = newX - node.x;
                const deltaY = newY - node.y;
                node.x = newX;
                node.y = newY;
                prevNode.x += deltaX;
                prevNode.y += deltaY;
            }
        });


        this.canvas.addEventListener('mouseup', () => {
            if (this.isMoving && this.draggedNodeIndex !== -1) {
                this.isMoving = false;
                this.draggedNodeIndex = -1;
            }

            if (this.isDragging && this.draggedNodeIndex !== -1) {
                const forceX = (this.dragCurrentX - this.dragStartX) * 2;
                const forceY = (this.dragCurrentY - this.dragStartY) * 2;
                this.femSolver.applyForce(this.draggedNodeIndex, forceX, forceY);
                this.isDragging = false;
                this.draggedNodeIndex = -1;
            }
        });

        this.canvas.addEventListener('contextmenu', (event) => {
            event.preventDefault();
        });

        this.canvas.addEventListener('mousedown', (event) => {
            if (event.button === 1) {  
                event.preventDefault();
                const geom = screenToGeometry(event.clientX, event.clientY);
                const closest = findClosestNode(geom.x, geom.y);

                if (closest !== -1) {
                    const nodeKey = `0_${closest}`;
                    
                    if (this.fixedNodes.has(nodeKey)) {
                        this.fixedNodes.delete(nodeKey); 
                    } else {
                        this.fixedNodes.add(nodeKey);  
                    }
                }
            }
        });

        document.getElementById('youngsModulusSlider').addEventListener('input', (event) => {
            const value = parseFloat(event.target.value) * 100; 
            this.femSolver.youngModulus = value;
        });

        document.getElementById('lengthSlider').addEventListener('input', (event) => {
            const newLength = parseFloat(event.target.value);
            this.geometry = generateString(newLength, this.originalAmplitude, this.originalFrequency, this.originalNumPoints);
            this.femSolver = new FEMSolver(this.geometry, {
                stiffness: 10,
                youngModulus: this.femSolver.youngModulus,
                area: 1,
                nodeMass: 1.0
            });
            this.fixedNodes.clear();
            this.fixedNodes.add("0_0");
        });

        document.getElementById('resetBtn').addEventListener('click', () => {
            this.geometry = generateString(this.originalLength, this.originalAmplitude, this.originalFrequency, this.originalNumPoints);
            this.femSolver = new FEMSolver(this.geometry, {
                stiffness: 10,
                youngModulus: 200,
                area: 1,
                nodeMass: 1.0
            });
            this.fixedNodes.clear();
            this.fixedNodes.add("0_0");
            document.getElementById('youngsModulusSlider').value = 2;
            document.getElementById('lengthSlider').value = this.originalLength;
        });
    }

    draw() {
        this.visualizer.clear();
        this.visualizer.drawSpring(
            this.femSolver.deformedGeometry, 
            this.femSolver.strainValues
        );
        this.visualizer.drawPoints(this.femSolver.deformedGeometry, 2, this.fixedNodes, 0);
        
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
    
    animate() {
        this.femSolver.update(this.fixedNodes, 0);
        this.draw();
        requestAnimationFrame(() => this.animate());
    }
}

window.addEventListener('load', () => {
    new FEAApp();
});