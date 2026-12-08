import type { SupportedLanguage } from "./schemas.js";

export interface LanguageMetadata {
  code: "en" | "ta" | "hi";
  name: SupportedLanguage;
  nativeLabel: string;
  shortLabel: string;
  speechLocale: string;
}

export const LANGUAGE_META: Record<SupportedLanguage, LanguageMetadata> = {
  English: {
    code: "en",
    name: "English",
    nativeLabel: "English",
    shortLabel: "EN",
    speechLocale: "en-IN",
  },
  Tamil: {
    code: "ta",
    name: "Tamil",
    nativeLabel: "தமிழ்",
    shortLabel: "தமிழ்",
    speechLocale: "ta-IN",
  },
  Hindi: {
    code: "hi",
    name: "Hindi",
    nativeLabel: "हिन्दी",
    shortLabel: "हिन्दी",
    speechLocale: "hi-IN",
  },
};

export interface TranslationBundle {
  badge: string;
  title: string;
  subtitle: string;
  closeLabel: string;
  modeChat: string;
  modeVoice: string;
  tabCmoChat: string;
  tabEstimateDoc: string;
  inputPlaceholder: string;
  voiceInputPlaceholder: string;
  sendLabel: string;
  listenStart: string;
  listenStop: string;
  listeningActive: string;
  speakingStop: string;
  voiceUnsupported: string;
  voiceTranscriptLabel: string;
  voiceHint: string;
  autoSpeakLabel: string;
  welcomeMessage: string;
  starterHeading: string;
  starterPrompts: Array<{ label: string; message: string }>;
  generatingStatus: string;
  searchingDbStatus: string;
  searchingWebStatus: string;
  priceUnavailableStatus: string;
  fields: {
    name: string;
    email: string;
    phone: string;
    category: string;
    product: string;
    purposeOfProcurement: string;
    preferredLanguage: string;
    quantity: string;
    deliveryTimeline: string;
    state: string;
    city: string;
  };
  quickLabels: {
    selectCategory: string;
    searchCategories: string;
    orderQuantity: string;
    customQtyPlaceholder: string;
    setQty: string;
    purpose: string;
    timeline: string;
    customTimelinePlaceholder: string;
    setTimeline: string;
    selectStateCity: string;
    selectState: string;
    selectCity: string;
    confirmLocation: string;
    contactDetails: string;
    generateQuote: string;
    confirmChoice: string;
  };
  estimate: {
    readyHeading: string;
    unavailableHeading: string;
    documentTitle: string;
    summaryDocTitle: string;
    quoteRef: string;
    generatedDateLabel: string;
    statusCatalogue: string;
    statusWebIndicative: string;
    statusUnavailable: string;
    statusRecorded: string;
    sourceCatalogueDesc: string;
    sourceWebDesc: string;
    sourceUnavailableDesc: string;
    customerHeading: string;
    productHeading: string;
    pricingHeading: string;
    itemSpecCol: string;
    qtyCol: string;
    unitPriceCol: string;
    totalCol: string;
    currencyLabel: string;
    pricingSourceLabel: string;
    unitPriceRangeLabel: string;
    subtotalLabel: string;
    estimatedRangeTotalLabel: string;
    gstLabel: string;
    freightLabel: string;
    estimatedTotalLabel: string;
    deliveryLabel: string;
    locationLabel: string;
    externalRefsHeading: string;
    retrievedOnLabel: string;
    verificationDisclaimer: string;
    estimateNotOrderNote: string;
    unavailableMessage: string;
    viewInEnglish: string;
    viewInLocal: string;
    downloadEstimate: string;
    downloadSummary: string;
    downloadingPdf: string;
    connectRepresentative: string;
    connectingRepresentative: string;
    representativeStatusHonest: string;
    editRequirements: string;
    startNewQuote: string;
    editPromptNote: string;
  };
  prompts: {
    askCategory: string;
    askProduct: string;
    askBagType: string;
    askQuantity: string;
    askPurpose: string;
    askTimeline: string;
    askLocation: string;
    askContactPrefix: string;
    askInvalidEmail: string;
    askInvalidPhone: string;
    askInvalidQuantity: string;
    confirmAmbiguityPrefix: string;
    languageSwitched: string;
    readyGenerating: string;
    quoteSummaryCatalogue: string;
    quoteSummaryWeb: string;
    quoteSummaryUnavailable: string;
    requestRecordedReply: string;
    representativeRecordedReply: string;
  };
}

