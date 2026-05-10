import os
from flask import Flask, request, jsonify
from flask_cors import CORS
from model import predict_price

# Serve static files from the 'static' directory
app = Flask(__name__, static_folder='static', static_url_path='')
CORS(app)

@app.route('/')
def index():
    return app.send_static_file('index.html')

@app.route('/api/predict', methods=['POST'])
def predict():
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No input data provided'}), 400
        
        price = predict_price(data)
        
        return jsonify({
            'success': True,
            'predicted_price': round(price, 2)
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    # Ensure static directory exists
    if not os.path.exists('static'):
        os.makedirs('static')
    app.run(debug=True, port=5000)
