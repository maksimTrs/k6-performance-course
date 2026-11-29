# A Locust test for QuickPizza, as a team might have it before moving to k6. Written for the course.
from locust import HttpUser, task, between


class PizzaUser(HttpUser):
    wait_time = between(1, 3)

    def on_start(self):
        r = self.client.post("/api/users/token/login",
                             json={"username": "default", "password": "12345678"})
        self.token = r.json()["token"]

    @task(5)
    def quotes(self):
        self.client.get("/api/quotes")

    @task(2)
    def order(self):
        r = self.client.post("/api/pizza", json={"maxNumberOfToppings": 5},
                             headers={"Authorization": f"Token {self.token}"})
        pizza_id = r.json()["pizza"]["id"]
        self.client.post("/api/ratings", json={"pizza_id": pizza_id, "stars": 5},
                         headers={"Authorization": f"Token {self.token}"}, name="/api/ratings")

# Started in the old CI with: locust -f locustfile.py --headless -u 50 -r 5 -t 10m --host http://localhost:3333
