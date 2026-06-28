"use client";

import { Search } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";

const POPULAR_INDIA = ['Reliance', 'TCS', 'Infosys', 'HDFC Bank', 'Wipro', 'ICICI Bank'];

const FEATURES = [
  {
    title: "Real-Time Web Research",
    desc: "Agent searches live news, financials, and analyst ratings using Tavily.",
  },
  {
    title: "Deep Financial Metrics",
    desc: "Market cap, P/E ratio, revenue, price movement — all in one report.",
  },
  {
    title: "Sentiment Analysis",
    desc: "Latest headlines scored as positive, neutral, or negative automatically.",
  },
  {
    title: "INVEST / PASS Verdict",
    desc: "Clear AI verdict with a confidence score, pros & cons, and reasoning.",
  },
];

export default function Home() {
  const [company, setCompany] = useState("");
  const router = useRouter();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!company.trim()) return;
    router.push(`/result?company=${encodeURIComponent(company.trim())}`);
  };

  const handleChip = (name: string) => {
    router.push(`/result?company=${encodeURIComponent(name)}`);
  };

  return (
    <main className="min-h-screen bg-slate-950">

      <section className="max-w-4xl mx-auto mt-24 px-6 text-center fade">

        <h1 className="text-5xl sm:text-6xl font-black text-white leading-tight tracking-tight">
          Analyze Any Company<br />
          <span className="text-white">
            in Seconds
          </span>
        </h1>
        <p className="text-slate-400 mt-5 text-lg max-w-xl mx-auto">
          Enter a company name — our AI agent searches the web, reads financials,
          and delivers a clear INVEST or PASS verdict.
        </p>

        <form onSubmit={handleSubmit} className="mt-10 flex flex-col sm:flex-row gap-3 max-w-xl mx-auto">
          <div className="flex items-center bg-slate-900 border border-slate-700 rounded-xl px-4 flex-1 focus-within:border-blue-500 transition">
            <Search className="text-slate-400 shrink-0" size={18} />
            <input
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Apple, Nvidia, Tesla, Reliance..."
              className="bg-transparent outline-none w-full px-3 py-4 text-white border-none text-sm"
            />
          </div>
          <button
            type="submit"
            className="bg-blue-600 hover:bg-blue-500 active:scale-95 transition-all px-7 py-4 rounded-xl text-white font-semibold text-sm whitespace-nowrap"
          >
            Analyze →
          </button>
        </form>

        <div className="mt-6 flex flex-wrap justify-center items-center gap-2">
          <span className="text-slate-500 text-xs shrink-0">🇮🇳 India:</span>
          {POPULAR_INDIA.map(name => (
            <button
              key={name}
              onClick={() => handleChip(name)}
              className="text-xs text-slate-300 bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-1.5 rounded-full transition"
            >
              {name}
            </button>
          ))}
        </div>

      </section>

      <section className="max-w-5xl mx-auto mt-24 px-6 mb-24">
        <h2 className="text-center text-slate-400 text-sm font-semibold uppercase tracking-widest mb-10">
          What the agent does
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-6 hover:border-slate-600 transition"
            >
              <h3 className="text-white font-semibold text-sm mb-2">{f.title}</h3>
              <p className="text-slate-500 text-xs leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

    </main>
  );
}
