"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";

import { ArrowLeftIcon, ArrowRightIcon, Button, buttonClassName, CheckIcon, Dialog, Textarea } from "@/components/ds";
import { upcomingConsultationSlots } from "@/features/appointments/consultation-slots";
import { shouldHideDoctorFromPatientRecommendations, sortRecommendedDoctors } from "@/features/appointments/doctor-ranking";
import { Chip, DoctorAvatar, doctorTitle, Skeleton } from "@/features/patient/blocks";
import { BankTransferPaymentPanel } from "@/features/payments/bank-transfer-payment-panel";
import { RepricingConsent, requiresRepricingConsent } from "@/features/referral-program/repricing-consent";
import { RewardSelector } from "@/features/referral-program/reward-selector";
import { useInvalidateReferralProgram } from "@/features/referral-program/use-referral-program";
import { appointmentsApi, paymentsApi, profilesApi } from "@/lib/api/endpoints";
import { useCurrentUser } from "@/lib/auth/use-auth";
import type { PatientProfile, Payment, PaymentInitiation, PaymentStatus, ProviderDoctor } from "@/lib/types/backend";
import { getFriendlyErrorMessage } from "@/lib/ui/error-copy";
import { useFormDraft } from "@/lib/use-form-draft";
import { cn } from "@/lib/utils";

import { canConsultNow, CONSULTATION_FROM, dayTimeLabel } from "./booking-utils";

// The Figma Details, Payment and Confirmed steps, built on the existing booking API:
// - Consultations are online chats in Messages (no video), so there is no consultation-type choice.
// - The server prices the booking and chooses Paystack or bank transfer, so there is no
//   payment-method choice and no fee breakdown; the exact amount is shown before paying.
// - Rewards and repricing consent work as on the existing booking page.

const NOW = "now";
const SLOT_PAGE = 8;
const MAX_SLOTS = 32;
const CHECKOUT_KEY = "caretekk:find-care:checkout";
const CHECKOUT_TTL_MS = 2 * 60 * 60 * 1000;
const WAITING_TRANSFER: PaymentStatus[] = ["awaiting_transfer", "transfer_submitted", "awaiting_manual_verification"];
const UNSUCCESSFUL: PaymentStatus[] = ["failed", "cancelled", "rejected"];

/** What a Paystack checkout needs to show "Confirmed" when Paystack sends the patient back. */
type StoredCheckout = { appointmentId: number; paymentId: number; doctorId: number; doctorName: string; scheduledAt: string; savedAt: number };

function saveCheckout(checkout: Omit<StoredCheckout, "savedAt">) {
  try {
    window.sessionStorage.setItem(CHECKOUT_KEY, JSON.stringify({ ...checkout, savedAt: Date.now() }));
  } catch {
    // Storage can be unavailable (private mode); the booking still shows in My care.
  }
}

function readCheckout(): StoredCheckout | null {
  if (typeof window === "undefined") return null;
  try {
    const value = JSON.parse(window.sessionStorage.getItem(CHECKOUT_KEY) ?? "null") as StoredCheckout | null;
    return value && Date.now() - value.savedAt < CHECKOUT_TTL_MS ? value : null;
  } catch {
    return null;
  }
}

function clearCheckout() {
  try {
    window.sessionStorage.removeItem(CHECKOUT_KEY);
  } catch {
    // Nothing to clear.
  }
}

export function reference(appointmentId: number) {
  return `CTK-${appointmentId}`;
}

// ---------- pieces ----------

function ListIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className={className}>
      <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
    </svg>
  );
}

function WalletIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M19 20H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2Z" />
      <path d="M16.5 14a.5.5 0 1 1 0-1 .5.5 0 0 1 0 1Z" fill="currentColor" />
      <path d="M18 7V5.6a2 2 0 0 0-2.5-1.9l-11 2.9A2 2 0 0 0 3 8.5V9" />
    </svg>
  );
}

function CheckCircleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="m7 12.5 3 3 7-7" />
      <circle cx="12" cy="12" r="10" />
    </svg>
  );
}

const steps = [
  { label: "Details", icon: ListIcon },
  { label: "Payment", icon: WalletIcon },
  { label: "Confirmed", icon: CheckCircleIcon },
];

