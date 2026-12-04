'use strict';

import { randomColor, type Color } from '../libs/color.ts';
import { Object3DProgram } from './object3d_multi_shader';
import { Scene } from '../libs/scene_multi_shader.js';

const agent_server_uri = "http://localhost:8585/";

export const agents: Object3DProgram[] = [];
export const obstacles: Object3DProgram[] = [];
export const roads: Object3DProgram[] = [];
export const destinations: Object3DProgram[] = [];
export const trafficLights: Object3DProgram[] = [];

const buildingColors: Color[] = [
    [0.75, 0.75, 0.75, 1],
    [0.55, 0.56, 0.58, 1],
    [0.85, 0.78, 0.62, 1],
    [0.66, 0.34, 0.26, 1],
    [0.46, 0.53, 0.62, 1]
];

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
                    current_agent.stopped = agent.stopped;
                } else {
                    const newAgent = scene.duplicateObject(name + agent.id, name, randomColor());
                    newAgent.id = agent.id;
                    newAgent.setPosition(agent.x, agent.y, -agent.z);
                    newAgent['oldPosArray'] = newAgent.posArray;
                    newAgent.stopped = agent.stopped;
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
                const newGround = scene.duplicateObject(name + obstacle.id + 'ground', name, [0.42, 0.42, 0.42, 1]);
                newGround.id = obstacle.id;
                newGround.setPosition(obstacle.x, obstacle.y, -obstacle.z);
                newGround.transforms.s = {x: 1, y: 0.1, z: 1};
                obstacles.push(newGround);

                const height = 1 + Math.random() * 3;
                const width = 0.6 + Math.random() * 0.4;
                const depth = 0.6 + Math.random() * 0.4;

                const newObstacle = scene.duplicateObject(name + obstacle.id, name, buildingColors[Math.floor(Math.random() * buildingColors.length)]);
                newObstacle.id = obstacle.id;
                newObstacle.setPosition(obstacle.x, obstacle.y + 0.05 + height / 2, -obstacle.z);
                newObstacle.transforms.s = {x: width, y: height, z: depth};
                obstacles.push(newObstacle);

                if (Math.random() < 0.25) {
                    const topHeight = 0.5 + Math.random();

                    const newTop = scene.duplicateObject(name + obstacle.id + 'top', name, buildingColors[Math.floor(Math.random() * buildingColors.length)]);
                    newTop.id = obstacle.id;
                    newTop.setPosition(obstacle.x, obstacle.y + 0.05 + height + topHeight / 2, -obstacle.z);
                    newTop.transforms.s = {x: width * 0.6, y: topHeight, z: depth * 0.6};
                    obstacles.push(newTop);
                }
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
            let result = await response.json();

            await getAgents(scene, name);

            let lightsResponse = await fetch(agent_server_uri + "getTrafficLights");

            if (lightsResponse.ok) {
                let lightsResult = await lightsResponse.json();

                for (const trafficLight of lightsResult.positions) {
                    const current_light = trafficLights.find((object3d) => object3d.id == trafficLight.id);

                    if (current_light != undefined) {
                        current_light.color = trafficLight.state ? [0, 1, 0, 1] : [1, 0, 0, 1];
                    }
                }
            }

            if (!result.running) {
                console.log("La simulación terminó");
                return false;
            }
        }

    } catch (error) {
        console.log(error);
    }

    return true;
}
