"use client";
// @featuretrace:marketing-site — Book a demo form (WEB-2): works without JavaScript; errors per field, then a plain confirmation.
// Layer: frontend
// Data flow: form → sendEnquiry (server action) → submitEnquiry → Enquiry (global)
// Related: app/contact/actions.ts, lib/marketing/enquiry.ts, app/privacy/page.tsx (#enquiries)
// Tests: tests/api/enquiry-form.test.ts
import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { YEAR_LEVELS, yearLabel } from "@/lib/curriculum/terms";
import type { EnquiryField } from "@/lib/marketing/enquiry";
import { inputClass, labelClass } from "@/components/templates";
import { pillPrimary } from "@/components/marketing/MarketingShell";
import { sendEnquiry, type EnquiryState } from "./actions";

const box = "rounded-card border border-line bg-white p-5 dark:border-gray-700 dark:bg-gray-800";
const errorText = "text-[13px] font-medium text-need-help dark:text-red-300";

const SUMMARY: Record<Exclude<EnquiryState["status"], "idle" | "sent" | "invalid">, string> = {
  limited: "We have had several enquiries from your connection in the last hour. Try again later, or email support@lms.gagneet.com.",
  failed: "Your enquiry was not saved. Try again in a minute, or email support@lms.gagneet.com.",
};

export function EnquiryForm() {
  const [state, action, pending] = useActionState(sendEnquiry, { status: "idle" });
  const summary = useRef<HTMLDivElement>(null);
  const errors: Partial<Record<EnquiryField, string>> = state.status === "invalid" ? state.errors : {};

  useEffect(() => {
    if (state.status !== "idle") summary.current?.focus();
  }, [state]);

  if (state.status === "sent") {
    return (
      <div ref={summary} tabIndex={-1} role="status" className={box}>
        <p className="text-lg font-semibold text-ink dark:text-white">Thanks. We have your enquiry.</p>
        <p className="mt-1 text-ink-2 dark:text-gray-300">We will reply by email to arrange a time that suits you.</p>
      </div>
    );
  }

  const field = (name: EnquiryField) => ({
    name,
    id: `enquiry-${name}`,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `enquiry-${name}-error` : undefined,
  });
  const err = (name: EnquiryField) =>
    errors[name] && (
      <p id={`enquiry-${name}-error`} className={errorText}>
        {errors[name]}
      </p>
    );
  const count = Object.keys(errors).length;

  return (
    <form action={action} noValidate className={`${box} relative flex flex-col gap-5 overflow-hidden`}>
      <div ref={summary} tabIndex={-1} role="alert" className="empty:hidden">
        {count > 0 && <p className={errorText}>Check {count === 1 ? "the field" : `the ${count} fields`} marked below.</p>}
        {(state.status === "limited" || state.status === "failed") && <p className={errorText}>{SUMMARY[state.status]}</p>}
      </div>

      <fieldset className="flex flex-col gap-2" aria-describedby={errors.kind ? "enquiry-kind-error" : undefined}>
        <legend className={labelClass}>I am a</legend>
        <div className="flex flex-wrap gap-3">
          {[
            ["PARENT", "Parent or carer"],
            ["CENTRE", "Tutoring centre"],
          ].map(([value, label]) => (
            <label key={value} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-line px-4 text-[15px] text-ink has-[:checked]:border-ink has-[:checked]:bg-subtle dark:border-gray-600 dark:text-white dark:has-[:checked]:border-white dark:has-[:checked]:bg-gray-700">
              <input type="radio" name="kind" value={value} defaultChecked={value === "PARENT"} className="h-4 w-4 accent-ink" />
              {label}
            </label>
          ))}
        </div>
        {err("kind")}
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="enquiry-name" className={labelClass}>Your name</label>
          <input {...field("name")} type="text" autoComplete="name" required maxLength={100} className={inputClass} />
          {err("name")}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="enquiry-email" className={labelClass}>Email</label>
          <input {...field("email")} type="email" autoComplete="email" required maxLength={254} className={inputClass} />
          {err("email")}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="enquiry-phone" className={labelClass}>Phone (optional)</label>
          <input {...field("phone")} type="tel" autoComplete="tel" maxLength={20} className={inputClass} />
          {err("phone")}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="enquiry-yearLevel" className={labelClass}>Your child&apos;s school year (parents)</label>
          <select {...field("yearLevel")} defaultValue="" className={inputClass}>
            <option value="">Not sure, or more than one child</option>
            {YEAR_LEVELS.map((y) => (
              <option key={y} value={y}>{yearLabel(y)}</option>
            ))}
          </select>
          {err("yearLevel")}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="enquiry-location" className={labelClass}>Suburb, or your centre&apos;s name and suburb</label>
        <input {...field("location")} type="text" autoComplete="address-level2" maxLength={120} className={inputClass} />
        {err("location")}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="enquiry-message" className={labelClass}>What would you like to know? (optional)</label>
        <textarea {...field("message")} rows={4} maxLength={2000} className={`${inputClass} min-h-28`} />
        {err("message")}
      </div>

      {/* Honeypot (HONEYPOT in lib/marketing/enquiry.ts; that module is server-only): hidden from people and screen readers. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="enquiry-website">Leave this empty</label>
        <input id="enquiry-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="flex items-start gap-3 text-[15px] text-ink dark:text-gray-100">
          <input {...field("consent")} type="checkbox" required className="mt-1 h-5 w-5 shrink-0 accent-ink" />
          <span>
            You can keep these details to reply to me and arrange a demo. See{" "}
            <Link href="/privacy#enquiries" className="underline underline-offset-4">how enquiries are handled</Link>.
          </span>
        </label>
        {err("consent")}
      </div>

      <div>
        <button type="submit" disabled={pending} className={`${pillPrimary} disabled:opacity-60`}>
          {pending ? "Sending…" : "Book a demo"}
        </button>
      </div>
    </form>
  );
}
