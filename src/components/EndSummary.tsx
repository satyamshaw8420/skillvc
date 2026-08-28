import { motion } from "framer-motion";
import { ArrowLeft, Download, RotateCcw, Users, Clock3, MessageSquare } from "lucide-react";
import type { EndData } from "../context/RoomContext";
import { chatService } from "../services/chatService";
import { navigate } from "../lib/router";
import { useToast } from "./Toast";
import { FeedbackForm } from "./FeedbackForm";
import { Badge, Button } from "./ui";
import { formatDuration } from "../hooks/useTimer";

interface EndSummaryProps {
  code: string;
  data: EndData;
  onRejoin: () => void;
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex flex-col items-center gap-1.5 rounded-panel border border-linesoft bg-surface2/40 px-3 py-4">
      <span className="text-accent">{icon}</span>
      <span className="font-mono text-[9px] font-medium uppercase tracking-[0.16em] text-faint">{label}</span>
      <span className="tnum font-display text-xl font-bold text-ink">{value}</span>
    </div>
  );
}

export function EndSummary({ code, data, onRejoin }: EndSummaryProps) {
  const { push } = useToast();
  const msgCount = data.messageCount;
  const participantCount = Math.max(1, data.participantsSeen.length);

  const download = () => {
    if (msgCount === 0) {
      push({ tone: "danger", title: "Koi message nahi", desc: "Transcript khali hai — download skip." });
      return;
    }
    chatService.downloadTranscript(code);
    push({ tone: "success", title: "Transcript download ho gaya", desc: `${msgCount} messages (.txt)` });
  };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-card border border-line bg-surface p-6 sm:p-8"
      >
        <div className="flex items-center gap-2.5">
          <Badge tone="danger">Ended</Badge>
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-faint">
            Session summary · {code}
          </span>
        </div>
        <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Session complete.
        </h1>
        <p className="mt-2 text-sm text-dim">
          Neeche recap hai — transcript download karo ya feedback do.
        </p>

        <div className="mt-6 grid grid-cols-3 gap-3">
          <Stat icon={<Clock3 size={18} />} label="Duration" value={formatDuration(data.durationSec * 1000)} />
          <Stat icon={<Users size={18} />} label="Participants" value={String(participantCount)} />
          <Stat icon={<MessageSquare size={18} />} label="Messages" value={String(msgCount)} />
        </div>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <Button variant="soft" onClick={download}>
            <Download size={16} />
            Download transcript (.txt)
          </Button>
          <Button variant="primary" onClick={onRejoin}>
            <RotateCcw size={16} />
            Rejoin room
          </Button>
          <Button variant="ghost" onClick={() => navigate("/")}>
            <ArrowLeft size={16} />
            Back to Lobby
          </Button>
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <FeedbackForm room={code} />
      </motion.div>
    </div>
  );
}
