import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Coins,
  MapPin,
  IndianRupee,
  ShieldAlert,
} from "lucide-react";
import { apply } from "../services/jobs.js";
import { getWallet } from "../services/wallet.js";
import { formatINR } from "../utils/format.js";
import Modal from "./Modal.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";

export default function ApplyJobModal({ open, onClose, job, onApplied }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [coins, setCoins] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    setSubmitting(false);
    if (user?.role === "worker") {
      getWallet()
        .then((resp) =>
          setCoins(Number((resp?.wallet || resp?.data || resp)?.balance || 0)),
        )
        .catch(() => setCoins(0));
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!job) return null;

  const hasCoins = Number(coins || 0) >= 1;

  function handleApply() {
    if (!hasCoins) {
      showToast("आवेदन करने के लिए पर्याप्त सिक्के नहीं हैं।", "error");
      return;
    }
    setSubmitting(true);
    apply(job._id, {})
      .then(() => {
        showToast("आवेदन सफलतापूर्वक भेजा गया! 🎉", "success");
        setCoins((c) => Math.max(0, Number(c || 0) - 1));
        onApplied?.();
      })
      .catch((err) => {
        const msg = err.message || "";
        if (/पहले|already|existing/i.test(msg)) {
          showToast("आपने पहले ही आवेदन कर दिया है।", "warning");
          onApplied?.();
        } else {
          showToast(msg, "error");
        }
      })
      .finally(() => setSubmitting(false));
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="काम के लिए आवेदन करें"
      size="sm"
    >
      <div className="space-y-4">
        <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/60">
          <p className="text-lg font-extrabold text-slate-900 dark:text-slate-100">{job.title}</p>
          <div className="mt-3 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
            <p className="font-semibold text-slate-700 dark:text-slate-200">
              नियोक्ता: {job.employer?.name || "अनजान"}
            </p>
            {job.location ? (
              <p className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-roz-blue" /> {job.location}
              </p>
            ) : null}
            {job.price != null ? (
              <p className="inline-flex items-center gap-1.5">
                <IndianRupee className="h-4 w-4 text-roz-orange" />{" "}
                {formatINR(job.price)}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 dark:border-amber-900 dark:bg-amber-950">
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-700 dark:text-amber-300">
            <Coins className="h-4 w-4" />
            आपके सिक्के
          </span>
          <span className="text-lg font-extrabold text-amber-700 dark:text-amber-300">
            {coins == null ? "…" : coins}
          </span>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          आवेदन करने पर <strong>1 सिक्का</strong> कटेगा।
        </p>

        {coins != null && !hasCoins ? (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>आवेदन करने के लिए आपके पास पर्याप्त सिक्के नहीं हैं।</span>
          </div>
        ) : null}

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-outline">
            रद्द करें
          </button>
          <button
            type="button"
            onClick={handleApply}
            disabled={submitting || !hasCoins}
            className="btn-primary"
          >
            <CheckCircle2 className="h-4 w-4" />
            {submitting ? "आवेदन हो रहा है…" : "अभी आवेदन करें"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