function BookingSteps({ current }: { current: 0 | 1 | 2 }) {
  return (
    <ol aria-label="Booking steps" className="grid w-full grid-cols-3 gap-1 rounded-full border border-grey-200 bg-white p-1.5 sm:flex sm:w-fit sm:max-w-full sm:flex-wrap sm:gap-6 sm:rounded-[20px] sm:p-3.5 sm:px-7">
      {steps.map((step, index) => {
        const Icon = step.icon;
        return (
          <li
            key={step.label}
            aria-current={index === current ? "step" : undefined}
            className={cn(
              "type-card-title inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full px-2 max-sm:text-sm! sm:gap-2.5 sm:px-5",
              index <= current ? "bg-primary-500 text-white" : "text-primary-500",
            )}
          >
            {step.label}
            <Icon className="size-4 shrink-0 max-[359px]:hidden sm:size-5" />
          </li>
        );
      })}
    </ol>
  );
}

function Summary({ doctor, name, time }: { doctor?: ProviderDoctor; name: string; time: string | null }) {
  return (
    <aside aria-label="Booking summary" className="grid content-start gap-4 rounded-[20px] border border-grey-200 bg-white p-4 max-lg:order-first sm:gap-6 sm:p-8">
      <div className="flex items-center gap-4">
        <DoctorAvatar name={name} imageUrl={doctor?.profile_image_url} />
        <div className="min-w-0">
          <p className="font-manrope text-lg font-bold leading-6 text-black-500">{name}</p>
          <p className="type-helper-text text-grey-400">{doctor?.specialties[0]?.name ?? "General practice"}</p>
        </div>
      </div>
      <dl className="type-input-text grid gap-4">
        {[
          ["Consultation", "Online chat"],
          ["Time", time ?? "Not chosen yet"],
        ].map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4">
            <dt className="text-grey-500">{label}</dt>
            <dd className="text-right text-black-500">{value}</dd>
          </div>
        ))}
        <div className="flex justify-between gap-4 border-t border-grey-200 pt-4">
          <dt className="text-grey-500">Fee</dt>
          <dd className="text-right text-black-500">From {CONSULTATION_FROM}</dd>
        </div>
      </dl>
      <p className="type-helper-text text-grey-400">The exact amount, including any reward, is shown before you pay.</p>
    </aside>
  );
}

function Panel({ children, className }: { children: React.ReactNode; className?: string }) {
  return <section className={cn("grid content-start gap-6 rounded-[20px] border border-grey-200 bg-white p-4 sm:gap-8 sm:p-8", className)}>{children}</section>;
}

function Message({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="grid justify-items-center gap-4 rounded-[20px] border border-grey-200 bg-white px-6 py-16 text-center">
      <p className="type-section-heading text-black">{title}</p>
      <div className="type-input-text max-w-md text-grey-500">{children}</div>
      {action}
    </div>
  );
}

function ConfirmedDialog({ appointmentId, onClose }: { appointmentId: number; onClose: () => void }) {
  return (
    <Dialog
      open
      onClose={onClose}
      icon={CheckIcon}
      title="Booking Confirmed"
      description={`Reference ${reference(appointmentId)}. You can follow it in My care.`}
    >
      <div className="grid w-full gap-4">
        {/* Consultations run in Messages, where the patient tells the doctor they're ready. */}
        <Link href="/messages" className={buttonClassName({ className: "w-full" })}>
          Join waiting room
        </Link>
        <Link href="/appointments" className={buttonClassName({ variant: "secondary", className: "w-full" })}>
          View in my care
        </Link>
      </div>
    </Dialog>
  );
}

// ---------- returning from Paystack ----------

