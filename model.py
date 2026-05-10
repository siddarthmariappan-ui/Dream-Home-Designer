import numpy as np
from sklearn.linear_model import LinearRegression

# Simulated features: sqft, bedroom, kitchen, bathroom, balcony, hall, dining, garden, pool, guest
FEATURES = ['sqft', 'bedroom', 'kitchen', 'bathroom', 'balcony', 'hall', 'dining', 'garden', 'pool', 'guest']

# Base values / coefficients for realistic price generation in INR (~80x the original USD values)
coefs = [16000.0, 1200000.0, 1600000.0, 800000.0, 400000.0, 1200000.0, 960000.0, 2000000.0, 4800000.0, 960000.0]

# Generate synthetic dataset for training
np.random.seed(42)
X_train = np.random.rand(100, len(FEATURES)) * 5 # Random counts between 0-5
# Adjust the sqft column to be between 500 and 5000
X_train[:, 0] = X_train[:, 0] * 900 + 500 
X_train = np.round(X_train)

# Calculate prices with some random noise
y_train = np.dot(X_train, coefs) + (np.random.randn(100) * 5000)

model = LinearRegression()
model.fit(X_train, y_train)

def predict_price(data):
    """
    Given data dictionary with 'sqft', 'price_per_sqft', and 'rooms' dict, returns predicted price.
    """
    # Grab user-specified base price
    try:
        user_base_price = float(data.get('price_per_sqft', 16000.0))
    except (ValueError, TypeError):
        user_base_price = 16000.0
        
    # Dynamically update coefficients and retrain on the fly
    dynamic_coefs = coefs.copy()
    dynamic_coefs[0] = user_base_price
    y_train_dynamic = np.dot(X_train, dynamic_coefs) + (np.random.randn(100) * 5000)
    
    dynamic_model = LinearRegression()
    dynamic_model.fit(X_train, y_train_dynamic)

    try:
        sqft = float(data.get('sqft', 0))
    except (ValueError, TypeError):
        sqft = 0.0

    rooms = data.get('rooms', {})
    
    # Construct input vector matching the training features
    x_input = [
        sqft,
        float(rooms.get('bedroom', 0)),
        float(rooms.get('kitchen', 0)),
        float(rooms.get('bathroom', 0)),
        float(rooms.get('balcony', 0)),
        float(rooms.get('hall', 0)),
        float(rooms.get('dining', 0)),
        float(rooms.get('garden', 0)),
        float(rooms.get('pool', 0)),
        float(rooms.get('guest', 0))
    ]
    
    predicted_val = dynamic_model.predict([x_input])[0]
    return max(0, predicted_val) # Clamp to >= 0
