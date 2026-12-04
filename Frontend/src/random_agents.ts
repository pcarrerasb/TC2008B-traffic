'use strict';

import * as twgl from 'twgl-base.js';
import GUI from 'lil-gui';
import { M4, V3, type Mat4, type Vec3 } from '../libs/3d-lib';
import { Scene } from '../libs/scene_multi_shader.js';
import { randomColor, type Color } from '../libs/color.ts';
import { Object3DProgram } from '../libs/object3d_multi_shader.ts';
import { Camera3D } from '../libs/camera3d.ts';
import { Light3D } from '../libs/light3d.ts';
import { cubeFaceColors } from '../libs/shapes.ts';

import { agents, obstacles, roads, destinations, trafficLights, initAgentsModel,
         update, getAgents, getObstacles, getRoads, getDestinations, getTrafficLights } from '../libs/api_connection.js';

import vsPhongGLSL from '../assets/shaders/vs_phong.glsl?raw';
import fsPhongGLSL from '../assets/shaders/fs_phong.glsl?raw';

class APIConnectionScene extends Scene {

    settings = {
        rotationSpeed: {
            x: 10,
            y: 10,
            z: 10,
        },
        updateDelay: 1000,
    };

    camera: Camera3D;
    object: Object3DProgram;
    elapsed: number = 0;
    running: boolean = true;

    constructor(gl: WebGL2RenderingContext) {
        super(gl, {
            phong: {vs: vsPhongGLSL, fs: fsPhongGLSL},
        });

        this.camera = new Camera3D(
            0,
            45,
            0,
            1.0,
            [0, 0, 10],
            [17.5, 0, -17]);
        this.camera.setupControls();

        this.addLight('light', new Light3D(
            0,
            [17.5, 30, -17],
            [0.3, 0.3, 0.3, 1.0],
            [1.0, 1.0, 1.0, 1.0],
            [1.0, 1.0, 1.0, 1.0],
        ));

        this.object = this.addObject('cube', 'phong', cubeFaceColors(0.5), randomColor());
    }

    prepareObject(object: Object3DProgram, viewProjectionMatrix: Mat4, ambientColor: Color = object.color): void {

        const v3_tra: Vec3 = object.posArray;
        const v3_sca: Vec3 = object.scaArray;

        const scaMat: Mat4 = M4.scale(v3_sca);
        const rotXMat: Mat4 = M4.rotationX(object.transforms.rr.x);
        const rotYMat: Mat4 = M4.rotationY(object.transforms.rr.y);
        const rotZMat: Mat4 = M4.rotationZ(object.transforms.rr.z);
        const traMat: Mat4 = M4.translation(v3_tra);

        let transforms: Mat4 = M4.identity();
        transforms = M4.multiply(scaMat, transforms);
        transforms = M4.multiply(rotXMat, transforms);
        transforms = M4.multiply(rotYMat, transforms);
        transforms = M4.multiply(rotZMat, transforms);
        transforms = M4.multiply(traMat, transforms);

        const wvpMat: Mat4 = M4.multiply(viewProjectionMatrix, transforms);

        const normalMat = M4.transpose(M4.inverse(transforms));

        let uniforms = {
            u_world: transforms,
            u_worldViewProjection: wvpMat,
            u_worldInverseTransform: normalMat,
            u_ambientColor: ambientColor,
            u_diffuseColor: object.color,
            u_specularColor: object.color,
            u_shininess: this.object.shininess,
        }

        this.drawObject('cube', uniforms);
    }

    prepareCar(object: Object3DProgram, viewProjectionMatrix: Mat4, deltaTime: number): void {

        const fract: number = this.running ? Math.min(this.elapsed / this.settings.updateDelay, 1) : 1;
        const v3_old: Vec3 = object.oldPosArray as Vec3;
        const v3_dir: Vec3 = V3.subtract(object.posArray, v3_old);
        const v3_tra: Vec3 = V3.add(v3_old, V3.scale(v3_dir, fract));
        v3_tra[1] += 0.3;

        if (this.running && V3.length(v3_dir) > 0) {
            object.transforms.rr.y = Math.atan2(-v3_dir[2], v3_dir[0]);
            object.transforms.rr.x += deltaTime * 0.01;
        }

        const rotYMat: Mat4 = M4.rotationY(object.transforms.rr.y);
        const traMat: Mat4 = M4.translation(v3_tra);

        let carTransforms: Mat4 = M4.identity();
        carTransforms = M4.multiply(rotYMat, carTransforms);
        carTransforms = M4.multiply(traMat, carTransforms);

        const scaMat: Mat4 = M4.scale(V3.create(0.8, 0.3, 0.45));

        let bodyTransforms: Mat4 = M4.identity();
        bodyTransforms = M4.multiply(scaMat, bodyTransforms);
        bodyTransforms = M4.multiply(carTransforms, bodyTransforms);

        let uniforms = {
            u_world: bodyTransforms,
            u_worldViewProjection: M4.multiply(viewProjectionMatrix, bodyTransforms),
            u_worldInverseTransform: M4.transpose(M4.inverse(bodyTransforms)),
            u_ambientColor: object.color,
            u_diffuseColor: object.color,
            u_specularColor: object.color,
            u_shininess: this.object.shininess,
        }

        this.drawObject('cube', uniforms);

        const wheelScaMat: Mat4 = M4.scale(V3.create(0.24, 0.24, 0.1));
        const wheelRotMat: Mat4 = M4.rotationZ(-object.transforms.rr.x);

        for (const [x, z] of [[0.25, 0.25], [0.25, -0.25], [-0.25, 0.25], [-0.25, -0.25]]) {
            const wheelTraMat: Mat4 = M4.translation(V3.create(x, -0.15, z));

            let wheelTransforms: Mat4 = M4.identity();
            wheelTransforms = M4.multiply(wheelScaMat, wheelTransforms);
            wheelTransforms = M4.multiply(wheelRotMat, wheelTransforms);
            wheelTransforms = M4.multiply(wheelTraMat, wheelTransforms);
            wheelTransforms = M4.multiply(carTransforms, wheelTransforms);

            uniforms = {
                u_world: wheelTransforms,
                u_worldViewProjection: M4.multiply(viewProjectionMatrix, wheelTransforms),
                u_worldInverseTransform: M4.transpose(M4.inverse(wheelTransforms)),
                u_ambientColor: [0, 0, 0, 1],
                u_diffuseColor: [0, 0, 0, 1],
                u_specularColor: [0, 0, 0, 1],
                u_shininess: this.object.shininess,
            }

            this.drawObject('cube', uniforms);
        }

        const light = this.getLight('light');
        const brakeColor: Color = object.stopped ? [1, 0, 0, 1] : [0.3, 0, 0, 1];
        const brakeAmbient: Color = object.stopped ? brakeColor.map((value, i) => value / light.ambient[i]) as Color : brakeColor;
        const brakeScaMat: Mat4 = M4.scale(V3.create(0.04, 0.08, 0.1));

        for (const z of [0.14, -0.14]) {
            const brakeTraMat: Mat4 = M4.translation(V3.create(-0.41, 0.05, z));

            let brakeTransforms: Mat4 = M4.identity();
            brakeTransforms = M4.multiply(brakeScaMat, brakeTransforms);
            brakeTransforms = M4.multiply(brakeTraMat, brakeTransforms);
            brakeTransforms = M4.multiply(carTransforms, brakeTransforms);

            uniforms = {
                u_world: brakeTransforms,
                u_worldViewProjection: M4.multiply(viewProjectionMatrix, brakeTransforms),
                u_worldInverseTransform: M4.transpose(M4.inverse(brakeTransforms)),
                u_ambientColor: brakeAmbient,
                u_diffuseColor: brakeColor,
                u_specularColor: brakeColor,
                u_shininess: this.object.shininess,
            }

            this.drawObject('cube', uniforms);
        }
    }

