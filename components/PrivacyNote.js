export default function PrivacyNote() {
  return (
    <details className="privacy">
      <summary>Privacy: what happens to your information</summary>
      <ul>
        <li>
          <strong>Chat:</strong> what you type in "Apna Haq Janein" is sent to our server and then to Groq, the AI service that writes the answer. We do not store your chats in a database. Our hosting company (Vercel) and Groq may keep technical records under their own privacy policies.
        </li>
        <li>Please do not type your full name, phone number, address or ID number in the chat.</li>
        <li>
          <strong>Letters and files:</strong> they are made in your own browser and are not sent to our server. If you press "Open in Gmail" or "Share", they go to the service you choose.
        </li>
        <li>
          <strong>Misuse limits:</strong> to stop misuse we count messages per internet address for a short time, using a service called Upstash. Your message text is not stored there. Answers to the three example questions are saved for everyone, to make the app faster.
        </li>
        <li>
          <strong>Quick Exit</strong> leaves this page, but it cannot erase your browser history or your phone's call history. Use a private window if someone else can see your phone.
        </li>
      </ul>
    </details>
  );
}