export const TRANSLATIONS: Record<SupportedLanguage, TranslationBundle> = {
  English: {
    badge: "Factori AI",
    title: "Get your quote",
    subtitle: "Tell us what you need. We'll help you find the right product and prepare your quote.",
    closeLabel: "Exit",
    modeChat: "Chat",
    modeVoice: "Voice",
    tabCmoChat: "CMO Chat",
    tabEstimateDoc: "Estimate",
    inputPlaceholder: "Describe what you need (e.g. 500 cotton T-shirts to Bangalore by Jan 15)...",
    voiceInputPlaceholder: "Speak or edit your transcribed speech before sending...",
    sendLabel: "Send",
    listenStart: "Start Speaking",
    listenStop: "Stop Listening",
    listeningActive: "Listening...",
    speakingStop: "Stop Audio",
    voiceUnsupported: "Live microphone transcription is unavailable in this browser; you can still type or use audio playback.",
    voiceTranscriptLabel: "Speech transcript",
    voiceHint: "Speak clearly in English, Tamil, or Hindi. Ambiguous numbers or contacts will be confirmed.",
    autoSpeakLabel: "Audio reply",
    welcomeMessage:
      "Tell us what product you're looking to source or manufacture, along with your approximate quantity and delivery city — I'll handle the details step by step.",
    starterHeading: "Try starting with",
    starterPrompts: [
      { label: "Custom T-shirts", message: "I need custom T-shirts" },
      { label: "Corporate uniforms", message: "I need corporate uniforms" },
      { label: "Bags", message: "I need some bags" },
      { label: "Something else", message: "I am looking to source another product" },
    ],
    generatingStatus: "Checking catalogue and pricing...",
    searchingDbStatus: "Searching Factori catalogue...",
    searchingWebStatus: "Checking external product listings...",
    priceUnavailableStatus: "Price pending verification...",
    fields: {
      name: "Customer Name",
      email: "Email Address",
      phone: "Phone Number",
      category: "Item Category",
      product: "Product",
      purposeOfProcurement: "Procurement Purpose",
      preferredLanguage: "Language",
      quantity: "Quantity",
      deliveryTimeline: "Delivery Timeline",
      state: "State",
      city: "City",
    },
    quickLabels: {
      selectCategory: "Select Item Category",
      searchCategories: "Search categories...",
      orderQuantity: "Select or enter quantity",
      customQtyPlaceholder: "Min 100 (e.g. 500)",
      setQty: "Set Qty",
      purpose: "Purpose of Procurement",
      timeline: "Delivery Timeline",
      customTimelinePlaceholder: "Or enter date/timeline (e.g. by Jan 15)",
      setTimeline: "Set Timeline",
      selectStateCity: "Select Delivery State & City",
      selectState: "Select State",
      selectCity: "Select City",
      confirmLocation: "Confirm Location",
      contactDetails: "Customer Contact Details",
      generateQuote: "Prepare Estimate",
      confirmChoice: "Confirm Selection",
    },
    estimate: {
      readyHeading: "Your estimate is ready!",
      unavailableHeading: "Your requirement summary is ready",
      documentTitle: "Quotation Estimate",
      summaryDocTitle: "Requirement Summary",
      quoteRef: "Estimate Reference",
      generatedDateLabel: "Generated Date",
      statusCatalogue: "Catalogue estimate",
      statusWebIndicative: "External web reference",
      statusUnavailable: "Price pending verification",
      statusRecorded: "Representative requested",
      sourceCatalogueDesc: "Internal Factori catalogue",
      sourceWebDesc: "External web reference (indicative market listings only)",
      sourceUnavailableDesc: "No reliable automated price found — requires human verification",
      customerHeading: "Customer Information",
      productHeading: "Product Requirements",
      pricingHeading: "Pricing Information",
      itemSpecCol: "Item / Specification",
      qtyCol: "Quantity",
      unitPriceCol: "Unit Price",
      totalCol: "Estimated Total",
      currencyLabel: "Currency",
      pricingSourceLabel: "Pricing Source",
      unitPriceRangeLabel: "Indicative Unit Price Range",
      subtotalLabel: "Subtotal (Unit Price × Qty)",
      estimatedRangeTotalLabel: "Indicative Total Range",
      gstLabel: "GST (Configured Rate)",
      freightLabel: "Estimated Freight",
      estimatedTotalLabel: "Estimated Total",
      deliveryLabel: "Delivery Timeline",
      locationLabel: "State & City",
      externalRefsHeading: "Comparable External Reference Sources",
      retrievedOnLabel: "Retrieved",
      verificationDisclaimer:
        "Indicative external market reference only — not a verified Factori selling price or confirmed quotation. Final pricing requires Factori factory verification.",
      estimateNotOrderNote:
        "This document is a non-binding quotation estimate, not an order confirmation or tax invoice.",
      unavailableMessage:
        "We captured all of your requirements, but no reliable pricing was found in Factori's internal catalogue or external listings. Rather than estimating an unverified price, please connect with a Factori representative for exact factory pricing.",
      viewInEnglish: "View English version",
      viewInLocal: "View in selected language",
      downloadEstimate: "Download estimate",
      downloadSummary: "Download requirement summary",
      downloadingPdf: "Generating PDF...",
      connectRepresentative: "Connect me with a Factori representative",
      connectingRepresentative: "Recording request...",
      representativeStatusHonest:
        "Your request ({{quoteRef}}) and details have been saved. Live representative assignment is awaiting CRM integration — no representative has been assigned automatically yet.",
      editRequirements: "Edit requirements",
      startNewQuote: "Start a new quote",
      editPromptNote:
        "You're editing estimate **{{quoteRef}}**. Tell me what you'd like to update (e.g. quantity, product, timeline, or city) — all other collected details remain saved.",
    },
    prompts: {
      askCategory: "Which item category are you looking for? Pick one below or type it in.",
      askProduct: "Could you specify the exact product or material you need (e.g., cotton T-shirt, leather laptop bag, canvas tote)?",
      askBagType: "Got it — you're looking for bags. What type of bag do you need (for example: Laptop Bags, School & College Bags, Tote Bags, or Travel Bags)?",
      askQuantity: "How many units do you need (minimum 100)? Choose a preset below or enter your exact quantity.",
      askPurpose: "What is the purpose of procurement?",
      askTimeline: "When do you need delivery? Choose a timeline or enter a target date (e.g. by January 15).",
      askLocation: "Which State and City should we deliver to?",
      askContactPrefix: "To prepare your estimate, please share your",
      askInvalidEmail: "That email address looks invalid. Could you double-check and share a valid email?",
      askInvalidPhone: "Please share a valid 10-digit phone number so we can prepare your quote.",
      askInvalidQuantity: "Minimum order quantity is 100 units. Please enter a quantity of 100 or more.",
      confirmAmbiguityPrefix: "Just to confirm what I heard — did you mean",
      languageSwitched: "Language switched to English. Let's continue from where we left off.",
      readyGenerating: "Thank you! Checking pricing and preparing your quotation...",
      quoteSummaryCatalogue:
        "{{name}}, speaking as CMO of **Factori.com** — thank you for trusting us with your **{{purpose}}** requirement for **{{quantity}} × {{product}}**.\n\nWe have prepared your **Catalogue estimate** (`{{quoteRef}}`) at **₹{{unitPrice}}/unit** (Subtotal: **₹{{subtotal}}**).\n\n- Backed by **327+ audited partner factories** and central QC\n- **100% GST input tax credit** invoice & **Shortfall Refunded** guarantee\n- Eligible for **7-day physical sampling** before bulk production\n\n*You can review the estimate below, download your PDF estimate, or click **Connect me with a Factori representative** to proceed. (Note: This is a non-binding estimate, not a confirmed order.)*",
      quoteSummaryWeb:
        "{{name}}, as CMO of **Factori.com**, I wanted to make sure you still received transparent guidance for your **{{purpose}}** order of **{{quantity}} × {{product}}**.\n\nSince no exact match exists in our internal catalogue, we checked external market listings (`{{quoteRef}}`) showing an indicative **External web reference** range of **₹{{minUnit}}–₹{{maxUnit}}/unit** (Indicative total: **₹{{minTotal}}–₹{{maxTotal}}**).\n\n- **327+ audited partner factories** can manufacture this custom to your exact specs\n- *External prices are market references only and require factory verification*\n\n*Download the estimate below or connect with a Factori representative to lock verified factory pricing.*",
      quoteSummaryUnavailable:
        "{{name}}, as CMO of **Factori.com**, thank you for sharing your **{{purpose}}** requirement for **{{quantity}} × {{product}}** (`{{quoteRef}}`).\n\nWe checked both our internal catalogue and external listings, and **no reliable automated price was found** (**Price pending verification**). Rather than inventing an estimate, our sourcing team across **327+ audited factories** will verify exact production costs for you.\n\n*Please click **Connect me with a Factori representative** below to submit your specification.*",
      requestRecordedReply:
        "Your quotation request (`{{quoteRef}}`) has been saved with contact {{contact}}. Live representative assignment is awaiting CRM integration.",
      representativeRecordedReply:
        "Your request (`{{quoteRef}}`) and contact details ({{contact}}) have been recorded. Note: Live representative routing is awaiting CRM integration — no agent has been automatically assigned yet.",
    },
  },

  Tamil: {
    badge: "Factori AI",
    title: "உங்கள் விலைப்புள்ளியைப் பெறுங்கள்",
    subtitle: "உங்களுக்கு என்ன தேவை என்பதைச் சொல்லுங்கள். சரியான பொருளைக் கண்டறிந்து மதிப்பீட்டைத் தயாரிக்க உதவுவோம்.",
    closeLabel: "வெளியேறு",
    modeChat: "அரட்டை",
    modeVoice: "குரல்",
    tabCmoChat: "CMO உரையாடல்",
    tabEstimateDoc: "மதிப்பீடு",
    inputPlaceholder: "உங்கள் தேவையைத் தெரிவிக்கவும் (உதா: பெங்களூருக்கு 500 காட்டன் டி-சர்ட்கள்)...",
    voiceInputPlaceholder: "அனுப்பும் முன் பேசிய உரையைச் சரிபார்க்கவும்...",
    sendLabel: "அனுப்பு",
    listenStart: "பேசத் தொடங்கு",
    listenStop: "நிறுத்து",
    listeningActive: "கேட்கிறது...",
    speakingStop: "ஒலியை நிறுத்து",
    voiceUnsupported: "இந்த உலாவியில் நேரடி மைக் STT இல்லை; நீங்கள் தட்டச்சு செய்யலாம்.",
    voiceTranscriptLabel: "பேச்சு உரை",
    voiceHint: "தமிழ், ஆங்கிலம் அல்லது இந்தியில் தெளிவாகப் பேசவும்.",
    autoSpeakLabel: "குரல் பதில்",
    welcomeMessage:
      "உங்களுக்குத் தேவையான பொருள், எண்ணிக்கை மற்றும் டெலிவரி நகரத்தைச் சொல்லுங்கள் — படிப்படியாக விவரங்களைச் சேகரித்து மதிப்பீட்டைத் தயாரிக்கிறேன்.",
    starterHeading: "இவற்றில் ஒன்றைத் தேர்ந்தெடுக்கலாம்",
    starterPrompts: [
      { label: "தனிப்பயன் டி-சர்ட்கள் (Custom T-shirts)", message: "எனக்கு custom T-shirts தேவை" },
      { label: "நிறுவன சீருடைகள் (Corporate uniforms)", message: "எனக்கு corporate uniforms தேவை" },
      { label: "பைகள் (Bags)", message: "எனக்கு சில bags தேவை" },
      { label: "வேறு பொருள் (Something else)", message: "நான் வேறு ஒரு பொருளை வாங்க விரும்புகிறேன்" },
    ],
    generatingStatus: "பட்டியல் மற்றும் விலையைச் சரிபார்க்கிறது...",
    searchingDbStatus: "Factori பட்டியலில் தேடுகிறது...",
    searchingWebStatus: "வெளிப்புற தயாரிப்பு பட்டியல்களைச் சரிபார்க்கிறது...",
    priceUnavailableStatus: "விலை சரிபார்ப்பு நிலுவையில் உள்ளது...",
    fields: {
      name: "வாடிக்கையாளர் பெயர்",
      email: "மின்னஞ்சல்",
      phone: "தொலைபேசி எண்",
      category: "பொருள் வகை",
      product: "பொருள்",
      purposeOfProcurement: "வாங்கும் நோக்கம்",
      preferredLanguage: "மொழி",
      quantity: "எண்ணிக்கை",
      deliveryTimeline: "டெலிவரி கால அளவு",
      state: "மாநிலம்",
      city: "நகரம்",
    },
    quickLabels: {
      selectCategory: "பொருள் வகையைத் தேர்ந்தெடுக்கவும்",
      searchCategories: "வகைகளில் தேடுங்கள்...",
      orderQuantity: "எண்ணிக்கையைத் தேர்ந்தெடுக்கவும் அல்லது உள்ளிடவும்",
      customQtyPlaceholder: "குறைந்தது 100 (உதா: 500)",
      setQty: "அமைக்கவும்",
      purpose: "வாங்கும் நோக்கம்",
      timeline: "டெலிவரி கால அளவு",
      customTimelinePlaceholder: "அல்லது தேதி உள்ளிடவும் (உதா: Jan 15)",
      setTimeline: "அமைக்கவும்",
      selectStateCity: "மாநிலம் & நகரத்தைத் தேர்ந்தெடுக்கவும்",
      selectState: "மாநிலத்தைத் தேர்ந்தெடுக்கவும்",
      selectCity: "நகரத்தைத் தேர்ந்தெடுக்கவும்",
      confirmLocation: "இடத்தை உறுதிசெய்க",
      contactDetails: "தொடர்பு விவரங்கள்",
      generateQuote: "மதிப்பீட்டைத் தயாரி",
      confirmChoice: "தேர்வை உறுதிசெய்க",
    },
    estimate: {
      readyHeading: "உங்கள் மதிப்பீடு தயார்!",
      unavailableHeading: "உங்கள் தேவைச் சுருக்கம் தயார்",
      documentTitle: "விலைப்புள்ளி மதிப்பீடு",
      summaryDocTitle: "தேவைச் சுருக்கம்",
      quoteRef: "மதிப்பீட்டு குறிப்பு எண்",
      generatedDateLabel: "உருவாக்கப்பட்ட தேதி",
      statusCatalogue: "பட்டியல் மதிப்பீடு",
      statusWebIndicative: "வெளிப்புற இணைய குறிப்பு",
      statusUnavailable: "விலை சரிபார்ப்பு நிலுவையில்",
      statusRecorded: "பிரதிநிதி கோரிக்கை பதிவு",
      sourceCatalogueDesc: "உள் Factori பட்டியல்",
      sourceWebDesc: "வெளிப்புற இணைய குறிப்பு (சந்தை குறிப்பு மட்டுமே — Factori உறுதி விலை அல்ல)",
      sourceUnavailableDesc: "நம்பகமான தானியங்கி விலை இல்லை — நேரடி சரிபார்ப்பு தேவை",
      customerHeading: "வாடிக்கையாளர் தகவல்",
      productHeading: "பொருள் தேவைகள்",
      pricingHeading: "விலை விவரம்",
      itemSpecCol: "பொருள் / விவரம்",
      qtyCol: "எண்ணிக்கை",
      unitPriceCol: "ஒரு யூனிட் விலை",
      totalCol: "மதிப்பீட்டு மொத்தம்",
      currencyLabel: "நாணயம்",
      pricingSourceLabel: "விலை ஆதாரம்",
      unitPriceRangeLabel: "குறிப்பு யூனிட் விலை வரம்பு",
      subtotalLabel: "கூட்டுத்தொகை (விலை × எண்ணிக்கை)",
      estimatedRangeTotalLabel: "குறிப்பு மொத்த வரம்பு",
      gstLabel: "GST (அமைக்கப்பட்ட விகிதம்)",
      freightLabel: "மதிப்பீட்டு சரக்கு கட்டணம்",
      estimatedTotalLabel: "மதிப்பீட்டு மொத்தம்",
      deliveryLabel: "டெலிவரி கால அளவு",
      locationLabel: "மாநிலம் & நகரம்",
      externalRefsHeading: "ஒத்த வெளிப்புற குறிப்பு ஆதாரங்கள்",
      retrievedOnLabel: "பெறப்பட்ட தேதி",
      verificationDisclaimer:
        "இது வெளிப்புற சந்தை குறிப்பு மட்டுமே — Factori-யின் உறுதிப்படுத்தப்பட்ட விலை அல்லது ஆர்டர் அல்ல. இறுதி விலைக்கு தொழிற்சாலை சரிபார்ப்பு தேவை.",
      estimateNotOrderNote:
        "இந்த ஆவணம் ஒரு மதிப்பீடு மட்டுமே; உறுதிப்படுத்தப்பட்ட ஆர்டர் அல்லது வரி பில் அல்ல.",
      unavailableMessage:
        "உங்கள் அனைத்துத் தேவைகளும் பதிவு செய்யப்பட்டுள்ளன, ஆனால் Factori பட்டியலிலும் வெளிப்புற பட்டியல்களிலும் நம்பகமான விலை கிடைக்கவில்லை. துல்லியமான தொழிற்சாலை விலைக்கு Factori பிரதிநிதியைத் தொடர்பு கொள்ளவும்.",
      viewInEnglish: "ஆங்கிலத்தில் காண்க",
      viewInLocal: "தமிழில் காண்க",
      downloadEstimate: "மதிப்பீட்டைப் பதிவிறக்குக",
      downloadSummary: "தேவைச் சுருக்கத்தைப் பதிவிறக்குக",
      downloadingPdf: "PDF உருவாக்கப்படுகிறது...",
      connectRepresentative: "என்னை Factori பிரதிநிதியுடன் இணைக்கவும்",
      connectingRepresentative: "கோரிக்கை பதிவு செய்யப்படுகிறது...",
      representativeStatusHonest:
        "உங்கள் கோரிக்கை ({{quoteRef}}) மற்றும் விவரங்கள் சேமிக்கப்பட்டுள்ளன. நேரடி பிரதிநிதி ஒதுக்கீடு CRM ஒருங்கிணைப்பிற்காக காத்திருக்கிறது — தானாக யாரும் இன்னும் ஒதுக்கப்படவில்லை.",
      editRequirements: "தேவைகளைத் திருத்துக",
      startNewQuote: "புதிய விலைப்புள்ளியைத் தொடங்கு",
      editPromptNote:
        "நீங்கள் மதிப்பீடு **{{quoteRef}}**-ஐத் திருத்துகிறீர்கள். என்ன மாற்ற வேண்டும் என்பதைச் சொல்லுங்கள் (எண்ணிக்கை, பொருள், தேதி அல்லது நகரம்) — மற்ற விவரங்கள் சேமிக்கப்பட்டுள்ளன.",
    },
    prompts: {
      askCategory: "உங்களுக்கு எந்தப் பொருள் வகை தேவை? கீழே தேர்ந்தெடுக்கவும் அல்லது தட்டச்சு செய்யவும்.",
      askProduct: "உங்களுக்குத் தேவையான சரியான பொருள் மற்றும் விவரத்தைக் குறிப்பிடவும் (உதா: காட்டன் டி-சர்ட், லெதர் லேப்டாப் பேக்).",
      askBagType: "புரிந்தது — உங்களுக்குப் பைகள் (Bags) தேவை. எந்த வகையான பை தேவை என்பதைக் குறிப்பிடவும் (Laptop Bags, Tote Bags, School Bags)?",
      askQuantity: "உங்களுக்கு எத்தனை யூனிட்கள் தேவை (குறைந்தபட்சம் 100)? கீழே தேர்ந்தெடுக்கவும் அல்லது உள்ளிடவும்.",
      askPurpose: "இந்தக் கொள்முதலின் நோக்கம் என்ன?",
      askTimeline: "எப்போது டெலிவரி தேவை? கால அளவைத் தேர்ந்தெடுக்கவும் அல்லது தேதியை உள்ளிடவும்.",
      askLocation: "எந்த மாநிலம் மற்றும் நகரத்திற்கு டெலிவரி செய்ய வேண்டும்?",
      askContactPrefix: "மதிப்பீட்டைத் தயாரிக்க, தயவுசெய்து உங்கள்",
      askInvalidEmail: "மின்னஞ்சல் முகவரி தவறாக உள்ளது. சரியான மின்னஞ்சலை வழங்கவும்.",
      askInvalidPhone: "தயவுசெய்து சரியான 10-இலக்க தொலைபேசி எண்ணை வழங்கவும்.",
      askInvalidQuantity: "குறைந்தபட்ச ஆர்டர் எண்ணிக்கை 100 யூனிட்கள் ஆகும். தயவுசெய்து 100 அல்லது அதற்கு மேற்பட்ட எண்ணிக்கையை வழங்கவும்.",
      confirmAmbiguityPrefix: "நீங்கள் சொன்னதை உறுதிப்படுத்த — நீங்கள் குறிப்பிட்டது",
      languageSwitched: "மொழி தமிழாக மாற்றப்பட்டது. விட்ட இடத்திலிருந்து தொடர்வோம்.",
      readyGenerating: "நன்றி! விலையைச் சரிபார்த்து உங்கள் விலைப்புள்ளியைத் தயாரிக்கிறேன்...",
      quoteSummaryCatalogue:
        "{{name}} அவர்களே, **Factori.com CMO** என்ற முறையில் உங்கள் **{{purpose}}** தேவைக்கான **{{quantity}} × {{product}}** மதிப்பீட்டை (`{{quoteRef}}`) பகிர்வதில் மகிழ்ச்சி.\n\n**பட்டியல் மதிப்பீடு**: **₹{{unitPrice}}/யூனிட்** (கூட்டுத்தொகை: **₹{{subtotal}}**).\n\n- **327+ தணிக்கை செய்யப்பட்ட தொழிற்சாலைகள்** & மையப்படுத்தப்பட்ட தரக்கட்டுப்பாடு\n- **100% GST உள்ளீட்டு வரி கிரெடிட்** & **குறைபாடு திருப்பியளிப்பு உத்தரவாதம்**\n- **7-நாள் மாதிரி (Sample)** வசதி\n\n*கீழே முழு மதிப்பீட்டைப் பார்த்து PDF பதிவிறக்கலாம் அல்லது Factori பிரதிநிதியைத் தொடர்பு கொள்ளலாம். (இது ஒரு மதிப்பீடு மட்டுமே, உறுதிப்படுத்தப்பட்ட ஆர்டர் அல்ல.)*",
      quoteSummaryWeb:
        "{{name}} அவர்களே, **Factori.com CMO** என்ற முறையில் உங்கள் **{{quantity}} × {{product}}** தேவைக்கு வெளிப்புற பட்டியல்கள் சரிபார்க்கப்பட்டன (`{{quoteRef}}`).\n\n**வெளிப்புற இணைய குறிப்பு** வரம்பு: **₹{{minUnit}}–₹{{maxUnit}}/யூனிட்** (குறிப்பு மொத்தம்: **₹{{minTotal}}–₹{{maxTotal}}**).\n\n*இது சந்தை குறிப்பு விலை மட்டுமே; Factori தொழிற்சாலை சரிபார்ப்பு தேவை. கீழே உள்ள பொத்தான்கள் மூலம் பதிவிறக்கலாம் அல்லது பிரதிநிதியைத் தொடர்பு கொள்ளலாம்.*",
      quoteSummaryUnavailable:
        "{{name}} அவர்களே, **{{quantity}} × {{product}}** பொருளுக்கான உங்கள் தேவைகள் (`{{quoteRef}}`) சேமிக்கப்பட்டன, ஆனால் **நம்பகமான விலை கிடைக்கவில்லை** (**விலை சரிபார்ப்பு நிலுவையில்**).\n\n*துல்லியமான தொழிற்சாலை விலைக்கு கீழே உள்ள **என்னை Factori பிரதிநிதியுடன் இணைக்கவும்** பொத்தானை அழுத்தவும்.*",
      requestRecordedReply:
        "உங்கள் கோரிக்கை (`{{quoteRef}}`) {{contact}} உடன் சேமிக்கப்பட்டது. நேரடி பிரதிநிதி ஒதுக்கீடு CRM ஒருங்கிணைப்பிற்காக காத்திருக்கிறது.",
      representativeRecordedReply:
        "உங்கள் கோரிக்கை (`{{quoteRef}}`) மற்றும் விவரங்கள் ({{contact}}) சேமிக்கப்பட்டுள்ளன. நேரடி பிரதிநிதி ஒதுக்கீடு CRM ஒருங்கிணைப்பிற்காக காத்திருக்கிறது — தானாக யாரும் இன்னும் ஒதுக்கப்படவில்லை.",
    },
  },

  Hindi: {
    badge: "Factori AI",
    title: "अपना कोटेशन प्राप्त करें",
    subtitle: "बताएं आपको क्या चाहिए। हम सही प्रोडक्ट खोजने और आपका कोटेशन तैयार करने में मदद करेंगे।",
    closeLabel: "बंद करें",
    modeChat: "चैट",
    modeVoice: "वॉइस",
    tabCmoChat: "CMO चैट",
    tabEstimateDoc: "अनुमान",
    inputPlaceholder: "बताएं आपको क्या चाहिए (जैसे: बेंगलुरु में 500 कॉटन टी-शर्ट)...",
    voiceInputPlaceholder: "भेजने से पहले बोलकर लिखा गया टेक्स्ट जांचें...",
    sendLabel: "भेजें",
    listenStart: "बोलना शुरू करें",
    listenStop: "सुनना बंद करें",
    listeningActive: "सुन रहा है...",
    speakingStop: "ऑडियो रोकें",
    voiceUnsupported: "इस ब्राउज़र में लाइव माइक STT उपलब्ध नहीं है; आप टाइप कर सकते हैं।",
    voiceTranscriptLabel: "वॉइस ट्रांसक्रिप्ट",
    voiceHint: "अंग्रेज़ी, तमिल या हिंदी में स्पष्ट बोलें। अस्पष्ट संख्या या फोन की पुष्टि की जाएगी।",
    autoSpeakLabel: "वॉइस उत्तर",
    welcomeMessage:
      "बताएं कि आपको कौन-सा प्रोडक्ट, कितनी मात्रा और किस शहर में डिलीवरी चाहिए — मैं क्रमशः विवरण लेकर आपका अनुमान तैयार करूँगा।",
    starterHeading: "इनसे शुरुआत करें",
    starterPrompts: [
      { label: "कस्टम टी-शर्ट (Custom T-shirts)", message: "मुझे custom T-shirts चाहिए" },
      { label: "कॉर्पोरेट यूनिफॉर्म (Corporate uniforms)", message: "मुझे corporate uniforms चाहिए" },
      { label: "बैग्स (Bags)", message: "मुझे कुछ bags चाहिए" },
      { label: "कुछ और (Something else)", message: "मैं कोई अन्य प्रोडक्ट मंगवाना चाहता हूँ" },
    ],
    generatingStatus: "कैटलॉग और कीमत जांची जा रही है...",
    searchingDbStatus: "Factori कैटलॉग में खोजा जा रहा है...",
    searchingWebStatus: "बाहरी प्रोडक्ट लिस्टिंग देखी जा रही हैं...",
    priceUnavailableStatus: "कीमत सत्यापन लंबित है...",
    fields: {
      name: "ग्राहक का नाम",
      email: "ईमेल पता",
      phone: "फोन नंबर",
      category: "आइटम कैटेगरी",
      product: "प्रोडक्ट",
      purposeOfProcurement: "खरीद का उद्देश्य",
      preferredLanguage: "भाषा",
      quantity: "मात्रा",
      deliveryTimeline: "डिलीवरी समयसीमा",
      state: "राज्य",
      city: "शहर",
    },
    quickLabels: {
      selectCategory: "आइटम कैटेगरी चुनें",
      searchCategories: "कैटेगरी खोजें...",
      orderQuantity: "मात्रा चुनें या दर्ज करें",
      customQtyPlaceholder: "न्यूनतम 100 (जैसे 500)",
      setQty: "मात्रा सेट करें",
      purpose: "खरीद का उद्देश्य",
      timeline: "डिलीवरी समयसीमा",
      customTimelinePlaceholder: "या तारीख लिखें (जैसे Jan 15)",
      setTimeline: "सेट करें",
      selectStateCity: "राज्य और शहर चुनें",
      selectState: "राज्य चुनें",
      selectCity: "शहर चुनें",
      confirmLocation: "स्थान कन्फर्म करें",
      contactDetails: "ग्राहक संपर्क विवरण",
      generateQuote: "अनुमान तैयार करें",
      confirmChoice: "चयन कन्फर्म करें",
    },
    estimate: {
      readyHeading: "आपका अनुमान तैयार है!",
      unavailableHeading: "आपका आवश्यकता सारांश तैयार है",
      documentTitle: "कोटेशन अनुमान",
      summaryDocTitle: "आवश्यकता सारांश",
      quoteRef: "अनुमान संदर्भ संख्या",
      generatedDateLabel: "जारी तिथि",
      statusCatalogue: "कैटलॉग अनुमान",
      statusWebIndicative: "बाहरी वेब संदर्भ",
      statusUnavailable: "कीमत सत्यापन लंबित",
      statusRecorded: "प्रतिनिधि अनुरोध दर्ज",
      sourceCatalogueDesc: "इंटरनल Factori कैटलॉग",
      sourceWebDesc: "बाहरी वेब संदर्भ (केवल संकेतात्मक बाज़ार मूल्य — Factori की पक्की कीमत नहीं)",
      sourceUnavailableDesc: "विश्वसनीय स्वचालित कीमत नहीं मिली — मानवीय सत्यापन आवश्यक",
      customerHeading: "ग्राहक जानकारी",
      productHeading: "प्रोडक्ट आवश्यकताएं",
      pricingHeading: "मूल्य जानकारी",
      itemSpecCol: "प्रोडक्ट / विवरण",
      qtyCol: "मात्रा",
      unitPriceCol: "प्रति यूनिट कीमत",
      totalCol: "अनुमानित कुल",
      currencyLabel: "मुद्रा",
      pricingSourceLabel: "मूल्य स्रोत",
      unitPriceRangeLabel: "संकेतात्मक यूनिट मूल्य सीमा",
      subtotalLabel: "उप-योग (यूनिट कीमत × मात्रा)",
      estimatedRangeTotalLabel: "संकेतात्मक कुल सीमा",
      gstLabel: "GST (कॉन्फ़िगर दर)",
      freightLabel: "अनुमानित माल भाड़ा",
      estimatedTotalLabel: "अनुमानित कुल",
      deliveryLabel: "डिलीवरी समयसीमा",
      locationLabel: "राज्य और शहर",
      externalRefsHeading: "तुलनीय बाहरी संदर्भ स्रोत",
      retrievedOnLabel: "प्राप्त तिथि",
      verificationDisclaimer:
        "यह केवल बाहरी बाज़ार का संकेतात्मक संदर्भ है — Factori का सत्यापित विक्रय मूल्य या पक्का कोटेशन नहीं। अंतिम मूल्य के लिए फैक्ट्री सत्यापन आवश्यक है।",
      estimateNotOrderNote:
        "यह दस्तावेज़ एक गैर-बाध्यकारी कोटेशन अनुमान है, पक्का ऑर्डर या टैक्स इनवॉइस नहीं।",
      unavailableMessage:
        "हमने आपकी सभी आवश्यकताएं दर्ज कर ली हैं, लेकिन Factori के इंटरनल कैटलॉग या बाहरी लिस्टिंग में विश्वसनीय कीमत नहीं मिली। सटीक फैक्ट्री कीमत के लिए कृपया Factori प्रतिनिधि से जुड़ें।",
      viewInEnglish: "अंग्रेज़ी संस्करण देखें",
      viewInLocal: "हिंदी में देखें",
      downloadEstimate: "अनुमान डाउनलोड करें",
      downloadSummary: "आवश्यकता सारांश डाउनलोड करें",
      downloadingPdf: "PDF बन रही है...",
      connectRepresentative: "मुझे Factori प्रतिनिधि से जोड़ें",
      connectingRepresentative: "अनुरोध दर्ज हो रहा है...",
      representativeStatusHonest:
        "आपका अनुरोध ({{quoteRef}}) और विवरण सहेज लिए गए हैं। लाइव प्रतिनिधि असाइनमेंट CRM एकीकरण की प्रतीक्षा में है — अभी स्वतः कोई प्रतिनिधि असाइन नहीं किया गया है।",
      editRequirements: "आवश्यकताएं संपादित करें",
      startNewQuote: "नया कोटेशन शुरू करें",
      editPromptNote:
        "आप अनुमान **{{quoteRef}}** संपादित कर रहे हैं। बताएं आप क्या बदलना चाहते हैं (जैसे मात्रा, प्रोडक्ट, समयसीमा या शहर) — बाकी सभी विवरण सुरक्षित हैं।",
    },
    prompts: {
      askCategory: "आपको किस कैटेगरी का आइटम चाहिए? नीचे से चुनें या टाइप करें।",
      askProduct: "कृपया सही प्रोडक्ट और विवरण बताएं (जैसे: कॉटन टी-शर्ट, लेदर लैपटॉप बैग)।",
      askBagType: "समझ गया — आपको बैग्स चाहिए। कृपया बताएं किस प्रकार के बैग चाहिए (जैसे Laptop Bags, Tote Bags, School Bags)?",
      askQuantity: "आपको कितनी मात्रा (न्यूनतम 100 यूनिट) चाहिए? नीचे से चुनें या सही संख्या लिखें।",
      askPurpose: "इस खरीद का उद्देश्य (Purpose) क्या है?",
      askTimeline: "आपको डिलीवरी कब तक चाहिए? समयसीमा चुनें या तारीख लिखें (जैसे 15 जनवरी तक)।",
      askLocation: "किस राज्य और शहर में डिलीवरी चाहिए?",
      askContactPrefix: "अनुमान तैयार करने के लिए कृपया अपना",
      askInvalidEmail: "यह ईमेल पता सही नहीं लग रहा है। कृपया मान्य ईमेल दर्ज करें।",
      askInvalidPhone: "कृपया 10-अंकीय मान्य मोबाइल नंबर साझा करें।",
      askInvalidQuantity: "न्यूनतम ऑर्डर मात्रा 100 यूनिट है। कृपया 100 या उससे अधिक मात्रा दर्ज करें।",
      confirmAmbiguityPrefix: "पुष्टि करने के लिए — क्या आपका आशय था",
      languageSwitched: "भाषा हिंदी में बदल दी गई है। आइए वहीं से आगे बढ़ें।",
      readyGenerating: "धन्यवाद! कीमत जांचकर आपका कोटेशन तैयार किया जा रहा है...",
      quoteSummaryCatalogue:
        "{{name}} जी, **Factori.com के CMO** के रूप में मैं आपके **{{purpose}}** ऑर्डर (**{{quantity}} × {{product}}**) का **कैटलॉग अनुमान** (`{{quoteRef}}`) प्रस्तुत कर रहा हूँ।\n\n**कैटलॉग मूल्य**: **₹{{unitPrice}}/यूनिट** (उप-योग: **₹{{subtotal}}**)।\n\n- **327+ ऑडिटेड फैक्ट्रियां** और केंद्रीकृत गुणवत्ता जांच\n- **100% GST इनपुट टैक्स क्रेडिट** और **शॉर्टफॉल रिफंड गारंटी**\n- बल्क उत्पादन से पहले **7-दिन का फिजिकल सैंपल** उपलब्ध\n\n*नीचे पूरा विवरण देखें, PDF डाउनलोड करें या Factori प्रतिनिधि से जुड़ें। (नोट: यह एक अनुमान है, पक्का ऑर्डर नहीं।)*",
      quoteSummaryWeb:
        "{{name}} जी, **Factori.com के CMO** के रूप में हमने आपके **{{quantity}} × {{product}}** ऑर्डर के लिए बाहरी बाज़ार लिस्टिंग जांची (`{{quoteRef}}`)।\n\n**बाहरी वेब संदर्भ** सीमा: **₹{{minUnit}}–₹{{maxUnit}}/यूनिट** (संकेतात्मक कुल: **₹{{minTotal}}–₹{{maxTotal}}**)।\n\n*यह केवल बाहरी बाज़ार संदर्भ है और फैक्ट्री सत्यापन आवश्यक है। सत्यापित फैक्ट्री कीमत के लिए नीचे प्रतिनिधि से जुड़ें।*",
      quoteSummaryUnavailable:
        "{{name}} जी, **{{quantity}} × {{product}}** के लिए आपकी सभी आवश्यकताएं (`{{quoteRef}}`) सुरक्षित हैं, लेकिन **विश्वसनीय कीमत नहीं मिली** (**कीमत सत्यापन लंबित**)।\n\n*सटीक फैक्ट्री मूल्य प्राप्त करने के लिए कृपया नीचे **मुझे Factori प्रतिनिधि से जोड़ें** पर क्लिक करें।*",
      requestRecordedReply:
        "आपका अनुरोध (`{{quoteRef}}`) {{contact}} के साथ सहेजा गया है। लाइव प्रतिनिधि असाइनमेंट CRM एकीकरण की प्रतीक्षा में है।",
      representativeRecordedReply:
        "आपका अनुरोध (`{{quoteRef}}`) और संपर्क विवरण ({{contact}}) दर्ज कर लिए गए हैं। लाइव प्रतिनिधि रूटिंग CRM एकीकरण की प्रतीक्षा में है — अभी कोई एजेंट स्वतः असाइन नहीं किया गया है।",
    },
  },
};

