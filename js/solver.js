class LinearSolver {
    constructor(stiffnessMatrix, forceVector) {
        this.K = stiffnessMatrix;
        this.f = forceVector;
        this.displacement = [];
    }

    solve(iterations = 100, tolerance = 1e-3) {
        const n = this.f.length;
        let x = new Array(n).fill(0);

        for (let iter = 0; iter < iterations; iter++) {
            let xNew = new Array(n);
            let maxChange = 0;

            for (let i = 0; i < n; i++) {
                let sum = this.f[i];

                for (let j = 0; j < n; j++) {
                    if (i !== j) {
                        sum -= this.K[i][j] * x[j];
                    }
                }

                xNew[i] = sum / this.K[i][i];
                maxChange = Math.max(maxChange, Math.abs(xNew[i] - x[i]));
            }

            x = xNew;

            if (maxChange < tolerance) {
                console.log('Converged')
                break;
            }
        }

        this.displacement = x;
        return x;
    }
}