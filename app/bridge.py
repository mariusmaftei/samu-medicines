import serial
from flask import Flask, request, jsonify
import threading
import time

PORT = "COM3"
BAUD = 115200

app = Flask(__name__)

# Keep serial port open to avoid Arduino resets
ser_connection = None
ser_lock = threading.Lock()

def init_serial():
    """Initialize serial connection at startup - disable DTR to prevent auto-reset"""
    global ser_connection
    with ser_lock:
        if ser_connection is None or not ser_connection.is_open:
            try:
                # Disable DTR to prevent Arduino auto-reset
                ser_connection = serial.Serial(
                    PORT, 
                    BAUD, 
                    timeout=1, 
                    write_timeout=1,
                    dsrdtr=False  # Disable DSR/DTR to prevent reset
                )
                # Explicitly set DTR to False
                ser_connection.dtr = False
                ser_connection.rts = False
                time.sleep(0.5)  # Small delay for port to stabilize
                print(f"[arduino] Serial port opened on {PORT} (DTR disabled)")
            except Exception as e:
                print(f"[arduino] Failed to open serial: {e}")
                ser_connection = None
        return ser_connection

def get_serial():
    """Get serial connection, initialize if needed"""
    global ser_connection
    if ser_connection is None or not ser_connection.is_open:
        return init_serial()
    return ser_connection


def send_to_arduino(cmd):
    """Send command to Arduino using persistent serial connection"""
    ser = get_serial()
    if ser is None:
        raise Exception("Serial port not available")
    
    with ser_lock:
        try:
            ser.write((cmd + "\n").encode("utf-8"))
            ser.flush()
            print(f"[arduino] send -> {cmd}")
            return True
        except Exception as e:
            print(f"[arduino] send error ({cmd}): {e}")
            # Try to reconnect
            global ser_connection
            try:
                if ser_connection:
                    ser_connection.close()
            except:
                pass
            ser_connection = None
            raise


@app.route("/arduino/send", methods=["POST"])
def arduino_send():
    data = request.get_json(silent=True) or {}
    cmd = data.get("cmd", "").strip()
    if not cmd:
        return jsonify({"error": "cmd required"}), 400

    try:
        send_to_arduino(cmd)
        return jsonify({"status": "ok", "cmd": cmd})
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500


@app.route("/arduino/test", methods=["GET"])
def arduino_test():
    """Test endpoint - flashes all LEDs"""
    try:
        send_to_arduino("TEST")
        return jsonify({"status": "ok", "message": "Test command sent - check LEDs and buzzer"})
    except Exception as exc:
        return jsonify({"error": str(exc)}), 500


if __name__ == "__main__":
    # Initialize serial before starting server
    print("[arduino] Initializing serial connection...")
    init_serial()
    if ser_connection:
        print("[arduino] Serial connection ready!")
    else:
        print("[arduino] WARNING: Serial connection failed - hardware feedback disabled")
    app.run(port=9000, debug=True)