export function renderTemplate(
  template: string,
  params?: Record<string, string | number>,
): string {
  if (!params) return template;
  return template.replace(/\{\{(\w+)\}\}/g, (_, k) =>
    params[k] !== undefined ? String(params[k]) : "",
  );
}

export function renderLocalizedPrompt(
  language: SupportedLanguage,
  key: keyof TranslationBundle["prompts"] | string,
  params?: Record<string, string | number>,
): string | undefined {
  const bundle = TRANSLATIONS[language] ?? TRANSLATIONS.English;
  const raw = (bundle.prompts as Record<string, string>)[key];
  if (!raw) return undefined;
  return renderTemplate(raw, params);
}

// Legacy alias kept for compatibility
export const OVERLAY_I18N = Object.fromEntries(
  (Object.keys(TRANSLATIONS) as SupportedLanguage[]).map((lang) => {
    const t = TRANSLATIONS[lang];
    return [
      lang,
      {
        badge: t.badge,
        title: t.title,
        subtitle: t.subtitle,
        step1: "1. Details",
        step2: "2. Pricing",
        step3: "3. Estimate",
        inputPlaceholder: t.inputPlaceholder,
        sendLabel: t.sendLabel,
        voiceSoonTooltip: t.voiceHint,
        welcomeMessage: t.welcomeMessage,
        generatingStatus: t.generatingStatus,
        crawlingStatus: t.searchingWebStatus,
        acceptSampleCta: t.estimate.connectRepresentative,
        confirmOrderCta: t.estimate.connectRepresentative,
        printQuoteCta: t.estimate.downloadEstimate,
        upgradeTierCta: t.estimate.editRequirements,
      },
    ];
  }),
) as Record<
  SupportedLanguage,
  {
    badge: string;
    title: string;
    subtitle: string;
    step1: string;
    step2: string;
    step3: string;
    inputPlaceholder: string;
    sendLabel: string;
    voiceSoonTooltip: string;
    welcomeMessage: string;
    generatingStatus: string;
    crawlingStatus: string;
    acceptSampleCta: string;
    confirmOrderCta: string;
    printQuoteCta: string;
    upgradeTierCta: string;
  }
>;
