const form = document.querySelector('#chat-form');
const promptInput = document.querySelector('#prompt');
const sendButton = document.querySelector('#send-button');
const messages = document.querySelector('#messages');

function addMessage(text, role, extraClass = '') {
  const message = document.createElement('article');
  message.className = `message ${role === 'user' ? 'user-message' : 'assistant-message'} ${extraClass}`.trim();

  const label = document.createElement('span');
  label.className = 'message-label';
  label.textContent = role === 'user' ? 'أنت' : 'R13';

  const body = document.createElement('p');
  body.textContent = text;

  message.append(label, body);
  messages.append(message);
  messages.scrollTop = messages.scrollHeight;
  return body;
}

async function sendPrompt(prompt) {
  const trimmedPrompt = prompt.trim();
  if (!trimmedPrompt || sendButton.disabled) return;

  addMessage(trimmedPrompt, 'user');
  promptInput.value = '';
  promptInput.disabled = true;
  sendButton.disabled = true;
  sendButton.querySelector('span').textContent = 'جارٍ الرد';
  const replyBody = addMessage('جارٍ التفكير...', 'assistant');

  try {
    const response = await fetch('/api/agent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: trimmedPrompt }),
    });

    let result;
    try {
      result = await response.json();
    } catch {
      throw new Error(`تعذرت قراءة استجابة الخادم (HTTP ${response.status}).`);
    }

    if (!response.ok) {
      throw new Error(result.error || `تعذر تنفيذ الطلب (HTTP ${response.status}).`);
    }
    if (typeof result.reply !== 'string' || !result.reply.trim()) {
      throw new Error('لم يُرجع المساعد إجابة. حاول مرة أخرى.');
    }

    replyBody.textContent = result.reply;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'حدث خطأ غير متوقع.';
    replyBody.textContent = `تعذر الحصول على إجابة: ${message}`;
    replyBody.parentElement.classList.add('error-message');
  } finally {
    promptInput.disabled = false;
    sendButton.disabled = false;
    sendButton.querySelector('span').textContent = 'إرسال';
    promptInput.focus();
    messages.scrollTop = messages.scrollHeight;
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  sendPrompt(promptInput.value);
});

document.querySelectorAll('.suggestion').forEach((button) => {
  button.addEventListener('click', () => sendPrompt(button.dataset.prompt || ''));
});
