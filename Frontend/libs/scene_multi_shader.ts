import * as twgl from 'twgl-base.js';
import { type Color } from './color';
import { Object3DProgram } from './object3d_multi_shader';
import { Camera3D } from './camera3d';
import { Light3D } from './light3d';

interface ShaderSource {
    vs: string;
    fs: string;
}

export abstract class Scene {
    protected readonly gl: WebGL2RenderingContext;
    protected readonly programs = new Map<string, twgl.ProgramInfo>();
    private readonly objects = new Map<string, Object3DProgram>();
    private readonly lights = new Map<string, Light3D>();

    protected camera: Camera3D | undefined = undefined;

    private oldTime: number = 0;


    constructor(
        gl: WebGL2RenderingContext,
        programSources: Record<string, ShaderSource>,
    ) {
        this.gl = gl;

        twgl.resizeCanvasToDisplaySize(gl.canvas as HTMLCanvasElement);
        gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);

        for (const name of Object.keys(programSources)) {
            const { vs, fs } = programSources[name];
            this.programs.set(name, twgl.createProgramInfo(gl, [vs, fs]));
        }
    }

    protected getProgram(name: string): twgl.ProgramInfo {
        const programInfo = this.programs.get(name);
        if (!programInfo) {
            throw new Error(`No program named ${name} in scene.`);
        }
        return programInfo;
    }

    protected addObject(
        name: string,
        programName: string,
        arrays: twgl.Arrays,
        color: Color
    ): Object3DProgram {
        const programInfo = this.getProgram(programName);
        const object = new Object3DProgram(this.gl, programInfo, arrays, color);
        this.objects.set(name, object);
        return object;
    }

    duplicateObject(
        newName: string,
        sourceName: string,
        color?: Color
    ): Object3DProgram {
        const copy = this.getObject(sourceName).clone(color);
        this.objects.set(newName, copy);
        return copy;
    }

    protected getObject(name: string): Object3DProgram {
        const object = this.objects.get(name);
        if (!object) {
            throw new Error(`No object named "${name}" in scene.`);
        }
        return object;
    }

    protected get allObjects(): ReadonlyMap<string, Object3DProgram> {
        return this.objects;
    }

    protected drawObject(name: string, uniforms: Record<string, unknown>): void {
        const object = this.getObject(name);
        this.gl.useProgram(object.programInfo.program);
        twgl.setUniforms(object.programInfo, uniforms);
        this.gl.bindVertexArray(object.vao);
        twgl.drawBufferInfo(this.gl, object.bufferInfo);
    }

    protected addLightWithObject(
        name: string,
        programName: string,
        arrays: twgl.Arrays,
        light: Light3D
    ): void {
        const object = this.addObject(name, programName, arrays, light.specular);
        object.transforms.t = light.position;
        object.transforms.s = {x: 0.1, y: 0.1, z: 0.1};
        this.addLight(name, light);
    }

    protected addLight(
        name: string,
        light: Light3D
    ): void {
        this.lights.set(name, light);
    }

    protected getLight (name: string): Light3D {
        const object = this.lights.get(name);
        if (!object) {
            throw new Error(`No light named "${name}" in scene.`);
        }
        return object;
    }

    protected get allLights(): ReadonlyMap<string, Light3D> {
        return this.lights;
    }



    protected abstract render(deltaTime: number): void;


    abstract setupUI(): void;

    draw = (newTime: number): void => {
        const deltaTime = newTime - this.oldTime;
        this.oldTime = newTime;
        this.render(deltaTime);
        requestAnimationFrame(this.draw);
    }
}
