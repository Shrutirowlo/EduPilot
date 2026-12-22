const OMNIVOICE_API_URL = (
  import.meta.env.VITE_OMNIVOICE_API_URL || 'http://127.0.0.1:3900'
).replace(/\/+$/, '');

export async function generateOmniVoiceAudio(text) {
  let response;

  try {
    const formData = new FormData();
    formData.append('text', text);
    formData.append('instruct', 'A clear, friendly, natural conversational voice.');
    response = await fetch(`${OMNIVOICE_API_URL}/generate`, {
      method: 'POST',
      body: formData
    });
  } catch (error) {
    throw new Error(
      `Could not reach OmniVoice at ${OMNIVOICE_API_URL}. Start OmniVoice Studio and try again. ${error.message}`
    );
  }

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(
      errorBody.detail || `OmniVoice audio generation failed (HTTP ${response.status}).`
    );
  }

  const audio = await response.blob();
  if (!audio.size) {
    throw new Error('OmniVoice returned an empty audio response.');
  }
  return audio;
}
