"use client";

import { useCallback, useState } from "react";
import PopButton from "@/components/PopButton";
import AnalysisDemo from "./AnalysisDemo";
import ComboDemo from "./ComboDemo";
import DemoPopup from "./DemoPopup";

export default function Description() {
  const [open, setOpen] = useState<"combo" | "analysis" | null>(null);
  const close = useCallback(() => setOpen(null), []);

  return (
    <>
      <section className="w-full max-w-2xl border border-white/20 bg-[#050505]/80 p-5 text-left text-white sm:p-6">
        <h2 className="text-xl font-bold">The Whole Idea</h2>
        <p className="mt-2 text-sm">Embedded vector-based data processing.</p>
        <p className="mt-3 text-sm leading-relaxed text-white/80">
          Search the Enron emails with ambiguous keywords. Each keyword is embedded as a phrase
          vector, and the entire vector database re-ranks around it. Then analyze how often your
          keyword vectors appear over time, and add arbitrary vectors to any email to rewrite it.
        </p>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <PopButton onClick={() => setOpen("combo")} className="text-sm">
            See a vector combo
          </PopButton>
          <PopButton onClick={() => setOpen("analysis")} className="text-sm">
            See vector analysis
          </PopButton>
        </div>
      </section>
      {open && (
        <DemoPopup title={open === "combo" ? "Vector combo" : "Vector analysis"} onClose={close}>
          {open === "combo" ? <ComboDemo /> : <AnalysisDemo />}
        </DemoPopup>
      )}
    </>
  );
}
