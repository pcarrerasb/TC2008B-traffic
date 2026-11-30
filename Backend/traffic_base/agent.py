from mesa.discrete_space import CellAgent, FixedAgent

class Car(CellAgent):
    def __init__(self, model, cell, destination):
        super().__init__(model)
        self.cell = cell
        self.destination = destination
        self.direction = None

    def move(self):
        for obj in self.cell.agents:
            if isinstance(obj, Road):
                self.direction = obj.direction

        if self.direction is None:
            return

        x, y = self.cell.coordinate
        moves = {
            "Right": (x + 1, y),
            "Left": (x - 1, y),
            "Up": (x, y + 1),
            "Down": (x, y - 1),
        }

        nextCells = self.cell.neighborhood.select(
            lambda cell: cell.coordinate == moves[self.direction])

        if nextCells.cells and not any(isinstance(obj, Obstacle) for obj in nextCells.cells[0].agents):
            self.cell = nextCells.cells[0]

    def step(self):
        if self.cell == self.destination:
            self.remove()
        else:
            self.move()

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
