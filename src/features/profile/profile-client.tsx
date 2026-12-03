"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ClipboardList, FileText, Gift, LogOut, Settings, UserRoundCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { ErrorMessage } from "@/components/ui/error-message";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { InlineLoader } from "@/components/ui/loaders";
import { Notice } from "@/components/ui/notice";
import { Section } from "@/components/ui/section";
import { authApi, profilesApi } from "@/lib/api/endpoints";
import { useCurrentUser, useLogout } from "@/lib/auth/use-auth";
import { NIGERIA_STATE_LGAS, NIGERIA_STATES } from "@/lib/nigeria-locations";
import type { DoctorProfile, NurseProfile, PatientProfile } from "@/lib/types/backend";
import { useFormDraft } from "@/lib/use-form-draft";
import { NotificationPreferencesPanel } from "@/features/notifications/preferences";

export function ProfileClient() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const userQuery = useCurrentUser();
  const logout = useLogout();
  const user = userQuery.data;
  const profile = useQuery({
    queryKey: ["profile", "me", user?.role],
    queryFn: () => profilesApi.me<PatientProfile | DoctorProfile | NurseProfile>(),
    enabled: Boolean(user),
  });
  const [phoneDraft, setPhoneDraft] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [profileDraft, setProfileDraft] = useState<Record<string, string>>({});
  const phone = phoneDraft ?? user?.phone ?? "";
  const fullName = nameDraft ?? user?.full_name ?? "";
  const patientProfile = profile.data as PatientProfile | undefined;
  const selectedState = profileDraft.state ?? patientProfile?.state ?? "";
  const lgaOptions = selectedState ? (NIGERIA_STATE_LGAS[selectedState] ?? []) : [];
  const accountDraftValue = useMemo(
    () => ({
      full_name: nameDraft ?? "",
      phone: phoneDraft ?? "",
    }),
    [nameDraft, phoneDraft],
  );
  const restoreAccountDraft = useCallback((draft: typeof accountDraftValue) => {
    setNameDraft(draft.full_name || null);
    setPhoneDraft(draft.phone || null);
  }, []);
  const accountDraft = useFormDraft({
    key: user?.id ? `caretekk:draft:profile-account:${user.id}` : null,
    value: accountDraftValue,
    enabled: Boolean(user),
    expiresInMs: 7 * 24 * 60 * 60 * 1000,
    onRestore: restoreAccountDraft,
    isSignificant: (draft) => Boolean(draft.full_name.trim() || draft.phone.trim()),
  });
  const profileFormDraft = useFormDraft({
    key: user?.id ? `caretekk:draft:profile:${user.id}` : null,
    value: profileDraft,
    enabled: Boolean(user),
    expiresInMs: 7 * 24 * 60 * 60 * 1000,
    onRestore: (draft) => setProfileDraft(draft),
    isSignificant: (draft) => Object.values(draft).some((value) => value.trim().length > 0),
  });
  const updateUser = useMutation({
    mutationFn: () => authApi.updateMe({ phone, full_name: fullName }),
    onSuccess: async () => {
      setPhoneDraft(null);
      setNameDraft(null);
      accountDraft.clearDraft();
      await queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
    },
  });
  const wasIncompletePatientProfile = Boolean(user?.role === "patient" && patientProfile && !patientProfile.profile_complete);
  const updateProfile = useMutation({
    mutationFn: () => profilesApi.updateMe(profileDraft),
    onSuccess: async (updatedProfile) => {
      setProfileDraft({});
      profileFormDraft.clearDraft();
      await queryClient.invalidateQueries({ queryKey: ["profile", "me"] });
      if (user?.role === "patient" && wasIncompletePatientProfile && (updatedProfile as PatientProfile).profile_complete) {
        router.push("/appointments?welcome=first");
      }
    },
  });

  const isDoctor = user?.role === "doctor";
  const isNurse = user?.role === "nurse";

  return (
    <Section title="Profile">
      <div className="grid gap-4">
        {logout.isError && <p role="alert">Could not finish signing out. {logout.error.message} Please try again.</p>}
        {user && (user.role === "patient" || user.role === "doctor") ? <NotificationPreferencesPanel userId={user.id} /> : null}
        {user?.role === "patient" ? (
          <div className="ct-panel rounded-[8px] p-5 sm:p-6">
            <div>
              <h2 className="ct-card-title text-[#1F2937]">Profile shortcuts</h2>
              <p className="mt-1 text-sm leading-6 text-slate-600">Records, care updates, rewards, settings, and account access.</p>
            </div>
            {/* Six tiles including Logout, so three across on desktop keeps the rows even. */}
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { href: "/records", label: "Medical Records", icon: FileText },
                { href: "/care-plan", label: "Care Plans", icon: ClipboardList },
                { href: "/referrals", label: "Referrals", icon: UserRoundCheck },
                { href: "/refer", label: "Refer & Earn", icon: Gift },
                { href: "#account-settings", label: "Settings", icon: Settings },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    className="flex min-h-20 items-center gap-3 rounded-[8px] border border-slate-100 bg-white px-4 py-3 text-sm font-semibold text-[#1F2937] shadow-[0_14px_42px_-36px_rgba(15,23,42,0.35)] transition hover:border-[#DBEAFE] hover:bg-[#F8FBFF]"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-[#DBEAFE] text-[#2563EB]">
                      <Icon className="h-5 w-5" />
                    </span>
                    {item.label}
                  </Link>
                );
              })}
              <button
                type="button"
                onClick={() => logout.mutate()}
                disabled={logout.isPending}
                className="flex min-h-20 items-center gap-3 rounded-[8px] border border-slate-100 bg-white px-4 py-3 text-left text-sm font-semibold text-[#1F2937] shadow-[0_14px_42px_-36px_rgba(15,23,42,0.35)] transition hover:border-[#DBEAFE] hover:bg-[#F8FBFF] disabled:cursor-not-allowed disabled:opacity-70"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-[8px] bg-[#DBEAFE] text-[#2563EB]">
                  <LogOut className="h-5 w-5" />
                </span>
                {logout.isPending ? "Signing out..." : "Logout"}
              </button>
            </div>
          </div>
        ) : null}

        <div className="grid gap-4 lg:grid-cols-2">
        <form id="account-settings" className="ct-panel grid gap-4 rounded-[8px] p-5 sm:p-6" onSubmit={(event) => {
          event.preventDefault();
          updateUser.mutate();
        }}>
          <div>
            <h2 className="ct-card-title text-[#1F2937]">Account details</h2>
            <p className="mt-1 text-sm leading-6 text-slate-600">Your account information.</p>
          </div>
          <ErrorMessage error={updateUser.error} context="profile" />
          {accountDraft.restored ? (
            <Notice title="Your previous progress was restored." tone="success">
              You can continue editing your account details.
            </Notice>
          ) : null}
          {updateUser.isSuccess ? <Notice title="Details saved" tone="success" /> : null}
          <Field label="Full Name">
            <Input value={fullName} onChange={(event) => setNameDraft(event.target.value)} />
          </Field>
          <Field label="Email">
            <Input value={user?.email || ""} disabled />
          </Field>
          <Field label="Phone">
            <Input value={phone} onChange={(event) => setPhoneDraft(event.target.value)} />
          </Field>
          <Button className="w-fit" type="submit" disabled={updateUser.isPending}>
            Save details
          </Button>
        </form>

        <form className="ct-panel grid gap-4 rounded-[8px] p-5 sm:p-6" onSubmit={(event) => {
          event.preventDefault();
          updateProfile.mutate();
        }}>
          <div>
            <h2 className="ct-card-title text-[#1F2937]">Profile information</h2>
            <p className="mt-1 text-sm leading-6 text-slate-600">Keep your details up to date.</p>
          </div>
          <ErrorMessage error={updateProfile.error} context="profile" />
          {profileFormDraft.restored ? (
            <Notice title="Your previous progress was restored." tone="success">
              You can continue your profile update or clear the draft.
              <button type="button" className="ml-2 font-semibold underline" onClick={profileFormDraft.clearDraft}>
                Clear draft
              </button>
            </Notice>
          ) : null}
          {updateProfile.isSuccess ? <Notice title="Profile saved" tone="success" /> : null}
          {profile.isLoading ? <InlineLoader compact label="Loading your profile" /> : null}
          {isDoctor ? (
            <>
              <Field label="License number">
                <Input
                  defaultValue={(profile.data as DoctorProfile | undefined)?.license_no || ""}
                  onChange={(event) => setProfileDraft((draft) => ({ ...draft, license_no: event.target.value }))}
                />
              </Field>
              <Field label="Clinic name">
                <Input
                  defaultValue={(profile.data as DoctorProfile | undefined)?.clinic_name || ""}
                  onChange={(event) => setProfileDraft((draft) => ({ ...draft, clinic_name: event.target.value }))}
                />
              </Field>
              <Field label="Bio">
                <Textarea
                  defaultValue={(profile.data as DoctorProfile | undefined)?.bio || ""}
                  onChange={(event) => setProfileDraft((draft) => ({ ...draft, bio: event.target.value }))}
                />
              </Field>
            </>
          ) : isNurse ? (
            <>
              <Field label="License number">
                <Input
                  value={(profile.data as NurseProfile | undefined)?.license_no || "Assigned by Caretekk"}
                  disabled
                  readOnly
                />
              </Field>
              <Field label="Service zone">
                <Input
                  value={(profile.data as NurseProfile | undefined)?.service_zone_label || "Zone not set"}
                  disabled
                  readOnly
                />
              </Field>
              <Field label="Service type">
                <Input
                  defaultValue={(profile.data as NurseProfile | undefined)?.service_type || ""}
                  onChange={(event) => setProfileDraft((draft) => ({ ...draft, service_type: event.target.value }))}
                />
              </Field>
              <Field label="Base area">
                <Textarea
                  defaultValue={(profile.data as NurseProfile | undefined)?.base_address || ""}
                  onChange={(event) => setProfileDraft((draft) => ({ ...draft, base_address: event.target.value }))}
                />
              </Field>
            </>
          ) : (
            <>
              <Field label="Date of birth">
                <Input
                  type="date"
                  value={profileDraft.dob ?? (profile.data as PatientProfile | undefined)?.dob ?? ""}
                  onChange={(event) => setProfileDraft((draft) => ({ ...draft, dob: event.target.value }))}
                />
              </Field>
              <Field label="Gender">
                <Select
                  value={profileDraft.gender ?? (profile.data as PatientProfile | undefined)?.gender ?? ""}
                  onChange={(event) => setProfileDraft((draft) => ({ ...draft, gender: event.target.value }))}
                >
                  <option value="">Select gender</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="other">Other</option>
                  <option value="prefer_not_to_say">Prefer not to say</option>
                </Select>
              </Field>
              <Field label="State">
                <Select
                  value={selectedState}
                  onChange={(event) => {
                    const state = event.target.value;
                    setProfileDraft((draft) => ({ ...draft, state, lga: "" }));
                  }}
                >
                  <option value="">Select state</option>
                  {NIGERIA_STATES.map((state) => (
                    <option key={state} value={state}>{state}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Local government area">
                <Select
                  value={profileDraft.lga ?? patientProfile?.lga ?? ""}
                  disabled={!selectedState}
                  onChange={(event) => setProfileDraft((draft) => ({ ...draft, lga: event.target.value }))}
                >
                  <option value="">{selectedState ? "Select LGA" : "Select state first"}</option>
                  {lgaOptions.map((lga) => (
                    <option key={lga} value={lga}>{lga}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Address">
                <Textarea
                  value={profileDraft.address ?? (profile.data as PatientProfile | undefined)?.address ?? ""}
                  onChange={(event) => setProfileDraft((draft) => ({ ...draft, address: event.target.value }))}
                />
              </Field>
            </>
          )}
          <Button className="w-fit" type="submit" disabled={updateProfile.isPending}>
            Save profile
          </Button>
        </form>
        </div>
      </div>
    </Section>
  );
}
