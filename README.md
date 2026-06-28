# Stockify AI — AI Investment Analyst Agent

🚀 **Live Demo:** [research-assistant-seven-steel.vercel.app](https://research-assistant-seven-steel.vercel.app)

Stockify AI is an intelligent investment research assistant that leverages an autonomous AI agent to perform real-time web research, analyze financial metrics, and deliver structured investment recommendations (**INVEST** or **PASS**) for any company.

---

## 1. Overview — What It Does

Stockify AI automates the time-consuming process of fundamental analysis and stock research. Users input a company name (e.g., "Reliance", "Apple", "TCS"), and the application:
*   **Conducts Web Research:** An autonomous AI agent searches the web for recent news, financial overviews, competitor analysis, and risk factors.
*   **Analyzes News Sentiment:** Scores recent headlines as positive, neutral, or negative.
*   **Fetches Real-Time & Historical Financials:** Pulls live market prices, daily changes, a 3-month price history chart, and key financial ratios (P/E ratio, EPS, return on equity, debt-to-equity ratio, etc.).
*   **Visualizes Performance:** Renders annual financial history (Revenue vs. Net Income) over the last 5 fiscal years using interactive SVG charts.
*   **Delivers a Structured Verdict:** Computes an overall investment score (0-100), summarizes pros and cons, and provides a detailed reasoning paragraph.

---

## 2. How to Run It — Setup and Run Steps

### Prerequisites
*   [Node.js](https://nodejs.org/) (v18 or higher)
*   [npm](https://www.npmjs.com/) or any equivalent package manager

### Installation

1. Clone the repository and navigate into the project directory:
   ```bash
   cd investment-agent
   ```

2. Install the required dependencies:
   ```bash
   npm install
   ```

### Environment Configuration

Create a `.env.local` file in the root of the project with the following keys:

```env
# Get a key at https://openrouter.ai/keys
OPENROUTER_API_KEY=your_openrouter_api_key
OPENROUTER_MODEL=google/gemini-2.5-flash

# Get a free key at https://app.tavily.com
TAVILY_API_KEY=your_tavily_api_key
```

### Running the Application

Start the Next.js local development server:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser to view the application.

---

## 3. How It Works — Approach & Architecture

```mermaid
graph TD
    A[User Input] --> B[Next.js App Router Frontend]
    B -->|POST request with company name| C[API Route: /api/research]
    C --> D[LangChain / LangGraph Agent]
    D -->|Tool Call| E[Tavily Search API]
    E -->|Search Results| D
    D -->|Structured JSON Verdict| C
    C -->|Parallel Fetch| F[Yahoo Finance API]
    F -->|Live Price, 3mo Chart, 5yr Financials| C
    C -->|Combined JSON Response| B
    B -->|Render Charts & Verdict| G[User Interface]
```

### Technical Architecture:
1.  **Frontend (Next.js & Tailwind CSS):** A responsive, dark-themed dashboard. It uses React's `Suspense` for smooth loading states and renders custom SVG-based charts client-side.
2.  **API Coordinator (`/api/research/route.ts`):** 
    *   Accepts the company name.
    *   Triggers the LangChain agent to do the qualitative analysis.
    *   Enriches the agent's response with quantitative market data from Yahoo Finance in parallel to minimize latency.
3.  **Autonomous Agent (`lib/agent.ts`):** 
    *   Built using LangChain's `createReactAgent` prebuilt executor.
    *   Configured with a **Tavily Search** tool.
    *   Instructed via system prompts to research 2024-2025 financials, sentiment, growth metrics, and competitor risks, and output a strict JSON structure.

---

## 4. Key Decisions & Trade-offs

### Decisions Made & Rationale:
*   **OpenRouter LLM Integration:** By using OpenRouter (`ChatOpenAI` wrapper), we can switch LLMs instantly by modifying `.env.local` without rewriting the code. We chose `google/gemini-2.5-flash` for its high speed, low cost, and large context window.
*   **Tavily Search over Custom Scraping:** Instead of building a custom Puppeteer/Playwright scraping pipeline which is slow, fragile, and prone to bot detection, we integrated Tavily. Tavily returns pre-parsed, LLM-optimized search results in milliseconds.
*   **Raw SVG Charts over Charting Libraries:** Instead of importing heavy libraries like Recharts or Chart.js (which bloat the bundle size), we wrote custom lightweight SVG components (`PriceChart` and `FinancialBarChart`) that render instantly.
*   **Hybrid Data Sourcing:** The agent handles qualitative data (sentiment, risks, reasoning), while Yahoo Finance API handles quantitative data (live stock price, 5-year timeseries). This guarantees that stock prices and financial history are 100% accurate and not hallucinated by the LLM.

### What Was Left Out:
*   **Persistent Database:** The application is stateless. It performs live analysis on every request. A database was omitted to focus on delivering immediate real-time insights without database setup overhead.
*   **Multi-Agent Coordination:** We chose a single React Agent with search capabilities rather than a multi-agent team (e.g., Critic, Analyst, Writer) to keep latency low (averaging 4–8 seconds per report).

---

## 5. Example Runs

When a user searches for a company, the backend returns a structured payload. Below is an example of the agent's output format:

### Example Output: `HDFC Bank`
```json
{
  "company": "HDFC Bank Limited",
  "ticker": "HDFCBANK.NS",
  "verdict": "INVEST",
  "score": 82,
  "summary": "HDFC Bank is India's largest private sector bank, showing resilient credit growth and strong asset quality. The merger with HDFC Corp has consolidated its market leadership, making it a solid long-term compounder.",
  "reasoning": "Despite temporary net interest margin (NIM) compression post-merger, HDFC Bank maintains a robust return on assets (ROA) and a healthy capital adequacy ratio. Robust credit demand in India and the bank's digital expansion support a positive outlook.",
  "pros": [
    "Unrivaled market leadership in private banking",
    "Consistently low non-performing assets (NPAs)",
    "Strong retail franchise and cross-selling opportunities"
  ],
  "cons": [
    "NIM compression pressure post-merger",
    "Slowdown in deposit growth rate across the banking sector",
    "High regulatory oversight"
  ],
  "metrics": {
    "price": "₹1,742.50",
    "change": "+14.20",
    "changePercent": "+0.82%",
    "marketCap": "₹13.2T",
    "peRatio": "18.4x",
    "revenue": "₹2.4T",
    "sector": "Financial Services"
  }
}
```

---

## 6. Future Improvements

With more time, the following features would be added:
1.  **Caching Layer (Redis):** Cache reports for 4-6 hours. This would make repeat searches load instantly and protect against API rate limits.
2.  **Interactive Chat:** Allow users to ask follow-up questions (e.g., *"Why exactly are their margins compressing?"* or *"Compare this to ICICI Bank"*) directly underneath the report.
3.  **PDF Report Export:** Add a button to download the entire research report, complete with charts, as a clean PDF.
4.  **Portfolio Tracking:** Allow users to save their researched stocks into a watchlist and receive automated alerts if the AI agent's verdict changes.