    async render(deltaTime: number): Promise<number> {
        const { gl } = this;

        gl.clearColor(0, 0, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

        gl.enable(gl.CULL_FACE);
        gl.enable(gl.DEPTH_TEST);

        const light = this.getLight('light');

        const globalUniforms = {
            u_lightWorldPosition: light.posArray,
            u_viewWorldPosition: this.camera.posArray,
            u_ambientLight: light.ambient,
            u_diffuseLight: light.diffuse,
            u_specularLight: light.specular,
        }
        for (const [_name, program] of this.programs) {
            gl.useProgram(program.program);
            twgl.setUniforms(program, globalUniforms);
        }

        this.camera.checkKeys();
        const viewProjectionMatrix = this.camera.setupViewProjection(gl);

        this.renderRoads(viewProjectionMatrix);
        this.renderDestinations(viewProjectionMatrix);
        this.renderTrafficLights(viewProjectionMatrix);
        this.renderObstacles(viewProjectionMatrix, deltaTime);
        this.renderAgents(viewProjectionMatrix, deltaTime);

        if (this.running && this.elapsed >= this.settings.updateDelay) {
            this.elapsed = 0;
            this.running = await update(this, 'cube');
        } else {
            this.elapsed += deltaTime;
        }

        return 0;
    }

    renderObstacles(
        viewProjectionMatrix: Mat4,
        deltaTime: number
    ): void {
        for (const object of obstacles) {
                this.prepareObject(object, viewProjectionMatrix);
        }

    }

    renderRoads(
        viewProjectionMatrix: Mat4
    ): void {
        for (const object of roads) {
                this.prepareObject(object, viewProjectionMatrix);
        }

    }

    renderDestinations(
        viewProjectionMatrix: Mat4
    ): void {
        for (const object of destinations) {
                this.prepareObject(object, viewProjectionMatrix);
        }

    }

    renderTrafficLights(
        viewProjectionMatrix: Mat4
    ): void {
        const light = this.getLight('light');

        for (const object of trafficLights) {
                this.prepareObject(object, viewProjectionMatrix, object.color.map((value, i) => value / light.ambient[i]) as Color);
        }

    }

    renderAgents(
        viewProjectionMatrix: Mat4,
        deltaTime: number
    ): void {
        for (const object of agents) {
                this.prepareCar(object, viewProjectionMatrix, deltaTime);
        }

    }

    setupUI() {
        const gui = new GUI();

        const animFolder = gui.addFolder('Animation:')

        animFolder.add( this.settings, 'updateDelay', 0, 2000)

        const lightFolder = gui.addFolder('Light:')
        lightFolder.add( this.getLight('light').position, 'x', -60, 60)
            .name('Position X').decimals(2)
        lightFolder.add( this.getLight('light').position, 'y', -60, 60)
            .name('Position Y').decimals(2)
        lightFolder.add( this.getLight('light').position, 'z', -60, 60)
            .name('Position Z').decimals(2)
    }
}

async function main(): Promise<number> {
    const canvas = document.querySelector('canvas');
    if (!canvas) {
        throw new Error('No canvas element found in the document');
    }

    const gl = canvas.getContext('webgl2');
    if (!gl) {
        throw new Error('WebGL2 is not supported by this browser');
    }

    const scene = new APIConnectionScene(gl);

    await initAgentsModel();

    await getAgents(scene, 'cube');
    await getObstacles(scene, 'cube');
    await getRoads(scene, 'cube');
    await getDestinations(scene, 'cube');
    await getTrafficLights(scene, 'cube');

    scene.setupUI();
    scene.draw(0);

    return 0;
}

main()
