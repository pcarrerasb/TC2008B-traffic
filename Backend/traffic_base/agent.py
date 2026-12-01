from mesa.discrete_space import CellAgent, FixedAgent
import networkx as nx

class Car(CellAgent):
    def __init__(self, model, cell, destination):
        super().__init__(model)
        self.cell = cell
        self.destination = destination
        self.path = nx.shortest_path(self.model.graph, self.cell.coordinate, self.destination.coordinate)[1:]

    def step(self):
        if self.cell == self.destination:
            self.remove()
        else:
            nextCell = self.model.grid[self.path[0]]
            if not any(isinstance(obj, Car) or (isinstance(obj, Traffic_Light) and not obj.state) for obj in nextCell.agents):
                self.cell = nextCell
                self.path.pop(0)

class Traffic_Light(FixedAgent):
    def __init__(self, model, cell, state = False, timeToChange = 10):
        super().__init__(model)
        self.cell = cell
        self.state = state
        self.timeToChange = timeToChange

    def step(self):
        if self.model.steps % self.timeToChange == 0:
            self.state = not self.state

class Destination(FixedAgent):
    def __init__(self, model, cell):
        super().__init__(model)
        self.cell = cell

class Obstacle(FixedAgent):
    def __init__(self, model, cell):
        super().__init__(model)
        self.cell = cell

class Road(FixedAgent):
    def __init__(self, model, cell, direction= "Left"):
        super().__init__(model)
        self.cell = cell
        self.direction = direction
