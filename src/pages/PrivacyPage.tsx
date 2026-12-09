import type { ReactNode } from "react";
import { Container } from "../components/Layout";
import { useI18n } from "../i18n";

// Privacy Policy as supplied by Argent Systems (English only).
const UPDATED = "9 December 2026";
const EMAIL = "info@argent.software";
const SITE = "https://argent.software";

const Mail = () => <a href={`mailto:${EMAIL}`}>{EMAIL}</a>;
const List = ({ items }: { items: ReactNode[] }) => <ul className="list-disc pl-6 space-y-1">{items.map((x, i) => <li key={i}>{x}</li>)}</ul>;

const sections: { title: string; body: ReactNode }[] = [
  { title: "Introduction", body: <>
    <p>Argent Systems ("we", "us" or "our") respects your privacy and is committed to protecting your personal data.</p>
    <p>This Privacy Policy explains how information may be collected, used and protected when you visit our website at <a href={SITE}>{SITE.replace("https://", "")}</a> or the Argent app at <a href="https://argent-software.vercel.app">argent-software.vercel.app</a>, or contact us.</p>
    <p>We aim to handle personal information responsibly and in accordance with applicable data protection legislation, including the General Data Protection Regulation (EU) 2016/679 (GDPR).</p>
    <p>Argent Systems is currently an independent project and is not a registered legal business.</p>
  </> },
  { title: "Information We Collect", body: <>
    <p>Depending on how you interact with our website, we may collect:</p>
    <h3>Information you provide voluntarily</h3>
    <List items={["Your name, if provided.", "Your email address.", "Information included in messages or enquiries.", "Any other information you voluntarily submit through our website."]} />
    <h3>Technical information</h3>
    <p>When you visit our website, certain technical information may be processed by our hosting or infrastructure providers, including:</p>
    <List items={["IP address.", "Browser type and version.", "Device and operating system information.", "Pages visited.", "Date and time of access.", "Basic security and diagnostic information."]} />
    <p>The information actually collected depends on the website infrastructure and services in use.</p>
  </> },
  { title: "Using the Argent App", body: <>
    <p>Argent is a training platform that banks provide to their own staff. When your employer gives you an account, we process:</p>
    <List items={[
      "Account details: your name, email address, job title, department and role (employee or manager), and a password stored only as a secure hash by our authentication provider.",
      "Training records: your answers to simulations, scores, rubric feedback, experience points and when each attempt was made.",
      "Company settings chosen by your employer, such as branding, enabled modules and the number of accounts.",
    ]} />
    <p>Your own results are visible to you. Managers of your bank can see the results of their team. Colleagues see only experience-point totals on the leaderboard, never your answers. People at other banks cannot see your data.</p>
    <p>For account and training data, your employer decides why it is used and acts as the controller; Argent Systems processes it on their behalf. Scores support learning and must not be used as the basis for employment decisions.</p>
    <p>The public demo needs no account. It uses a temporary anonymous session, and answers given in the demo are stored with fictional demo banks.</p>
    <p>The app saves your sign-in session and language choice in your browser. This storage is essential for the app to work and is not used for tracking.</p>
  </> },
  { title: "How We Use Information", body: <>
    <p>Information may be used for the following purposes:</p>
    <List items={["Responding to enquiries and messages.", "Communicating with visitors.", "Providing information about Argent Systems.", "Maintaining and improving our website.", "Protecting website security and preventing misuse.", "Meeting applicable legal obligations."]} />
    <p>We do not sell personal information to third parties.</p>
  </> },
  { title: "Legal Basis for Processing", body: <>
    <p>Where personal data is processed, we rely on an applicable legal basis under Article 6 of the GDPR.</p>
    <p>Depending on the circumstances, this may include:</p>
    <List items={[
      <><strong>Legitimate interests:</strong> Operating and securing our website, responding to relevant enquiries and managing communications.</>,
      <><strong>Consent:</strong> Where consent is required, including for certain non-essential cookies or optional communications.</>,
      <><strong>Pre-contractual steps:</strong> Where processing is necessary to respond to a request or take steps requested before entering into an agreement.</>,
      <><strong>Legal obligations:</strong> Where processing is necessary to comply with applicable law.</>,
    ]} />
  </> },
  { title: "Cookies and Similar Technologies", body: <>
    <p>Our website may use cookies or similar technologies to support essential functionality, security and performance.</p>
    <p>Where non-essential cookies or tracking technologies are used, consent will be requested where required by applicable law.</p>
    <p>You can also manage cookies through your browser settings.</p>
  </> },
  { title: "Sharing Information", body: <>
    <p>We do not sell or rent personal data.</p>
    <p>Information may be processed by third-party service providers where necessary to operate our website, including:</p>
    <List items={[
      "Website hosting providers: Vercel Inc. hosts the website and app.",
      "Cloud infrastructure providers: Supabase Inc. provides the database and sign-in service that store account and training data.",
      "Email and communication services.",
      "Website security and technical support providers.",
    ]} />
    <p>These providers may process information on our behalf and are expected to apply appropriate safeguards.</p>
    <p>We may also disclose information where required by law or where necessary to protect our legal rights.</p>
  </> },
  { title: "International Data Transfers", body: <>
    <p>Where personal data is transferred outside the European Economic Area, appropriate safeguards will be applied in accordance with applicable data protection legislation.</p>
    <p>These may include European Commission adequacy decisions or Standard Contractual Clauses, where applicable.</p>
  </> },
  { title: "Data Retention", body: <>
    <p>Information is retained only for as long as reasonably necessary for the purpose for which it was collected, unless a longer period is required or permitted by law.</p>
    <p>The retention period may depend on the nature of the information, the purpose of processing and applicable legal requirements.</p>
  </> },
  { title: "Your Privacy Rights", body: <>
    <p>Where applicable under the GDPR, you may have the right to:</p>
    <List items={["Access personal data held about you.", "Request correction of inaccurate information.", "Request deletion of your personal data.", "Request restriction of processing.", "Request data portability.", "Object to certain types of processing.", "Withdraw consent where processing is based on consent."]} />
    <p>To make a privacy-related enquiry or request, contact: <Mail /></p>
    <p>We may need to verify your identity before responding to certain requests.</p>
  </> },
  { title: "Complaints", body: <>
    <p>If you believe your personal data has been processed unlawfully, you may lodge a complaint with the relevant data protection supervisory authority.</p>
    <p>In Lithuania, the supervisory authority is the State Data Protection Inspectorate (Valstybinė duomenų apsaugos inspekcija), <a href="https://vdai.lrv.lt/en/" target="_blank" rel="noreferrer">vdai.lrv.lt/en</a>.</p>
    <p>You may also contact the supervisory authority in your country of habitual residence, place of work or the place of the alleged infringement, where applicable.</p>
  </> },
  { title: "Data Security", body: <>
    <p>We take reasonable technical and organisational measures to protect information against unauthorised access, alteration, disclosure, loss or destruction.</p>
    <p>However, no method of internet transmission or electronic storage can be guaranteed to be completely secure.</p>
  </> },
  { title: "Third-Party Websites", body: <>
    <p>Our website may contain links to external websites or services.</p>
    <p>We are not responsible for the privacy practices or content of third-party websites. We recommend reviewing their privacy policies before providing personal information.</p>
  </> },
  { title: "Changes to This Privacy Policy", body: <>
    <p>We may update this Privacy Policy from time to time to reflect changes to our website, services or applicable legal requirements.</p>
    <p>The latest version will be published on our website, together with its most recent update date.</p>
  </> },
  { title: "Contact", body: <>
    <p>For questions about this Privacy Policy or how information is handled, contact:</p>
    <p>Argent Systems<br />Website: <a href={SITE}>{SITE.replace("https://", "")}</a><br />Email: <Mail /></p>
  </> },
];

export function PrivacyPage() {
  const { locale } = useI18n();
  return (
    <Container className="py-10">
      <article className="mx-auto max-w-3xl card p-6 sm:p-10 legal" lang="en">
        <h1 className="font-display text-3xl sm:text-4xl">Privacy Policy</h1>
        <p className="mt-2 text-sm text-ink-muted">Last updated: {UPDATED}</p>
        {locale === "lt" && <p className="mt-3 text-sm text-ink-muted">Privatumo politika pateikiama anglų kalba.</p>}
        <ol className="mt-8 space-y-8">
          {sections.map((s, i) => (
            <li key={s.title} className="space-y-3">
              <h2 className="font-display text-xl text-navy">{i + 1}. {s.title}</h2>
              {s.body}
            </li>
          ))}
        </ol>
      </article>
    </Container>
  );
}
