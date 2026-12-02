'use strict';

import { randomColor } from '../libs/color.ts';
import { Object3DProgram } from './object3d_multi_shader';
import { Scene } from '../libs/scene_multi_shader.js';

const agent_server_uri = "http://localhost:8585/";

export const agents: Object3DProgram[] = [];
export const obstacles: Object3DProgram[] = [];
export const roads: Object3DProgram[] = [];
export const destinations: Object3DProgram[] = [];
export const trafficLights: Object3DProgram[] = [];

const initData = {
    NAgents: 20,
    width: 36,
    height: 35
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


            for (const agent of result.positions) {
                const current_agent = agents.find((object3d) => object3d.id == agent.id);

                if(current_agent != undefined){
                    current_agent.oldPosArray = current_agent.posArray;
                    current_agent.setPosition(agent.x, agent.y, -agent.z);
                } else {
                    const newAgent = scene.duplicateObject(name + agent.id, name, randomColor());
                    newAgent.id = agent.id;
                    newAgent.setPosition(agent.x, agent.y, -agent.z);
                    newAgent['oldPosArray'] = newAgent.posArray;
                    agents.push(newAgent);
                }
            }

            for (let i = agents.length - 1; i >= 0; i--) {
                if (!result.positions.some((agent: any) => agent.id == agents[i].id)) {
                    agents.splice(i, 1);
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
                const newObstacle = scene.duplicateObject(name + obstacle.id, name, [0.75, 0.75, 0.75, 1]);
                newObstacle.id = obstacle.id;
                newObstacle.setPosition(obstacle.x, obstacle.y, -obstacle.z);
                newObstacle.transforms.s = {x: 1, y: 2, z: 1};
                obstacles.push(newObstacle);
            }
        }

    } catch (error) {
        console.log(error);
    }
}

export async function getRoads(
    scene: Scene,
    name: string,
) {
    try {
        let response = await fetch(agent_server_uri + "getRoads");

        if (response.ok) {
            let result = await response.json();

            for (const road of result.positions) {
                const newRoad = scene.duplicateObject(name + road.id, name, [0.3, 0.3, 0.3, 1]);
                newRoad.id = road.id;
                newRoad.setPosition(road.x, road.y, -road.z);
                newRoad.transforms.s = {x: 1, y: 0.1, z: 1};
                roads.push(newRoad);
            }
        }

    } catch (error) {
        console.log(error);
    }
}

export async function getDestinations(
    scene: Scene,
    name: string,
) {
    try {
        let response = await fetch(agent_server_uri + "getDestinations");

        if (response.ok) {
            let result = await response.json();

            for (const destination of result.positions) {
                const newDestination = scene.duplicateObject(name + destination.id, name, [0.1, 0.3, 0.9, 1]);
                newDestination.id = destination.id;
                newDestination.setPosition(destination.x, destination.y, -destination.z);
                newDestination.transforms.s = {x: 1, y: 0.1, z: 1};
                destinations.push(newDestination);
            }
        }

    } catch (error) {
        console.log(error);
    }
}

export async function getTrafficLights(
    scene: Scene,
    name: string,
) {
    try {
        let response = await fetch(agent_server_uri + "getTrafficLights");

        if (response.ok) {
            let result = await response.json();

            for (const trafficLight of result.positions) {
                const newTrafficLight = scene.duplicateObject(name + trafficLight.id, name, trafficLight.state ? [0, 1, 0, 1] : [1, 0, 0, 1]);
                newTrafficLight.id = trafficLight.id;
                newTrafficLight.setPosition(trafficLight.x, trafficLight.y, -trafficLight.z);
                newTrafficLight.transforms.s = {x: 0.5, y: 0.5, z: 0.5};
                trafficLights.push(newTrafficLight);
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
