# AI budget and model evaluation plan

Current authorization: cloud AI remains OFF and no paid API account is connected. The owner plans to provide a provider account later with an initial ceiling of INR 1,000/month. This is a future budget, not authorization to start billing now.

## Initial candidates

Rates checked against official documentation during this work; recheck availability, pricing, taxes, currency conversion and data handling before activation. USD per million billed tokens, standard short-request rates:

| Candidate | Input | Output | Relevant fit |
| --- | ---: | ---: | --- |
| Gemini 2.5 Flash-Lite | $0.10 | $0.40 | Text/image/video input; lowest listed output rate among this shortlist |
| GPT-6 Luna | $0.10 | $0.50 | Image input and structured text output; video would need selected frames |
| Claude Haiku 5.5 | $0.10 | $0.50 | Image/text input for short prompts; compare actual image billing and quality |

Sources: [Gemini pricing](https://aistudio.google.com/docs/pricing#gemini-2.5-flash-lite), [OpenAI model and modalities](https://developers.openai.com/api/docs/models/gpt-6-luna), [Anthropic standard pricing](https://platform.claude.com/docs/en/about-claude/pricing), [Haiku modalities](https://platform.claude.com/docs/en/models/haiku-5-5/overview).

These prices do not establish exercise-coaching accuracy or a guaranteed number of scans per INR 1,000. Image resolution/tokenization, video frame count, reasoning tokens, retries and output length affect actual cost. Provider-specific tokens are not directly comparable. A useful first benchmark is Gemini Flash-Lite against GPT-6 Luna, with Haiku as another candidate if quality warrants it. No paid benchmark has run yet, so no model is claimed to be the most accurate.

## Cost and privacy design

- Keep rep counting and supported live movement cues on-device.
- Use paid vision only for an explicit, consented request. Send the exercise and needed visual context; exclude name, exact birth date and location.
- Retain the full body/joints needed for assessment when resizing. Do not reduce images until cues become unreliable. For video, prefer a bounded set of useful frames and omit audio.
- Return compact structured feedback, limited to a few observations and adjustments; aim for roughly 200–350 output tokens, verified with the chosen model. Ask for another angle when evidence is insufficient.
- Enforce per-user and global request limits on a trusted backend. Track actual usage, cap retries and deny new requests before the monthly allocation is exhausted. Use a conservative reserve for taxes/FX/usage-reporting delay; an app-side budget is not a guarantee of the provider's final invoice.
- Confirm production data-handling terms. Google's pricing page distinguishes free-tier data use from paid-tier handling; do not assume a developer free tier is suitable for customer fitness photos.
- Store provider secrets server-side. Never put a private API key in EXPO_PUBLIC variables, the APK or GitHub.

## Evaluation before charging customers

Use licensed/reference or explicitly consented photos across exercises, camera angles, visibility, lighting and body types, plus unclear/unsupported cases. Assess visible-cue correctness, false reassurance, appropriate abstention, response time and actual cost per accepted result. Have qualified exercise professionals review feedback. A general vision model cannot certify technique, diagnose injury risk or establish dynamic movement quality from a single still image.
