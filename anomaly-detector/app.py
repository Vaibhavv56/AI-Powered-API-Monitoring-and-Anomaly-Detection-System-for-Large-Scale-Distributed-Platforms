# from flask import Flask, Response
# from prometheus_client import Counter, generate_latest, CONTENT_TYPE_LATEST
# from prometheus_api_client import PrometheusConnect
# from sklearn.ensemble import IsolationForest
# import numpy as np
# import time

# app = Flask(__name__)

# # Prometheus client
# prom = PrometheusConnect(url="http://prometheus:9090", disable_ssl=True)

# # Custom anomaly counter
# anomaly_counter = Counter("anomaly_detected_total", "Total anomalies detected by Isolation Forest")

# @app.route("/metrics")
# def metrics():
#     return Response(generate_latest(), mimetype=CONTENT_TYPE_LATEST)

# def detect_anomalies():
#     """Fetch data from Prometheus and detect anomalies."""
#     try:
#         Example get withdrawals in last 5 minutes
#         data = prom.custom_query(query='increase(transactions_total{type="withdraw"}[5m])')

#         values = [float(result['value'][1]) for result in data if result['value'][1] != 'NaN']

#         if len(values) > 5:
#             X = np.array(values).reshape(-1, 1)

#             model = IsolationForest(contamination=0.1, random_state=42)
#             preds = model.fit_predict(X)  # -1 = anomaly, 1 = normal

#             anomalies = sum(1 for p in preds if p == -1)

#             if anomalies > 0:
#                 anomaly_counter.inc(anomalies)
#                 print(f"🚨 Detected {anomalies} anomalies in withdrawals: {values}")
#     except Exception as e:
#         print("Error detecting anomalies:", e)

# # Run anomaly detection periodically
# import threading

# def run_scheduler():
#     while True:
#         detect_anomalies()
#         time.sleep(60)  # every 1 minute

# threading.Thread(target=run_scheduler, daemon=True).start()

# if __name__ == "__main__":
#     app.run(host="0.0.0.0", port=5004)
