import { FormEvent, useState } from "react";
import { Mail, Phone, MapPin, Send, Clock } from "lucide-react";
import { apiFetch, errorMessage } from "../lib/api";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { SITE } from "../lib/site";

const FAQS = [
  { q: "How long does shipping take?", a: "Standard delivery takes 3-5 business days, and shipping is free on every order." },
  { q: "What is your return policy?", a: "We offer a 30-day return on unused items in their original packaging." },
  { q: "Do you ship internationally?", a: "Not yet. We currently deliver within Bangladesh only, and we're working on expanding." },
  { q: "How can I track my order?", a: "Open My orders after signing in to see each order's status. We also email you when your order is confirmed." },
  { q: "Which payment methods can I use?", a: "Payments are handled securely by SSLCommerz. You'll see every available method when you pay." },
];

export default function Contact() {
  useDocumentTitle("Contact us");
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [serverError, setServerError] = useState("");

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found: Record<string, string> = {};
    if (form.name.trim().length < 2) found.name = "Enter your name.";
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) found.email = "Enter a valid email address.";
    if (form.message.trim().length < 10) found.message = "Tell us a little more (at least 10 characters).";
    setErrors(found);
    if (Object.keys(found).length) return;

    setStatus("sending");
    setServerError("");
    try {
      await apiFetch("/contact", { method: "POST", body: JSON.stringify(form) });
      setStatus("sent");
      setForm({ name: "", email: "", subject: "", message: "" });
    } catch (err) {
      setServerError(errorMessage(err, "We couldn't send your message."));
      setStatus("error");
    }
  };

  const err = (k: string) => errors[k] && <small className="field-error">{errors[k]}</small>;

  return (
    <div className="page">
      <header className="page-head">
        <h1>Get in touch</h1>
        <p>Questions about an order or a product? We'd love to hear from you.</p>
      </header>

      <div className="contact-layout">
        <div className="contact-info">
          <div className="info-card">
            <Mail size={22} />
            <div>
              <h2>Email</h2>
              <p>We aim to reply within 24 hours.</p>
              <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
            </div>
          </div>
          <div className="info-card">
            <Phone size={22} />
            <div>
              <h2>Phone</h2>
              <p>{SITE.hours}</p>
              <a href={SITE.phoneHref}>{SITE.phoneDisplay}</a>
            </div>
          </div>
          <div className="info-card">
            <MapPin size={22} />
            <div>
              <h2>Visit us</h2>
              <p>{SITE.address}</p>
            </div>
          </div>
        </div>

        <section className="panel contact-form" aria-labelledby="msg-title">
          <h2 id="msg-title">Send us a message</h2>

          {status === "sent" ? (
            <div className="alert alert-success" role="status">
              <Clock size={18} /> Thanks, your message is on its way. We'll reply by email soon.
            </div>
          ) : (
            <form onSubmit={submit} noValidate>
              {status === "error" && (
                <div className="alert alert-error" role="alert">
                  {serverError}
                </div>
              )}
              <div className="field-row">
                <label className={`field ${errors.name ? "has-error" : ""}`}>
                  <span>Your name</span>
                  <input value={form.name} onChange={set("name")} autoComplete="name" aria-invalid={Boolean(errors.name)} />
                  {err("name")}
                </label>
                <label className={`field ${errors.email ? "has-error" : ""}`}>
                  <span>Email</span>
                  <input type="email" value={form.email} onChange={set("email")} autoComplete="email" aria-invalid={Boolean(errors.email)} />
                  {err("email")}
                </label>
              </div>
              <label className="field">
                <span>Subject (optional)</span>
                <input value={form.subject} onChange={set("subject")} maxLength={120} />
              </label>
              <label className={`field ${errors.message ? "has-error" : ""}`}>
                <span>Message</span>
                <textarea rows={6} value={form.message} onChange={set("message")} maxLength={3000} aria-invalid={Boolean(errors.message)} />
                {err("message")}
              </label>
              <button type="submit" className="btn btn-primary btn-lg" disabled={status === "sending"}>
                <Send size={18} /> {status === "sending" ? "Sending…" : "Send message"}
              </button>
            </form>
          )}
        </section>
      </div>

      <section className="faq" aria-labelledby="faq-title">
        <h2 id="faq-title">Frequently asked questions</h2>
        <div className="faq-list">
          {FAQS.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
