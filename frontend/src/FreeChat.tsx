/**
 * The free chat and the words around the shared picker in this app. The same box with a key and without:
 * without one it stands first, for whoever has none or finds getting one too much, and with one it comes
 * last. The picker has a folded row of its own for this choice; static/styles.css hides it.
 */

import {
  EXTERNAL_CHAT_PROVIDERS,
  type ExternalChatProviderId,
} from "modeldispatcher-browser-agent";
import type { Locale } from "modeldispatcher-react-ui";

interface Texts {
  readonly title: string;
  /** What happens to a question asked without a key; static/app.js does it. */
  readonly how: string;
  /** The same two for whoever has a key. */
  readonly titleKeyed: string;
  readonly howKeyed: string;
  readonly addAnother: string;
  readonly choose: string;
  readonly eachTime: string;
  /** What to press, with a chat chosen or without. */
  readonly next: (name: string | null) => string;
  readonly withKey: string;
  readonly whatKey: string;
  readonly keyNote: string;
}

const TEXTS: Record<Locale, Texts> = {
  he: {
    title: "אין לך מפתח, או שזה מסובך? אפשר גם בלי",
    how: "השאלה עוברת לצ'אט חינמי, והתשובה מופיעה שם ולא כאן.",
    titleKeyed: "צ'אט חינמי, גם כשיש מפתח",
    howKeyed: "בשיחה עם ה-AI לוחצים למעלה על ״AI\u00a0↗״, והשאלה עוברת לצ'אט שבוחרים כאן.",
    addAnother: "הוספת מפתח",
    choose: "באיזה צ'אט להשתמש?",
    eachTime: "לבחור כל פעם",
    next: (name) =>
      name
        ? `נבחר ${name}. בשיחה עם ה-AI שולחים שאלה, ואז לוחצים למעלה על ״AI\u00a0↗״.`
        : "בשיחה עם ה-AI שולחים שאלה, לוחצים למעלה על ״AI\u00a0↗״ ובוחרים צ'אט.",
    withKey: "יש לך מפתח? התשובות יופיעו כאן",
    whatKey: "מפתח הוא קוד אישי ששירות AI נותן לך, ויש גם בחינם.",
    keyNote: "המפתח נשמר רק בדפדפן הזה, ונשלח רק לשירות שלו.",
  },
  en: {
    title: "No key, or is it too complicated? You can do without",
    how: "Your question goes to a free chat, and the answer is there, not here.",
    titleKeyed: "A free chat, with a key too",
    howKeyed:
      "In the chat with the AI tap “AI\u00a0↗” at its top, and the question goes to the chat chosen here.",
    addAnother: "Add a key",
    choose: "Which chat to use?",
    eachTime: "Choose each time",
    next: (name) =>
      name
        ? `${name} is chosen. In the chat with the AI send a question, then tap “AI\u00a0↗” at its top.`
        : "In the chat with the AI send a question, tap “AI\u00a0↗” at its top and choose a chat.",
    withKey: "Have a key? The answers will be here",
    whatKey: "A key is a personal code that an AI service gives you. Some are free.",
    keyNote: "The key is kept only in this browser, and is sent only to its own service.",
  },
  fr: {
    title: "Pas de clé, ou trop compliqué\u00a0? On peut s’en passer",
    how: "La question passe à un chat gratuit, et la réponse s’affiche là-bas, pas ici.",
    titleKeyed: "Un chat gratuit, même avec une clé",
    howKeyed:
      "Dans le chat avec l’IA, appuyez en haut sur «\u00a0IA\u00a0↗\u00a0», et la question passe au chat choisi ici.",
    addAnother: "Ajouter une clé",
    choose: "Quel chat utiliser\u00a0?",
    eachTime: "Choisir chaque fois",
    next: (name) =>
      name
        ? `${name} est choisi. Dans le chat avec l’IA, envoyez une question, puis appuyez en haut sur «\u00a0IA\u00a0↗\u00a0».`
        : "Dans le chat avec l’IA, envoyez une question, appuyez en haut sur «\u00a0IA\u00a0↗\u00a0» et choisissez un chat.",
    withKey: "Vous avez une clé\u00a0? Les réponses seront ici",
    whatKey: "Une clé est un code personnel donné par un service d’IA. Certaines sont gratuites.",
    keyNote: "La clé reste dans ce navigateur, et n’est envoyée qu’à son propre service.",
  },
};

// Three rows of two: the five chats, Gemini and Google side by side, and none in particular.
const CHATS: readonly (ExternalChatProviderId | null)[] = [
  "chatgpt",
  "claude",
  "geminiApp",
  "gemini",
  "groq",
  null,
];

export function KeyNote({ locale }: { readonly locale: Locale }): JSX.Element {
  return <p className="ai-key-note">{TEXTS[locale].keyNote}</p>;
}

interface FreeChatProps {
  readonly locale: Locale;
  readonly hasKey: boolean;
  readonly favorite: ExternalChatProviderId | null;
  readonly onFavoriteChange: (next: ExternalChatProviderId | null) => void;
}

export function FreeChat({
  locale,
  hasKey,
  favorite,
  onFavoriteChange,
}: FreeChatProps): JSX.Element {
  const texts = TEXTS[locale];
  return (
    <section className="free-chat" aria-labelledby="free-chat-title">
      <h4 id="free-chat-title">{hasKey ? texts.titleKeyed : texts.title}</h4>
      <p>{hasKey ? texts.howKeyed : texts.how}</p>
      {!hasKey && <p className="free-chat-choose">{texts.choose}</p>}
      <div className="free-chats" role="group" aria-label={texts.choose}>
        {CHATS.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={favorite === id}
            onClick={() => onFavoriteChange(id)}
          >
            {id ? EXTERNAL_CHAT_PROVIDERS[id].name : texts.eachTime}
          </button>
        ))}
      </div>
      {!hasKey && (
        <p className="free-chat-next" role="status">
          {texts.next(favorite && EXTERNAL_CHAT_PROVIDERS[favorite].name)}
        </p>
      )}
    </section>
  );
}

export function WhyKey({ locale }: { readonly locale: Locale }): JSX.Element {
  return (
    <>
      <h4 className="with-key">{TEXTS[locale].withKey}</h4>
      <p className="with-key-what">{TEXTS[locale].whatKey}</p>
    </>
  );
}

interface AddKeyRowProps {
  readonly locale: Locale;
  readonly isOpen: boolean;
  readonly onToggle: () => void;
}

/** With a key saved, the steps to add another are folded under this row. */
export function AddKeyRow({ locale, isOpen, onToggle }: AddKeyRowProps): JSX.Element {
  return (
    <div className="add-key md-disclosure">
      <button type="button" className="md-disclosure-btn" aria-expanded={isOpen} onClick={onToggle}>
        <span>{TEXTS[locale].addAnother}</span>
        <span className="md-chevron" aria-hidden="true" />
      </button>
    </div>
  );
}
