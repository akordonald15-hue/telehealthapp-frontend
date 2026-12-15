import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ records: vi.fn(), download: vi.fn(), appointments: vi.fn(), doctors: vi.fn(), initUpload: vi.fn(), putFile: vi.fn() }));
vi.mock("@/lib/api/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/client")>()),
  uploadToPresignedUrl: mocks.putFile,
}));
vi.mock("@/lib/api/endpoints", () => ({
  profilesApi: { medicalRecords: mocks.records, medicalFileDownload: mocks.download, initMedicalFileUpload: mocks.initUpload },
  appointmentsApi: { list: mocks.appointments, availableDoctors: mocks.doctors },
}));

import type { Appointment, MedicalRecord, ProviderDoctor } from "@/lib/types/backend";

import { fileSize, PatientHealthRecords } from "./patient-health-records";

const page = <T,>(results: T[]) => ({ count: results.length, next: null, previous: null, results });

function record(overrides: Partial<MedicalRecord>): MedicalRecord {
  return {
    id: 1,
    patient: 7,
    doctor: 3,
    appointment: 7102,
    notes: "Home readings were above target. Review in four weeks.",
    created_at: "2026-10-03T10:00:00Z",
    files: [],
    ...overrides,
  };
}

const appointment = {
  id: 7102,
  patient: 7,
  doctor: 3,
  doctor_profile: { id: 3, display_name: "Dami Okon" },
  scheduled_at: "2026-10-03T09:00:00Z",
  status: "completed",
  reason: "Follow-up on high blood pressure readings.",
  notes: "",
} as Appointment;

const doctor = { id: 3, display_name: "Dami Okon", specialties: [{ id: 1, name: "General practice" }] } as unknown as ProviderDoctor;

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return render(<PatientHealthRecords />, { wrapper });
}

beforeEach(() => {
  mocks.records.mockReset();
  mocks.download.mockReset();
  mocks.appointments.mockReset().mockResolvedValue(page([appointment]));
  mocks.doctors.mockReset().mockResolvedValue(page([doctor]));
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("fileSize", () => {
  it("formats bytes for the attachment cards", () => {
    expect(fileSize(800)).toBe("800 B");
    expect(fileSize(1536)).toBe("1.5 KB");
    expect(fileSize(12 * 1024 * 1024)).toBe("12 MB");
  });
});

describe("PatientHealthRecords", () => {
  it("lists records newest first with their date and doctor", async () => {
    mocks.records.mockResolvedValue(
      page([
        record({ id: 1, created_at: "2026-09-21T10:00:00Z", appointment: null, doctor: null }),
        record({ id: 2, files: [{ id: 9, s3_key: "k", filename: "bp.pdf", content_type: "application/pdf", size_bytes: 2048, created_at: "2026-10-03T10:00:00Z" }] }),
      ]),
    );
    renderPage();

    expect(await screen.findByRole("heading", { name: "Records" })).toBeInTheDocument();
    const rows = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    expect(within(rows[0]).getByRole("heading", { name: "Consultation record" })).toBeInTheDocument();
    expect(await within(rows[0]).findByText("3 Oct 2026 · Dr. Dami Okon, General practice · 1 file")).toBeInTheDocument();
    expect(within(rows[1]).getByRole("heading", { name: "Health record" })).toBeInTheDocument();
    expect(within(rows[1]).getByText(/^21 Sept? 2026$/)).toBeInTheDocument();
  });

  it("opens a record with its notes, reference and downloadable files", async () => {
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    mocks.download.mockResolvedValue({ download_url: "https://files.example/bp.pdf" });
    mocks.records.mockResolvedValue(
      page([record({ files: [{ id: 9, s3_key: "k", filename: "bp.pdf", content_type: "application/pdf", size_bytes: 12 * 1024 * 1024, created_at: "2026-10-03T10:00:00Z" }] })]),
    );
    renderPage();

    fireEvent.click(await screen.findByRole("button", { name: /View details/ }));
    const dialog = screen.getByRole("dialog", { name: "Consultation record" });
    expect(within(dialog).getByText("CTK-7102")).toBeInTheDocument();
    expect(await within(dialog).findByText("Dr. Dami Okon, General practice")).toBeInTheDocument();
    expect(within(dialog).getByText("Follow-up on high blood pressure readings.")).toBeInTheDocument();
    expect(within(dialog).getByText(/Home readings were above target/)).toBeInTheDocument();
    expect(within(dialog).getByText("12 MB")).toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: /Report a problem/ })).not.toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole("button", { name: "Download bp.pdf" }));
    await waitFor(() => expect(open).toHaveBeenCalledWith("https://files.example/bp.pdf", "_blank", "noopener,noreferrer"));
    expect(mocks.download).toHaveBeenCalledWith(9);

    fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("lets the patient attach a file to a record", async () => {
    mocks.records.mockResolvedValue(page([record({})]));
    mocks.initUpload.mockResolvedValue({ upload_url: "https://upload.example/put" });
    mocks.putFile.mockResolvedValue(undefined);
    renderPage();

    fireEvent.click(await screen.findByRole("button", { name: /View details/ }));
    const dialog = screen.getByRole("dialog", { name: "Consultation record" });
    const upload = within(dialog).getByRole("button", { name: "Upload" });
    expect(upload).toBeDisabled();
    const file = new File(["readings"], "readings.pdf", { type: "application/pdf" });
    fireEvent.change(within(dialog).getByLabelText("Add a file from your device"), { target: { files: [file] } });
    fireEvent.click(upload);

    expect(await within(dialog).findByText("File added to this record.")).toBeInTheDocument();
    expect(mocks.initUpload).toHaveBeenCalledWith(1, { filename: "readings.pdf", content_type: "application/pdf", size_bytes: file.size });
    expect(mocks.putFile).toHaveBeenCalledWith("https://upload.example/put", file, "application/pdf");
    expect(mocks.records).toHaveBeenCalledTimes(2);
  });

  it("shows the empty state", async () => {
    mocks.records.mockResolvedValue(page([]));
    renderPage();
    expect(await screen.findByText("No records yet")).toBeInTheDocument();
  });

  it("shows an error with a retry", async () => {
    mocks.records.mockRejectedValueOnce(new Error("boom")).mockResolvedValueOnce(page([record({})]));
    renderPage();

    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("heading", { name: "Consultation record" })).toBeInTheDocument();
  });
});
