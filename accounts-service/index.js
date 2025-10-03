const express = require("express");
const client = require("prom-client");
const app = express();
app.use(express.json());

// Prometheus setup
const register = new client.Registry();
client.collectDefaultMetrics({ register });

// Custom metrics
const accountCreatedCounter = new client.Counter({
  name: "accounts_created_total",
  help: "Total number of accounts created"
});

const accountsGauge = new client.Gauge({
  name: "accounts_count",
  help: "Current number of accounts"
});

const httpRequestDuration = new client.Histogram({
  name: "http_request_duration_seconds",
  help: "Duration of HTTP requests in seconds",
  labelNames: ["method", "route", "status_code"],
  buckets: [0.1, 0.3, 0.5, 1, 2, 5]
});

register.registerMetric(accountCreatedCounter);
register.registerMetric(accountsGauge);
register.registerMetric(httpRequestDuration);

// In-memory DB
let accounts = [{ id: 1, name: "Alice", balance: 1000 }];
accountsGauge.set(accounts.length);

// Middleware to track request duration
app.use((req, res, next) => {
  const end = httpRequestDuration.startTimer();
  res.on("finish", () => {
    end({ method: req.method, route: req.route?.path || req.path, status_code: res.statusCode });
  });
  next();
});

// Routes
app.get("/accounts", (req, res) => res.json(accounts));

app.post("/accounts", (req, res) => {
  const { name, balance } = req.body;
  const newAcc = { id: accounts.length + 1, name, balance };
  accounts.push(newAcc);

  accountCreatedCounter.inc();
  accountsGauge.set(accounts.length);

  res.status(201).json(newAcc);
});

// Metrics endpoint
app.get("/metrics", async (req, res) => {
  res.set("Content-Type", register.contentType);
  res.end(await register.metrics());
});

app.listen(3001, () => console.log("✅ Accounts service on port 3001"));
