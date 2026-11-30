'use strict';

import { randomColor } from '../libs/color.ts';
import { Object3DProgram } from './object3d_multi_shader';
import { Scene } from '../libs/scene_multi_shader.js';

const agent_server_uri = "http://localhost:8585/";

export const agents: Object3DProgram[] = [];
export const obstacles: Object3DProgram[] = [];

const initData = {
    NAgents: 20,
    width: 28,
    height: 28
};



export async function initAgentsModel() {
    try {
        let response = await fetch(agent_server_uri + "init", {
            method: 'POST',
            headers: { 'Content-Type':'application/json' },
            body: JSON.stringify(initData)
        });

        if (response.ok) {
            let result = await response.json();
            console.log(result.message);
        }

    } catch (error) {
        console.log(error);
    }
}

export async function getAgents(
    scene: Scene,
    name: string,
) {
    try {
        let response = await fetch(agent_server_uri + "getAgents");

        if (response.ok) {
            let result = await response.json();


            if (agents.length == 0) {
                for (const agent of result.positions) {
                    const newAgent = scene.duplicateObject(name + agent.id, name, randomColor());
                    newAgent.id = agent.id;
                    newAgent.setPosition(agent.x, agent.y, agent.z);
                    newAgent['oldPosArray'] = newAgent.posArray;
                    agents.push(newAgent);
                }

            } else {
                for (const agent of result.positions) {
                    const current_agent = agents.find((object3d) => object3d.id == agent.id);

                    if(current_agent != undefined){
                        current_agent.oldPosArray = current_agent.posArray;
                        current_agent.setPosition(agent.x, agent.y, agent.z);
                    }

                }
            }
        }

    } catch (error) {
        console.log(error);
    }
}

export async function getObstacles(
    scene: Scene,
    name: string,
) {
    try {
        let response = await fetch(agent_server_uri + "getObstacles");

        if (response.ok) {
            let result = await response.json();

            for (const obstacle of result.positions) {
                const newObstacle = scene.duplicateObject(name + obstacle.id, name, randomColor());
                newObstacle.id = obstacle.id;
                newObstacle.setPosition(obstacle.x, obstacle.y, obstacle.z);
                obstacles.push(newObstacle);
            }
        }

    } catch (error) {
        console.log(error);
    }
}

export async function update(
    scene: Scene,
    name: string,
) {
    try {
        let response = await fetch(agent_server_uri + "update");

        if (response.ok) {
            await getAgents(scene, name);
        }

    } catch (error) {
        console.log(error);
    }
}
