/**
 * What stands above the shared picker in this app, while no key is saved: first a box for whoever has
 * none, or finds getting one too much, and then why one would want a key. The picker has the same choice
 * of a free chat as a folded row under its steps, which was easy to miss; static/styles.css hides that
 * row, and the picker's own opening line, as long as this is shown (`.without-key`).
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
  readonly choose: string;
  readonly chosen: (name: string) => string;
  readonly withKey: string;
  readonly whatKey: string;
  readonly keyNote: string;
}

const TEXTS: Record<Locale, Texts> = {
  he: {
    title: "אין לך מפתח, או שזה מסובך? אפשר גם בלי",
    how: "השאלה עוברת לצ'אט חינמי, והתשובה מופיעה שם ולא כאן.",
    choose: "באיזה צ'אט להשתמש?",
    chosen: (name) => `נבחר ${name}. בשיחה עם ה-AI שולחים שאלה, ואז לוחצים למעלה על ״AI ↗״.`,
    withKey: "יש לך מפתח? התשובות יופיעו כאן",
    whatKey: "מפתח הוא קוד אישי ששירות AI נותן לך, ויש גם בחינם.",
    keyNote: "המפתח נשמר רק בדפדפן הזה, ונשלח רק לשירות שלו.",
  },
  en: {
    title: "No key, or is it too complicated? You can do without",
    how: "Your question goes to a free chat, and the answer is there, not here.",
    choose: "Which chat to use?",
    chosen: (name) =>
      `${name} is chosen. In the chat with the AI send a question, then tap “AI ↗” at its top.`,
    withKey: "Have a key? The answers will be here",
    whatKey: "A key is a personal code that an AI service gives you. Some are free.",
    keyNote: "The key is kept only in this browser, and is sent only to its own service.",
  },
  fr: {
    title: "Pas de clé, ou trop compliqué ? On peut s’en passer",
    how: "La question passe à un chat gratuit, et la réponse s’affiche là-bas, pas ici.",
    choose: "Quel chat utiliser ?",
    chosen: (name) =>
      `${name} est choisi. Dans le chat avec l’IA, envoyez une question, puis appuyez en haut sur « IA ↗ ».`,
    withKey: "Vous avez une clé ? Les réponses seront ici",
    whatKey: "Une clé est un code personnel donné par un service d’IA. Certaines sont gratuites.",
    keyNote: "La clé reste dans ce navigateur, et n’est envoyée qu’à son propre service.",
  },
};

const CHATS = Object.values(EXTERNAL_CHAT_PROVIDERS);

export function KeyNote({ locale }: { readonly locale: Locale }): JSX.Element {
  return <p className="ai-key-note">{TEXTS[locale].keyNote}</p>;
}

interface WithoutKeyProps {
  readonly locale: Locale;
  readonly favorite: ExternalChatProviderId | null;
  /** A second tap on the chosen chat takes the choice back. */
  readonly onFavoriteChange: (next: ExternalChatProviderId | null) => void;
}

export function WithoutKey({ locale, favorite, onFavoriteChange }: WithoutKeyProps): JSX.Element {
  const texts = TEXTS[locale];
  return (
    <>
      <section className="no-key" aria-labelledby="no-key-title">
        <h4 id="no-key-title">{texts.title}</h4>
        <p>{texts.how}</p>
        <p id="no-key-choose">{texts.choose}</p>
        <div className="no-key-chats" role="group" aria-labelledby="no-key-choose">
          {CHATS.map(({ id, name }) => (
            <button
              key={id}
              type="button"
              aria-pressed={favorite === id}
              onClick={() => onFavoriteChange(favorite === id ? null : id)}
            >
              {name}
            </button>
          ))}
        </div>
        <p className="no-key-chosen" role="status">
          {favorite && texts.chosen(EXTERNAL_CHAT_PROVIDERS[favorite].name)}
        </p>
      </section>
      <h4 className="with-key">{texts.withKey}</h4>
      <p className="with-key-what">{texts.whatKey}</p>
    </>
  );
}
