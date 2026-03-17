document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM fully loaded, initializing scripts...');

    // Check if required libraries are loaded
    if (typeof L === 'undefined') {
        console.error('Leaflet is not loaded!');
        alert('Leaflet library failed to load. Check your internet connection.');
        return;
    }
    if (typeof Chart === 'undefined') {
        console.error('Chart.js is not loaded!');
        alert('Chart.js library failed to load. Check your internet connection.');
        return;
    }

    const socket = io.connect('http://localhost:5000');
    console.log('Socket.IO connection attempted...');

    // Initialize Map for FT-8527
    const mapFT8527 = L.map('map-FT-8527').setView([40.7128, -74.0060], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(mapFT8527);
    let driverMarkerFT8527 = null;

    // Mock order data for FT-8527 (fallback)
    const mockOrderFT8527 = {
        id: 'FT-8527',
        user_id: 'U001',
        restaurant_id: 'R001',
        driver_id: 'D001',
        items: [{ name: 'Margherita Pizza', price: 12.99 }],
        address: '123 Main St, NY',
        payment_method: 'credit',
        status: 'confirmed',
        times: {
            ordered: new Date().toISOString(),
            preparation: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
            pickup: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
            estimated_delivery: new Date(Date.now() + 30 * 60 * 1000).toISOString()
        },
        total_price: 12.99,
        tracking: {
            start_location: { lat: 40.7128, lng: -74.0060 },
            current_location: { lat: 40.7128, lng: -74.0060 },
            destination: { lat: 40.7138, lng: -74.0070 },
            progress: 0
        },
        steps: [
            { title: 'Order Confirmed', time: new Date().toISOString(), status: 'completed' },
            { title: 'Food Preparation', time: new Date(Date.now() + 10 * 60 * 1000).toISOString(), status: 'pending' },
            { title: 'Out for Delivery', time: new Date(Date.now() + 15 * 60 * 1000).toISOString(), status: 'pending' },
            { title: 'Near Your Location', time: new Date(Date.now() + 25 * 60 * 1000).toISOString(), status: 'pending' },
            { title: 'Delivered', time: new Date(Date.now() + 30 * 60 * 1000).toISOString(), status: 'pending' }
        ]
    };

    // Update Order Status
    function updateOrderStatus(orderId, map, markerElement, statusElement, detailsElement, driverElement) {
        console.log(`Fetching order status for ${orderId}...`);
        fetch(`/api/orders/${orderId}`)
            .then(response => {
                if (!response.ok) {
                    console.warn(`HTTP error! status: ${response.status}, using mock data`);
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                return response.json();
            })
            .then(data => {
                if (data.success) {
                    const order = data.order;
                    statusElement.innerHTML = order.steps.map(step => `
                        <li class="step ${step.status}">
                            <div class="step-marker">${step.status === 'completed' ? '✓' : '🚚'}</div>
                            <div class="step-content">
                                <div class="step-title">${step.title}</div>
                                <div class="step-time">${new Date(step.time).toLocaleTimeString()}</div>
                            </div>
                        </li>
                    `).join('');

                    detailsElement.innerHTML = `
                        <h4>📦 Order #${order.id} - On the Move!</h4>
                        <p>ETA: <strong>${new Date(order.times.estimated_delivery).toLocaleTimeString()}</strong></p>
                        <p>Progress: <strong>${order.tracking.progress}%</strong></p>
                    `;

                    fetch('/api/drivers')
                        .then(res => res.json())
                        .then(driversData => {
                            const driver = driversData.drivers.find(d => d.id === order.driver_id) || { name: "Speedy Sam", vehicle: "Eco Van" };
                            driverElement.innerHTML = `
                                <p>🚗 Driver: <strong>${driver.name}</strong></p>
                                <p>Vehicle: <strong>${driver.vehicle}</strong></p>
                            `;
                        })
                        .catch(error => {
                            console.error('Driver fetch error:', error);
                            driverElement.innerHTML = `
                                <p>🚗 Driver: <strong>Speedy Sam</strong></p>
                                <p>Vehicle: <strong>Eco Van</strong></p>
                            `;
                        });

                    const { lat, lng } = order.tracking.current_location;
                    if (markerElement) {
                        markerElement.setLatLng([lat, lng]);
                    } else {
                        markerElement = L.marker([lat, lng], {
                            icon: L.divIcon({
                                html: '🚚',
                                className: 'driver-icon',
                                iconSize: [30, 30]
                            })
                        }).addTo(map);
                        driverMarkerFT8527 = markerElement;
                    }
                    map.setView([lat, lng], 13);
                } else {
                    console.warn('API returned no success, using mock data');
                    useMockData(orderId, map, markerElement, statusElement, detailsElement, driverElement);
                }
            })
            .catch(error => {
                console.error(`Order fetch error for ${orderId}:`, error);
                useMockData(orderId, map, markerElement, statusElement, detailsElement, driverElement);
                alert(`Failed to load order status: ${error.message}. Using mock data.`);
            });
    }

    // Use mock data as fallback
    function useMockData(orderId, map, markerElement, statusElement, detailsElement, driverElement) {
        const order = mockOrderFT8527;
        statusElement.innerHTML = order.steps.map(step => `
            <li class="step ${step.status}">
                <div class="step-marker">${step.status === 'completed' ? '✓' : '🚚'}</div>
                <div class="step-content">
                    <div class="step-title">${step.title}</div>
                    <div class="step-time">${new Date(step.time).toLocaleTimeString()}</div>
                </div>
            </li>
        `).join('');

        detailsElement.innerHTML = `
            <h4>📦 Order #${order.id} - On the Move!</h4>
            <p>ETA: <strong>${new Date(order.times.estimated_delivery).toLocaleTimeString()}</strong></p>
            <p>Progress: <strong>${order.tracking.progress}%</strong></p>
        `;

        driverElement.innerHTML = `
            <p>🚗 Driver: <strong>Speedy Sam</strong></p>
            <p>Vehicle: <strong>Eco Van</strong></p>
        `;

        const { lat, lng } = order.tracking.current_location;
        if (markerElement) {
            markerElement.setLatLng([lat, lng]);
        } else {
            markerElement = L.marker([lat, lng], {
                icon: L.divIcon({
                    html: '🚚',
                    className: 'driver-icon',
                    iconSize: [30, 30]
                })
            }).addTo(map);
            driverMarkerFT8527 = markerElement;
        }
        map.setView([lat, lng], 13);
    }

    // Simulate movement for FT-8527
    function simulateMovementFT8527() {
        let progress = 0;
        setInterval(() => {
            progress = Math.min(95, progress + 1);
            const lat = 40.7128 + (progress / 100) * 0.001;
            const lng = -74.0060 + (progress / 100) * 0.001;
            if (driverMarkerFT8527) {
                driverMarkerFT8527.setLatLng([lat, lng]);
                mapFT8527.setView([lat, lng], 13);
            }
            document.getElementById('details-FT-8527').innerHTML = `
                <h4>📦 Order #FT-8527 - On the Move!</h4>
                <p>ETA: <strong>${new Date(Date.now() + (100 - progress) * 60 * 1000).toLocaleTimeString()}</strong></p>
                <p>Progress: <strong>${progress}%</strong></p>
            `;
        }, 2000);
    }

    // Populate offers
    const mockOffers = [
        { id: 'O001', title: '50% Off First Order', description: 'New users get half off!', tag: 'Limited Time', image: 'https://images.unsplash.com/photo-1513106580091-1d82408b8cd6?q=80&w=300', expires: (new Date(Date.now() + 3 * 24 * 60 * 60 * 1000)).toISOString(), code: 'FIRST50', status: 'active' },
        { id: 'O002', title: 'Free Delivery $25+', description: 'Free delivery this weekend!', tag: 'Weekend Special', image: 'https://media.gettyimages.com/id/1306294253/video/free-shipping-or-delivery-and-exspress-shipping-truck-lorry-vector-animation-side-profile.jpg?s=640x640&k=20&c=FQ66POvhnsCajW9NX-Bu8ybYMMzKykBqRxiCOhETktQ=', expires: (new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)).toISOString(), code: 'FREEDEL25', status: 'active' },
        { id: 'O003', title: '20% Off Eco-Packaging', description: 'Choose green packaging!', tag: 'Eco-Friendly', image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=300', expires: (new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)).toISOString(), code: 'ECO20', status: 'active' },
        { id: 'O004', title: 'Buy 1 Get 1 Free', description: 'On select pizzas!', tag: 'Pizza Lovers', image: 'https://images.unsplash.com/photo-1565299507177-b0ac66763828?q=80&w=300', expires: (new Date(Date.now() + 5 * 24 * 60 * 60 * 1000)).toISOString(), code: 'BOGO', status: 'active' }
    ];

    document.getElementById('offers-container').innerHTML = mockOffers.map(offer => `
        <div class="offer-card">
            <div class="offer-image"><img src="${offer.image}" alt="${offer.title}"></div>
            <div class="offer-content">
                <span class="offer-tag">${offer.tag}</span>
                <h3 class="offer-title">${offer.title}</h3>
                <p class="offer-desc">${offer.description}</p>
                <div class="offer-meta">
                    <span class="offer-expiry">Expires: ${new Date(offer.expires).toLocaleDateString()}</span>
                    <button class="offer-btn">Snag It!</button>
                </div>
            </div>
        </div>
    `).join('');

    // Charts with fixed sizes
    const wasteChart = new Chart(document.getElementById('wasteChart'), {
        type: 'doughnut',
        data: {
            labels: ['Food Saved', 'Wasted'],
            datasets: [{
                data: [75, 10],
                backgroundColor: ['#2ecc71', '#ddd'],
                borderWidth: 2,
                borderColor: '#fff'
            }]
        },
        options: {
            responsive: false,
            maintainAspectRatio: false,
            aspectRatio: 1,
            cutout: '70%',
            plugins: {
                legend: { position: 'bottom', labels: { font: { size: 10 } } },
                title: { display: false }
            },
            layout: {
                padding: 10
            }
        }
    });

    const communityChart = new Chart(document.getElementById('communityChart'), {
        type: 'bar',
        data: {
            labels: ['Jan', 'Feb', 'Mar'],
            datasets: [{
                label: 'Food Saved (kg)',
                data: [150, 200, 250],
                backgroundColor: ['#2ecc71', '#3498db', '#f1c40f'],
                borderColor: '#fff',
                borderWidth: 1
            }]
        },
        options: {
            responsive: false,
            maintainAspectRatio: false,
            aspectRatio: 1,
            indexAxis: 'x',
            scales: {
                y: { beginAtZero: true, ticks: { font: { size: 10 }, stepSize: 50 }, grace: 10 },
                x: { ticks: { font: { size: 10 } } }
            },
            plugins: {
                legend: { position: 'top', labels: { font: { size: 10 } } },
                title: { display: false }
            },
            layout: {
                padding: 10
            },
            barPercentage: 0.8,
            categoryPercentage: 0.6
        }
    });

    // Food Saved Pie Chart
    const foodSavedChart = new Chart(document.getElementById('foodSavedChart'), {
        type: 'pie',
        data: {
            labels: ['Saved', 'Wasted'],
            datasets: [{
                data: [30, 5],
                backgroundColor: ['#2ecc71', '#e74c3c'],
                borderWidth: 1,
                borderColor: '#fff'
            }]
        },
        options: {
            responsive: false,
            maintainAspectRatio: false,
            aspectRatio: 1,
            plugins: {
                legend: { position: 'bottom', labels: { font: { size: 10 } } },
                title: { display: false }
            },
            layout: {
                padding: 5
            }
        }
    });

    // Set explicit canvas dimensions to match CSS
    const foodSavedCanvas = document.getElementById('foodSavedChart');
    foodSavedCanvas.height = 160;
    foodSavedCanvas.width = 180;

    const wasteCanvas = document.getElementById('wasteChart');
    wasteCanvas.height = 250;
    wasteCanvas.width = 300;

    const communityCanvas = document.getElementById('communityChart');
    communityCanvas.height = 250;
    communityCanvas.width = 300;

    // Update food saved stats
    function updateFoodSavedStats() {
        document.getElementById('food-saved-you').textContent = `${wasteChart.data.datasets[0].data[0]} kg`;
        document.getElementById('food-saved-community').textContent = `${communityChart.data.datasets[0].data.reduce((a, b) => a + b, 0)} kg`;
    }

    // Socket.IO events
    socket.on('connect', () => {
        console.log('Connected to Socket.IO');
        socket.emit('join_order_room', { order_id: 'FT-8527' });
    });

    socket.on('connect_error', (error) => {
        console.error('Socket.IO connection error:', error);
        alert('Socket.IO connection failed. Check server status.');
    });

    socket.on('location_update_FT-8527', data => {
        console.log('Received location update:', data);
        if (driverMarkerFT8527) {
            driverMarkerFT8527.setLatLng([data.location.lat, data.location.lng]);
            mapFT8527.setView([data.location.lat, data.location.lng], 13);
        }
        updateOrderStatus('FT-8527', mapFT8527, driverMarkerFT8527, document.getElementById('status-FT-8527'), document.getElementById('details-FT-8527'), document.getElementById('driver-info-FT-8527'));
    });

    // Initialize
    console.log('Initializing order status and movement...');
    updateOrderStatus('FT-8527', mapFT8527, driverMarkerFT8527, document.getElementById('status-FT-8527'), document.getElementById('details-FT-8527'), document.getElementById('driver-info-FT-8527'));
    simulateMovementFT8527();
    updateFoodSavedStats();
});