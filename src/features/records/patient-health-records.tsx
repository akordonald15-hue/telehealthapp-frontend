"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { Button, CalendarIcon, Dialog, GoogleDocsIcon, UserIcon } from "@/components/ds";
import { doctorTitle, IconTile, Skeleton } from "@/features/patient/blocks";
import { uploadToPresignedUrl } from "@/lib/api/client";
import { appointmentsApi, profilesApi } from "@/lib/api/endpoints";
import { getFriendlyErrorMessage } from "@/lib/ui/error-copy";
import type { Appointment, MedicalFile, MedicalRecord, ProviderDoctor } from "@/lib/types/backend";

// Patient health record, built to the Figma "Health record" list, loading and record popup screens.
// Only what the API stores is shown: a record is the doctor's notes, its date, the linked consultation
// and any uploaded files. The design's family filter (All / Me / relatives), record categories
// ("Consultation", "Prescription", "Test results"), "Advice" box and "Report a problem" button have no
// backend behind them, so they are left out.

const TIME_ZONE = "Africa/Lagos";

/** "3 Oct 2026" */
export function recordDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, day: "numeric", month: "short", year: "numeric" }).format(new Date(value));
}

/** "12 MB", "340 KB", "800 B" */
export function fileSize(bytes: number) {
  if (!Number.isFinite(bytes) || bytes < 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value >= 10 ? Math.round(value) : Math.round(value * 10) / 10} ${units[unit]}`;
}

type RecordView = {
  record: MedicalRecord;
  title: string;
  doctor: string | null;
  appointment?: Appointment;
};

function describe(record: MedicalRecord, appointments: Appointment[], doctors: ProviderDoctor[]): RecordView {
  const appointment = record.appointment ? appointments.find((item) => item.id === record.appointment) : undefined;
  const doctorId = record.doctor ?? appointment?.doctor;
  const provider = doctorId ? doctors.find((doctor) => doctor.id === doctorId) : undefined;
  const name = appointment?.doctor_profile?.display_name || provider?.display_name;
  const specialty = provider?.specialties?.[0]?.name;
  const doctor = name ? [doctorTitle(name), specialty].filter(Boolean).join(", ") : record.doctor ? "Your care team" : null;
  return { record, title: record.appointment ? "Consultation record" : "Health record", doctor, appointment };
}

// ---------- detail dialog ----------

function Fact({ icon: Icon, label, value }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string }) {
  return (
    <div className="grid grid-cols-[24px_96px_1fr] items-center gap-x-2.5 sm:grid-cols-[24px_110px_1fr]">
      <Icon className="size-6 text-grey-500" />
      <dt className="type-input-text text-grey-500">{label}</dt>
      <dd className="type-input-text min-w-0 break-words text-black-500">{value}</dd>
    </div>
  );
}

function NoteBox({ title, text }: { title: string; text: string }) {
  return (
    <section className="grid gap-1 rounded-[12px] border border-grey-200 px-3.5 py-3">
      <h3 className="type-input-text font-medium text-black-500">{title}</h3>
      <p className="type-helper-text whitespace-pre-line text-grey-500">{text}</p>
    </section>
  );
}

function Attachment({ file }: { file: MedicalFile }) {
  const download = useMutation({
    mutationFn: () => profilesApi.medicalFileDownload(file.id),
    onSuccess: (data) => {
      window.open(data.download_url, "_blank", "noopener,noreferrer");
    },
  });
  const size = fileSize(file.size_bytes);

  return (
    <li className="grid gap-1">
      <button
        type="button"
        onClick={() => download.mutate()}
        disabled={download.isPending}
        aria-label={`Download ${file.filename}`}
        className="flex w-full items-center gap-3 rounded-[12px] border border-grey-200 bg-white px-3.5 py-3 text-left transition hover:border-primary-200 hover:bg-primary-50 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-focus disabled:cursor-progress sm:w-[218px]"
      >
        <GoogleDocsIcon className="size-6 shrink-0 text-danger-500" />
        <span className="grid min-w-0">
          <span className="type-input-text truncate text-black-500">{file.filename}</span>
          <span className="type-helper-text text-grey-500">{download.isPending ? "Preparing download..." : size}</span>
        </span>
      </button>
      {download.error ? (
        <p role="alert" className="type-helper-text text-danger-500">
          {getFriendlyErrorMessage(download.error, "records")}
        </p>
      ) : null}
    </li>
  );
}

/** Patients can attach their own files (results, scans, letters) to a record, as on the previous page. */
function AddFile({ recordId }: { recordId: number }) {
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [inputKey, setInputKey] = useState(0);
  const upload = useMutation({
    mutationFn: async (chosen: File) => {
      const contentType = chosen.type || "application/octet-stream";
      const init = await profilesApi.initMedicalFileUpload(recordId, { filename: chosen.name, content_type: contentType, size_bytes: chosen.size });
      await uploadToPresignedUrl(init.upload_url, chosen, contentType);
    },
    onSuccess: async () => {
      setFile(null);
      setInputKey((key) => key + 1);
      await queryClient.invalidateQueries({ queryKey: ["medical-records"] });
    },
  });

  return (
    <form
      className="grid gap-3 border-t border-grey-200 pt-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (file) upload.mutate(file);
      }}
    >
      <label htmlFor={`record-file-${recordId}`} className="type-input-text text-grey-500">
        Add a file from your device
      </label>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          key={inputKey}
          id={`record-file-${recordId}`}
          type="file"
          onChange={(event) => {
            upload.reset();
            setFile(event.target.files?.[0] ?? null);
          }}
          className="type-body-sm min-w-0 flex-1 text-grey-500 file:mr-3 file:rounded-[12px] file:border-0 file:bg-primary-50 file:px-4 file:py-2.5 file:font-medium file:text-primary-500"
        />
        <Button type="submit" size="compact" disabled={!file || upload.isPending}>
          {upload.isPending ? "Uploading…" : "Upload"}
        </Button>
      </div>
      {upload.isError ? (
        <p role="alert" className="type-body-sm text-danger-500">
          {getFriendlyErrorMessage(upload.error, "recordUpload")}
        </p>
      ) : upload.isSuccess ? (
        <p role="status" className="type-body-sm text-success-500">
          File added to this record.
        </p>
      ) : null}
    </form>
  );
}

function RecordDialog({ view, onClose }: { view: RecordView; onClose: () => void }) {
  const { record, appointment } = view;
  const reason = appointment?.reason?.trim();
  const notes = record.notes?.trim();

  return (
    <Dialog open onClose={onClose} title={view.title} className="sm:max-w-[560px]">
      <div className="mt-8 grid gap-6 text-left">
        <dl className="grid gap-4">
          <Fact icon={CalendarIcon} label="Date" value={recordDate(record.created_at)} />
          {view.doctor ? <Fact icon={UserIcon} label="Doctor" value={view.doctor} /> : null}
          {record.appointment ? <Fact icon={GoogleDocsIcon} label="Reference" value={`CTK-${record.appointment}`} /> : null}
        </dl>
        {reason || notes ? (
          <div className="grid gap-2">
            {reason ? <NoteBox title="Reason for visit" text={reason} /> : null}
            {notes ? <NoteBox title="Notes" text={notes} /> : null}
          </div>
        ) : (
          <p className="type-input-text text-grey-500">No notes were added to this record.</p>
        )}
        {record.files.length ? (
          <section className="grid gap-3">
            <h3 className="type-input-text text-grey-500">Attachments</h3>
            <ul className="flex flex-wrap gap-3">
              {record.files.map((file) => (
                <Attachment key={file.id} file={file} />
              ))}
            </ul>
          </section>
        ) : null}
        <AddFile recordId={record.id} />
      </div>
    </Dialog>
  );
}

// ---------- list ----------

function RecordRow({ view, onOpen }: { view: RecordView; onOpen: () => void }) {
  const { record } = view;
  const files = record.files.length;
  const meta = [recordDate(record.created_at), view.doctor, files ? `${files} file${files === 1 ? "" : "s"}` : null].filter(Boolean).join(" · ");

  return (
    <li className="flex flex-col gap-3 border-b border-grey-200 py-5 first:pt-0 last:border-b-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 gap-[9px]">
        <IconTile icon={GoogleDocsIcon} tone="primary" />
        <div className="grid min-w-0 content-center gap-1">
          <h3 className="type-body-giant text-black-500">{view.title}</h3>
          <p className="type-body-md text-grey-500">{meta}</p>
        </div>
      </div>
      <Button type="button" variant="neutral" size="compact" className="shrink-0 self-start sm:ml-4 sm:self-center"
        aria-label={`View details: ${view.title}, ${recordDate(record.created_at)}`}
        onClick={onOpen}
      >
        View details
      </Button>
    </li>
  );
}

export function PatientHealthRecords() {
  const [openId, setOpenId] = useState<number | null>(null);

  const records = useQuery({
    queryKey: ["medical-records", "patient"],
    queryFn: () => profilesApi.medicalRecords({ page_size: 100 }),
  });
  // Shared with the appointments page: the linked consultation gives the doctor's name and the reason for the visit.
  const appointments = useQuery({
    queryKey: ["appointments", "patient", "list"],
    queryFn: () => appointmentsApi.list({ page_size: 100 }),
  });
  const doctors = useQuery({
    queryKey: ["appointments", "available-doctors"],
    queryFn: () => appointmentsApi.availableDoctors({ page_size: 50 }),
  });

  if (records.isLoading) {
    return (
      <div className="grid gap-3 lg:mt-5" aria-busy="true" aria-label="Loading health records">
        <Skeleton className="h-[110px] rounded-[20px]" />
        <Skeleton className="h-[110px] rounded-[20px]" />
        <Skeleton className="h-[110px] rounded-[20px]" />
      </div>
    );
  }

  if (records.isError) {
    return (
      <div className="grid justify-items-center gap-4 rounded-[20px] border border-grey-200 bg-white px-6 py-16 text-center lg:mt-5">
        <p className="type-section-heading text-black">Health records could not load</p>
        <p className="type-input-text max-w-md text-grey-500">{getFriendlyErrorMessage(records.error, "records")}</p>
        <Button type="button" variant="secondary" size="compact" onClick={() => records.refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  const appointmentList = appointments.data?.results ?? [];
  const doctorList = doctors.data?.results ?? [];
  const views = [...(records.data?.results ?? [])]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .map((record) => describe(record, appointmentList, doctorList));
  const open = openId === null ? undefined : views.find((view) => view.record.id === openId);

  return (
    <section aria-labelledby="records-title" className="overflow-hidden rounded-[20px] border border-grey-200 bg-white lg:mt-5">
      <div className="flex min-h-[72px] items-center border-b border-grey-200 bg-primary-50 px-5 py-4 sm:px-6">
        <h2 id="records-title" className="type-page-title text-black">
          Records
        </h2>
      </div>
      <div className="px-5 py-6 sm:px-6 sm:pt-8">
        {views.length ? (
          <ul className="grid">
            {views.map((view) => (
              <RecordRow key={view.record.id} view={view} onOpen={() => setOpenId(view.record.id)} />
            ))}
          </ul>
        ) : (
          <div className="grid justify-items-center gap-4 rounded-[20px] border border-grey-200 px-6 py-8 text-center">
            <IconTile icon={GoogleDocsIcon} tone="primary" />
            <p className="type-body-giant text-black-500">No records yet</p>
            <p className="type-input-text max-w-[300px] text-grey-500">Notes and files your doctors share after a consultation will be listed here.</p>
          </div>
        )}
      </div>
      {open ? <RecordDialog view={open} onClose={() => setOpenId(null)} /> : null}
    </section>
  );
}