function PaystackReturn({ checkout, doctor }: { checkout: StoredCheckout | null; doctor?: ProviderDoctor }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [startedAt] = useState(() => Date.now());
  const payment = useQuery({
    queryKey: ["payments", checkout?.paymentId],
    queryFn: () => paymentsApi.detail(checkout!.paymentId),
    enabled: Boolean(checkout),
    // Paystack tells the server separately, so keep checking for a short while.
    refetchInterval: (query) => {
      const status = (query.state.data as Payment | undefined)?.status;
      return (!status || status === "pending") && query.state.dataUpdateCount < 40 ? 3000 : false;
    },
  });
  const retry = useMutation({
    mutationFn: () => paymentsApi.retry(checkout!.paymentId),
    onSuccess: (data) => {
      if (data.authorization_url) window.location.assign(data.authorization_url);
    },
  });
  const status = payment.data?.status;

  if (!checkout) {
    return (
      <Message
        title="We couldn’t find this checkout"
        action={
          <Link href="/appointments" className={buttonClassName({ size: "compact" })}>
            Go to My care
          </Link>
        }
      >
        If you paid, your consultation will show in My care once the payment is confirmed.
      </Message>
    );
  }

  const time = dayTimeLabel(checkout.scheduledAt);
  let body: React.ReactNode;
  if (status === "success") {
    body = null;
  } else if (status && UNSUCCESSFUL.includes(status)) {
    body = (
      <Message
        title="Payment didn’t go through"
        action={
          <div className="flex flex-wrap justify-center gap-3">
            <Button type="button" size="compact" disabled={retry.isPending} onClick={() => retry.mutate()}>
              {retry.isPending ? "Opening payment…" : "Try again"}
            </Button>
            <Link href="/find-care" className={buttonClassName({ variant: "secondary", size: "compact" })}>
              Back to Find care
            </Link>
          </div>
        }
      >
        Your consultation with {checkout.doctorName} isn’t confirmed yet. No money was taken for it.
        {retry.error ? <p className="mt-3 text-danger-500">{getFriendlyErrorMessage(retry.error, "payments")}</p> : null}
      </Message>
    );
  } else if (payment.isError || (status === "pending" && payment.dataUpdatedAt - startedAt > 110_000)) {
    body = (
      <Message
        title="Still confirming your payment"
        action={
          <Link href="/appointments" className={buttonClassName({ size: "compact" })}>
            Go to My care
          </Link>
        }
      >
        This can take a few minutes. Your consultation will show as confirmed in My care once it’s through.
      </Message>
    );
  } else {
    body = (
      <Message title="Confirming your payment…">
        <span aria-live="polite">Hold on while we check with Paystack. This usually takes a few seconds.</span>
      </Message>
    );
  }

  return (
    <div className="grid gap-4 sm:gap-[30px] lg:mt-5">
      <BookingSteps current={status === "success" ? 2 : 1} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,450px)]">
        {body ?? <Message title="Booking confirmed">Reference {reference(checkout.appointmentId)}.</Message>}
        <Summary doctor={doctor} name={checkout.doctorName} time={time} />
      </div>
      {status === "success" ? (
        <ConfirmedDialog
          appointmentId={checkout.appointmentId}
          onClose={() => {
            clearCheckout();
            void queryClient.invalidateQueries({ queryKey: ["appointments"] });
            router.push("/appointments");
          }}
        />
      ) : null}
    </div>
  );
}

// ---------- the booking steps ----------

