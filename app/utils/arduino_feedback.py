import serial
import threading

PORT = "COM3"
BAUD = 115200

# Persistent serial connection to avoid Arduino resets
_ser_connection = None
_ser_lock = threading.Lock()


def _get_serial():
    """Get or create persistent serial connection with DTR disabled"""
    global _ser_connection
    with _ser_lock:
        if _ser_connection is None or not _ser_connection.is_open:
            try:
                _ser_connection = serial.Serial(
                    PORT,
                    BAUD,
                    timeout=1,
                    write_timeout=1,
                    dsrdtr=False  # Disable DTR to prevent Arduino auto-reset
                )
                _ser_connection.dtr = False
                _ser_connection.rts = False
                print(f"[arduino] Serial port opened on {PORT} (DTR disabled)")
            except Exception as e:
                print(f"[arduino] Failed to open serial: {e}")
                _ser_connection = None
        return _ser_connection


def send_feedback(cmd: str):
    """Send feedback command to Arduino using persistent connection"""
    print(f"[arduino] send -> {cmd}")
    ser = _get_serial()
    if ser is None:
        print(f"[arduino] Cannot send {cmd} - serial port not available")
        return
    
    try:
        with _ser_lock:
            ser.write((cmd.strip() + "\n").encode("utf-8"))
            ser.flush()
    except Exception as exc:
        print(f"[arduino] send error ({cmd}): {exc}")
        # Try to reconnect on next call
        global _ser_connection
        try:
            if _ser_connection:
                _ser_connection.close()
        except:
            pass
        _ser_connection = None


def test_feedback():
    """Send a quick test to verify connectivity."""
    send_feedback("SCAN_OK")


