import { useEffect, useMemo, useState } from "react";

const configuredApiUrl = import.meta.env.VITE_API_URL;
const API_URL =
  !configuredApiUrl || configuredApiUrl.includes("your-hf-space-url")
    ? "https://gagan20041234-bitcoin-prediction-backend.hf.space"
    : configuredApiUrl;

const modelOrder = [
  "linear_regression",
  "ridge",
  "random_forest",
  "gradient_boosting",
  "xgboost",
];

const modelLabels = {
  linear_regression: "Linear Regression",
  ridge: "Ridge Regression",
  random_forest: "Random Forest",
  gradient_boosting: "Gradient Boosting",
  xgboost: "XGBoost",
};

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

const numberFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 4,
});

function formatCurrency(value) {
  return currencyFormatter.format(Number(value || 0));
}

function formatModelName(key) {
  return modelLabels[key] || key.replaceAll("_", " ");
}

function bestMetric(metrics, metric, direction) {
  const entries = modelOrder
    .filter((model) => metrics?.[model]?.[metric] !== undefined)
    .map((model) => ({ model, value: Number(metrics[model][metric]) }));

  if (!entries.length) return null;

  return entries.reduce((best, current) => {
    if (direction === "max") return current.value > best.value ? current : best;
    return current.value < best.value ? current : best;
  }, entries[0]);
}

function App() {
  const [activeTab, setActiveTab] = useState("forecaster");
  const [formData, setFormData] = useState({
    date: new Date().toISOString().slice(0, 10),
    open_price: "",
    high_price: "",
    low_price: "",
    volume: "",
  });
  const [prediction, setPrediction] = useState(null);
  const [predictLoading, setPredictLoading] = useState(false);
  const [predictError, setPredictError] = useState("");
  const [metrics, setMetrics] = useState(null);
  const [metricsLoading, setMetricsLoading] = useState(false);
  const [metricsError, setMetricsError] = useState("");

  useEffect(() => {
    if (activeTab !== "analytics" || metrics || metricsLoading) return;

    async function fetchMetrics() {
      setMetricsLoading(true);
      setMetricsError("");
      try {
        const response = await fetch(`${API_URL}/metrics`);
        if (!response.ok) throw new Error("Unable to load metrics");
        setMetrics(await response.json());
      } catch (error) {
        setMetricsError(error.message || "Unable to load metrics");
      } finally {
        setMetricsLoading(false);
      }
    }

    fetchMetrics();
  }, [activeTab, metrics, metricsLoading]);

  const summary = useMemo(() => {
    if (!metrics) return {};
    return {
      bestR2: bestMetric(metrics, "R2", "max"),
      lowestMAE: bestMetric(metrics, "MAE", "min"),
      lowestRMSE: bestMetric(metrics, "RMSE", "min"),
    };
  }, [metrics]);

  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
  };

  const handleRandomFill = () => {
    const basePrice = Math.round(50 + Math.random() * 450);
    const lowPrice = Math.round(basePrice * (0.95 + Math.random() * 0.03));
    const highPrice = Math.round(basePrice * (1.02 + Math.random() * 0.06));
    const openPrice = Math.round(lowPrice + Math.random() * (highPrice - lowPrice));
    const volume = Math.round(20000000 + Math.random() * 480000000);
    const randomDate = new Date();
    randomDate.setDate(randomDate.getDate() + Math.floor(Math.random() * 90));

    setFormData({
      date: randomDate.toISOString().slice(0, 10),
      open_price: String(openPrice),
      high_price: String(highPrice),
      low_price: String(lowPrice),
      volume: String(volume),
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setPredictLoading(true);
    setPredictError("");
    setPrediction(null);

    try {
      const response = await fetch(`${API_URL}/predict/all`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: formData.date,
          open_price: Number(formData.open_price),
          high_price: Number(formData.high_price),
          low_price: Number(formData.low_price),
          volume: Number(formData.volume),
        }),
      });

      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}));
        throw new Error(errorBody.detail || "Prediction request failed");
      }

      setPrediction(await response.json());
    } catch (error) {
      setPredictError(error.message || "Prediction request failed");
    } finally {
      setPredictLoading(false);
    }
  };

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">Aave Price Forecasting</p>
          <h1>Forecast Dashboard</h1>
          <p className="api-status">API: {API_URL || "not configured"}</p>
        </div>
        <nav className="tabs" aria-label="Dashboard tabs">
          <button
            className={activeTab === "forecaster" ? "tab active" : "tab"}
            onClick={() => setActiveTab("forecaster")}
            type="button"
          >
            Forecaster
          </button>
          <button
            className={activeTab === "analytics" ? "tab active" : "tab"}
            onClick={() => setActiveTab("analytics")}
            type="button"
          >
            Analytics
          </button>
        </nav>
      </header>

      {activeTab === "forecaster" ? (
        <section className="panel">
          <form className="forecast-form" onSubmit={handleSubmit}>
            <label>
              <span>Date</span>
              <input
                name="date"
                type="date"
                value={formData.date}
                onChange={handleInputChange}
                required
              />
            </label>
            <label>
              <span>Opening Price</span>
              <input
                name="open_price"
                type="number"
                placeholder="45000"
                value={formData.open_price}
                onChange={handleInputChange}
                min="0"
                step="any"
                required
              />
            </label>
            <label>
              <span>Highest Price</span>
              <input
                name="high_price"
                type="number"
                placeholder="46000"
                value={formData.high_price}
                onChange={handleInputChange}
                min="0"
                step="any"
                required
              />
            </label>
            <label>
              <span>Lowest Price</span>
              <input
                name="low_price"
                type="number"
                placeholder="44000"
                value={formData.low_price}
                onChange={handleInputChange}
                min="0"
                step="any"
                required
              />
            </label>
            <label>
              <span>Trading Volume</span>
              <input
                name="volume"
                type="number"
                placeholder="1000000000"
                value={formData.volume}
                onChange={handleInputChange}
                min="0"
                step="any"
                required
              />
            </label>
            <button className="secondary-button" type="button" onClick={handleRandomFill}>
              Random Fill
            </button>
            <button className="submit-button" type="submit" disabled={predictLoading}>
              {predictLoading ? <span className="spinner" /> : "Predict Price"}
            </button>
          </form>

          {predictError ? <p className="error-message">{predictError}</p> : null}

          {prediction ? <PredictionResults prediction={prediction} /> : null}
        </section>
      ) : (
        <Analytics
          metrics={metrics}
          loading={metricsLoading}
          error={metricsError}
          summary={summary}
        />
      )}
    </main>
  );
}

