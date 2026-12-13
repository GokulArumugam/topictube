/*
 * TopicTube — shared defaults + matching logic.
 * Loaded by both the content script and the popup.
 */
(() => {
  const api = globalThis.browser ?? globalThis.chrome;

  const DEFAULT_TOPICS = [
    {
      id: "data-engineering",
      name: "Data Engineering",
      on: true,
      keywords: [
        "data engineering", "data engineer", "data engineers", "analytics engineering", "analytics engineer",
        "data pipeline", "data pipelines", "ETL", "ELT", "reverse ETL", "CDC", "change data capture",
        "data warehouse", "data warehousing", "data lake", "data lakehouse", "lakehouse", "data mesh",
        "data modeling", "data modelling", "dimensional modeling", "star schema", "medallion architecture",
        "data platform", "data architecture", "data infrastructure", "data stack", "modern data stack",
        "data quality", "data governance", "data catalog", "data contracts", "data observability",
        "batch processing", "stream processing", "streaming data", "real-time data", "orchestration",
        "SQL", "PySpark", "Apache Spark", "Spark SQL", "Spark Streaming", "Databricks", "Delta Lake",
        "Snowflake", "Snowpark", "BigQuery", "Redshift", "Synapse", "Microsoft Fabric", "Azure Data Factory",
        "AWS Glue", "EMR", "Athena", "Kinesis", "Dataflow", "Dataproc", "Pub/Sub", "Apache Beam",
        "Airflow", "Dagster", "Prefect", "Mage AI", "dbt", "Fivetran", "Airbyte", "Debezium",
        "Kafka", "Apache Flink", "Flink", "Redpanda", "Pulsar", "Iceberg", "Apache Iceberg", "Apache Hudi",
        "Parquet", "Avro", "Hadoop", "Hive", "Trino", "Presto", "DuckDB", "MotherDuck", "ClickHouse",
        "Polars", "Pandas", "PostgreSQL", "Postgres", "OLAP", "data engineering interview",
        "system design", "big data", "data science", "data scientist", "data analyst", "analytics"
      ]
    },
    {
      id: "ai",
      name: "AI & Machine Learning",
      on: true,
      keywords: [
        "AI", "A.I.", "artificial intelligence", "GenAI", "generative AI", "AGI", "ASI",
        "machine learning", "ML", "deep learning", "neural network", "neural networks", "transformer",
        "transformers", "LLM", "LLMs", "large language model", "large language models", "SLM",
        "GPT", "ChatGPT", "GPT-4", "GPT-5", "OpenAI", "Sam Altman", "Anthropic", "Claude", "Claude Code",
        "Gemini", "Google DeepMind", "DeepMind", "Mistral", "Llama", "Meta AI", "DeepSeek", "Qwen",
        "Grok", "xAI", "Perplexity", "Hugging Face", "HuggingFace", "NVIDIA", "Copilot", "Cursor AI",
        "RAG", "retrieval augmented generation", "vector database", "vector DB", "embeddings",
        "prompt engineering", "context engineering", "fine-tuning", "fine tuning", "LoRA", "RLHF",
        "AI agent", "AI agents", "agentic", "multi-agent", "MCP", "Model Context Protocol",
        "LangChain", "LangGraph", "LlamaIndex", "CrewAI", "AutoGen", "Ollama", "vLLM",
        "MLOps", "LLMOps", "AI engineering", "AI engineer", "PyTorch", "TensorFlow", "JAX", "Keras",
        "computer vision", "NLP", "natural language processing", "reinforcement learning",
        "diffusion model", "Stable Diffusion", "Midjourney", "Sora", "text-to-image", "text to video",
        "vibe coding", "AI coding", "AI startup", "AI startups", "AI news", "AI tools", "Karpathy"
      ]
    }
  ];

  const DEFAULT_SETTINGS = {
    enabled: true,
    topics: DEFAULT_TOPICS,
    // Channels whose videos are always shown (case-insensitive exact name match).
    allowChannels: [
      "Seattle Data Guy", "Data with Zach", "DataExpert-io", "Databricks", "Snowflake Inc.",
      "Confluent", "dbt Labs", "Andrej Karpathy", "Two Minute Papers", "AI Explained",
      "Yannic Kilcher", "OpenAI", "Anthropic", "Google DeepMind", "Hugging Face",
      "StatQuest with Josh Starmer", "Latent Space", "AI Engineer"
    ],
    // Hidden even if they match a topic (e.g. "reaction", "prank").
    blockKeywords: [],
    hideShorts: true,
    filterSearch: true,
    dimInsteadOfHide: false,
    guardWatchPage: false
  };

  const clone = (o) => JSON.parse(JSON.stringify(o));

  async function loadSettings() {
    const { settings } = await api.storage.local.get("settings");
    return { ...clone(DEFAULT_SETTINGS), ...(settings || {}) };
  }

  function saveSettings(settings) {
    return api.storage.local.set({ settings });
  }

  const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  /**
   * Turn a term list into a single RegExp.
   *  - "/.../" entries are raw regex.
   *  - everything else is matched as a whole word/phrase, case-insensitive,
   *    with flexible whitespace ("data  lake" == "data lake").
   */
  function compileTerms(terms) {
    const parts = [];
    for (const raw of terms || []) {
      const t = String(raw).trim();
      if (!t) continue;
      if (t.length > 2 && t.startsWith("/") && t.endsWith("/")) {
        try {
          new RegExp(t.slice(1, -1), "iu");
          parts.push(`(?:${t.slice(1, -1)})`);
        } catch { /* skip invalid regex */ }
        continue;
      }
      const body = escapeRe(t).replace(/\s+/g, "\\s+");
      parts.push(`(?<![\\p{L}\\p{N}])${body}(?![\\p{L}\\p{N}])`);
    }
    return parts.length ? new RegExp(parts.join("|"), "iu") : null;
  }

  function buildMatcher(settings) {
    const allowTerms = settings.topics.filter((t) => t.on).flatMap((t) => t.keywords);
    const allowRe = compileTerms(allowTerms);
    const blockRe = compileTerms(settings.blockKeywords);
    const channels = new Set((settings.allowChannels || []).map((c) => c.trim().toLowerCase()).filter(Boolean));

    /** @returns {"show"|"hide"} */
    return function judge({ title = "", channel = "", extra = "" }) {
      const text = `${title}\n${channel}\n${extra}`;
      if (blockRe && blockRe.test(text)) return "hide";
      if (channel && channels.has(channel.trim().toLowerCase())) return "show";
      if (allowRe && allowRe.test(text)) return "show";
      return "hide";
    };
  }

  globalThis.TopicTube = { api, DEFAULT_SETTINGS, loadSettings, saveSettings, buildMatcher, compileTerms, clone };
})();
