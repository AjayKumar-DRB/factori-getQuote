import * as React from "react";
import { Dialog, DialogContent } from "./ui/dialog";
import { QuoteAssistantWorkspace } from "./QuoteAssistantWorkspace";

export interface QuoteChatOverlayProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  apiBaseUrl?: string;
  initialCategory?: string;
  showStepProgress?: boolean;
}

export function QuoteChatOverlay({
  open,
  onOpenChange,
  apiBaseUrl = "http://localhost:4000",
  initialCategory,
}: QuoteChatOverlayProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl p-0">
        <QuoteAssistantWorkspace
          apiBaseUrl={apiBaseUrl}
          initialCategory={initialCategory}
          embeddedInModal
          onCloseModal={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