function PredictionResults({ prediction }) {
  const min = Number(prediction.price_range?.min || 0);
  const max = Number(prediction.price_range?.max || min);
  const spread = Math.max(max - min, 1);

  return (
    <section className="results-block">
      <div className="model-grid">
        {modelOrder
          .filter((model) => prediction.results?.[model])
          .map((model) => {
            const result = prediction.results[model];
            const price = Number(result.predicted_price);
            const width = Math.max(4, Math.min(100, ((price - min) / spread) * 100));

            return (
              <article className="model-card" key={model}>
                <div className="card-heading">
                  <h3>{result.model}</h3>
                  <span>{formatCurrency(price)}</span>
                </div>
                <div className="range-track" aria-label={`${result.model} predicted price range`}>
                  <div className="range-fill" style={{ width: `${width}%` }} />
                </div>
              </article>
            );
          })}
      </div>

      <article className="consensus-card">
        <span>Consensus Price</span>
        <strong>{formatCurrency(prediction.consensus_price)}</strong>
      </article>

      <div className="price-range-row">
        <span>Min {formatCurrency(min)}</span>
        <span>Max {formatCurrency(max)}</span>
      </div>
    </section>
  );
}

function Analytics({ metrics, loading, error, summary }) {
  const bestMAE = bestMetric(metrics, "MAE", "min");
  const bestRMSE = bestMetric(metrics, "RMSE", "min");
  const bestR2 = bestMetric(metrics, "R2", "max");

  return (
    <section className="analytics-layout">
      {loading ? (
        <div className="loading-card">
          <span className="spinner" />
        </div>
      ) : null}
      {error ? <p className="error-message">{error}</p> : null}
      {metrics ? (
        <>
          <section className="panel">
            <div className="section-heading">
              <p className="eyebrow">Section A</p>
              <h2>Model Performance Comparison</h2>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Model</th>
                    <th>MAE</th>
                    <th>RMSE</th>
                    <th>R2</th>
                  </tr>
                </thead>
                <tbody>
                  {modelOrder.map((model) => (
                    <tr key={model}>
                      <td>{formatModelName(model)}</td>
                      <td className={bestMAE?.model === model ? "best" : ""}>
                        {numberFormatter.format(metrics[model]?.MAE || 0)}
                      </td>
                      <td className={bestRMSE?.model === model ? "best" : ""}>
                        {numberFormatter.format(metrics[model]?.RMSE || 0)}
                      </td>
                      <td className={bestR2?.model === model ? "best" : ""}>
                        {numberFormatter.format(metrics[model]?.R2 || 0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="panel">
            <div className="section-heading">
              <p className="eyebrow">Section B</p>
              <h2>Feature Importance</h2>
            </div>
            <div className="importance-grid">
              <FeatureImportanceChart
                title="Random Forest"
                items={metrics.feature_importances?.random_forest || []}
              />
              <FeatureImportanceChart
                title="XGBoost"
                items={metrics.feature_importances?.xgboost || []}
              />
            </div>
          </section>

          <section className="summary-grid">
            <SummaryCard title="Best R2 Score" metric={summary.bestR2} />
            <SummaryCard title="Lowest MAE" metric={summary.lowestMAE} />
            <SummaryCard title="Lowest RMSE" metric={summary.lowestRMSE} />
          </section>
        </>
      ) : null}
    </section>
  );
}

function FeatureImportanceChart({ title, items }) {
  const maxImportance = Math.max(...items.map((item) => Number(item.importance)), 0.000001);

  return (
    <article className="importance-card">
      <h3>{title}</h3>
      <div className="bars">
        {items.map((item) => {
          const width = (Number(item.importance) / maxImportance) * 100;
          return (
            <div className="bar-row" key={`${title}-${item.feature}`}>
              <div className="bar-meta">
                <span>{item.feature}</span>
                <span>{numberFormatter.format(item.importance)}</span>
              </div>
              <div className="bar-track">
                <div className="bar-fill" style={{ width: `${width}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </article>
  );
}

function SummaryCard({ title, metric }) {
  return (
    <article className="summary-card">
      <span>{title}</span>
      <strong>{metric ? formatModelName(metric.model) : "-"}</strong>
      <p>{metric ? numberFormatter.format(metric.value) : "-"}</p>
    </article>
  );
}

export default App;
