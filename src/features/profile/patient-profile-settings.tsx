"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { NotificationPreferencesPanel } from "@/features/notifications/preferences";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import type { ComponentType, FormEvent, ReactNode } from "react";

import {
  ArrowRightIcon,
  Button,
  Field,
  GiftLineIcon,
  GoogleDocsIcon,
  HealthcareIcon,
  Input,
  LogOutIcon,
  MailIcon,
  MapPinIcon,
  NavArrowRightIcon,
  Select,
  SettingsLineIcon,
  Textarea,
  UserIcon,
} from "@/components/ds";
import { authApi, profilesApi } from "@/lib/api/endpoints";
import { useLogout } from "@/lib/auth/use-auth";
import { NIGERIA_STATE_LGAS, NIGERIA_STATES } from "@/lib/nigeria-locations";
import type { PatientProfile, User } from "@/lib/types/backend";
import { getFriendlyErrorMessage } from "@/lib/ui/error-copy";
import { useFormDraft } from "@/lib/use-form-draft";
import { cn } from "@/lib/utils";

// Patient "Profile & Settings", built to the Figma screen of that name (FINAL DESIGN page) with the
// design system. Doctors and nurses keep the older profile page in profile-client.tsx.

const DRAFT_TTL = 7 * 24 * 60 * 60 * 1000;

type IconType = ComponentType<{ className?: string }>;

type Shortcut = { title: string; description: string; icon: IconType; iconClassName?: string; href: string };

// Figma order, three per row; Logout is the sixth tile.
const shortcuts: Shortcut[] = [
  { title: "Medical Records", description: "View diagnostic test & reports", icon: GoogleDocsIcon, iconClassName: "text-primary-500", href: "/records" },
  { title: "Care Plan", description: "Active health treatment schedule", icon: HealthcareIcon, href: "/care-plan" },
  { title: "Referrals", description: "Specialist & clinic passes", icon: UserIcon, href: "/referrals" },
  { title: "Refer & Earn", description: "Invite family for discounts", icon: GiftLineIcon, href: "/refer" },
  // There is no separate security / notifications page yet, so Settings opens the account form below.
  { title: "Settings", description: "Security & notification alert", icon: SettingsLineIcon, href: "#account-details" },
];

// Figma: 86px tile, 20px radius, grey-200 border, 22px left / 24px right padding.
const tileClassName =
  "flex min-h-[86px] w-full items-center gap-[17px] rounded-[20px] border border-grey-200 bg-white py-[17px] pl-[22px] pr-6 text-left transition hover:border-grey-400 hover:bg-primary-50 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus disabled:cursor-not-allowed disabled:opacity-60";

function ShortcutContent({ title, description, icon: Icon, iconClassName }: Omit<Shortcut, "href">) {
  return (
    <>
      <span className="flex h-[43px] w-[42px] shrink-0 items-center justify-center rounded-[8px] bg-primary-50">
        <Icon className={cn("size-6", iconClassName ?? "text-grey-900")} />
      </span>
      <span className="grid min-w-0 max-w-[132px] gap-[3px]">
        <span className="type-modal-title text-black">{title}</span>
        <span className="font-manrope text-xs leading-4 text-grey-400">{description}</span>
      </span>
      <NavArrowRightIcon className="ml-auto size-6 shrink-0 text-grey-500" />
    </>
  );
}

/** Figma card: white, 20px radius, grey-200 border. */
function Card({ id, className, children }: { id?: string; className?: string; children: ReactNode }) {
  return <section id={id} aria-labelledby={id ? `${id}-title` : undefined} className={cn("rounded-[20px] border border-grey-200 bg-white", className)}>{children}</section>;
}

/** Manrope 24/28 bold title, Manrope 14/16 grey-400 description, 8px apart. */
function CardHeading({ id, title, description }: { id?: string; title: string; description: string }) {
  return (
    <div className="grid gap-2">
      <h2 id={id ? `${id}-title` : undefined} className="type-page-title text-black">
        {title}
      </h2>
      <p className="font-manrope text-sm leading-4 text-grey-400">{description}</p>
    </div>
  );
}

function FormStatus({ error, success }: { error: unknown; success: string | false }) {
  if (error) {
    return (
      <p role="alert" className="type-helper-text text-danger-600">
        {getFriendlyErrorMessage(error, "profile")}
      </p>
    );
  }
  if (success) {
    return (
      <p role="status" className="type-helper-text text-success-600">
        {success}
      </p>
    );
  }
  return null;
}

function RestoredDraft({ onDiscard }: { onDiscard: () => void }) {
  return (
    <p className="type-helper-text text-grey-500">
      We restored changes you hadn&apos;t saved.{" "}
      <button type="button" onClick={onDiscard} className="font-semibold text-primary-500 underline">
        Discard them
      </button>
    </p>
  );
}

