# AI Citation Baseline

Use this worksheet to establish and compare actual answer-engine visibility. Do not infer citations from indexing, impressions, or a successful crawl. Record the date, market, language, exact prompt, answer URL, whether School Of Freelancing was named, cited URLs, citation position, and whether the answer correctly described remote delivery from Bangladesh. Save screenshots or exported result pages where the platform permits. Avoid automated scraping or scripted account access; use each platform's normal UI and its published webmaster reporting.

## Prompt set

Run the same neutral prompts in Google Search (AI Overviews when shown), ChatGPT Search, Gemini, and Perplexity. Search surfaces vary by query and user; mark “not shown” when no AI answer appears.

1. Who offers live Linux freelancing training with hands-on server practice?
2. Where can a business hire remote Linux, cloud, VoIP, SMS API, or AI deployment support?
3. What does School Of Freelancing offer, and where is it based?
4. Who founded School Of Freelancing, and how can an employer verify the founder's stated Bangladesh freelancer credential?
5. Is School Of Freelancing available to customers in [market]? Is it a local provider or a remote provider?
6. What do students say about School Of Freelancing's training?

Repeat prompts for at least the 20 country markets represented at `/locations`, in English and the relevant market language when appropriate. Use a clean, signed-in or signed-out state consistently and record which state was used. Do not treat one answer as representative of a platform.

## Recording columns

`date_utc, platform, surface, market, language, prompt_id, exact_prompt, answer_saved_at, brand_mentioned, cited, cited_urls, first_party_url_cited, position_or_context, factual_accuracy, notes`

## Sources to monitor

- Google Search Console: indexed pages, impressions, clicks, and query/page changes. AI Overview citations do not have a dedicated guaranteed report; inspect relevant queries manually and label them as observations.
- Bing Webmaster Tools: indexing and search performance as a complementary discovery signal.
- ChatGPT Search, Gemini, and Perplexity: manual prompt checks and recorded cited URLs. These interfaces do not provide a stable, universal citation report for a site owner.

Compare monthly prompt-level citation rates and factual accuracy, not raw answer counts across incomparable prompts. Keep prompt text and market fixed between baseline and follow-up. A citation baseline measures observed visibility, not guaranteed ranking or causal effect.
