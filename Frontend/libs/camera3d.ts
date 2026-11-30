import { V3, M4, type Vec3, type Mat4 } from '../libs/3d-lib.js';
import { VecXYZ } from '../libs/vecXYZ.js';

export class Camera3D {
    id: number;
    position: VecXYZ;
    target: VecXYZ;
    distance: number;
    azimuth: number;
    elevation: number;
    minElevation: number;
    maxElevation: number;
    rotationSpeed: number;
    panSpeed: number;
    zoomSpeed: number;
    panOffset: [number, number, number];
    keysPressed: { [key: string]: boolean };

    constructor(
        id: number,
        distance: number = 50,
        azimuth: number = 0,
        elevation: number = Math.PI / 4,
        position: number[] = [0, 0, 10],
        target: number[] = [0, 0, 0]
    ) {
        this.id = id;
        this.position = {
            x: position[0],
            y: position[1],
            z: position[2],
        };
        this.target = {
            x: target[0],
            y: target[1],
            z: target[2],
        }

        this.distance = distance;
        this.azimuth = azimuth;
        this.elevation = elevation;

        this.minElevation = -Math.PI / 2 + 0.1;
        this.maxElevation = Math.PI / 2 - 0.1;

        this.rotationSpeed = 0.02;
        this.panSpeed = 0.5;
        this.zoomSpeed = 2.0;

        this.panOffset = [0, 0, 0];

        this.keysPressed = {};
    }

    setupViewProjection(gl: WebGL2RenderingContext): Mat4 {
        const fov = 60 * Math.PI / 180;
        const canvas = gl.canvas as HTMLCanvasElement;
        const aspect = canvas.clientWidth / canvas.clientHeight;

        const projectionMatrix = M4.perspective(fov, aspect, 1, 200);

        const cameraPosition: Vec3 = this.posArray;
        const target: Vec3 = this.targetArray;
        const up: Vec3 = V3.create(0, 1, 0);

        const cameraMatrix = M4.lookAt(cameraPosition, target, up);
        const viewMatrix = M4.inverse(cameraMatrix);
        const viewProjectionMatrix = M4.multiply(projectionMatrix, viewMatrix);

        return viewProjectionMatrix;
    }

    get posArray() {

        const x = this.target.x + this.distance * Math.cos(this.elevation) * Math.sin(this.azimuth);
        const y = this.target.y + this.distance * Math.sin(this.elevation);
        const z = this.target.z + this.distance * Math.cos(this.elevation) * Math.cos(this.azimuth);

        return V3.create(
            x + this.panOffset[0],
            y + this.panOffset[1],
            z + this.panOffset[2]
        );
    }

    get targetArray() {


        return V3.create(
            this.target.x + this.panOffset[0],
            this.target.y + this.panOffset[1],
            this.target.z + this.panOffset[2]
        );
    }

    rotate(deltaAzimuth: number, deltaElevation: number): void {
        this.azimuth += deltaAzimuth * this.rotationSpeed;
        this.elevation += deltaElevation * this.rotationSpeed;

        this.elevation = Math.max(this.minElevation, Math.min(this.maxElevation, this.elevation));
    }

    pan(deltaX: number, deltaY: number): void {
        const s = Math.sin(this.azimuth);
        const c = Math.cos(this.azimuth);
        const right = [ c, 0, -s];
        const up = [0, 1, 0];

        this.panOffset[0] += (-right[0] * deltaX + up[0] * deltaY) * this.panSpeed;
        this.panOffset[1] += (-right[1] * deltaX + up[1] * deltaY) * this.panSpeed;
        this.panOffset[2] += (-right[2] * deltaX + up[2] * deltaY) * this.panSpeed;
    }

    zoom(delta: number): void {
        this.distance += delta * this.zoomSpeed;
        this.distance = Math.max(10, Math.min(50, this.distance));
    }

    setupControls(): void {
        window.addEventListener('keydown', (e) => {
            this.keysPressed[e.key] = true;
        });

        window.addEventListener('keyup', (e) => {
            this.keysPressed[e.key] = false;
        });
    }

    checkKeys(): void {
        if (this.keysPressed['ArrowLeft']) {
            this.rotate(-1, 0);
        }
        if (this.keysPressed['ArrowRight']) {
            this.rotate(1, 0);
        }
        if (this.keysPressed['ArrowUp']) {
            this.rotate(0, 1);
        }
        if (this.keysPressed['ArrowDown']) {
            this.rotate(0, -1);
        }

        if (this.keysPressed['d'] || this.keysPressed['Q']) {
            this.pan(-1, 0);
        }
        if (this.keysPressed['a'] || this.keysPressed['E']) {
            this.pan(1, 0);
        }
        if (this.keysPressed['w'] || this.keysPressed['Z']) {
            this.pan(0, 1);
        }
        if (this.keysPressed['s'] || this.keysPressed['C']) {
            this.pan(0, -1);
        }

        if (this.keysPressed['+'] || this.keysPressed['=']) {
            this.zoom(-1);
        }
        if (this.keysPressed['-'] || this.keysPressed['_']) {
            this.zoom(1);
        }
    }
}
