const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');
const themeToggleBtn = document.getElementById('theme-toggle');

// Keep track of the conversation history to send to the backend.
// It expects the format: [{ role: 'user' | 'model', text: string }]
const conversation = [];

// Initialize and handle Dark Mode theme selection
const savedTheme = localStorage.getItem('theme');
const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
const initialTheme = savedTheme || (systemDark ? 'dark' : 'light');
document.documentElement.setAttribute('data-theme', initialTheme);

themeToggleBtn.addEventListener('click', () => {
  const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
  const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', newTheme);
  localStorage.setItem('theme', newTheme);
});

form.addEventListener('submit', async function (e) {
  e.preventDefault();

  const userMessage = input.value.trim();
  if (!userMessage) return;

  // 1. Add the user's message to the chat box and history
  appendMessage('user', userMessage);
  conversation.push({ role: 'user', text: userMessage });

  // Clear and keep focus on the input
  input.value = '';
  input.focus();

  // 2. Show a temporary "Thinking..." bot message
  const thinkingMessageElement = appendMessage('bot', 'Thinking...');

  // Disable input controls during the API request to prevent duplicate submissions
  const submitButton = form.querySelector('button[type="submit"]');
  if (submitButton) submitButton.disabled = true;
  input.disabled = true;

  try {
    // 3. Send the user's message as a POST request to /api/chat
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ conversation })
    });

    if (!response.ok) {
      throw new Error('Network response was not ok');
    }

    const data = await response.json();

    // 4. When response arrives, replace "Thinking..." with reply (parsed from Markdown to HTML)
    if (data && data.result) {
      if (window.marked) {
        thinkingMessageElement.innerHTML = window.marked.parse(data.result);
      } else {
        thinkingMessageElement.textContent = data.result;
      }
      
      // Store the model's reply in the conversation history
      conversation.push({ role: 'model', text: data.result });
    } else {
      // If result is empty/null, show the placeholder error
      thinkingMessageElement.textContent = 'Sorry, no response received.';
    }
  } catch (error) {
    console.error('Chat API error:', error);
    // 5. Show fallback message if request/server fails
    thinkingMessageElement.textContent = 'Failed to get response from server.';
  } finally {
    // Re-enable input controls
    if (submitButton) submitButton.disabled = false;
    input.disabled = false;
    input.focus();
    
    // Auto-scroll to the bottom of the chat box
    chatBox.scrollTop = chatBox.scrollHeight;
  }
});

/**
 * Creates and appends a message element to the chat box.
 * @param { 'user' | 'bot' } sender - The sender type for styling
 * @param { string } text - The message text
 * @returns { HTMLDivElement } The appended message element
 */
function appendMessage(sender, text) {
  // Create message wrapper to handle layout spacing and floats
  const wrapper = document.createElement('div');
  wrapper.classList.add('message-wrapper');

  const msg = document.createElement('div');
  msg.classList.add('message', sender);
  
  // Render markdown if the message is from the bot and isn't a loading state
  if (sender === 'bot' && text !== 'Thinking...') {
    if (window.marked) {
      msg.innerHTML = window.marked.parse(text);
    } else {
      msg.textContent = text;
    }
  } else {
    msg.textContent = text;
  }
  
  wrapper.appendChild(msg);
  chatBox.appendChild(wrapper);
  
  // Extra clear float container to keep scroll height correct
  const clearDiv = document.createElement('div');
  clearDiv.style.clear = 'both';
  chatBox.appendChild(clearDiv);

  chatBox.scrollTop = chatBox.scrollHeight;
  return msg;
}