export function PatientProfileSettings({ user }: { user: User }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const logout = useLogout();
  // Same query key as the patient sidebar and dashboard, so saving here updates them too.
  const profileQuery = useQuery({
    queryKey: ["profile", "me", "patient"],
    queryFn: () => profilesApi.me<PatientProfile>(),
  });
  const profile = profileQuery.data;

  // ----- account details (name, phone) -----
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [phoneDraft, setPhoneDraft] = useState<string | null>(null);
  const fullName = nameDraft ?? user.full_name ?? "";
  const phone = phoneDraft ?? user.phone ?? "";
  const accountDraftValue = useMemo(() => ({ full_name: nameDraft ?? "", phone: phoneDraft ?? "" }), [nameDraft, phoneDraft]);
  const restoreAccountDraft = useCallback((draft: typeof accountDraftValue) => {
    setNameDraft(draft.full_name || null);
    setPhoneDraft(draft.phone || null);
  }, []);
  const accountDraft = useFormDraft({
    key: `caretekk:draft:profile-account:${user.id}`,
    value: accountDraftValue,
    expiresInMs: DRAFT_TTL,
    onRestore: restoreAccountDraft,
    isSignificant: (draft) => Boolean(draft.full_name.trim() || draft.phone.trim()),
  });
  const updateUser = useMutation({
    mutationFn: () => authApi.updateMe({ full_name: fullName, phone }),
    onSuccess: async () => {
      setNameDraft(null);
      setPhoneDraft(null);
      accountDraft.clearDraft();
      await queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
    },
  });

  // ----- profile information -----
  const [profileDraft, setProfileDraft] = useState<Record<string, string>>({});
  const profileFormDraft = useFormDraft({
    key: `caretekk:draft:profile:${user.id}`,
    value: profileDraft,
    expiresInMs: DRAFT_TTL,
    onRestore: (draft) => setProfileDraft(draft),
    isSignificant: (draft) => Object.values(draft).some((value) => value.trim().length > 0),
  });
  const value = (key: keyof PatientProfile) => profileDraft[key] ?? (profile?.[key] as string | null | undefined) ?? "";
  const selectedState = value("state");
  const lgaOptions = selectedState ? (NIGERIA_STATE_LGAS[selectedState] ?? []) : [];
  const setField = (key: string, next: string) => setProfileDraft((draft) => ({ ...draft, [key]: next }));
  const hasProfileChanges = Object.keys(profileDraft).length > 0;
  const wasIncomplete = Boolean(profile && !profile.profile_complete);
  const updateProfile = useMutation({
    mutationFn: () => profilesApi.updateMe(profileDraft),
    onSuccess: async (updated) => {
      setProfileDraft({});
      profileFormDraft.clearDraft();
      await queryClient.invalidateQueries({ queryKey: ["profile", "me"] });
      // First-time completion takes the patient on to book, as before the redesign.
      if (wasIncomplete && (updated as PatientProfile).profile_complete) router.push("/appointments/book?welcome=first");
    },
  });
  const cancelProfileChanges = () => {
    setProfileDraft({});
    profileFormDraft.clearDraft();
    updateProfile.reset();
  };

  const location = [profile?.lga, profile?.state].filter(Boolean).join(", ");

  const submit = (mutate: () => void) => (event: FormEvent) => {
    event.preventDefault();
    mutate();
  };

  return (
    // Figma: the first card sits 16px under the top bar (the patient layout adds 48px), cards 20px apart.
    <div className="grid gap-5 lg:-mt-8">
      <Card className="flex flex-wrap items-end gap-x-[15px] gap-y-2 px-6 py-6 sm:px-[37px]">
        <div className="flex min-w-0 items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element -- avatar URLs come from the API's storage host */}
          <img src={user.avatar_url || "/img/avatar-default.png"} alt="" width={50} height={50} className="size-[50px] shrink-0 rounded-full object-cover" />
          <div className="grid min-w-0 gap-0.5">
            <p className="type-body-md truncate text-black">{user.full_name || "Caretekk patient"}</p>
            <p className="flex min-w-0 items-center gap-1 font-manrope text-sm leading-4 text-grey-400">
              <MailIcon className="size-6 shrink-0" />
              <span className="truncate">{user.email}</span>
            </p>
          </div>
        </div>
        {location ? (
          <p className="mb-1 flex items-center gap-[5px] font-manrope text-sm leading-4 text-grey-400">
            <MapPinIcon className="size-6 shrink-0" />
            {location}
          </p>
        ) : null}
      </Card>

      <Card id="profile-shortcuts" className="px-6 pb-[30px] pt-[30px] sm:px-[38px]">
        <CardHeading id="profile-shortcuts" title="Profile Shortcuts" description="Records, care updates, rewards, settings, and account access." />
        <ul className="mt-9 grid gap-x-[15px] gap-y-[22px] sm:grid-cols-2 xl:grid-cols-3">
          {shortcuts.map((item) => (
            <li key={item.title}>
              <Link href={item.href} className={tileClassName}>
                <ShortcutContent {...item} />
              </Link>
            </li>
          ))}
          <li>
            <button type="button" onClick={() => logout.mutate()} disabled={logout.isPending} className={tileClassName}>
              <ShortcutContent
                title={logout.isPending ? "Signing out..." : "Logout"}
                description="Safely exit your session"
                icon={LogOutIcon}
              />
            </button>
          </li>
        </ul>
      </Card>

      {/* Appointment notifications (renders nothing when notifications are switched off). */}
      <NotificationPreferencesPanel userId={user.id} />

      <div className="grid gap-5 lg:grid-cols-[575fr_538fr] lg:gap-[39px]">
        <Card id="account-details" className="scroll-mt-28 px-6 py-[30px] sm:px-[34px]">
          <form onSubmit={submit(() => updateUser.mutate())} className="grid">
            <CardHeading id="account-details" title="Account Details" description="Your account information and credentials" />
            <div className="mt-[39px] grid gap-5">
              {accountDraft.restored ? <RestoredDraft onDiscard={() => { setNameDraft(null); setPhoneDraft(null); accountDraft.clearDraft(); }} /> : null}
              <Field label="Full name" labelStyle="caps">
                <Input appearance="outline" autoComplete="name" value={fullName} onChange={(event) => setNameDraft(event.target.value)} />
              </Field>
              {/* Email is the sign-in identity and can't be changed here. */}
              <Field label="Email address" labelStyle="caps">
                <Input appearance="outline" type="email" value={user.email} readOnly />
              </Field>
              <Field label="Phone number" labelStyle="caps">
                <Input appearance="outline" type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhoneDraft(event.target.value)} />
              </Field>
            </div>
            <Button type="submit" size="compact" className="mt-[35px] w-full" disabled={updateUser.isPending}>
              {updateUser.isPending ? "Saving..." : "Save Details"}
              <ArrowRightIcon />
            </Button>
            <div className="mt-3">
              <FormStatus error={updateUser.error} success={updateUser.isSuccess && "Your details have been saved."} />
            </div>
          </form>
        </Card>

        <Card id="profile-information" className="px-6 py-[30px] sm:px-[38px] lg:pr-5">
          <form onSubmit={submit(() => updateProfile.mutate())} className="grid">
            <CardHeading id="profile-information" title="Profile Information" description="Keep your details up to date" />
            <div className="mt-[25px] grid gap-[23px]">
              {profileFormDraft.restored ? <RestoredDraft onDiscard={cancelProfileChanges} /> : null}
              <div className="grid gap-x-[21px] gap-y-[23px] sm:grid-cols-2">
                <Field label="Date of birth" labelStyle="caps">
                  <Input appearance="outline" type="date" value={value("dob")} onChange={(event) => setField("dob", event.target.value)} />
                </Field>
                <Field label="Gender" labelStyle="caps">
                  <Select appearance="outline" value={value("gender")} onChange={(event) => setField("gender", event.target.value)}>
                    <option value="">Select gender</option>
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                    <option value="other">Other</option>
                    <option value="prefer_not_to_say">Prefer not to say</option>
                  </Select>
                </Field>
                <Field label="State" labelStyle="caps">
                  <Select
                    appearance="outline"
                    value={selectedState}
                    onChange={(event) => setProfileDraft((draft) => ({ ...draft, state: event.target.value, lga: "" }))}
                  >
                    <option value="">Select state</option>
                    {NIGERIA_STATES.map((state) => (
                      <option key={state} value={state}>
                        {state}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Local government area" labelStyle="caps">
                  <Select appearance="outline" value={value("lga")} disabled={!selectedState} onChange={(event) => setField("lga", event.target.value)}>
                    <option value="">{selectedState ? "Select LGA" : "Select state first"}</option>
                    {lgaOptions.map((lga) => (
                      <option key={lga} value={lga}>
                        {lga}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
              <Field label="Address" labelStyle="caps">
                <Textarea
                  className="min-h-[86px]!"
                  placeholder="Enter complete address."
                  autoComplete="street-address"
                  value={value("address")}
                  onChange={(event) => setField("address", event.target.value)}
                />
              </Field>
            </div>
            <div className="mt-[22px] flex flex-wrap items-center gap-7">
              <Button type="submit" size="compact" disabled={updateProfile.isPending || profileQuery.isLoading}>
                {updateProfile.isPending ? "Saving..." : "Save Profile"}
                <ArrowRightIcon />
              </Button>
              <button
                type="button"
                onClick={cancelProfileChanges}
                disabled={!hasProfileChanges || updateProfile.isPending}
                className="type-modal-title rounded-[8px] uppercase text-grey-400 transition hover:text-grey-600 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus disabled:cursor-not-allowed disabled:hover:text-grey-400"
              >
                Cancel
              </button>
            </div>
            <div className="mt-3">
              <FormStatus
                error={updateProfile.error ?? (profileQuery.isError ? profileQuery.error : null)}
                success={updateProfile.isSuccess && "Your profile has been saved."}
              />
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
