class FEMElement {
    constructor(node1, node2, stiffness = 100, area = 1) {
        this.node1 = node1;
        this.node2 = node2;
        this.stiffness = stiffness;
        this.area = area;
        this.restLength = this.getOriginalLength();
    }

    getOriginalLength(){
        const dx = this.node2.x - this.node1.x;
        const dy = this.node2.y - this.node1.y; 
        return Math.sqrt(dx * dx + dy * dy);
    }

    getCurrentLength(deformedNode1, deformedNode2) {
        const dx = deformedNode2.x - deformedNode1.x;
        const dy = deformedNode2.y - deformedNode1.y;
        return Math.sqrt(dx * dx + dy * dy);
    }

    getStrain(deformedNode1, deformedNode2) {
        const originalLength = this.getOriginalLength();
        const currentLength = this.getCurrentLength(deformedNode1, deformedNode2);
        
        if (originalLength < 0.001) {
            return 0;
        }
        
        const displacement = currentLength - originalLength;
        return displacement / originalLength;
    }

    getStress(strain, youngModulus) {
        return youngModulus * strain;
    }
}

class FEMSolver {
    constructor(geometry, materialProperties = {}) {
        this.geometry = geometry;
        this.stiffness = materialProperties.stiffness || 0.8;  // Higher for yarn-like behavior
        this.youngModulus = materialProperties.youngModulus || 200;
        this.area = materialProperties.area || 1;
        this.elements = [];
        
        // Verlet integration: store current and previous positions
        this.deformedGeometry = JSON.parse(JSON.stringify(geometry));
        this.previousGeometry = JSON.parse(JSON.stringify(geometry));
        this.originalGeometry = JSON.parse(JSON.stringify(geometry));
        
        this.gravity = 0.3;  // Gravitational acceleration (pixels/frame²)
        this.damping = 0.95;  // Velocity damping (0.95 = 5% energy loss per frame - more realistic)
        this.constraintIterations = 5;  // More iterations for stability with higher gravity
        this.nodeMass = materialProperties.nodeMass || 1.0;  // Mass per node
        
        this.createElements();
        this.strainValues = [];
    }

    createElements() {
        for (let i = 0; i < this.geometry.length - 1; i++) {
            const element = new FEMElement(
                this.geometry[i],
                this.geometry[i + 1],
                this.stiffness,
                this.area
            );
            this.elements.push(element);
        }
    }
    
    applyForce(pointIndex, forceX, forceY) {
        // Verlet: apply force by displacing the "previous" position
        this.previousGeometry[pointIndex].x -= forceX;
        this.previousGeometry[pointIndex].y -= forceY;
    }
    
    update(fixedNodes = new Set(), stringIdx = 0) {
        const n = this.deformedGeometry.length;
        
        // STEP 1: Verlet Integration - Update positions based on velocity
        for (let i = 0; i < n; i++) {
            const nodeKey = `${stringIdx}_${i}`;
            
            // Skip fixed nodes
            if (fixedNodes.has(nodeKey)) {
                continue;
            }
            
            const currentX = this.deformedGeometry[i].x;
            const currentY = this.deformedGeometry[i].y;
            
            const previousX = this.previousGeometry[i].x;
            const previousY = this.previousGeometry[i].y;
            
            // Velocity = current - previous
            let velocityX = (currentX - previousX) * this.damping;
            let velocityY = (currentY - previousY) * this.damping;
            
            // Add gravity
            velocityY += this.gravity;
            
            // New position = current + velocity
            const newX = currentX + velocityX;
            const newY = currentY + velocityY;
            
            // Store previous position
            this.previousGeometry[i].x = currentX;
            this.previousGeometry[i].y = currentY;
            
            // Update current position
            this.deformedGeometry[i].x = newX;
            this.deformedGeometry[i].y = newY;
        }
        
        // STEP 2: Keep first node fixed if it's in fixedNodes
        const firstNodeKey = `${stringIdx}_0`;
        if (fixedNodes.has(firstNodeKey)) {
            this.deformedGeometry[0].x = this.geometry[0].x;
            this.deformedGeometry[0].y = this.geometry[0].y;
            this.previousGeometry[0].x = this.geometry[0].x;
            this.previousGeometry[0].y = this.geometry[0].y;
        }
        
        // STEP 3: Apply distance constraints (keep spring segments at correct length)
        // Run multiple times for stability
        for (let iteration = 0; iteration < this.constraintIterations; iteration++) {
            for (let i = 0; i < this.elements.length; i++) {
                const element = this.elements[i];
                const node1 = this.deformedGeometry[i];
                const node2 = this.deformedGeometry[i + 1];
                
                // Vector between nodes
                const dx = node2.x - node1.x;
                const dy = node2.y - node1.y;
                const currentLength = Math.sqrt(dx * dx + dy * dy);
                
                // Safety check
                if (currentLength < 0.001) {
                    continue;
                }
                
                const restLength = element.restLength;
                
                // How much do we need to move to fix the constraint?
                const difference = (currentLength - restLength) / currentLength;
                
                // Calculate correction
                const correctionX = dx * difference * 0.5;
                const correctionY = dy * difference * 0.5;
                
                // Apply correction (move both nodes toward each other)
                // But don't move fixed nodes
                const node1Key = `${stringIdx}_${i}`;
                const node2Key = `${stringIdx}_${i + 1}`;
                const node1Fixed = fixedNodes.has(node1Key);
                const node2Fixed = fixedNodes.has(node2Key);
                
                if (!node1Fixed) {
                    node1.x += correctionX;
                    node1.y += correctionY;
                }
                
                if (!node2Fixed) {
                    node2.x -= correctionX;
                    node2.y -= correctionY;
                }
            }
        }
        
        // STEP 4: Re-anchor first node only if it's fixed
        if (fixedNodes.has(firstNodeKey)) {
            this.deformedGeometry[0].x = this.geometry[0].x;
            this.deformedGeometry[0].y = this.geometry[0].y;
        }
        
        // STEP 5: Calculate strain for visualization
        this.strainValues = [];
        for (let i = 0; i < this.elements.length; i++) {
            const element = this.elements[i];
            const node1 = this.deformedGeometry[i];
            const node2 = this.deformedGeometry[i + 1];
            const strain = element.getStrain(node1, node2);
            this.strainValues.push(strain);
        }
    }
    
    solve() {
        const results = [];
        
        for (let i = 0; i < this.elements.length; i++) {
            const element = this.elements[i];
            const deformedNode1 = this.deformedGeometry[i];
            const deformedNode2 = this.deformedGeometry[i + 1];
            
            const strain = element.getStrain(deformedNode1, deformedNode2);
            const stress = element.getStress(strain, this.youngModulus);
            
            results.push({
                elementIndex: i,
                strain: strain,
                stress: stress,
                originalLength: element.getOriginalLength(),
                currentLength: element.getCurrentLength(deformedNode1, deformedNode2)
            });
        }
        
        return results;
    }
    
    getStrainAt(elementIndex) {
        if (elementIndex >= 0 && elementIndex < this.strainValues.length) {
            return this.strainValues[elementIndex];
        }
        return 0;
    }
}

