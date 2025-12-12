import os
import sys
from pathlib import Path

# Add parent directory to path to allow imports
parent_dir = Path(__file__).parent.parent
sys.path.insert(0, str(parent_dir))

from flask import Flask
from flask_cors import CORS
from app.config.database import db, get_database_uri
from app.routes.medicine_routes import medicine_bp
from app.routes.scan_routes import scan_bp
from app.routes.auth_routes import auth_bp
import os

def create_app():
    app = Flask(__name__)
    
    CORS(app, resources={r"/api/*": {"origins": "http://localhost:3000"}}, supports_credentials=True)
    
    app.config['SQLALCHEMY_DATABASE_URI'] = get_database_uri()
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', 'dev-secret-key-change-in-production')
    app.config['SESSION_COOKIE_HTTPONLY'] = True
    app.config['SESSION_COOKIE_SAMESITE'] = 'Lax'
    
    db.init_app(app)
    
    app.register_blueprint(medicine_bp)
    app.register_blueprint(scan_bp)
    app.register_blueprint(auth_bp)
    
    @app.route('/', methods=['GET'])
    def root():
        from flask import jsonify
        return jsonify({
            'message': 'SAMU Medicines API',
            'version': '1.0.0',
            'endpoints': {
                'health': '/api/health',
                'medicines': '/api/medicines'
            }
        }), 200
    
    @app.route('/api/health', methods=['GET'])
    def health_check():
        from flask import jsonify
        from sqlalchemy import text
        try:
            # Test database connection
            db.session.execute(text('SELECT 1'))
            db_status = 'connected'
        except Exception as e:
            db_status = f'error: {str(e)}'
        
        return jsonify({
            'status': 'healthy',
            'message': 'SAMU Medicines API is running',
            'database': db_status,
            'version': '1.0.0'
        }), 200
    
    with app.app_context():
        try:
            db.create_all()
        except Exception as e:
            error_msg = str(e)
            if "does not exist" in error_msg or "database" in error_msg.lower():
                print("\n" + "="*50)
                print("ERROR: Database does not exist!")
                print("="*50)
                print("Please run: python app/utils/create_database.py")
                print("Or create the database manually:")
                print(f"  CREATE DATABASE {get_database_uri().split('/')[-1]};")
                print("="*50 + "\n")
            raise
    
    return app

if __name__ == '__main__':
    from app.config.database import print_db_config
    print_db_config()
    print("\n" + "="*50 + "\n")
    
    app = create_app()
    port = int(os.getenv('PORT', 8080))
    app.run(debug=True, host='0.0.0.0', port=port)

