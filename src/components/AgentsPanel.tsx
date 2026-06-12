import React from "react";
import { Modal } from "./ui/Modal";
import { Button } from "./ui/Button";
import { AgentsManager } from "./dashboard/AgentsView";

interface Props {
  open: boolean;
  onClose: () => void;
}

/**
 * The no-course entry point to agent maintenance (Home screen / global
 * shortcut before a course is open). Inside a course, the dedicated Agents
 * rail section is used instead. Both render the same `AgentsManager` body, so
 * there is a single implementation to keep correct — this is just the modal
 * chrome around it.
 */
export function AgentsPanel({ open, onClose }: Props) {
  return (
    <Modal open={open} onClose={onClose} title="Active agents & runs" width={720}>
      <div className="max-h-[70vh] overflow-auto pr-1">
        <AgentsManager />
      </div>
      <div className="flex justify-end mt-5">
        <Button variant="ghost" onClick={onClose}>
          Close
        </Button>
      </div>
    </Modal>
  );
}
