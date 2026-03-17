from datetime import datetime, timedelta
import random
from geopy.distance import geodesic
import time

class MockDB:
    def __init__(self):
        self.orders = {}
        self.drivers = {}
        self.users = {}
        self.offers = {}
        self.waste_stats = {}
        self.locations = {}
        self.chat_messages = {}
        self.eco_points = {}
        self.restaurants = {}
        
        self._initialize_data()

    def _initialize_data(self):
        self._initialize_drivers()
        self._initialize_offers()
        self._initialize_users()
        self._initialize_restaurants()

    def _initialize_drivers(self):
        drivers = [
            {"id": "D001", "name": "James Wilson", "photo": "james_wilson.jpg", "rating": 4.92, "phone": "+1-555-123-4567", "vehicle": "Honda Civic", "licensePlate": "ABC123", "status": "active"},
            {"id": "D002", "name": "Sarah Johnson", "photo": "sarah_johnson.jpg", "rating": 4.85, "phone": "+1-555-234-5678", "vehicle": "Toyota Prius", "licensePlate": "XYZ789", "status": "active"},
            {"id": "D003", "name": "Amit Patel", "photo": "amit_patel.jpg", "rating": 4.78, "phone": "+1-555-345-6789", "vehicle": "Tesla Model 3", "licensePlate": "TESLA1", "status": "active"},
            {"id": "D004", "name": "Maria Gomez", "photo": "maria_gomez.jpg", "rating": 4.95, "phone": "+1-555-456-7890", "vehicle": "Ford Mustang", "licensePlate": "MUST22", "status": "active"}
        ]
        for driver in drivers:
            self.drivers[driver["id"]] = driver

    def _initialize_offers(self):
        offers = [
            {"id": "O001", "title": "50% Off First Order", "description": "New users get half off!", "tag": "Limited Time", "image": "offer1.jpg", "expires": (datetime.now() + timedelta(days=3)).isoformat(), "code": "FIRST50", "status": "active"},
            {"id": "O002", "title": "Free Delivery $25+", "description": "Free delivery this weekend!", "tag": "Weekend Special", "image": "offer2.jpg", "expires": (datetime.now() + timedelta(days=7)).isoformat(), "code": "FREEDEL25", "status": "active"},
            {"id": "O003", "title": "20% Off Eco-Packaging", "description": "Choose green packaging!", "tag": "Eco-Friendly", "image": "offer3.jpg", "expires": (datetime.now() + timedelta(days=30)).isoformat(), "code": "ECO20", "status": "active"},
            {"id": "O004", "title": "Buy 1 Get 1 Free", "description": "On select pizzas!", "tag": "Pizza Lovers", "image": "offer4.jpg", "expires": (datetime.now() + timedelta(days=5)).isoformat(), "code": "BOGO", "status": "active"}
        ]
        for offer in offers:
            self.offers[offer["id"]] = offer

    def _initialize_users(self):
        users = [
            {"id": "U001", "name": "John Doe", "email": "john@example.com", "points": 150, "language": "en", "order_history": ["FT-8527"]},
            {"id": "U002", "name": "Priya Sharma", "email": "priya@example.com", "points": 80, "language": "hi", "order_history": []},
            {"id": "U003", "name": "Carlos Rivera", "email": "carlos@example.com", "points": 200, "language": "es", "order_history": []}
        ]
        for user in users:
            self.users[user["id"]] = user

    def _initialize_restaurants(self):
        restaurants = [
            {"id": "R001", "name": "Pizza Palace", "location": {"lat": 40.7128, "lng": -74.0060}, "menu": [{"name": "Margherita Pizza", "price": 12.99}, {"name": "Pepperoni Pizza", "price": 14.99}]},
            {"id": "R002", "name": "Sushi Haven", "location": {"lat": 40.7138, "lng": -74.0070}, "menu": [{"name": "California Roll", "price": 8.99}, {"name": "Spicy Tuna Roll", "price": 10.99}]},
            {"id": "R003", "name": "Burger Bonanza", "location": {"lat": 40.7118, "lng": -74.0050}, "menu": [{"name": "Classic Burger", "price": 9.99}, {"name": "Veggie Burger", "price": 11.99}]}
        ]
        for restaurant in restaurants:
            self.restaurants[restaurant["id"]] = restaurant

    def create_order(self, user_id, restaurant_id, items, address, payment_method, order_id=None):
        if not order_id:
            order_id = f"FT-{random.randint(1000, 9999)}"  # Dynamic order ID
        driver_id = random.choice(list(self.drivers.keys()))
        driver = self.drivers[driver_id]
        
        order_time = datetime.now()
        prep_time = order_time + timedelta(minutes=10)
        pickup_time = prep_time + timedelta(minutes=5)
        delivery_time = pickup_time + timedelta(minutes=15)
        
        start_location = self.restaurants[restaurant_id]["location"].copy()
        destination = {"lat": start_location["lat"] + (random.random() - 0.5) * 0.02, "lng": start_location["lng"] + (random.random() - 0.5) * 0.02}
        current_location = start_location.copy()
        
        order = {
            "id": order_id,
            "user_id": user_id,
            "restaurant_id": restaurant_id,
            "driver_id": driver_id,
            "items": items,
            "address": address,
            "payment_method": payment_method,
            "status": "confirmed",
            "times": {
                "ordered": order_time.isoformat(),
                "preparation": prep_time.isoformat(),
                "pickup": pickup_time.isoformat(),
                "estimated_delivery": delivery_time.isoformat()
            },
            "total_price": round(sum(item.get("price", 0) for item in items), 2),
            "tracking": {
                "start_location": start_location,
                "current_location": current_location,
                "destination": destination,
                "progress": 0
            },
            "steps": [
                {"title": "Order Confirmed", "time": order_time.isoformat(), "status": "completed"},
                {"title": "Food Preparation", "time": prep_time.isoformat(), "status": "pending"},
                {"title": "Out for Delivery", "time": pickup_time.isoformat(), "status": "pending"},
                {"title": "Near Your Location", "time": (delivery_time - timedelta(minutes=5)).isoformat(), "status": "pending"},
                {"title": "Delivered", "time": delivery_time.isoformat(), "status": "pending"}
            ]
        }
        self.orders[order_id] = order
        self.locations[order_id] = {"start": start_location, "current": current_location, "destination": destination, "last_updated": time.time()}
        self.chat_messages[order_id] = [
            {"sender": "bot", "message": f"Hi! Your order #{order_id} from {self.restaurants[restaurant_id]['name']} is confirmed.", "timestamp": order_time.isoformat()}
        ]
        self.waste_stats[order_id] = {
            "packaging_type": "standard",
            "eco_packaging_opted": False,
            "estimated_waste_reduction": 0,
            "carbon_footprint": random.randint(100, 300),
            "tips_followed": [],
            "items_wasted": 0
        }
        self.award_eco_points(user_id, 10, "Order placed")
        if user_id in self.users:
            self.users[user_id]["order_history"].append(order_id)
        return order

    def award_eco_points(self, user_id, points, reason):
        if user_id in self.users:
            self.users[user_id]["points"] = self.users[user_id].get("points", 0) + points
            return True
        return False

    def update_driver_location(self, order_id, lat, lng):
        if order_id in self.orders and order_id in self.locations:
            self.locations[order_id]["current"] = {"lat": lat, "lng": lng}
            self.locations[order_id]["last_updated"] = time.time()
            start = self.locations[order_id]["start"]
            dest = self.locations[order_id]["destination"]
            curr = self.locations[order_id]["current"]
            start_to_dest = geodesic((start["lat"], start["lng"]), (dest["lat"], dest["lng"])).kilometers
            curr_to_dest = geodesic((curr["lat"], curr["lng"]), (dest["lat"], dest["lng"])).kilometers
            if start_to_dest > 0:
                progress = min(100, max(0, ((start_to_dest - curr_to_dest) / start_to_dest) * 100))
                self.orders[order_id]["tracking"]["progress"] = round(progress, 1)
                self.orders[order_id]["tracking"]["current_location"] = curr
                return True
        return False

    def update_order_status(self, order_id, status):
        if order_id in self.orders:
            self.orders[order_id]["status"] = status
            steps_map = {"confirmed": 0, "preparing": 1, "out_for_delivery": 2, "nearby": 3, "delivered": 4}
            if status in steps_map:
                step_index = steps_map[status]
                for i in range(step_index + 1):
                    self.orders[order_id]["steps"][i]["status"] = "completed"
                if step_index < 4:
                    self.orders[order_id]["steps"][step_index + 1]["status"] = "active"
            if status == "delivered":
                self.award_eco_points(self.orders[order_id]["user_id"], 20, "Order delivered")
            return True
        return False

    def get_order(self, order_id):
        return self.orders.get(order_id)

    def get_driver(self, driver_id):
        return self.drivers.get(driver_id)

    def add_chat_message(self, order_id, sender, message):
        if order_id in self.chat_messages:
            msg = {"sender": sender, "message": message, "timestamp": datetime.now().isoformat()}
            self.chat_messages[order_id].append(msg)
            return msg
        return None

    def get_chat_history(self, order_id):
        return self.chat_messages.get(order_id, [])

    def get_active_offers(self):
        now = datetime.now().isoformat()
        return [offer for offer in self.offers.values() if offer["status"] == "active" and offer["expires"] > now]

    def modify_order(self, order_id, modification):
        if order_id in self.orders and self.orders[order_id]["status"] in ["confirmed", "preparing"]:
            if "eco_packaging" in modification and modification["eco_packaging"]:
                self.waste_stats[order_id]["eco_packaging_opted"] = True
                self.waste_stats[order_id]["estimated_waste_reduction"] += 50
                self.award_eco_points(self.orders[order_id]["user_id"], 20, "Chose eco-packaging")
                return True
        return False

    def get_user_waste_stats(self, user_id):
        if user_id not in self.users:
            return None
        user_orders = [order for order in self.orders.values() if order["user_id"] == user_id]
        total_waste_reduction = sum(self.waste_stats[o["id"]]["estimated_waste_reduction"] for o in user_orders if o["id"] in self.waste_stats)
        eco_packaging_count = sum(1 for o in user_orders if self.waste_stats[o["id"]]["eco_packaging_opted"])
        return {
            "total_orders": len(user_orders),
            "eco_packaging_count": eco_packaging_count,
            "total_waste_reduction": total_waste_reduction
        }