from flask import Flask, jsonify, Response
from flask_cors import CORS
import cv2

app = Flask(__name__)
CORS(app)

# Initialize OpenCV settings
cv2.setNumThreads(1)
cap = cv2.VideoCapture("video.mp4")  # Change to 0 for webcam later

def generate_frames():
    while True:
        success, frame = cap.read()
        if not success:
            # Reset video to beginning when it ends
            cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
            continue
        
        # Encode frame as JPEG
        ret, buffer = cv2.imencode('.jpg', frame)
        frame = buffer.tobytes()
        yield (b'--frame\r\n'
               b'Content-Type: image/jpeg\r\n\r\n' + frame + b'\r\n')

@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({"status": "healthy"})

@app.route('/video')
def video_feed():
    return Response(
        generate_frames(),
        mimetype='multipart/x-mixed-replace; boundary=frame'
    )

if __name__ == '__main__':
    try:
        app.run(host='0.0.0.0', port=8080, debug=True)
    finally:
        # Ensure we release the video capture when the server stops
        cap.release() 