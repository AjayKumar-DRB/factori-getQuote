import * as React from "react";
import {
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  INDIAN_STATES,
  INDIAN_STATES_AND_CITIES,
  LANGUAGE_META,
  MIN_ORDER_QUANTITY,
  SUPPORTED_LANGUAGES,
  TRANSLATIONS,
  renderTemplate,
  type ChatMessage,
  type ChatResponse,
  type GeneratedQuote,
  type InputModality,
  type QuickControl,
  type QuoteDraft,
  type SupportedLanguage,
  type WorkflowStage,
} from "@factori/shared";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { FormattedChatText } from "./FormattedChatText";
import { QuotationResultScreen } from "./QuotationResultScreen";
import { useVoiceAgent } from "../hooks/useVoiceAgent";

export interface QuoteAssistantWorkspaceProps {
  apiBaseUrl?: string;
  initialCategory?: string;
  embeddedInModal?: boolean;
  onCloseModal?: () => void;
}

function createInitialMessages(lang: SupportedLanguage): ChatMessage[] {
  return [
    {
      id: "welcome",
      role: "assistant",
      content: TRANSLATIONS[lang].welcomeMessage,
      createdAt: new Date().toISOString(),
      modality: "chat",
      stage: "gathering",
      localizationKey: "welcomeMessage",
    },
  ];
}

