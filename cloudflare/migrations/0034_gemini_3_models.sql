-- Upgrade retired Gemini 2.0/2.5 model defaults in chatbot_settings to Gemini 3.8 Flash
UPDATE chatbot_settings
SET
  gemini_model = 'gemini-3.8-flash',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE key = 'default'
  AND gemini_model IN ('gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash', '');
