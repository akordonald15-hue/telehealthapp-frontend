import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { publicPageMetadata } from "@/app/site-metadata";
import { isPrivacyPolicyPublished } from "@/features/privacy/release";

export const metadata: Metadata = publicPageMetadata({
  title: "Data deletion requests",
  description: "How to ask Caretekk to delete account or personal information, how we verify requests, and why some care or financial records may need to be retained.",
  path: "/privacy/deletion",
});

export default function DeletionInstructions() {
  if (!isPrivacyPolicyPublished()) notFound();
  return <main className="mx-auto max-w-3xl space-y-6 px-6 py-12 leading-7 text-slate-900">
    <h1 className="text-3xl font-semibold">Data deletion requests</h1>
    <p>To request deletion of information held by CARETEKK HEALTH TECHNOLOGIES LTD (RC 9558685), email <a href="mailto:info@caretekk.com?subject=Caretekk%20data%20deletion%20request" className="underline">info@caretekk.com</a> with the subject <strong>Caretekk data deletion request</strong>. Donald is the primary privacy-request handler.</p>
    <h2 className="text-xl font-semibold">What to include</h2>
    <ol className="list-decimal space-y-2 pl-6">
      <li>The account email address or telephone number associated with your information.</li>
      <li>Whether you want account closure, deletion of particular information, or a communication channel disconnected.</li>
      <li>A safe way to contact you.</li>
    </ol>
    <p>Do not send passwords, full payment-card details or unnecessary medical information. If additional identity or authority evidence is needed, we will explain how to provide it securely.</p>
    <h2 className="text-xl font-semibold">How we handle the request</h2>
    <p>Requests are handled manually. We verify identity proportionately, assess the requested records and review any information that must be retained. A request made for someone else, including a child, does not automatically establish authority to access or erase their records.</p>
    <p>We aim to acknowledge requests within <strong>two working days</strong>. This is an acknowledgement target, not the legal deadline for completing every request. Completion depends on verification, scope, applicable requirements and any records that must be retained. We will explain the outcome and relevant retention reasons or criteria.</p>
    <h2 className="text-xl font-semibold">Records that may remain</h2>
    <p>Some clinical, accounting, security or dispute-related records may need to remain after account closure. Retention is assessed for the purpose and applicable obligations; there is no universal deletion period for all medical records. We do not promise automatic or immediate deletion from every system, backup or service provider.</p>
    <h2 className="text-xl font-semibold">WhatsApp and other copies</h2>
    <p>Deleting a WhatsApp chat, removing an app or using UNLINK does not itself erase care or payment records held by Caretekk. Use the request process above. Information held separately by Meta/WhatsApp or another provider is also subject to that provider’s own processes and applicable obligations.</p>
    <p><Link href="/privacy" prefetch={false} className="underline">Read the general privacy policy</Link></p>
    <p><Link href="/privacy/advertising" prefetch={false} className="underline">Advertising privacy and preferences</Link></p>
  </main>;
}
