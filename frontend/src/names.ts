/**
 * The names this app shows for the services, the free chats and the models, where the shared picker's own
 * are unclear. Names only: ids, saved keys and saved choices are untouched.
 */

import { EXTERNAL_CHAT_PROVIDERS, PROVIDERS } from "modeldispatcher-browser-agent";
import { modelNames } from "./modelName";

// The picker reads its names from these two tables. The first opens Google's search in AI Mode, and was
// easy to mix up with the Gemini app beside it. static/app.js lists the same chats by the same names.
Object.assign(EXTERNAL_CHAT_PROVIDERS.gemini, { name: "Google AI Mode" });
Object.assign(PROVIDERS.openai, { name: "OpenAI GPT" }); // a company and its model, like the others
Object.assign(PROVIDERS.ollama, { name: "Ollama" }); // the list itself adds "computer only"

function nameModels(root: HTMLElement): void {
  for (const select of root.querySelectorAll<HTMLSelectElement>('select[id^="md-model-"]')) {
    const options = [...select.options];
    const names = modelNames(options.map((option) => option.value));
    options.forEach((option, i) => (option.label = names[i] ?? option.value));
  }
}

/**
 * Keeps readable names on the picker's model lists, which open and reload by themselves. `label` is what
 * browsers show in place of an option's text, so the text and the value that React wrote stay as they are.
 */
export function watchModelNames(root: HTMLElement): () => void {
  const observer = new MutationObserver(() => nameModels(root));
  observer.observe(root, { childList: true, subtree: true });
  nameModels(root);
  return () => observer.disconnect();
}