export function BookConsultation() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const invalidateReferralProgram = useInvalidateReferralProgram();
  const user = useCurrentUser().data;
  const doctorId = Number(searchParams.get("doctor"));
  const returning = searchParams.get("checkout") === "return";
  const [checkout] = useState(readCheckout);

  const [step, setStep] = useState<"details" | "payment">("details");
  const [slot, setSlot] = useState<string | null>(null);
  const [slotCount, setSlotCount] = useState(SLOT_PAGE);
  const [reason, setReason] = useState("");
  const [rewardId, setRewardId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [repriced, setRepriced] = useState<PaymentInitiation | null>(null);
  const [transfer, setTransfer] = useState<PaymentInitiation | null>(null);
  const [bookedId, setBookedId] = useState<number | null>(null);

  const doctors = useQuery({
    queryKey: ["appointments", "available-doctors"],
    queryFn: () => appointmentsApi.availableDoctors({ page_size: 50 }),
  });
  const profile = useQuery({ queryKey: ["profile", "me", "patient"], queryFn: () => profilesApi.me<PatientProfile>() });
  // Only doctors the patient could pick in Find care (no test profiles, nobody unavailable).
  const doctor = useMemo(
    () =>
      sortRecommendedDoctors((doctors.data?.results ?? []).filter((item) => !shouldHideDoctorFromPatientRecommendations(item))).find(
        (item) => item.id === (returning ? checkout?.doctorId : doctorId),
      ),
    [checkout?.doctorId, doctorId, doctors.data, returning],
  );

  // Bank transfer details stay for two hours, so patients can leave to make the transfer and come back.
  const transferDraft = useFormDraft({
    key: user?.id ? `caretekk:draft:bank-transfer:find-care:${user.id}` : null,
    value: transfer,
    enabled: Boolean(transfer),
    restoreEnabled: true,
    expiresInMs: CHECKOUT_TTL_MS,
    onRestore: (draft) => {
      if (draft?.appointment_id) {
        setTransfer(draft);
        setBookedId(draft.appointment_id);
        setStep("payment");
      }
    },
    isSignificant: (draft) => Boolean(draft?.provider === "bank_transfer" && draft.bank_transfer),
  });
  const transferPayment = useQuery({
    queryKey: ["payments", transfer?.payment_id],
    queryFn: () => paymentsApi.detail(transfer!.payment_id),
    enabled: Boolean(transfer),
    refetchInterval: (query) => {
      const status = (query.state.data as Payment | undefined)?.status;
      return !status || WAITING_TRANSFER.includes(status) ? 12000 : false;
    },
  });
  const submitTransfer = useMutation({
    mutationFn: paymentsApi.submitTransfer,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["payments", transfer?.payment_id] }),
  });
  const transferStatus = transferPayment.data?.status ?? transfer?.status;

  const now = new Date();
  const consultNow = doctor ? canConsultNow(doctor, now) : false;
  const slots = useMemo(() => (doctor ? upcomingConsultationSlots(doctor.unavailable_consultation_slots, new Date(), MAX_SLOTS) : []), [doctor]);
  const timeLabel = slot === NOW ? "Now" : slot ? dayTimeLabel(slot) : null;
  const name = doctorTitle(doctor?.display_name);

  const book = useMutation({
    mutationFn: appointmentsApi.book,
    onMutate: () => setError(""),
    onSuccess: ({ appointment, payment }) => {
      setBookedId(appointment.id);
      void queryClient.invalidateQueries({ queryKey: ["appointments"] });
      // A reward may have been spent.
      invalidateReferralProgram();
      if (payment.provider === "bank_transfer") {
        setTransfer(payment);
        return;
      }
      if (!payment.authorization_url) {
        setError((payment as PaymentInitiation & { detail?: string }).detail || "We couldn’t start the payment. Please try again.");
        return;
      }
      saveCheckout({ appointmentId: appointment.id, paymentId: payment.payment_id, doctorId: doctor!.id, doctorName: name, scheduledAt: appointment.scheduled_at });
      // Never send the patient to pay a different amount than they last saw without asking.
      if (requiresRepricingConsent(payment)) {
        setRepriced(payment);
        return;
      }
      window.location.assign(payment.authorization_url);
    },
    onError: (bookError) => setError(getFriendlyErrorMessage(bookError, "payments") || "We couldn’t start the payment. Please try again."),
  });

  function pay() {
    if (!doctor || !slot || book.isPending || bookedId) return;
    book.mutate({
      doctor: doctor.id,
      scheduled_at: slot === NOW ? new Date().toISOString() : slot,
      reason: reason.trim(),
      notes: "",
      callback_url: `${window.location.origin}/find-care/book?checkout=return`,
      ...(rewardId ? { reward_id: rewardId } : {}),
    });
  }

  if (returning) return <PaystackReturn checkout={checkout} doctor={doctor} />;

  if (doctors.isLoading || profile.isLoading) {
    return (
      <div className="grid gap-[30px] lg:mt-5" aria-busy="true" aria-label="Loading booking">
        <Skeleton className="h-[68px] w-[min(100%,496px)] rounded-[20px]" />
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,450px)]">
          <Skeleton className="h-[480px] rounded-[20px]" />
          <Skeleton className="h-[280px] rounded-[20px]" />
        </div>
      </div>
    );
  }

  const backToFindCare = (
    <Link href="/find-care" className={buttonClassName({ size: "compact" })}>
      Back to Find care
    </Link>
  );
  if (doctors.isError) {
    return (
      <Message title="This doctor could not load" action={<Button type="button" size="compact" variant="secondary" onClick={() => doctors.refetch()}>Try again</Button>}>
        {getFriendlyErrorMessage(doctors.error, "appointments")}
      </Message>
    );
  }
  if (!doctor && !transfer) {
    return (
      <Message title="This doctor can’t be booked right now" action={backToFindCare}>
        They may have gone offline. Choose another doctor in Find care.
      </Message>
    );
  }
  if (profile.data && !profile.data.profile_complete) {
    return (
      <Message
        title="Complete your profile to book"
        action={
          <Link href="/profile" className={buttonClassName({ size: "compact" })}>
            Update profile
          </Link>
        }
      >
        Doctors need your name, phone, date of birth, gender, state and LGA before a consultation.
      </Message>
    );
  }

  const transferConfirmed = transferStatus === "success";

  return (
    <div className="grid gap-4 sm:gap-[30px] lg:mt-5">
      <BookingSteps current={transferConfirmed ? 2 : step === "details" ? 0 : 1} />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,450px)]">
        {step === "details" ? (
          <Panel>
            <fieldset className="grid gap-5">
              <legend className="type-section-heading mb-4 text-black sm:mb-5">Pick a time</legend>
              <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-2.5">
                {consultNow ? (
                  <Chip selected={slot === NOW} onClick={() => setSlot(NOW)}>
                    Now
                  </Chip>
                ) : null}
                {slots.slice(0, slotCount).map((value) => (
                  <Chip key={value} selected={slot === value} onClick={() => setSlot(value)}>
                    {dayTimeLabel(value, now)}
                  </Chip>
                ))}
              </div>
              {slotCount < slots.length ? (
                <button
                  type="button"
                  onClick={() => setSlotCount((count) => count + SLOT_PAGE)}
                  className="type-card-title w-fit rounded-[4px] text-primary-500 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus"
                >
                  Show later times
                </button>
              ) : null}
              <p className="type-helper-text text-grey-400">Times are in Lagos time. Consultations run from 8 AM to 6 PM.</p>
            </fieldset>

            <div className="grid gap-5">
              <label htmlFor="booking-reason" className="type-section-heading text-black">
                What brings you in?
              </label>
              <Textarea
                id="booking-reason"
                value={reason}
                maxLength={1000}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Describe your symptoms or what you need help with."
                className="min-h-[140px] sm:min-h-[210px]"
              />
            </div>

            <Button type="button" className="w-full" disabled={!slot || !reason.trim()} onClick={() => setStep("payment")}>
              Continue to payment
              <ArrowRightIcon className="size-6!" />
            </Button>
          </Panel>
        ) : (
          <Panel>
            <div className="grid gap-2">
              <h2 className="type-section-heading text-black">Payment</h2>
              <p className="type-helper-text text-grey-500">
                {transfer ? "Pay by bank transfer, then upload your receipt so we can confirm it." : "Continue to pay securely. You’ll see the exact amount before you pay."}
              </p>
            </div>

            {transfer ? (
              <BankTransferPaymentPanel
                payment={{ ...transfer, status: transferStatus ?? transfer.status }}
                isSubmitting={submitTransfer.isPending}
                submitted={submitTransfer.isSuccess || transferStatus === "transfer_submitted" || transferStatus === "awaiting_manual_verification"}
                error={submitTransfer.error ? getFriendlyErrorMessage(submitTransfer.error, "payments") : null}
                onSubmit={(proofFile) => submitTransfer.mutate({ paymentId: transfer.payment_id, proofFile })}
              />
            ) : repriced ? (
              <RepricingConsent
                payment={repriced}
                serviceLabel="Consultation"
                onContinue={() => {
                  const url = repriced.authorization_url;
                  setRepriced(null);
                  if (url) window.location.assign(url);
                }}
                onCancel={() => {
                  setRepriced(null);
                  clearCheckout();
                  setError("Payment not started. Your booking is waiting in My care until it’s paid.");
                }}
              />
            ) : (
              <>
                <RewardSelector
                  serviceType="appointment"
                  serviceLabel="Consultation"
                  selectedRewardId={rewardId}
                  onSelect={setRewardId}
                  disabled={book.isPending || Boolean(bookedId)}
                />
                {error ? (
                  <p role="alert" className="type-helper-text rounded-[12px] bg-warning-50 px-4 py-3 text-warning-700">
                    {error}
                    {bookedId ? (
                      <>
                        {" "}
                        <Link href="/appointments" className="font-semibold underline">
                          Go to My care
                        </Link>
                      </>
                    ) : null}
                  </p>
                ) : null}
                {bookedId ? null : (
                  <div className="grid gap-3 sm:grid-cols-[auto_minmax(0,1fr)]">
                    <Button type="button" variant="secondary" disabled={book.isPending} onClick={() => setStep("details")}>
                      <ArrowLeftIcon className="size-6!" />
                      Back
                    </Button>
                    <Button type="button" disabled={book.isPending} onClick={pay}>
                      {book.isPending ? "Starting payment…" : "Continue to pay"}
                      <ArrowRightIcon className="size-6!" />
                    </Button>
                  </div>
                )}
              </>
            )}
          </Panel>
        )}
        <Summary doctor={doctor} name={doctor ? name : "Your doctor"} time={timeLabel ?? (transfer ? "Booked" : null)} />
      </div>
      {transferConfirmed && bookedId ? (
        <ConfirmedDialog
          appointmentId={bookedId}
          onClose={() => {
            transferDraft.clearDraft();
            setTransfer(null);
            void queryClient.invalidateQueries({ queryKey: ["appointments"] });
            router.push("/appointments");
          }}
        />
      ) : null}
    </div>
  );
}
