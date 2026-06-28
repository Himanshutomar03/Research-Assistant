import { ChatOpenAI } from '@langchain/openai';
import { TavilySearch } from '@langchain/tavily';
import { createReactAgent } from '@langchain/langgraph/prebuilt';
import { HumanMessage } from '@langchain/core/messages';

function getLLM() {
  return new ChatOpenAI({
    model: process.env.OPENROUTER_MODEL || 'google/gemini-2.5-flash',
    apiKey: process.env.OPENROUTER_API_KEY,
    configuration: {
      baseURL: 'https://openrouter.ai/api/v1',
    },
    temperature: 0.3,
    maxTokens: 4000,
  });
}

function getTools() {
  return [
    new TavilySearch({
      maxResults: 5,
      tavilyApiKey: process.env.TAVILY_API_KEY,
    }),
  ];
}

function buildPrompt(company: string) {
  return `
You are an expert investment research analyst. Research the company "${company}" thoroughly and produce an investment recommendation.

Do the following research steps:
1. Search for "${company} stock financial overview 2024 2025"
2. Search for "${company} recent news sentiment analyst rating"
3. Search for "${company} revenue profit growth market cap"
4. Search for "${company} investment risks competitors"

After gathering data, respond ONLY with a valid JSON object in this exact format:
{
  "company": "${company}",
  "ticker": "<Yahoo Finance ticker — for Indian NSE stocks append .NS e.g. RELIANCE.NS, TCS.NS, HDFCBANK.NS, INFY.NS, WIPRO.NS>",
  "verdict": "<INVEST or PASS>",
  "score": <number 0-100>,
  "summary": "<2-3 sentence summary of the company and recommendation>",
  "reasoning": "<3-4 sentence detailed reasoning for the verdict>",
  "pros": ["<strength 1>", "<strength 2>", "<strength 3>"],
  "cons": ["<risk 1>", "<risk 2>", "<risk 3>"],
  "metrics": {
    "price": "<current stock price with $ symbol>",
    "change": "<daily change e.g. +2.40 or -1.20>",
    "changePercent": "<percent change e.g. +1.28% or -0.65%>",
    "marketCap": "<market cap e.g. $2.9T or $450B>",
    "peRatio": "<P/E ratio e.g. 31.4x>",
    "revenue": "<annual revenue e.g. $394B>",
    "sector": "<sector name>"
  },
  "news": [
    { "title": "<headline>", "source": "<source name>", "sentiment": "<positive, negative, or neutral>", "url": "<url or #>" },
    { "title": "<headline>", "source": "<source name>", "sentiment": "<positive, negative, or neutral>", "url": "<url or #>" },
    { "title": "<headline>", "source": "<source name>", "sentiment": "<positive, negative, or neutral>", "url": "<url or #>" },
    { "title": "<headline>", "source": "<source name>", "sentiment": "<positive, negative, or neutral>", "url": "<url or #>" }
  ]
}

Return ONLY the JSON. No markdown, no explanation, no code blocks.
`;
}

export async function runInvestmentAgent(company: string) {
  const llm = getLLM();
  const tools = getTools();

  const agent = createReactAgent({ llm, tools });

  const response = await agent.invoke({
    messages: [new HumanMessage(buildPrompt(company))],
  });

  const messages = response.messages;
  const lastMessage = messages[messages.length - 1];
  const content = typeof lastMessage.content === 'string'
    ? lastMessage.content
    : JSON.stringify(lastMessage.content);

  const cleaned = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  return JSON.parse(cleaned);
}
