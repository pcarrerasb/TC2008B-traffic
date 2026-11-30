from mesa import Model
from mesa.discrete_space import OrthogonalMooreGrid
from .agent import *
import json


class CityModel(Model):
    def __init__(self, N, seed=42):

        super().__init__(seed=seed)

        dataDictionary = json.load(open("city_files/mapDictionary.json"))

        self.num_agents = N
        self.traffic_lights = []
        self.destinations = []

        with open("city_files/2025_base.txt") as baseFile:
            lines = baseFile.readlines()
            self.width = len(lines[0].strip())
            self.height = len(lines)

            self.grid = OrthogonalMooreGrid(
                [self.width, self.height], capacity=100, torus=False
            )

            for r, row in enumerate(lines):
                for c, col in enumerate(row.strip()):

                    cell = self.grid[(c, self.height - r - 1)]

                    if col in ["v", "^", ">", "<"]:
                        agent = Road(self, cell, dataDictionary[col])

                    elif col in ["S", "s"]:
                        agent = Traffic_Light(
                            self,
                            cell,
                            False if col == "S" else True,
                            int(dataDictionary[col]),
                        )
                        self.traffic_lights.append(agent)

                    elif col == "#":
                        agent = Obstacle(self, cell)

                    elif col == "D":
                        agent = Destination(self, cell)
                        self.destinations.append(cell)

        self.startCells = [
            self.grid[(0, 0)],
            self.grid[(self.width - 1, 0)],
            self.grid[(0, self.height - 1)],
            self.grid[(self.width - 1, self.height - 1)],
        ]

        self.running = True

    def step(self):
        if self.steps % 10 == 0:
            for cell in self.startCells:
                if not any(isinstance(obj, Car) for obj in cell.agents):
                    Car(self, cell, self.random.choice(self.destinations))

        self.agents.shuffle_do("step")