export function QuoteAssistantWorkspace({
  apiBaseUrl = "http://localhost:4000",
  initialCategory,
  embeddedInModal = false,
  onCloseModal,
}: QuoteAssistantWorkspaceProps) {
  const [language, setLanguage] = React.useState<SupportedLanguage>("English");
  const [modality, setModality] = React.useState<InputModality>("chat");
  const [autoSpeak, setAutoSpeak] = React.useState(true);

  const [sessionId, setSessionId] = React.useState<string | undefined>(undefined);
  const [stage, setStage] = React.useState<WorkflowStage>("gathering");
  const [draft, setDraft] = React.useState<QuoteDraft>({
    preferredLanguage: "English",
    phoneCountryCode: "+91",
    agreedToTerms: true,
    subscribeUpdates: true,
    ...(initialCategory ? { category: initialCategory, product: initialCategory } : {}),
  });
  const [quote, setQuote] = React.useState<GeneratedQuote | undefined>(undefined);
  const [generatedAt, setGeneratedAt] = React.useState<string>(() => new Date().toISOString());
  const [representativeRequested, setRepresentativeRequested] = React.useState(false);
  const [representativeMessage, setRepresentativeMessage] = React.useState<string | undefined>(
    undefined,
  );
  const [messages, setMessages] = React.useState<ChatMessage[]>(() =>
    createInitialMessages("English"),
  );

  const [inputText, setInputText] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [actionLoading, setActionLoading] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  // Inline quick-picker states
  const [categoryQuery, setCategoryQuery] = React.useState("");
  const [customQty, setCustomQty] = React.useState("");
  const [customTimeline, setCustomTimeline] = React.useState("");
  const [selectedState, setSelectedState] = React.useState("");
  const [selectedCity, setSelectedCity] = React.useState("");
  const [contactName, setContactName] = React.useState("");
  const [contactEmail, setContactEmail] = React.useState("");
  const [contactPhone, setContactPhone] = React.useState("");

  const scrollRef = React.useRef<HTMLDivElement | null>(null);
  const latestMessageRef = React.useRef<HTMLDivElement | null>(null);
  const composerInputRef = React.useRef<HTMLInputElement | null>(null);
  const t = TRANSLATIONS[language];
  const voice = useVoiceAgent(language);

  React.useEffect(() => {
    if (initialCategory && !sessionId) {
      setDraft((prev) => ({
        ...prev,
        category: initialCategory,
        product: prev.product || initialCategory,
      }));
    }
  }, [initialCategory, sessionId]);

  React.useEffect(() => {
    const last = messages[messages.length - 1];
    if (!loading && last?.role === "assistant" && (last.quote || last.content.length > 200)) {
      latestMessageRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const applyServerMessages = (serverMsgs: ChatMessage[] | undefined, fallbackReply: ChatMessage) => {
    if (!serverMsgs || serverMsgs.length === 0) {
      setMessages((prev) => [...prev, fallbackReply]);
      return;
    }
    setMessages((prev) => {
      const welcome = prev.find((m) => m.id === "welcome");
      return welcome ? [welcome, ...serverMsgs] : serverMsgs;
    });
  };

  const handleLanguageChange = async (nextLang: SupportedLanguage) => {
    if (nextLang === language) return;
    voice.stopSpeaking();
    setLanguage(nextLang);
    setDraft((prev) => ({ ...prev, preferredLanguage: nextLang }));

    setMessages((prev) =>
      prev.map((m) =>
        m.id === "welcome" ? { ...m, content: TRANSLATIONS[nextLang].welcomeMessage } : m,
      ),
    );

    if (!sessionId) return;

    try {
      const res = await fetch(`${apiBaseUrl}/api/chat/language`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, language: nextLang }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          draft?: QuoteDraft;
          messages?: ChatMessage[];
        };
        if (data.draft) setDraft(data.draft);
        if (data.messages) {
          setMessages((prev) => {
            const welcome = prev.find((m) => m.id === "welcome");
            return welcome ? [welcome, ...data.messages!] : data.messages!;
          });
        }
      }
    } catch {
      // Keep local switch active
    }
  };

  const handleModalitySwitch = (nextModality: InputModality) => {
    if (nextModality === "chat") {
      voice.stopListening();
      voice.stopSpeaking();
    }
    setModality(nextModality);
  };

  const sendTurn = async (text: string, draftPatch?: Partial<QuoteDraft>) => {
    if (!text.trim() || loading) return;
    setErrorMsg(null);
    voice.stopSpeaking();
    if (voice.isListening) voice.stopListening();

    const activeModality = modality;
    const optimisticUser: ChatMessage = {
      id: `local-${Date.now()}`,
      role: "user",
      content: text,
      createdAt: new Date().toISOString(),
      modality: activeModality,
      stage,
    };

    setMessages((prev) => [...prev, optimisticUser]);
    setInputText("");
    voice.setTranscript("");
    setLoading(true);

    try {
      const res = await fetch(`${apiBaseUrl}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          message: text,
          modality: activeModality,
          preferredLanguage: language,
          draftPatch,
        }),
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.message || `Request failed (${res.status})`);
      }

      const data = (await res.json()) as ChatResponse;
      setSessionId(data.sessionId);
      setStage(data.stage);
      setDraft(data.draft);

      const newLang = data.draft.preferredLanguage || language;
      if (newLang !== language) {
        setLanguage(newLang);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === "welcome" ? { ...m, content: TRANSLATIONS[newLang].welcomeMessage } : m,
          ),
        );
      }

      applyServerMessages(data.messages, data.reply);

      if (data.quote) {
        setQuote(data.quote);
        setGeneratedAt(new Date().toISOString());
        setRepresentativeRequested(false);
        setRepresentativeMessage(undefined);
      }

      if (activeModality === "voice" && autoSpeak && data.reply?.content) {
        voice.speak(data.reply.content);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Unable to reach Factori Quote service. Please ensure the API is running.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleConnectRepresentative = async () => {
    if (!sessionId || actionLoading) return;
    setActionLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`${apiBaseUrl}/api/quotes/${sessionId}/convert`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "connect_representative" }),
      });
      if (!res.ok) throw new Error(`Request failed (${res.status})`);
      const data = (await res.json()) as ChatResponse;
      setStage(data.stage);
      setRepresentativeRequested(true);
      setRepresentativeMessage(data.reply?.content);
      applyServerMessages(data.messages, data.reply);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to send request");
    } finally {
      setActionLoading(false);
    }
  };

  const handleEditRequirements = () => {
    voice.stopSpeaking();
    const note = renderTemplate(t.estimate.editPromptNote, {
      quoteRef: quote?.quoteRef || "",
    });
    setMessages((prev) => {
      const last = prev[prev.length - 1];
      if (last?.id.startsWith("edit-prompt-")) return prev;
      return [
        ...prev,
        {
          id: `edit-prompt-${Date.now()}`,
          role: "assistant",
          content: note,
          createdAt: new Date().toISOString(),
          modality: "chat",
          stage,
        },
      ];
    });
    setTimeout(() => composerInputRef.current?.focus(), 60);
  };

  const handleStartNewQuote = () => {
    voice.stopListening();
    voice.stopSpeaking();
    setSessionId(undefined);
    setStage("gathering");
    setQuote(undefined);
    setRepresentativeRequested(false);
    setRepresentativeMessage(undefined);
    setDraft({
      preferredLanguage: language,
      phoneCountryCode: "+91",
      agreedToTerms: true,
      subscribeUpdates: true,
    });
    setCategoryQuery("");
    setCustomQty("");
    setCustomTimeline("");
    setSelectedState("");
    setSelectedCity("");
    setContactName("");
    setContactEmail("");
    setContactPhone("");
    setErrorMsg(null);
    setMessages(createInitialMessages(language));
  };

  const renderQuickControl = (qc: QuickControl, isLatest: boolean) => {
    if (!isLatest || stage !== "gathering") return null;

    if (qc.type === "ambiguity_confirm" && qc.options && qc.options.length > 0) {
      return (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {qc.options.map((opt) => (
            <button
              key={opt}
              type="button"
              disabled={loading}
              onClick={() =>
                sendTurn(
                  opt,
                  qc.field === "quantity"
                    ? { quantity: Number(opt), pendingAmbiguity: null }
                    : { [qc.field]: opt, pendingAmbiguity: null },
                )
              }
              className="rounded-full border border-[#FF5E14] bg-[#FBF5E3] px-3 py-1 text-xs font-semibold text-[#7A5D0B] transition hover:bg-[#FF5E14] hover:text-white cursor-pointer"
            >
              {opt}
            </button>
          ))}
        </div>
      );
    }

    if (qc.type === "chips" && qc.options) {
      return (
        <div className="mt-2.5 space-y-2">
          <div className="flex flex-wrap gap-1.5">
            {qc.options.map((opt) => (
              <button
                key={opt}
                type="button"
                disabled={loading}
                onClick={() =>
                  sendTurn(opt, {
                    [qc.field]: opt,
                    pendingAmbiguity: null,
                  } as Partial<QuoteDraft>)
                }
                className="rounded-full border border-[#0B2E4F]/20 bg-[#F5F7FA] px-3 py-1 text-xs font-medium text-[#0B2E4F] transition hover:border-[#FF5E14] hover:bg-[#FF5E14] hover:text-white cursor-pointer"
              >
                {opt}
              </button>
            ))}
          </div>
          {qc.field === "deliveryTimeline" && (
            <div className="flex items-center gap-2">
              <Input
                value={customTimeline}
                onChange={(e) => setCustomTimeline(e.target.value)}
                placeholder={t.quickLabels.customTimelinePlaceholder}
                className="h-8 text-xs"
              />
              <Button
                type="button"
                size="sm"
                disabled={!customTimeline.trim() || loading}
                onClick={() => {
                  const val = customTimeline.trim();
                  setCustomTimeline("");
                  void sendTurn(val, { deliveryTimeline: val });
                }}
              >
                {t.quickLabels.setTimeline}
              </Button>
            </div>
          )}
        </div>
      );
    }

    if (qc.type === "category_select" && qc.options) {
      const filtered = qc.options
        .filter((o) => o.toLowerCase().includes(categoryQuery.toLowerCase()))
        .slice(0, 14);
      return (
        <div className="mt-2.5 space-y-2 rounded-lg border border-[#E3E8EF] bg-[#F5F7FA] p-2.5">
          <Input
            value={categoryQuery}
            onChange={(e) => setCategoryQuery(e.target.value)}
            placeholder={t.quickLabels.searchCategories}
            className="h-8 text-xs"
          />
          <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">
            {filtered.map((cat) => (
              <button
                key={cat}
                type="button"
                disabled={loading}
                onClick={() => sendTurn(`Category: ${cat}`, { category: cat })}
                className="rounded-md border border-[#CED4DA] bg-white px-2.5 py-1 text-xs font-medium text-[#12263A] hover:border-[#FF5E14] hover:bg-[#FF5E14] hover:text-white cursor-pointer"
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (qc.type === "quantity_chips" && qc.options) {
      const parsedCustom = Number(customQty);
      return (
        <div className="mt-2.5 space-y-2 rounded-lg border border-[#E3E8EF] bg-[#F5F7FA] p-2.5">
          <div className="flex flex-wrap gap-1.5">
            {qc.options.map((qtyStr) => (
              <button
                key={qtyStr}
                type="button"
                disabled={loading}
                onClick={() => sendTurn(`${qtyStr} units`, { quantity: Number(qtyStr) })}
                className="rounded-full border border-[#0B2E4F]/20 bg-white px-3 py-1 text-xs font-semibold text-[#0B2E4F] transition hover:border-[#FF5E14] hover:bg-[#FF5E14] hover:text-white cursor-pointer"
              >
                {qtyStr}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <Input
              type="number"
              min={MIN_ORDER_QUANTITY}
              value={customQty}
              onChange={(e) => setCustomQty(e.target.value)}
              placeholder={t.quickLabels.customQtyPlaceholder}
              className="h-8 text-xs"
            />
            <Button
              type="button"
              size="sm"
              disabled={!parsedCustom || parsedCustom < MIN_ORDER_QUANTITY || loading}
              onClick={() => {
                setCustomQty("");
                void sendTurn(`${parsedCustom} units`, { quantity: parsedCustom });
              }}
            >
              {t.quickLabels.setQty}
            </Button>
          </div>
        </div>
      );
    }

    if (qc.type === "contact_form") {
      const effName = draft.name || contactName.trim();
      const effEmail = draft.email || contactEmail.trim();
      const effPhone = draft.phone || contactPhone.trim();
      const canSubmit = Boolean(effName && effEmail && effPhone);
      return (
        <div className="mt-2.5 space-y-2 rounded-lg border border-[#E3E8EF] bg-[#F5F7FA] p-2.5">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {!draft.name && (
              <Input
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder={t.fields.name}
                className="h-8 text-xs"
              />
            )}
            {!draft.email && (
              <Input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder={t.fields.email}
                className="h-8 text-xs"
              />
            )}
            {!draft.phone && (
              <Input
                type="tel"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder={t.fields.phone}
                className="h-8 text-xs"
              />
            )}
          </div>
          <Button
            type="button"
            size="sm"
            disabled={!canSubmit || loading}
            onClick={() => {
              const parts = [
                !draft.name ? contactName.trim() : null,
                !draft.email ? contactEmail.trim() : null,
                !draft.phone ? contactPhone.trim() : null,
              ].filter(Boolean);
              void sendTurn(parts.join(", "), {
                name: effName,
                email: effEmail,
                phone: effPhone,
              });
            }}
          >
            {t.quickLabels.generateQuote}
          </Button>
        </div>
      );
    }

    if (qc.type === "state_city_select") {
      const cities = selectedState ? INDIAN_STATES_AND_CITIES[selectedState] ?? [] : [];
      return (
        <div className="mt-2.5 grid grid-cols-1 gap-2 rounded-lg border border-[#E3E8EF] bg-[#F5F7FA] p-2.5 sm:grid-cols-3">
          <select
            value={selectedState}
            onChange={(e) => {
              setSelectedState(e.target.value);
              setSelectedCity("");
            }}
            className="h-9 rounded-md border border-[#CED4DA] bg-white px-2 text-xs text-[#12263A]"
          >
            <option value="">{t.quickLabels.selectState}</option>
            {INDIAN_STATES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          <select
            value={selectedCity}
            disabled={!selectedState}
            onChange={(e) => setSelectedCity(e.target.value)}
            className="h-9 rounded-md border border-[#CED4DA] bg-white px-2 text-xs text-[#12263A] disabled:opacity-50"
          >
            <option value="">{t.quickLabels.selectCity}</option>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <Button
            size="sm"
            disabled={!selectedState || !selectedCity || loading}
            onClick={() =>
              sendTurn(`Delivery to ${selectedCity}, ${selectedState}`, {
                state: selectedState,
                city: selectedCity,
              })
            }
          >
            {t.quickLabels.confirmLocation}
          </Button>
        </div>
      );
    }

    return null;
  };

  const composerText =
    modality === "voice"
      ? `${voice.transcript}${voice.interimTranscript ? ` ${voice.interimTranscript}` : ""}`
      : inputText;

  const isFreshConversation = messages.length === 1 && !sessionId;
  const nearReadyToLookup = Boolean(
    draft.category && draft.product && draft.quantity && draft.city && draft.name && draft.email && draft.phone,
  );

  return (
    <div
      className={`flex flex-col overflow-hidden bg-white ${
        embeddedInModal
          ? "h-[90vh] max-h-[820px] w-full"
          : "min-h-[680px] rounded-2xl border border-[#E3E8EF] shadow-lg lg:h-[calc(100vh-140px)]"
      }`}
    >
      {/* Header */}
      <div className="relative bg-[#0B2E4F] px-4 py-4 text-white sm:px-6">
        {embeddedInModal && onCloseModal && (
          <button
            type="button"
            onClick={onCloseModal}
            aria-label={t.closeLabel}
            className="absolute right-3 top-3 rounded-lg p-1.5 text-white/80 transition hover:bg-white/10 hover:text-white sm:right-5 sm:top-4 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        )}

        <div
          className={`mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 ${
            embeddedInModal && onCloseModal ? "pr-9 sm:pr-10" : ""
          }`}
        >
          <div className="min-w-0">
            <Badge variant="orange" className="px-2.5 py-0.5 text-[11px]">
              <Sparkles className="h-3 w-3" />
              {t.badge}
            </Badge>
            <h2 className="mt-1.5 font-display text-xl font-extrabold tracking-tight sm:text-2xl">
              {t.title}
            </h2>
            <p className="mt-0.5 text-xs text-[#C6D5E3] sm:text-sm">{t.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Chat / Voice Mode Switcher */}
            <div className="flex items-center rounded-lg border border-white/20 bg-white/10 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => handleModalitySwitch("chat")}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold transition cursor-pointer ${
                  modality === "chat" ? "bg-[#FF5E14] text-white" : "text-white/80 hover:text-white"
                }`}
              >
                <MessageSquare className="h-3.5 w-3.5" />
                {t.modeChat}
              </button>
              <button
                type="button"
                onClick={() => handleModalitySwitch("voice")}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold transition cursor-pointer ${
                  modality === "voice" ? "bg-[#FF5E14] text-white" : "text-white/80 hover:text-white"
                }`}
              >
                <Mic className="h-3.5 w-3.5" />
                {t.modeVoice}
              </button>
            </div>

            {/* Language Selector */}
            <div className="flex items-center rounded-lg border border-white/20 bg-white/10 p-0.5 text-xs">
              {SUPPORTED_LANGUAGES.map((langOpt) => (
                <button
                  key={langOpt}
                  type="button"
                  onClick={() => void handleLanguageChange(langOpt)}
                  className={`rounded-md px-2.5 py-1 font-medium transition cursor-pointer ${
                    language === langOpt
                      ? "bg-[#C9A227] font-bold text-[#12263A]"
                      : "text-white/80 hover:text-white"
                  }`}
                >
                  {LANGUAGE_META[langOpt].shortLabel}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Single-View Conversation Stream */}
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto bg-[#FAFBFC] px-4 py-6 sm:px-6">
        <div className="mx-auto flex max-w-3xl flex-col space-y-4">
          {(() => {
            const latestQuoteMsgId = [...messages].reverse().find((m) => Boolean(m.quote))?.id;
            return messages.map((msg, idx) => {
              const isUser = msg.role === "user";
              const isLatest = idx === messages.length - 1;
              return (
                <div
                  key={msg.id}
                  ref={isLatest ? latestMessageRef : undefined}
                  className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-relaxed sm:max-w-[85%] ${
                      isUser
                        ? "rounded-br-sm bg-[#0B2E4F] text-white"
                        : "rounded-bl-sm border border-[#E3E8EF] bg-white text-[#12263A] shadow-xs"
                    }`}
                  >
                    {isUser && msg.modality === "voice" && (
                      <div className="mb-1 inline-flex items-center gap-1 rounded bg-white/15 px-1.5 py-0.5 text-[10px] text-[#E3C860]">
                        <Mic className="h-2.5 w-2.5" />
                        {t.modeVoice}
                      </div>
                    )}

                    <FormattedChatText content={msg.content} inverted={isUser} />
                    {msg.quickControl && renderQuickControl(msg.quickControl, isLatest)}
                  </div>

                  {/* Minimal Inline Estimate Summary + CTA Buttons (render active latest estimate; mark superseded ones) */}
                  {msg.quote && msg.id === latestQuoteMsgId && (
                    <div className="w-full max-w-[96%] sm:max-w-[90%]">
                      <QuotationResultScreen
                        quote={msg.quote}
                        draft={draft}
                        language={language}
                        generatedAt={generatedAt}
                        representativeRequested={representativeRequested}
                        representativeMessage={representativeMessage}
                        actionLoading={actionLoading}
                        onConnectRepresentative={() => void handleConnectRepresentative()}
                        onEditRequirements={handleEditRequirements}
                        onStartNewQuote={handleStartNewQuote}
                      />
                    </div>
                  )}
                  {msg.quote && msg.id !== latestQuoteMsgId && (
                    <div className="mt-1.5 rounded-md border border-[#E3E8EF] bg-[#F5F7FA] px-2.5 py-1 text-[11px] text-[#5A6B7E]">
                      {msg.quote.quoteRef} • Updated below
                    </div>
                  )}
                </div>
              );
            });
          })()}

          {/* Starter Prompts on Empty Conversation */}
          {isFreshConversation && !loading && (
            <div className="pt-1">
              <p className="mb-2 text-xs font-medium text-[#5A6B7E]">{t.starterHeading}</p>
              <div className="flex flex-wrap gap-2">
                {t.starterPrompts.map((starter) => (
                  <button
                    key={starter.label}
                    type="button"
                    onClick={() => void sendTurn(starter.message)}
                    className="rounded-full border border-[#0B2E4F]/20 bg-white px-4 py-2 text-xs font-semibold text-[#0B2E4F] shadow-xs transition hover:border-[#FF5E14] hover:bg-[#FF5E14] hover:text-white cursor-pointer"
                  >
                    {starter.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Lookup Status Shown Only During Active Operation */}
          {loading && (
            <div className="flex w-fit items-center gap-2 rounded-xl border border-[#E3E8EF] bg-white px-4 py-2.5 text-xs font-medium text-[#5A6B7E] shadow-xs">
              <Loader2 className="h-4 w-4 animate-spin text-[#FF5E14]" />
              <span>{nearReadyToLookup ? t.generatingStatus : t.searchingDbStatus}</span>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {errorMsg}
            </div>
          )}
        </div>
      </div>

      {/* Fixed Bottom Chat / Voice Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendTurn(composerText);
        }}
        className="border-t border-[#E3E8EF] bg-white px-4 py-3 sm:px-6"
      >
        <div className="mx-auto max-w-3xl">
          {modality === "voice" && (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E3E8EF] bg-[#F5F7FA] p-3">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={voice.isListening ? "default" : "navy"}
                  disabled={!voice.isSupported || loading}
                  onClick={() =>
                    voice.isListening ? voice.stopListening() : voice.startListening()
                  }
                >
                  {voice.isListening ? (
                    <>
                      <MicOff className="h-4 w-4" /> {t.listenStop}
                    </>
                  ) : (
                    <>
                      <Mic className="h-4 w-4" /> {t.listenStart}
                    </>
                  )}
                </Button>

                {voice.isListening && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FF5E14]">
                    <span className="h-2 w-2 rounded-full bg-[#FF5E14]" />
                    {t.listeningActive}
                  </span>
                )}

                {voice.isSpeaking && (
                  <Button type="button" size="sm" variant="outline" onClick={voice.stopSpeaking}>
                    <VolumeX className="h-3.5 w-3.5 text-[#FF5E14]" />
                    {t.speakingStop}
                  </Button>
                )}
              </div>

              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#12263A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoSpeak}
                  onChange={(e) => setAutoSpeak(e.target.checked)}
                />
                <Volume2 className="h-3.5 w-3.5 text-[#0B2E4F]" />
                <span>{t.autoSpeakLabel}</span>
              </label>

              {!voice.isSupported && (
                <p className="w-full text-[11px] text-amber-800">{t.voiceUnsupported}</p>
              )}
              {voice.voiceError && (
                <p className="w-full text-[11px] text-red-700">{voice.voiceError}</p>
              )}
            </div>
          )}

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant={modality === "voice" ? "default" : "outline"}
              size="icon"
              onClick={() =>
                handleModalitySwitch(modality === "voice" ? "chat" : "voice")
              }
              title={modality === "voice" ? t.modeChat : t.modeVoice}
              aria-label="Toggle Voice Mode"
            >
              <Mic className="h-4 w-4" />
            </Button>
            <Input
              ref={composerInputRef}
              value={composerText}
              onChange={(e) =>
                modality === "voice"
                  ? voice.setTranscript(e.target.value)
                  : setInputText(e.target.value)
              }
              placeholder={
                modality === "voice" ? t.voiceInputPlaceholder : t.inputPlaceholder
              }
              disabled={loading}
              className="flex-1"
            />
            <Button type="submit" disabled={loading || !composerText.trim()}>
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">{t.sendLabel}</span>
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
