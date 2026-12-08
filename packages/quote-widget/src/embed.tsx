import * as React from "react";
import { createRoot } from "react-dom/client";
import "./styles/widget.css";
import { QuoteChatOverlay } from "./components/QuoteChatOverlay";

export interface MountWidgetOptions {
  apiBaseUrl?: string;
  triggerSelector?: string;
}

function WidgetHost({
  apiBaseUrl,
  triggerSelector = "[data-factori-quote-trigger]",
}: MountWidgetOptions) {
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    const handler = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest(triggerSelector)) {
        e.preventDefault();
        setOpen(true);
      }
    };
    document.addEventListener("click", handler);
    return () => document.removeEventListener("click", handler);
  }, [triggerSelector]);

  return (
    <QuoteChatOverlay
      open={open}
      onOpenChange={setOpen}
      apiBaseUrl={apiBaseUrl}
    />
  );
}

export function mountFactoriQuoteOverlay(
  container: HTMLElement,
  options: MountWidgetOptions = {},
) {
  const root = createRoot(container);
  root.render(<WidgetHost {...options} />);
  return () => root.unmount();
}

export { QuoteChatOverlay };
