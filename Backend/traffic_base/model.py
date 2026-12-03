from mesa import Model
from mesa.discrete_space import OrthogonalMooreGrid
from .agent import *
import json
import networkx as nx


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

        moves = {"Right": (1, 0), "Left": (-1, 0), "Up": (0, 1), "Down": (0, -1)}
        directions = {}

        for cell in self.grid.all_cells:
            for obj in cell.agents:
                if isinstance(obj, Road):
                    directions[cell.coordinate] = moves[obj.direction]

        for light in self.traffic_lights:
            x, y = light.cell.coordinate
            for dx, dy in moves.values():
                if directions.get((x - dx, y - dy)) == (dx, dy):
                    directions[(x, y)] = (dx, dy)

        self.graph = nx.DiGraph()
        self.graph.add_nodes_from(cell.coordinate for cell in self.grid.all_cells)

        for (x, y), (dx, dy) in directions.items():
            front = (x + dx, y + dy)
            if front in self.graph and not any(isinstance(obj, Obstacle) for obj in self.grid[front].agents):
                self.graph.add_edge((x, y), front)

            for side in [1, -1]:
                diagonal = (x + dx + dy * side, y + dy + dx * side)
                if diagonal in directions and directions[diagonal] not in [(-dx, -dy), (-dy * side, -dx * side)]:
                    self.graph.add_edge((x, y), diagonal)

        for cell in self.destinations:
            x, y = cell.coordinate
            for dx, dy in moves.values():
                neighbor = (x + dx, y + dy)
                if neighbor in self.graph and any(isinstance(obj, Road) for obj in self.grid[neighbor].agents):
                    self.graph.add_edge(neighbor, (x, y))

        for light in self.traffic_lights:
            for direction, move in moves.items():
                if directions[light.cell.coordinate] == move:
                    Road(self, light.cell, direction)

        self.startCells = [
            self.grid[(0, 0)],
            self.grid[(self.width - 1, 0)],
            self.grid[(0, self.height - 1)],
            self.grid[(self.width - 1, self.height - 1)],
        ]

        self.running = True

    def step(self):
        if self.steps % 10 == 0:
            if all(any(isinstance(obj, Car) for obj in cell.agents) for cell in self.startCells):
                self.running = False

            for cell in self.startCells:
                if not any(isinstance(obj, Car) for obj in cell.agents):
                    Car(self, cell, self.random.choice(self.destinations))

        self.agents.shuffle_do("step")
