/* ==========================================================================
   QIVORA — Think Smart. Learn Better. (Offline localStorage)
   ========================================================================== */

(() => {
  "use strict";

  const STORAGE_KEY = "smart_revision_studio_decks_v1";
  const THEME_KEY = "smart_revision_studio_theme_v1";
  const ACTIVITY_KEY = "smart_revision_studio_activity_v1";
  const RECENT_RESULTS_KEY = "recentTestResults";
  const WEAK_TOPICS_KEY = "qivora_weak_topics_v1";
  const STARRED_KEY = "qivora_starred_questions";
  const MARKING_PREF_KEY = "qivora_marking_pref_v1";
  const NON_TEXT_MODEL_RE = /(?:lyria|whisper|tts|audio|music|suno|udio|imagen|dall-e|flux|stable-diffusion|midjourney|sora|veo|embed|rerank|moderation)/i;
  const GEMINI_API_KEY_STORAGE = "smart_revision_studio_gemini_key_v1";
  const GEMINI_MODEL_STORAGE = "smart_revision_studio_gemini_model_v1";
  const GEMINI_FALLBACK_MODEL_STORAGE = "smart_revision_studio_gemini_fallback_model_v1";
  const GEMINI_COOLDOWN_UNTIL_STORAGE = "smart_revision_studio_gemini_cooldown_until_v1";
  const OPENROUTER_API_KEY_STORAGE = "smart_revision_cdstudio_openrouter_key_v1";
  const OPENROUTER_MODEL_STORAGE = "smart_revision_studio_openrouter_model_v1";
  const OPENROUTER_VISION_CACHE_KEY = "smart_revision_studio_or_vision_models_v1";
  const OPENROUTER_TEXT_CACHE_KEY = "smart_revision_studio_or_text_models_v1";
  const OPENROUTER_LAST_WORKING_MODEL_KEY = "smart_revision_studio_or_last_working_v1";
  const OPENROUTER_VISION_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour cache
  const OPENROUTER_MAX_IMAGES_PER_CALL = 4;
  const OPENROUTER_BATCH_SIZE = 8;
  const TEXT_RELAY_BATCH_SIZE = 15; // 12–15 MCQs per batch for Fast Text Relay (never drops to 8)
  const OPENROUTER_MAX_RETRIES = 3; // 3 fast attempts across distinct models
  const OPENROUTER_RETRY_DELAY_MS = 600; // Fast 0.6s retry delay
  const GEMINI_TIMEOUT_MS = 90000; // 90s timeout (prevents 8-min hangs while giving ample time)
  const OPENROUTER_TIMEOUT_MS = 125000; // 125s timeout for 100–110s Hindi MCQ batches
  const REQUEST_TIMEOUT_MS = OPENROUTER_TIMEOUT_MS;
  const LARGE_BATCH_TIMEOUT_MS = OPENROUTER_TIMEOUT_MS;
  const SLOW_REASONING_MODEL_RE = /(?:^|[-_/:])(?:r1|thinking|reasoner|reasoning|qwq)(?:$|[-_/:.0-9])/i;
  const AI_PROVIDER_MODE_STORAGE = "smart_revision_studio_ai_provider_mode_v1";
  const GEMINI_LIVE_MODELS_CACHE_KEY = "qivora_gemini_live_models_v1";
  const DEFAULT_GEMINI_MODEL = "gemini-3.8-flash";
  const DEFAULT_GEMINI_FALLBACK_MODEL = "auto"; // Auto-picks a DIFFERENT live Gemini model on 503/429/404
  const DEFAULT_OPENROUTER_MODEL = "openrouter/free";
  const DEFAULT_AI_PROVIDER_MODE = "auto"; // "auto" | "gemini" | "openrouter"
  const PDFJS_CDN_URL = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js";
  const PDFJS_WORKER_CDN_URL = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";
  const PDF_BATCH_SIZE = 12;
  const PDF_BATCH_COOLDOWN_SECONDS = 1; // Fast 1s inter-batch cooldown
  const OPENROUTER_BATCH_COOLDOWN_MS = 1000; // Fast 1s inter-batch cooldown
  const GEMINI_COOLDOWN_MS = 30 * 60 * 1000; // 30-min cooldown after HTTP 429 or timeout
  const PDF_RETRY_503_DELAY_SECONDS = 1; // Fast failover on 503
  const IMAGE_MAX_DIMENSION = 1600;
  const IMAGE_JPEG_QUALITY = 0.78;
  const MAX_PDF_BYTES = 50 * 1024 * 1024; // 50 MB per PDF via Gemini Files API

  const DEFAULT_DECKS = [
    {
      id: "deck-js-core",
      title: "JavaScript Essentials",
      category: "Programming",
      icon: "⚡",
      color: "#f59e0b",
      description: "Closures, async/await, event loop, and modern ES6+ fundamentals.",
      bestScore: null,
      flashcards: [
        {
          id: "fc-js-1",
          front: "What is a Closure in JavaScript?",
          back: "A closure is a function that remembers and accesses variables from its outer lexical scope even after the outer function has finished executing.",
          mastered: false
        },
        {
          id: "fc-js-2",
          front: "Difference between `let`, `const`, and `var`?",
          back: "`var` is function-scoped and hoisted with `undefined`. `let` and `const` are block-scoped and stay in the Temporal Dead Zone until initialized; `const` cannot be reassigned.",
          mastered: false
        },
        {
          id: "fc-js-3",
          front: "What does `Promise.all()` do?",
          back: "It takes an iterable of promises and resolves when all of them fulfill (returning an array of results), or rejects immediately if any one promise rejects.",
          mastered: false
        },
        {
          id: "fc-js-4",
          front: "What is Event Delegation?",
          back: "Attaching a single event listener to a parent element to handle events from its child elements using event bubbling (`event.target`).",
          mastered: false
        }
      ],
      mcqs: [
        {
          id: "mcq-js-1",
          question: "Which queue has higher priority in the JavaScript Event Loop?",
          options: ["Macrotask (Callback) Queue", "Microtask Queue", "Animation Frame Queue", "Timer Queue"],
          correctIndex: 1
        },
        {
          id: "mcq-js-2",
          question: "What is the output of `typeof null` in JavaScript?",
          options: ["'null'", "'undefined'", "'object'", "'number'"],
          correctIndex: 2
        },
        {
          id: "mcq-js-3",
          question: "Which array method returns a new array without mutating the original?",
          options: ["splice()", "sort()", "map()", "push()"],
          correctIndex: 2
        },
        {
          id: "mcq-js-4",
          question: "What keyword pauses execution inside an `async` function until a Promise settles?",
          options: ["yield", "await", "defer", "wait"],
          correctIndex: 1
        }
      ]
    },
    {
      id: "deck-css-ui",
      title: "CSS & Responsive UI",
      category: "Web Design",
      icon: "🎨",
      color: "#6366f1",
      description: "Flexbox, CSS Grid, specificity, and 3D transforms for modern interfaces.",
      bestScore: null,
      flashcards: [
        {
          id: "fc-css-1",
          front: "How does `perspective` work in CSS 3D transforms?",
          back: "Applied to the parent container, `perspective` defines how far the object is from the viewer, giving 3D rotations (`rotateY`, `rotateX`) realistic depth.",
          mastered: false
        },
        {
          id: "fc-css-2",
          front: "What does `backface-visibility: hidden` do?",
          back: "It hides the back face of a rotated element when it faces away from the viewer—essential for two-sided 3D flip cards.",
          mastered: false
        },
        {
          id: "fc-css-3",
          front: "When should you choose CSS Grid over Flexbox?",
          back: "Use Flexbox for 1-dimensional layouts (row or column) and CSS Grid for 2-dimensional layouts (rows and columns simultaneously).",
          mastered: false
        }
      ],
      mcqs: [
        {
          id: "mcq-css-1",
          question: "Which CSS property enables 3D space for child elements?",
          options: ["transform-style: preserve-3d", "display: grid-3d", "backface-visibility: visible", "z-index: 3d"],
          correctIndex: 0
        },
        {
          id: "mcq-css-2",
          question: "Which selector has the highest CSS specificity?",
          options: [".card.active", "div > p", "#header", "*"],
          correctIndex: 2
        },
        {
          id: "mcq-css-3",
          question: "What unit is relative to the root `<html>` font size?",
          options: ["em", "rem", "vw", "ch"],
          correctIndex: 1
        }
      ]
    },
    {
      id: "deck-science-gk",
      title: "Science & Space",
      category: "General Science",
      icon: "🪐",
      color: "#10b981",
      description: "Physics constants, planetary facts, and biology quick revision.",
      bestScore: null,
      flashcards: [
        {
          id: "fc-sci-1",
          front: "What is the powerhouse of the eukaryotic cell?",
          back: "Mitochondria — they generate most of the cell's supply of adenosine triphosphate (ATP), used as chemical energy.",
          mastered: false
        },
        {
          id: "fc-sci-2",
          front: "What is the approximate speed of light in a vacuum?",
          back: "299,792,458 meters per second (roughly 3 × 10^8 m/s).",
          mastered: false
        }
      ],
      mcqs: [
        {
          id: "mcq-sci-1",
          question: "Which planet in our solar system has the most moons?",
          options: ["Jupiter", "Saturn", "Uranus", "Neptune"],
          correctIndex: 1
        },
        {
          id: "mcq-sci-2",
          question: "What gas makes up approximately 78% of Earth's atmosphere?",
          options: ["Oxygen", "Carbon Dioxide", "Nitrogen", "Argon"],
          correctIndex: 2
        },
        {
          id: "mcq-sci-3",
          question: "What is the SI unit of electrical resistance?",
          options: ["Volt", "Ampere", "Watt", "Ohm"],
          correctIndex: 3
        }
      ]
    }
  ];

  // --------------------------------------------------------------------------
  // State
  // --------------------------------------------------------------------------
  const state = {
    decks: [],
    activeDeckId: null,
    activeMode: "flashcards", // "flashcards" | "quiz" | "manage"
    fcOrder: [],
    fcIndex: 0,
    quiz: {
      deckId: null,
      deckTitle: "",
      questions: [],
      answers: [], // selected option index or null
      timedOut: [], // boolean per question
      marked: new Set(), // indices marked for review
      visited: new Set(), // indices visited
      wrongQuestions: [],
      index: 0,
      score: 0,
      secondsPerQuestion: 20,
      remaining: 20,
      remainingByIndex: [], // paused remaining time per unanswered question
      startTimeMs: 0,
      totalTimeSpent: 0,
      timerId: null,
      answered: false,
      paletteOpen: false,
      reviewFilter: "all"
    },
    recentResults: [],
    weakTopics: {}, // { [key]: { title, category, deckId, errors, attempts, lastSeen, questions: [] } }
    starredQuestions: [], // Persisted in qivora_starred_questions
    markingPref: { marksPerQ: 1, negRatio: 0 },
    currentResultContext: null, // Active or historical test result snapshot for live recalculation
    pendingDeleteDeckId: null,
    selectedDeckColor: "#6366f1",
    editingMcqId: null,
    importEngine: "ai", // "ocr" | "ai"
    importSourceType: "any", // "pdf" | "image" | "any"
    noteMode: "printed", // "printed" | "handwritten"
    prevFastTextRelayChecked: false,
    pdfMode: "single", // "single" | "dual"
    pdfFiles: {
      combined: null,
      questions: null,
      answers: null
    },
    lastGeneratedDeckId: null,
    newlyGeneratedMcqIds: [],
    editingReviewMcqId: null,
    isGeneratingPdf: false,
    pdfCancelRequested: false,
    pdfAbortController: null,
    pdfSession: null, // Tracks uploaded Files API URIs + activeProvider + batch progress for Resume Support
    pdfElapsedTimerId: null,
    pdfStartTimeMs: 0,
    ocrTextCache: new Map(), // In-memory page-wise OCR cache keyed by filename + size
    openRouterLatencyMs: new Map(), // Tracks fastest working OpenRouter models
    geminiLiveModels: [], // Live fetched generateContent models from Gemini API
    geminiModelsAutoFetched: false,
    openRouterPresetModels: [], // Live fetched chat/vision models from OpenRouter API
    activeNavTab: "home", // "home" | "import" | "stats" | "settings"
    lastBackPressMs: 0,
    activity: {
      dates: {} // { "YYYY-MM-DD": count }
    }
  };

  // --------------------------------------------------------------------------
  // DOM References
  // --------------------------------------------------------------------------
  const el = {
    html: document.documentElement,
    brandHomeBtn: document.getElementById("brandHomeBtn"),
    settingsBtn: document.getElementById("settingsBtn"),
    themeToggleBtn: document.getElementById("themeToggleBtn"),

    homeView: document.getElementById("homeView"),
    importView: document.getElementById("importView"),
    statsView: document.getElementById("statsView"),
    settingsTabView: document.getElementById("settingsTabView"),
    deckView: document.getElementById("deckView"),

    homeStatQuizzesCompleted: document.getElementById("homeStatQuizzesCompleted"),
    homeStatAvgScore: document.getElementById("homeStatAvgScore"),
    homeStatDaysActive: document.getElementById("homeStatDaysActive"),
    homeStatWeakTopics: document.getElementById("homeStatWeakTopics"),
    weakTopicsStatCard: document.getElementById("weakTopicsStatCard"),
    weakTopicsModal: document.getElementById("weakTopicsModal"),
    weakTopicsSubtitle: document.getElementById("weakTopicsSubtitle"),
    weakTopicsBody: document.getElementById("weakTopicsBody"),
    practiceAllWeakBtn: document.getElementById("practiceAllWeakBtn"),
    openImageGenHomeBtn: document.getElementById("openImageGenHomeBtn"),
    statTotalCards: document.getElementById("statTotalCards"),
    statMastered: document.getElementById("statMastered"),
    homeDeckCountLabel: document.getElementById("homeDeckCountLabel"),
    homeStarredCard: document.getElementById("homeStarredCard"),
    homeStarredCountLabel: document.getElementById("homeStarredCountLabel"),
    openStarredReviewBtn: document.getElementById("openStarredReviewBtn"),
    startStarredQuizBtn: document.getElementById("startStarredQuizBtn"),
    compactQuizDeckName: document.getElementById("compactQuizDeckName"),
    statsStreakVal: document.getElementById("statsStreakVal"),
    statsTodayVal: document.getElementById("statsTodayVal"),
    recentResultsCountLabel: document.getElementById("recentResultsCountLabel"),
    recentResultsList: document.getElementById("recentResultsList"),
    statsDeckBreakdown: document.getElementById("statsDeckBreakdown"),
    settingsTabAiSummary: document.getElementById("settingsTabAiSummary"),
    settingsTabThemeSummary: document.getElementById("settingsTabThemeSummary"),
    settingsTabOpenAiModalBtn: document.getElementById("settingsTabOpenAiModalBtn"),
    settingsTabThemeBtn: document.getElementById("settingsTabThemeBtn"),
    settingsTabReplayIntroBtn: document.getElementById("settingsTabReplayIntroBtn"),
    hubOpenPdfBtn: document.getElementById("hubOpenPdfBtn"),
    hubCreateDeckBtn: document.getElementById("hubCreateDeckBtn"),
    bottomNavItems: document.querySelectorAll(".bottom-nav-item"),

    decksGrid: document.getElementById("decksGrid"),
    decksEmptyState: document.getElementById("decksEmptyState"),
    exportBackupBtn: document.getElementById("exportBackupBtn"),
    importBackupBtn: document.getElementById("importBackupBtn"),
    importBackupInput: document.getElementById("importBackupInput"),
    openPdfGenHomeBtn: document.getElementById("openPdfGenHomeBtn"),
    openBulkImportHomeBtn: document.getElementById("openBulkImportHomeBtn"),
    openCreateDeckBtn: document.getElementById("openCreateDeckBtn"),
    emptyCreateDeckBtn: document.getElementById("emptyCreateDeckBtn"),

    backToHomeBtn: document.getElementById("backToHomeBtn"),
    deckCategoryBadge: document.getElementById("deckCategoryBadge"),
    deckBestScoreBadge: document.getElementById("deckBestScoreBadge"),
    deckTitleHeading: document.getElementById("deckTitleHeading"),
    deckDescText: document.getElementById("deckDescText"),

    modeTabs: document.querySelectorAll(".mode-tab"),
    tabFlashcardCount: document.getElementById("tabFlashcardCount"),
    tabQuizCount: document.getElementById("tabQuizCount"),
    flashcardPanel: document.getElementById("flashcardPanel"),
    quizPanel: document.getElementById("quizPanel"),
    managePanel: document.getElementById("managePanel"),

    flashcardStage: document.getElementById("flashcardStage"),
    flashcardEmpty: document.getElementById("flashcardEmpty"),
    fcCounter: document.getElementById("fcCounter"),
    fcShuffleBtn: document.getElementById("fcShuffleBtn"),
    fcQuickAddBtn: document.getElementById("fcQuickAddBtn"),
    fcEmptyAddBtn: document.getElementById("fcEmptyAddBtn"),
    flashcardEl: document.getElementById("flashcardEl"),
    fcFrontText: document.getElementById("fcFrontText"),
    fcBackText: document.getElementById("fcBackText"),
    fcPrevBtn: document.getElementById("fcPrevBtn"),
    fcNextBtn: document.getElementById("fcNextBtn"),
    fcReviewBtn: document.getElementById("fcReviewBtn"),
    fcMasteredBtn: document.getElementById("fcMasteredBtn"),

    quizStartScreen: document.getElementById("quizStartScreen"),
    quizActiveScreen: document.getElementById("quizActiveScreen"),
    quizResultScreen: document.getElementById("quizResultScreen"),
    quizEmptyState: document.getElementById("quizEmptyState"),
    quizStartDesc: document.getElementById("quizStartDesc"),
    quizTimerSelect: document.getElementById("quizTimerSelect"),
    quizNegativeSelect: document.getElementById("quizNegativeSelect"),
    quizMarksPerQSelect: document.getElementById("quizMarksPerQSelect"),
    startQuizBtn: document.getElementById("startQuizBtn"),
    quizEmptyAddBtn: document.getElementById("quizEmptyAddBtn"),
    quizEmptyPdfBtn: document.getElementById("quizEmptyPdfBtn"),
    quizEmptyBulkBtn: document.getElementById("quizEmptyBulkBtn"),
    quizProgressText: document.getElementById("quizProgressText"),
    quizMarkReviewBtn: document.getElementById("quizMarkReviewBtn"),
    quizMarkReviewLabel: document.getElementById("quizMarkReviewLabel"),
    quizPaletteToggleBtn: document.getElementById("quizPaletteToggleBtn"),
    quizPaletteDrawer: document.getElementById("quizPaletteDrawer"),
    quizPaletteGrid: document.getElementById("quizPaletteGrid"),
    quizTimerPill: document.getElementById("quizTimerPill"),
    quizTimerText: document.getElementById("quizTimerText"),
    quizTimerBar: document.getElementById("quizTimerBar"),
    quizQuestionText: document.getElementById("quizQuestionText"),
    quizOptionsList: document.getElementById("quizOptionsList"),
    quizFeedbackBox: document.getElementById("quizFeedbackBox"),
    quizFeedbackText: document.getElementById("quizFeedbackText"),
    quizExplanationText: document.getElementById("quizExplanationText"),
    quizPrevBtn: document.getElementById("quizPrevBtn"),
    quizFinishEarlyBtn: document.getElementById("quizFinishEarlyBtn"),
    quizNextBtn: document.getElementById("quizNextBtn"),
    quizNextBtnLabel: document.getElementById("quizNextBtnLabel"),

    resultScoreRingCircle: document.getElementById("resultScoreRingCircle"),
    resultPercentText: document.getElementById("resultPercentText"),
    resultHeading: document.getElementById("resultHeading"),
    resultSummaryText: document.getElementById("resultSummaryText"),
    resultCorrectCount: document.getElementById("resultCorrectCount"),
    resultWrongCount: document.getElementById("resultWrongCount"),
    resultSkippedCount: document.getElementById("resultSkippedCount"),
    resultCorrectCard: document.getElementById("resultCorrectCard"),
    resultWrongCard: document.getElementById("resultWrongCard"),
    resultSkippedCard: document.getElementById("resultSkippedCard"),
    resultTimeSpent: document.getElementById("resultTimeSpent"),
    resultNegativeSelect: document.getElementById("resultNegativeSelect"),
    resultMarksPerQSelect: document.getElementById("resultMarksPerQSelect"),
    resultSummaryScore: document.getElementById("resultSummaryScore"),
    resultSummaryAccuracy: document.getElementById("resultSummaryAccuracy"),
    resultSummaryTime: document.getElementById("resultSummaryTime"),
    resultSummaryMarking: document.getElementById("resultSummaryMarking"),
    resultSummaryDateTime: document.getElementById("resultSummaryDateTime"),
    resultReviseNotice: document.getElementById("resultReviseNotice"),
    resultReviseText: document.getElementById("resultReviseText"),
    openReviseDeckBtn: document.getElementById("openReviseDeckBtn"),
    reviewAnswersBtn: document.getElementById("reviewAnswersBtn"),
    retryQuizBtn: document.getElementById("retryQuizBtn"),
    backToCardsFromQuizBtn: document.getElementById("backToCardsFromQuizBtn"),

    quizReviewScreen: document.getElementById("quizReviewScreen"),
    backToResultBtn: document.getElementById("backToResultBtn"),
    quizReviewList: document.getElementById("quizReviewList"),
    reviewFilterPills: document.querySelectorAll(".review-filter-pill"),

    manageFcCount: document.getElementById("manageFcCount"),
    manageMcqCount: document.getElementById("manageMcqCount"),
    manageFcList: document.getElementById("manageFcList"),
    manageMcqList: document.getElementById("manageMcqList"),
    manageAddFcBtn: document.getElementById("manageAddFcBtn"),
    managePdfGenBtn: document.getElementById("managePdfGenBtn"),
    manageBulkImportBtn: document.getElementById("manageBulkImportBtn"),
    manageAddMcqBtn: document.getElementById("manageAddMcqBtn"),

    createDeckModal: document.getElementById("createDeckModal"),
    createDeckForm: document.getElementById("createDeckForm"),
    deckTitleInput: document.getElementById("deckTitleInput"),
    deckCategoryInput: document.getElementById("deckCategoryInput"),
    deckIconInput: document.getElementById("deckIconInput"),
    deckDescInput: document.getElementById("deckDescInput"),
    deckColorPicker: document.getElementById("deckColorPicker"),

    addFlashcardModal: document.getElementById("addFlashcardModal"),
    addFlashcardForm: document.getElementById("addFlashcardForm"),
    fcFrontInput: document.getElementById("fcFrontInput"),
    fcBackInput: document.getElementById("fcBackInput"),

    addMcqModal: document.getElementById("addMcqModal"),
    addMcqModalTitle: document.getElementById("addMcqModalTitle"),
    addMcqForm: document.getElementById("addMcqForm"),
    mcqQuestionInput: document.getElementById("mcqQuestionInput"),
    mcqOpt0: document.getElementById("mcqOpt0"),
    mcqOpt1: document.getElementById("mcqOpt1"),
    mcqOpt2: document.getElementById("mcqOpt2"),
    mcqOpt3: document.getElementById("mcqOpt3"),
    mcqCorrectSelect: document.getElementById("mcqCorrectSelect"),
    mcqExplanationInput: document.getElementById("mcqExplanationInput"),

    bulkImportModal: document.getElementById("bulkImportModal"),
    bulkImportForm: document.getElementById("bulkImportForm"),
    bulkTargetDeckSelect: document.getElementById("bulkTargetDeckSelect"),
    bulkPasteTextarea: document.getElementById("bulkPasteTextarea"),
    bulkImportStatus: document.getElementById("bulkImportStatus"),

    settingsModal: document.getElementById("settingsModal"),
    settingsForm: document.getElementById("settingsForm"),
    aiProviderModeSelect: document.getElementById("aiProviderModeSelect"),
    geminiApiKeyInput: document.getElementById("geminiApiKeyInput"),
    geminiModelSelect: document.getElementById("geminiModelSelect"),
    geminiCustomModelInput: document.getElementById("geminiCustomModelInput"),
    refreshGeminiModelsBtn: document.getElementById("refreshGeminiModelsBtn"),
    geminiModelsHint: document.getElementById("geminiModelsHint"),
    geminiFallbackModelSelect: document.getElementById("geminiFallbackModelSelect"),
    geminiCustomFallbackModelInput: document.getElementById("geminiCustomFallbackModelInput"),
    openRouterApiKeyInput: document.getElementById("openRouterApiKeyInput"),
    toggleOpenRouterKeyBtn: document.getElementById("toggleOpenRouterKeyBtn"),
    openRouterModelSelect: document.getElementById("openRouterModelSelect"),
    openRouterModelInput: document.getElementById("openRouterModelInput"),
    refreshOpenRouterModelsBtn: document.getElementById("refreshOpenRouterModelsBtn"),
    openRouterModelsHint: document.getElementById("openRouterModelsHint"),
    toggleApiKeyVisBtn: document.getElementById("toggleApiKeyVisBtn"),
    clearApiKeyBtn: document.getElementById("clearApiKeyBtn"),
    settingsStatus: document.getElementById("settingsStatus"),

    pdfGeneratorModal: document.getElementById("pdfGeneratorModal"),
    pdfGenModalTitle: document.getElementById("pdfGenModalTitle"),
    pdfWizardSteps: document.getElementById("pdfWizardSteps"),
    pdfGeneratorForm: document.getElementById("pdfGeneratorForm"),
    pdfReviewStep: document.getElementById("pdfReviewStep"),
    pdfReviewTitle: document.getElementById("pdfReviewTitle"),
    pdfReviewSubtitle: document.getElementById("pdfReviewSubtitle"),
    pdfReviewCountPill: document.getElementById("pdfReviewCountPill"),
    pdfReviewList: document.getElementById("pdfReviewList"),
    pdfReviewSaveLibraryBtn: document.getElementById("pdfReviewSaveLibraryBtn"),
    pdfReviewStartTestBtn: document.getElementById("pdfReviewStartTestBtn"),
    pdfEngineOcrBtn: document.getElementById("pdfEngineOcrBtn"),
    pdfEngineAiBtn: document.getElementById("pdfEngineAiBtn"),
    pdfOcrCacheNote: document.getElementById("pdfOcrCacheNote"),
    pdfApiKeyBanner: document.getElementById("pdfApiKeyBanner"),
    pdfOpenSettingsBtn: document.getElementById("pdfOpenSettingsBtn"),
    pdfModeSingleBtn: document.getElementById("pdfModeSingleBtn"),
    pdfModeDualBtn: document.getElementById("pdfModeDualBtn"),
    pdfSingleModePanel: document.getElementById("pdfSingleModePanel"),
    pdfDualModePanel: document.getElementById("pdfDualModePanel"),
    combinedDropzone: document.getElementById("combinedDropzone"),
    combinedPdf: document.getElementById("combinedPdf"),
    combinedFileLabel: document.getElementById("combinedFileLabel"),
    combinedFileMeta: document.getElementById("combinedFileMeta"),
    questionsDropzone: document.getElementById("questionsDropzone"),
    questionsPdf: document.getElementById("questionsPdf"),
    questionsFileLabel: document.getElementById("questionsFileLabel"),
    questionsFileMeta: document.getElementById("questionsFileMeta"),
    answersDropzone: document.getElementById("answersDropzone"),
    answersPdf: document.getElementById("answersPdf"),
    answersFileLabel: document.getElementById("answersFileLabel"),
    answersFileMeta: document.getElementById("answersFileMeta"),
    pdfTargetDeckSelect: document.getElementById("pdfTargetDeckSelect"),
    pdfNewDeckNameGroup: document.getElementById("pdfNewDeckNameGroup"),
    pdfNewDeckTitleInput: document.getElementById("pdfNewDeckTitleInput"),
    pdfAiOptionsPanel: document.getElementById("pdfAiOptionsPanel"),
    pdfOcrOptionsPanel: document.getElementById("pdfOcrOptionsPanel"),
    pdfStartQuestionInput: document.getElementById("pdfStartQuestionInput"),
    pdfTotalQuestionsInput: document.getElementById("pdfTotalQuestionsInput"),
    noteModePrintedBtn: document.getElementById("noteModePrintedBtn"),
    noteModeHandwrittenBtn: document.getElementById("noteModeHandwrittenBtn"),
    handwrittenModeHint: document.getElementById("handwrittenModeHint"),
    fastTextRelayRow: document.getElementById("fastTextRelayRow"),
    fastTextRelayCheckbox: document.getElementById("fastTextRelayCheckbox"),
    pdfOcrStartPageInput: document.getElementById("pdfOcrStartPageInput"),
    pdfOcrEndPageInput: document.getElementById("pdfOcrEndPageInput"),
    pdfTwoColumnCheckbox: document.getElementById("pdfTwoColumnCheckbox"),
    pdfBatchPlanHint: document.getElementById("pdfBatchPlanHint"),
    pdfBatchProgress: document.getElementById("pdfBatchProgress"),
    pdfBatchStatusLabel: document.getElementById("pdfBatchStatusLabel"),
    pdfBatchElapsedLabel: document.getElementById("pdfBatchElapsedLabel"),
    pdfEngineBadge: document.getElementById("pdfEngineBadge"),
    pdfBatchCountLabel: document.getElementById("pdfBatchCountLabel"),
    pdfBatchBarFill: document.getElementById("pdfBatchBarFill"),
    pdfBatchChips: document.getElementById("pdfBatchChips"),
    pdfGenStatus: document.getElementById("pdfGenStatus"),
    pdfOpenGeneratedQuizBtn: document.getElementById("pdfOpenGeneratedQuizBtn"),
    pdfCancelBtn: document.getElementById("pdfCancelBtn"),
    pdfResumeBtn: document.getElementById("pdfResumeBtn"),
    pdfCloseModalBtn: document.getElementById("pdfCloseModalBtn"),
    pdfGenerateSubmitBtn: document.getElementById("pdfGenerateSubmitBtn"),
    pdfGenSpinner: document.getElementById("pdfGenSpinner"),
    pdfGenerateBtnText: document.getElementById("pdfGenerateBtnText"),

    confirmModal: document.getElementById("confirmModal"),
    confirmModalMessage: document.getElementById("confirmModalMessage"),
    confirmDeleteBtn: document.getElementById("confirmDeleteBtn"),
    toastNotification: document.getElementById("toastNotification")
  };

  // --------------------------------------------------------------------------
  // Persistence & Helpers
  // --------------------------------------------------------------------------
  function loadDecks() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw !== null) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          state.decks = parsed;
          return;
        }
      }
    } catch (err) {
      console.warn("Could not read decks from localStorage:", err);
    }
    state.decks = JSON.parse(JSON.stringify(DEFAULT_DECKS));
    saveDecks();
  }

  function saveDecks() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.decks));
    } catch (err) {
      console.warn("Could not save decks to localStorage:", err);
    }
  }

  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "dark" || saved === "light") {
      el.html.setAttribute("data-theme", saved);
      return;
    }
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    el.html.setAttribute("data-theme", prefersDark ? "dark" : "light");
  }

  function toggleTheme() {
    const current = el.html.getAttribute("data-theme") === "dark" ? "dark" : "light";
    const next = current === "dark" ? "light" : "dark";
    el.html.setAttribute("data-theme", next);
    localStorage.setItem(THEME_KEY, next);
  }

  function getActiveDeck() {
    return state.decks.find((d) => d.id === state.activeDeckId) || null;
  }

  function uid(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  // Lightweight multi-statement Hindi/English UPSC question formatter
  function formatQuestionText(rawText) {
    if (!rawText || typeof rawText !== "string") return "";
    let s = rawText.replace(/\r\n?/g, "\n").trim();

    // Normalize repeated inline spaces without flattening existing newlines
    s = s.replace(/[ \t]{2,}/g, " ");

    // Break before numbered statements (1., 2., 3., 4., 5., 6.) when merged into prose
    // Avoid splitting decimals or "1, 2 और 3" style references
    s = s.replace(/([^\n\d(])\s+([1-9]\.\s+(?=[\u0900-\u097FA-Za-z"'“‘]))/g, "$1\n$2");
    s = s.replace(/([।:?])\s*([1-9]\.\s+(?=[\u0900-\u097FA-Za-z"'“‘]))/g, "$1\n$2");

    // Break before Code / कूट headers
    s = s.replace(/([^\n])\s*((?:कूट\s*:|कूट\s+का\s+प्रयोग|Codes?\s*:))/gi, "$1\n\n$2");

    // Break before standard Hindi/English concluding prompt lines
    const conclusionPatterns = [
      /उपरोक्त\s+कथनों\s+में/,
      /उपर्युक्त\s+कथनों\s+में/,
      /उपर्युक्त\s+में\s+से/,
      /उपरोक्त\s+में\s+से/,
      /निम्नलिखित\s+में\s+से\s+कौन/,
      /नीचे\s+दिए\s+गए\s+कूट/,
      /Which\s+of\s+the\s+above/i,
      /Which\s+of\s+the\s+statements\s+given\s+above/i,
      /Select\s+the\s+correct\s+answer/i
    ];
    conclusionPatterns.forEach((pat) => {
      const re = new RegExp(`([^\\n])\\s*(${pat.source})`, pat.ignoreCase ? "gi" : "g");
      s = s.replace(re, "$1\n$2");
    });

    // Clean up trailing spaces per line and excessive blank lines
    s = s.split("\n").map((line) => line.trim()).join("\n").replace(/\n{3,}/g, "\n\n").trim();
    return s;
  }

  function loadWeakTopics() {
    try {
      const raw = localStorage.getItem(WEAK_TOPICS_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      state.weakTopics = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch (err) {
      state.weakTopics = {};
    }
  }

  function saveWeakTopics() {
    try {
      localStorage.setItem(WEAK_TOPICS_KEY, JSON.stringify(state.weakTopics));
    } catch (err) {
      console.warn("Could not save weak topics:", err);
    }
  }

  function inferKeywordTopic(questionText) {
    const q = String(questionText || "").toLowerCase();
    const rules = [
      { topic: "History & Culture", re: /(?:इतिहास|मुगल|मराठा|विजयनगर|हड़प्पा|सिंधु|मौर्य|गुप्त|कांग्रेस|गांधी|सल्तनत|विद्रोह|history|empire|dynasty|treaty|battle|temple|mughal|maratha)/i },
      { topic: "Polity & Constitution", re: /(?:संविधान|अनुच्छेद|संसद|राष्ट्रपति|राज्यपाल|न्यायालय|मूल\s*अधिकार|नीति\s*निदेशक|पंचायत|constitution|article|parliament|president|governor|supreme court|amendment)/i },
      { topic: "Geography & Environment", re: /(?:भूगोल|नदी|पर्वत|पठार|जलवायु|मानसून|मिट्टी|राष्ट्रीय\s*उद्यान|जैव\s*विविधता|पर्यावरण|river|mountain|climate|monsoon|soil|biosphere|national park|forest|carbon)/i },
      { topic: "Economy", re: /(?:अर्थव्यवस्था|जीडीपी|मुद्रास्फीति|आरबीआई|बजट|कर|बैंक|योजना|gdp|inflation|rbi|monetary|fiscal|budget|tax|bank|economy|market)/i },
      { topic: "Science & Tech", re: /(?:विज्ञान|कोशिका|डीएनए|ग्रह|अंतरिक्ष|ऊर्जा|रोग|विटामिन|उपग्रह|cell|dna|planet|space|orbit|virus|battery|quantum|satellite|light)/i }
    ];
    for (const rule of rules) {
      if (rule.re.test(q)) return rule.topic;
    }
    return "General Revision";
  }

  function recordWeakTopicAttempts(deck, questions, answers) {
    if (!Array.isArray(questions) || questions.length === 0) return;
    const deckId = deck ? deck.id : (state.quiz.deckId || "general");
    const deckTitle = deck ? deck.title : (state.quiz.deckTitle || "General");
    const deckCategory = deck && deck.category ? deck.category.trim() : "";

    questions.forEach((q, idx) => {
      const ans = answers[idx];
      const isCorrect = ans === q.correctIndex;
      const isGenericDeck = deckId === "deck-revise-again" || /^revision$/i.test(deckCategory) || /^pdf import$/i.test(deckCategory);
      const topicTitle = !isGenericDeck && deckTitle ? deckTitle : inferKeywordTopic(q.question);
      const key = `${isGenericDeck ? "topic" : "deck"}::${topicTitle.toLowerCase()}`;

      if (!state.weakTopics[key]) {
        state.weakTopics[key] = {
          key,
          deckId: isGenericDeck ? "" : deckId,
          title: topicTitle,
          category: deckCategory || (isGenericDeck ? "Auto-Grouped" : "Subject"),
          attempts: 0,
          errors: 0,
          lastSeen: new Date().toISOString(),
          questions: []
        };
      }

      const bucket = state.weakTopics[key];
      bucket.attempts += 1;
      bucket.lastSeen = new Date().toISOString();
      if (!isCorrect) {
        bucket.errors += 1;
        const normQ = (q.question || "").trim().toLowerCase();
        const existingQ = bucket.questions.find((x) => (x.question || "").trim().toLowerCase() === normQ);
        if (existingQ) {
          existingQ.errors = (existingQ.errors || 1) + 1;
          existingQ.lastSeen = new Date().toISOString();
        } else {
          bucket.questions.unshift({
            id: q.id || uid("wq"),
            question: q.question,
            options: Array.isArray(q.options) ? [...q.options] : ["", "", "", ""],
            correctIndex: q.correctIndex,
            explanation: q.explanation || "",
            errors: 1,
            lastSeen: new Date().toISOString()
          });
          if (bucket.questions.length > 40) bucket.questions = bucket.questions.slice(0, 40);
        }
      }
    });

    saveWeakTopics();
  }

  function buildWeakTopicsSummary() {
    const groups = [];
    const seenKeys = new Set();

    // 1. Tracked weak topics from completed quizzes
    Object.values(state.weakTopics || {}).forEach((entry) => {
      if (!entry || entry.errors <= 0) return;
      const accuracy = entry.attempts > 0 ? Math.max(0, Math.round(((entry.attempts - entry.errors) / entry.attempts) * 100)) : 0;
      groups.push({
        key: entry.key,
        deckId: entry.deckId || "",
        title: entry.title || "General Revision",
        category: entry.category || "Topic",
        errors: entry.errors,
        attempts: entry.attempts,
        accuracy,
        questions: Array.isArray(entry.questions) ? entry.questions : []
      });
      seenKeys.add((entry.title || "").trim().toLowerCase());
    });

    // 2. Include existing decks below 60% or Revise Again deck if not yet tracked
    state.decks.forEach((deck) => {
      const titleKey = (deck.title || "").trim().toLowerCase();
      if (seenKeys.has(titleKey)) return;

      const isRevise = deck.id === "deck-revise-again" && deck.mcqs.length > 0;
      const isLowScore = typeof deck.bestScore === "number" && deck.bestScore < 60 && deck.mcqs.length > 0;
      if (!isRevise && !isLowScore) return;

      groups.push({
        key: `deck::${titleKey}`,
        deckId: deck.id,
        title: deck.title,
        category: deck.category || "Subject",
        errors: isRevise ? deck.mcqs.length : Math.max(1, Math.round(deck.mcqs.length * (1 - (deck.bestScore / 100)))),
        attempts: deck.mcqs.length,
        accuracy: typeof deck.bestScore === "number" ? deck.bestScore : 0,
        questions: deck.mcqs.slice(0, 15).map((m) => ({
          id: m.id,
          question: m.question,
          options: [...m.options],
          correctIndex: m.correctIndex,
          explanation: m.explanation || "",
          errors: 1
        }))
      });
      seenKeys.add(titleKey);
    });

    groups.sort((a, b) => (b.errors - a.errors) || (a.accuracy - b.accuracy));
    return groups;
  }

  function openWeakTopicsModal() {
    if (!el.weakTopicsModal || !el.weakTopicsBody) return;
    const groups = buildWeakTopicsSummary();
    el.weakTopicsBody.innerHTML = "";
    const letters = ["A", "B", "C", "D"];

    if (groups.length === 0) {
      if (el.weakTopicsSubtitle) el.weakTopicsSubtitle.textContent = "No weak topics flagged yet.";
      el.weakTopicsBody.innerHTML = `<p class="manage-empty-note">Complete a quiz! Any missed or low-accuracy decks/questions will be grouped here for targeted revision.</p>`;
      if (el.practiceAllWeakBtn) el.practiceAllWeakBtn.classList.add("hidden");
      openModal("weakTopicsModal");
      return;
    }

    const totalQs = groups.reduce((acc, g) => acc + g.questions.length, 0);
    if (el.weakTopicsSubtitle) {
      el.weakTopicsSubtitle.textContent = `${groups.length} weak topic${groups.length !== 1 ? "s" : ""} • ${totalQs} missed question${totalQs !== 1 ? "s" : ""} ready for revision.`;
    }
    if (el.practiceAllWeakBtn) {
      el.practiceAllWeakBtn.classList.remove("hidden");
      el.practiceAllWeakBtn.textContent = `Practice Weak Questions (${totalQs})`;
    }

    groups.forEach((group) => {
      const card = document.createElement("div");
      card.className = "weak-topic-group";

      const qsHtml = group.questions.slice(0, 12).map((q, idx) => `
        <div class="weak-q-item">
          <div class="weak-q-text">Q${idx + 1}. ${escapeHtml(formatQuestionText(q.question))}</div>
          <div class="weak-q-ans">Ans: ${letters[q.correctIndex] || "A"}. ${escapeHtml((q.options && q.options[q.correctIndex]) || "")}</div>
        </div>
      `).join("");

      const practiceAttr = group.deckId
        ? `data-practice-weak-deck="${escapeHtml(group.deckId)}"`
        : `data-practice-weak-key="${escapeHtml(group.key)}"`;

      card.innerHTML = `
        <div class="weak-topic-head">
          <div class="weak-topic-title-wrap">
            <div class="weak-topic-name">${escapeHtml(group.title)}</div>
            <div class="weak-topic-meta">
              <span class="weak-topic-acc">${group.accuracy}% Acc</span>
              ${group.errors} miss${group.errors !== 1 ? "es" : ""} • ${escapeHtml(group.category)}
            </div>
          </div>
          <button type="button" class="btn btn-sm btn-primary" ${practiceAttr}>Practice</button>
        </div>
        ${qsHtml ? `<div class="weak-q-list">${qsHtml}</div>` : ""}
      `;
      el.weakTopicsBody.appendChild(card);
    });

    openModal("weakTopicsModal");
  }

  function launchWeakQuestionsPractice(questions, label = "Revise Again") {
    if (!Array.isArray(questions) || questions.length === 0) {
      showToast("No weak questions to practice yet.", "info");
      return;
    }
    const added = saveWrongQuestionsToReviseDeck(questions);
    closeModal("weakTopicsModal");
    if (added > 0) {
      showToast(`Added ${added} question${added !== 1 ? "s" : ""} to Revise Again.`, "success");
    }
    openDeck("deck-revise-again", "quiz");
    startQuiz();
  }

  function shuffleArray(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  // --------------------------------------------------------------------------
  // Modals
  // --------------------------------------------------------------------------
  function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.remove("hidden");
  }

  function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.add("hidden");
  }

  function closeAllModals() {
    document.querySelectorAll(".modal-backdrop").forEach((m) => m.classList.add("hidden"));
  }

  // --------------------------------------------------------------------------
  // Home View: Subject Decks
  // --------------------------------------------------------------------------
  // --------------------------------------------------------------------------
  // Revision Streak & Daily Activity (localStorage)
  // --------------------------------------------------------------------------
  function getLocalDateKey(dateObj = new Date()) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, "0");
    const d = String(dateObj.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function loadActivity() {
    try {
      const raw = localStorage.getItem(ACTIVITY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && parsed.dates && typeof parsed.dates === "object") {
          state.activity = parsed;
          return;
        }
      }
    } catch (err) {
      console.warn("Could not load activity:", err);
    }
    state.activity = { dates: {} };
  }

  function saveActivity() {
    try {
      localStorage.setItem(ACTIVITY_KEY, JSON.stringify(state.activity));
    } catch (err) {
      console.warn("Could not save activity:", err);
    }
  }

  function recordRevisionActivity(amount = 1) {
    const today = getLocalDateKey();
    state.activity.dates[today] = (state.activity.dates[today] || 0) + amount;
    saveActivity();
  }

  function getActivityStats() {
    const todayKey = getLocalDateKey();
    const todayCount = state.activity.dates[todayKey] || 0;

    let streak = 0;
    const cursor = new Date();
    // If user hasn't revised yet today, keep streak alive if active yesterday
    if (!(state.activity.dates[getLocalDateKey(cursor)] > 0)) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (state.activity.dates[getLocalDateKey(cursor)] > 0) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }

    return { todayCount, streak };
  }

  // --------------------------------------------------------------------------
  // Navigation & Views (Home, Import, Stats, Settings, Deck Workspace)
  // --------------------------------------------------------------------------
  function syncBottomNavUI() {
    el.bottomNavItems.forEach((btn) => {
      const isActive = !state.activeDeckId && btn.dataset.navTab === state.activeNavTab;
      btn.classList.toggle("active", isActive);
      if (isActive) {
        btn.setAttribute("aria-current", "page");
      } else {
        btn.removeAttribute("aria-current");
      }
    });
  }

  function switchNavTab(tab) {
    const target = ["home", "import", "stats", "settings"].includes(tab) ? tab : "home";
    stopQuizTimer();
    setCompactQuizHeader(false);
    state.activeDeckId = null;
    state.activeNavTab = target;

    el.homeView.classList.toggle("active", target === "home");
    el.importView.classList.toggle("active", target === "import");
    el.statsView.classList.toggle("active", target === "stats");
    el.settingsTabView.classList.toggle("active", target === "settings");
    el.deckView.classList.remove("active");

    syncBottomNavUI();

    if (target === "home") renderHome();
    if (target === "stats") renderStatsView();
    if (target === "settings") renderSettingsTabView();

    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function loadRecentResults() {
    try {
      const raw = localStorage.getItem(RECENT_RESULTS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      state.recentResults = Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      state.recentResults = [];
    }
  }

  function saveRecentResults() {
    try {
      localStorage.setItem(RECENT_RESULTS_KEY, JSON.stringify(state.recentResults));
    } catch (err) {
      console.warn("Could not save recent test results:", err);
    }
  }

  function formatDurationMinSec(totalSeconds) {
    const secs = Math.max(0, Math.round(Number(totalSeconds) || 0));
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${mins}m ${rem}s`;
  }

  function formatShortDate(isoOrTs) {
    try {
      const d = new Date(isoOrTs);
      if (Number.isNaN(d.getTime())) return "";
      return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
    } catch (err) {
      return "";
    }
  }

  function recordQuizResult(entryData) {
    const entry = {
      id: uid("res"),
      deckId: entryData.deckId || "",
      deckTitle: entryData.deckTitle || "Quiz",
      correct: entryData.correct || 0,
      wrong: entryData.wrong || 0,
      skipped: entryData.skipped || 0,
      total: entryData.total || 0,
      score: entryData.score ?? entryData.correct ?? 0,
      maxMarks: entryData.maxMarks ?? entryData.total ?? 0,
      markingScheme: entryData.markingScheme || { marksPerQ: 1, negRatio: 0, label: "+1 / 0 / 0" },
      accuracy: entryData.accuracy || 0,
      timeSpentSec: entryData.timeSpentSec || 0,
      date: entryData.date || new Date().toISOString(),
      questions: Array.isArray(entryData.questions) ? entryData.questions : []
    };
    state.recentResults.unshift(entry);
    if (state.recentResults.length > 30) {
      state.recentResults = state.recentResults.slice(0, 30);
    }
    saveRecentResults();
    return entry;
  }

  // --------------------------------------------------------------------------
  // Marks Calculator (Negative Marking + Marks/Q) & Starred Questions Helpers
  // --------------------------------------------------------------------------
  function loadMarkingPref() {
    try {
      const raw = localStorage.getItem(MARKING_PREF_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        state.markingPref = {
          marksPerQ: Number(parsed.marksPerQ) === 2 ? 2 : 1,
          negRatio: normalizeNegRatio(parsed.negRatio)
        };
      }
    } catch (err) {
      state.markingPref = { marksPerQ: 1, negRatio: 0 };
    }
  }

  function saveMarkingPref(marksPerQ, negRatio) {
    state.markingPref = {
      marksPerQ: Number(marksPerQ) === 2 ? 2 : 1,
      negRatio: normalizeNegRatio(negRatio)
    };
    try {
      localStorage.setItem(MARKING_PREF_KEY, JSON.stringify(state.markingPref));
    } catch (err) {
      // ignore
    }
  }

  function normalizeNegRatio(val) {
    const n = Number(val);
    if (!Number.isFinite(n) || n <= 0) return 0;
    if (Math.abs(n - 0.25) < 0.01) return 0.25;
    if (Math.abs(n - 1 / 3) < 0.01 || Math.abs(n - 0.33) < 0.01) return 1 / 3;
    if (Math.abs(n - 0.4) < 0.01) return 0.4;
    return 0;
  }

  function formatMarkingNumber(num) {
    const rounded = Math.round(num * 100) / 100;
    return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2).replace(/0$/, "").replace(/\.$/, "");
  }

  function formatMarkingLabel(marksPerQ, negRatio) {
    const m = Number(marksPerQ) === 2 ? 2 : 1;
    const r = normalizeNegRatio(negRatio);
    if (r <= 0) return `+${m} / 0 / 0`;
    const penalty = +(m * r).toFixed(2);
    return `+${m} / -${penalty.toFixed(2)} / 0`;
  }

  function calculateMarks({ correct, wrong, skipped, total, marksPerQ = 1, negRatio = 0 }) {
    const m = Number(marksPerQ) === 2 ? 2 : 1;
    const r = normalizeNegRatio(negRatio);
    const maxMarks = total * m;
    const penalty = wrong * (m * r);
    const rawScore = correct * m - penalty;
    const score = Math.round(rawScore * 100) / 100;
    const attempted = correct + wrong;
    const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
    return {
      score,
      maxMarks,
      penalty: Math.round(penalty * 100) / 100,
      attempted,
      accuracy,
      marksPerQ: m,
      negRatio: r,
      label: formatMarkingLabel(m, r)
    };
  }

  function formatFullDateTime(isoOrTs) {
    try {
      const d = new Date(isoOrTs);
      if (Number.isNaN(d.getTime())) return "—";
      return d.toLocaleString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit"
      });
    } catch (err) {
      return "—";
    }
  }

  function syncMarkingSelects(marksPerQ, negRatio) {
    const rStr = negRatio === 0 ? "0" : (Math.abs(negRatio - 1 / 3) < 0.01 ? "0.333333" : String(negRatio));
    const mStr = String(Number(marksPerQ) === 2 ? 2 : 1);
    if (el.quizNegativeSelect) el.quizNegativeSelect.value = rStr;
    if (el.quizMarksPerQSelect) el.quizMarksPerQSelect.value = mStr;
    if (el.resultNegativeSelect) el.resultNegativeSelect.value = rStr;
    if (el.resultMarksPerQSelect) el.resultMarksPerQSelect.value = mStr;
  }

  function renderResultSummaryFromContext() {
    const ctx = state.currentResultContext;
    if (!ctx) return;
    const m = Number(ctx.markingScheme?.marksPerQ) === 2 ? 2 : 1;
    const r = normalizeNegRatio(ctx.markingScheme?.negRatio);
    const calc = calculateMarks({
      correct: ctx.correct,
      wrong: ctx.wrong,
      skipped: ctx.skipped,
      total: ctx.total,
      marksPerQ: m,
      negRatio: r
    });

    ctx.score = calc.score;
    ctx.maxMarks = calc.maxMarks;
    ctx.accuracy = calc.accuracy;
    ctx.markingScheme = { marksPerQ: m, negRatio: r, label: calc.label };

    syncMarkingSelects(m, r);

    el.resultPercentText.textContent = `${calc.accuracy}%`;
    el.resultCorrectCount.textContent = String(ctx.correct);
    el.resultWrongCount.textContent = String(ctx.wrong);
    if (el.resultSkippedCount) el.resultSkippedCount.textContent = String(ctx.skipped);
    el.resultTimeSpent.textContent = formatDurationMinSec(ctx.timeSpentSec);

    if (el.resultSummaryScore) {
      el.resultSummaryScore.textContent = `${formatMarkingNumber(calc.score)} / ${formatMarkingNumber(calc.maxMarks)}`;
    }
    if (el.resultSummaryAccuracy) el.resultSummaryAccuracy.textContent = `${calc.accuracy}%`;
    if (el.resultSummaryTime) el.resultSummaryTime.textContent = formatDurationMinSec(ctx.timeSpentSec);
    if (el.resultSummaryMarking) el.resultSummaryMarking.textContent = calc.label;
    if (el.resultSummaryDateTime) el.resultSummaryDateTime.textContent = formatFullDateTime(ctx.date);

    if (el.resultScoreRingCircle) {
      const circumference = 2 * Math.PI * 50;
      el.resultScoreRingCircle.style.strokeDasharray = `${circumference.toFixed(2)}`;
      el.resultScoreRingCircle.style.strokeDashoffset = `${(circumference * (1 - calc.accuracy / 100)).toFixed(2)}`;
      el.resultScoreRingCircle.style.stroke = calc.accuracy >= 70 ? "var(--success)" : (calc.accuracy >= 45 ? "var(--warning)" : "var(--danger)");
    }

    if (calc.accuracy >= 80) {
      el.resultHeading.textContent = ctx.isHistorical ? `Past Result — ${ctx.deckTitle}` : "Outstanding!";
      el.resultSummaryText.textContent = `Score: ${formatMarkingNumber(calc.score)} / ${calc.maxMarks} (${ctx.correct} correct of ${calc.attempted} attempted).`;
    } else if (calc.accuracy >= 50) {
      el.resultHeading.textContent = ctx.isHistorical ? `Past Result — ${ctx.deckTitle}` : "Good Effort!";
      el.resultSummaryText.textContent = `Score: ${formatMarkingNumber(calc.score)} / ${calc.maxMarks} (${ctx.correct} correct, ${ctx.wrong} wrong).`;
    } else {
      el.resultHeading.textContent = ctx.isHistorical ? `Past Result — ${ctx.deckTitle}` : "Keep Practicing!";
      el.resultSummaryText.textContent = `Score: ${formatMarkingNumber(calc.score)} / ${calc.maxMarks}. Review answers below to boost accuracy.`;
    }
  }

  function loadStarredQuestions() {
    try {
      const raw = localStorage.getItem(STARRED_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      state.starredQuestions = Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      state.starredQuestions = [];
    }
  }

  function saveStarredQuestions() {
    try {
      localStorage.setItem(STARRED_KEY, JSON.stringify(state.starredQuestions));
    } catch (err) {
      console.warn("Could not save starred questions:", err);
    }
  }

  function isQuestionStarred(questionText) {
    const key = String(questionText || "").trim().toLowerCase();
    if (!key) return false;
    return state.starredQuestions.some((item) => (item.question || "").trim().toLowerCase() === key);
  }

  function toggleStarQuestion(mcq, deckTitle = "") {
    if (!mcq || !mcq.question) return false;
    const key = mcq.question.trim().toLowerCase();
    const existingIdx = state.starredQuestions.findIndex((item) => (item.question || "").trim().toLowerCase() === key);
    if (existingIdx >= 0) {
      state.starredQuestions.splice(existingIdx, 1);
      saveStarredQuestions();
      renderHomeStarredCard();
      return false;
    }

    state.starredQuestions.unshift({
      id: mcq.id || uid("star"),
      question: mcq.question,
      options: Array.isArray(mcq.options) ? [...mcq.options] : ["", "", "", ""],
      correctIndex: Number.isInteger(mcq.correctIndex) ? mcq.correctIndex : 0,
      explanation: mcq.explanation || "",
      deckTitle: deckTitle || "",
      starredAt: new Date().toISOString()
    });
    saveStarredQuestions();
    renderHomeStarredCard();
    return true;
  }

  function renderHomeStarredCard() {
    if (!el.homeStarredCountLabel) return;
    const count = state.starredQuestions.length;
    el.homeStarredCountLabel.textContent = count > 0
      ? `${count} saved question${count !== 1 ? "s" : ""} ready`
      : "0 saved for quick revision";
  }

  function openStarredSession(mode = "review") {
    const starred = state.starredQuestions;
    if (!starred || starred.length === 0) {
      showToast("No starred questions yet. Tap ☆ in Review Answers to save one!", "info");
      return;
    }

    stopQuizTimer();
    setCompactQuizHeader(false);
    state.activeDeckId = "deck-starred-virtual";
    state.activeMode = "quiz";

    el.homeView.classList.remove("active");
    el.importView.classList.remove("active");
    el.statsView.classList.remove("active");
    el.settingsTabView.classList.remove("active");
    el.deckView.classList.add("active");
    syncBottomNavUI();

    el.deckCategoryBadge.textContent = "Saved";
    el.deckBestScoreBadge.textContent = `${starred.length} Starred`;
    el.deckTitleHeading.textContent = "Starred Questions";
    el.deckDescText.textContent = "Questions you starred during Review Answers for quick revision.";
    el.tabFlashcardCount.textContent = "0";
    el.tabQuizCount.textContent = String(starred.length);

    el.modeTabs.forEach((tab) => {
      const active = tab.dataset.mode === "quiz";
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
    });
    el.flashcardPanel.classList.remove("active");
    el.managePanel.classList.remove("active");
    el.quizPanel.classList.add("active");

    if (mode === "quiz") {
      startQuizWithQuestions(starred, "Starred Questions", "deck-starred-virtual");
    } else {
      state.quiz = {
        ...state.quiz,
        deckId: "deck-starred-virtual",
        deckTitle: "Starred Questions",
        questions: starred,
        answers: starred.map((q) => q.correctIndex),
        timedOut: starred.map(() => false),
        marked: new Set(),
        visited: new Set(),
        reviewFilter: "starred"
      };
      el.quizStartScreen.classList.add("hidden");
      el.quizActiveScreen.classList.add("hidden");
      el.quizResultScreen.classList.add("hidden");
      el.quizEmptyState.classList.add("hidden");
      openQuizReviewScreen("starred");
    }
  }

  function setCompactQuizHeader(isActive, deckTitle = "") {
    if (!el.deckView) return;
    el.deckView.classList.toggle("is-quiz-attempt", Boolean(isActive));
    if (el.compactQuizDeckName) {
      el.compactQuizDeckName.textContent = isActive ? (deckTitle || "Quiz") : "";
    }
  }

  function openHistoricalTestResult(resultId) {
    const entry = state.recentResults.find((r) => r.id === resultId);
    if (!entry) return;

    stopQuizTimer();
    setCompactQuizHeader(false);

    const hasQuestions = Array.isArray(entry.questions) && entry.questions.length > 0;
    const questions = hasQuestions ? entry.questions : [];
    const answers = hasQuestions
      ? entry.questions.map((q) => (q.userAnswer === undefined || q.userAnswer === null ? null : q.userAnswer))
      : [];
    const markedSet = new Set();
    if (hasQuestions) {
      entry.questions.forEach((q, idx) => {
        if (q.isMarked) markedSet.add(idx);
      });
    }

    state.activeDeckId = entry.deckId || "history-view";
    state.activeMode = "quiz";

    el.homeView.classList.remove("active");
    el.importView.classList.remove("active");
    el.statsView.classList.remove("active");
    el.settingsTabView.classList.remove("active");
    el.deckView.classList.add("active");
    syncBottomNavUI();

    el.deckCategoryBadge.textContent = "Test History";
    el.deckBestScoreBadge.textContent = `${entry.accuracy}% Accuracy`;
    el.deckTitleHeading.textContent = entry.deckTitle || "Past Quiz";
    el.deckDescText.textContent = `Attempted on ${formatFullDateTime(entry.date)}`;
    el.tabQuizCount.textContent = String(entry.total || questions.length);

    el.modeTabs.forEach((tab) => {
      const active = tab.dataset.mode === "quiz";
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
    });
    el.flashcardPanel.classList.remove("active");
    el.managePanel.classList.remove("active");
    el.quizPanel.classList.add("active");

    state.quiz = {
      ...state.quiz,
      deckId: entry.deckId || "",
      deckTitle: entry.deckTitle || "Past Quiz",
      questions,
      answers,
      timedOut: questions.map((q) => q.status === "skipped"),
      marked: markedSet,
      visited: new Set(),
      totalTimeSpent: entry.timeSpentSec || 0,
      reviewFilter: "all"
    };

    state.currentResultContext = {
      id: entry.id,
      isHistorical: true,
      deckId: entry.deckId || "",
      deckTitle: entry.deckTitle || "Past Quiz",
      correct: entry.correct || 0,
      wrong: entry.wrong || 0,
      skipped: entry.skipped || 0,
      total: entry.total || questions.length,
      timeSpentSec: entry.timeSpentSec || 0,
      date: entry.date,
      markingScheme: entry.markingScheme || { marksPerQ: 1, negRatio: 0, label: "+1 / 0 / 0" },
      score: entry.score ?? entry.correct ?? 0,
      maxMarks: entry.maxMarks ?? entry.total ?? 0,
      accuracy: entry.accuracy || 0
    };

    el.quizStartScreen.classList.add("hidden");
    el.quizActiveScreen.classList.add("hidden");
    el.quizEmptyState.classList.add("hidden");
    if (el.quizReviewScreen) el.quizReviewScreen.classList.add("hidden");
    el.resultReviseNotice.classList.add("hidden");
    if (el.reviewAnswersBtn) el.reviewAnswersBtn.disabled = !hasQuestions;
    el.quizResultScreen.classList.remove("hidden");
    renderResultSummaryFromContext();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function renderStatsView() {
    const { todayCount, streak } = getActivityStats();
    let totalCards = 0;
    let masteredCards = 0;

    state.decks.forEach((deck) => {
      totalCards += deck.flashcards.length;
      masteredCards += deck.flashcards.filter((c) => c.mastered).length;
    });

    const masteryPct = totalCards > 0 ? Math.round((masteredCards / totalCards) * 100) : 0;
    el.statsStreakVal.textContent = `${streak}d`;
    el.statsTodayVal.textContent = String(todayCount);
    el.statTotalCards.textContent = String(totalCards);
    el.statMastered.textContent = `${masteryPct}%`;

    // 2x2 Pastel Learning Stats Grid (top of Stats tab)
    const quizzesCompleted = state.recentResults.length;
    let avgScore = 0;
    if (quizzesCompleted > 0) {
      const sum = state.recentResults.reduce((acc, r) => acc + (Number(r.accuracy) || 0), 0);
      avgScore = Math.round(sum / quizzesCompleted);
    } else {
      const scoredDecks = state.decks.filter((d) => typeof d.bestScore === "number");
      if (scoredDecks.length > 0) {
        avgScore = Math.round(scoredDecks.reduce((acc, d) => acc + d.bestScore, 0) / scoredDecks.length);
      }
    }

    const weakTopicsCount = state.decks.filter((deck) => {
      if (deck.id === "deck-revise-again" && deck.mcqs.length > 0) return true;
      if (typeof deck.bestScore === "number") return deck.bestScore < 60;
      const fcCount = deck.flashcards.length;
      if (fcCount > 0) {
        const mastered = deck.flashcards.filter((c) => c.mastered).length;
        return Math.round((mastered / fcCount) * 100) < 60;
      }
      return false;
    }).length;

    if (el.homeStatQuizzesCompleted) el.homeStatQuizzesCompleted.textContent = String(quizzesCompleted);
    if (el.homeStatAvgScore) el.homeStatAvgScore.textContent = `${avgScore}%`;
    if (el.homeStatDaysActive) el.homeStatDaysActive.textContent = `${streak}d`;
    if (el.homeStatWeakTopics) el.homeStatWeakTopics.textContent = String(weakTopicsCount);

    // Recent Test Results section
    if (el.recentResultsList && el.recentResultsCountLabel) {
      const results = state.recentResults || [];
      el.recentResultsCountLabel.textContent = `${results.length} test${results.length !== 1 ? "s" : ""}`;
      el.recentResultsList.innerHTML = "";

      if (results.length === 0) {
        el.recentResultsList.innerHTML = `<p class="manage-empty-note">Complete any MCQ quiz to see your score history here.</p>`;
      } else {
        results.slice(0, 25).forEach((res) => {
          const scoreCls = res.accuracy >= 75 ? "score-high" : (res.accuracy >= 45 ? "score-mid" : "score-low");
          const scoreDisplay = (typeof res.score === "number" && typeof res.maxMarks === "number")
            ? `${formatMarkingNumber(res.score)}/${formatMarkingNumber(res.maxMarks)}`
            : `${res.correct}/${res.total}`;
          const item = document.createElement("button");
          item.type = "button";
          item.className = "recent-result-card";
          item.setAttribute("data-open-history", res.id);
          item.innerHTML = `
            <div class="recent-result-left">
              <div class="recent-result-title">${escapeHtml(res.deckTitle)}</div>
              <div class="recent-result-meta">${scoreDisplay} • ${formatDurationMinSec(res.timeSpentSec)} • ${escapeHtml(formatShortDate(res.date))}</div>
            </div>
            <div class="recent-result-right">
              <div class="recent-result-badge ${scoreCls}">${res.accuracy}%</div>
              <svg class="recent-result-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6" /></svg>
            </div>
          `;
          el.recentResultsList.appendChild(item);
        });
      }
    }

    el.statsDeckBreakdown.innerHTML = "";
    if (state.decks.length === 0) {
      el.statsDeckBreakdown.innerHTML = `<p class="manage-empty-note">Create a deck or import a PDF to track your progress here.</p>`;
      return;
    }

    state.decks.forEach((deck) => {
      const fcCount = deck.flashcards.length;
      const mcqCount = deck.mcqs.length;
      const mastered = deck.flashcards.filter((c) => c.mastered).length;
      const progress = fcCount > 0 ? Math.round((mastered / fcCount) * 100) : 0;
      const row = document.createElement("div");
      row.className = "stats-deck-row";
      row.innerHTML = `
        <div class="stats-deck-row-top">
          <div class="stats-deck-row-title">
            <span aria-hidden="true">${escapeHtml(deck.icon || "Q")}</span>
            <span>${escapeHtml(deck.title)}</span>
          </div>
          <span class="stats-deck-row-score">${deck.bestScore !== null ? `Best ${deck.bestScore}%` : `${progress}% Mastered`}</span>
        </div>
        <div class="deck-progress-bar">
          <div class="deck-progress-fill" style="width: ${progress}%; background: ${deck.color || "var(--primary)"}"></div>
        </div>
        <div class="stats-deck-row-meta">
          <span>${mcqCount} MCQ${mcqCount !== 1 ? "s" : ""} • ${fcCount} Flashcard${fcCount !== 1 ? "s" : ""}</span>
          <span>${mastered}/${fcCount} mastered</span>
        </div>
      `;
      el.statsDeckBreakdown.appendChild(row);
    });
  }

  function renderSettingsTabView() {
    const hasGemini = Boolean(getGeminiApiKey());
    const hasOr = Boolean(getOpenRouterApiKey());
    const mode = getAiProviderMode();
    const parts = [];
    parts.push(hasGemini ? "Gemini ✓" : "Gemini not set");
    parts.push(hasOr ? "OpenRouter ✓" : "OpenRouter not set");
    const modeTxt = mode === "auto" ? "Auto" : (mode === "openrouter" ? "OpenRouter Only" : "Gemini Only");
    el.settingsTabAiSummary.textContent = `${modeTxt} • ${parts.join(" • ")}`;

    const theme = el.html.getAttribute("data-theme") === "dark" ? "Dark" : "Light";
    el.settingsTabThemeSummary.textContent = `Current theme: ${theme}. Tap to switch.`;
  }

  function renderHome() {
    renderHomeStarredCard();
    const totalDecks = state.decks.length;
    if (el.homeDeckCountLabel) el.homeDeckCountLabel.textContent = `${totalDecks} deck${totalDecks !== 1 ? "s" : ""}`;

    el.decksGrid.innerHTML = "";

    if (totalDecks === 0) {
      el.decksEmptyState.classList.remove("hidden");
      return;
    }

    el.decksEmptyState.classList.add("hidden");

    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    const nowMs = Date.now();

    state.decks.forEach((deck) => {
      const fcCount = deck.flashcards.length;
      const mcqCount = deck.mcqs.length;
      const mastered = deck.flashcards.filter((c) => c.mastered).length;
      const completedCount = fcCount > 0
        ? mastered
        : (typeof deck.bestScore === "number" ? Math.round((deck.bestScore / 100) * mcqCount) : 0);
      const totalItems = fcCount > 0 ? fcCount : mcqCount;
      const progress = totalItems > 0 ? Math.min(100, Math.round((completedCount / totalItems) * 100)) : 0;
      const isRecent = Boolean(deck.createdAt && (nowMs - Number(deck.createdAt)) <= sevenDaysMs);

      const card = document.createElement("article");
      card.className = "deck-card";
      card.style.setProperty("--deck-accent", deck.color || "#4338ca");

      card.innerHTML = `
        <div class="revision-card-main">
          <div class="deck-icon-box" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
            </svg>
          </div>
          <div class="revision-card-info">
            <div class="revision-card-title-row">
              <h3 class="deck-card-title">${escapeHtml(deck.title)}</h3>
              ${isRecent ? `<span class="badge-recent">Recently Created</span>` : ""}
            </div>
            <div class="revision-card-sub">${mcqCount} MCQ${mcqCount !== 1 ? "s" : ""} • ${escapeHtml(deck.category || "Subject")}${deck.bestScore !== null ? ` • Best ${deck.bestScore}%` : ""}</div>
          </div>
          <div class="revision-card-controls">
            <button type="button" class="deck-delete-btn" data-delete-deck="${deck.id}" aria-label="Delete ${escapeHtml(deck.title)}" title="Delete deck">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M3 6h18" />
                <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
              </svg>
            </button>
            <button type="button" class="revision-chevron-btn" data-open-deck="${deck.id}" data-open-mode="${mcqCount > 0 ? "quiz" : "flashcards"}" aria-label="Open ${escapeHtml(deck.title)}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </div>
        </div>
        <div class="revision-progress-row">
          <div class="deck-progress-bar" title="${progress}% completed">
            <div class="deck-progress-fill" style="width: ${progress}%"></div>
          </div>
          <span class="revision-progress-label">${completedCount} / ${totalItems} COMPLETED</span>
        </div>
        <div class="deck-card-actions">
          <button type="button" class="btn btn-sm btn-ghost" data-open-deck="${deck.id}" data-open-mode="flashcards">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect width="16" height="12" x="4" y="6" rx="2" /><path d="M8 2h8" />
            </svg>
            <span>Revise</span>
          </button>
          <button type="button" class="btn btn-sm btn-primary" data-open-deck="${deck.id}" data-open-mode="quiz">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10" /><polygon points="10 8 16 12 10 16 10 8" />
            </svg>
            <span>Quick Start</span>
          </button>
        </div>
      `;

      el.decksGrid.appendChild(card);
    });
  }

  function showHomeView() {
    switchNavTab("home");
  }

  function openDeck(deckId, initialMode = "flashcards") {
    const deck = state.decks.find((d) => d.id === deckId);
    if (!deck) return;

    stopQuizTimer();
    state.activeDeckId = deck.id;
    state.fcOrder = deck.flashcards.map((c) => c.id);
    state.fcIndex = 0;

    el.homeView.classList.remove("active");
    el.importView.classList.remove("active");
    el.statsView.classList.remove("active");
    el.settingsTabView.classList.remove("active");
    el.deckView.classList.add("active");
    syncBottomNavUI();

    renderDeckHeader();
    switchMode(initialMode);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function renderDeckHeader() {
    const deck = getActiveDeck();
    if (!deck) return;

    el.deckCategoryBadge.textContent = deck.category || "Subject";
    el.deckTitleHeading.textContent = `${deck.icon ? deck.icon + " " : ""}${deck.title}`;
    el.deckDescText.textContent = deck.description || "";
    el.deckBestScoreBadge.textContent = deck.bestScore !== null ? `Best Quiz Score: ${deck.bestScore}%` : "";
    el.tabFlashcardCount.textContent = deck.flashcards.length;
    el.tabQuizCount.textContent = deck.mcqs.length;
  }

  function switchMode(mode) {
    stopQuizTimer();
    if (mode !== "quiz") setCompactQuizHeader(false);
    state.activeMode = mode;

    el.modeTabs.forEach((tab) => {
      const isActive = tab.dataset.mode === mode;
      tab.classList.toggle("active", isActive);
      tab.setAttribute("aria-selected", String(isActive));
    });

    el.flashcardPanel.classList.toggle("active", mode === "flashcards");
    el.quizPanel.classList.toggle("active", mode === "quiz");
    el.managePanel.classList.toggle("active", mode === "manage");

    if (mode === "flashcards") renderFlashcardMode();
    if (mode === "quiz") renderQuizStart();
    if (mode === "manage") renderManageMode();
  }

  // --------------------------------------------------------------------------
  // Flashcard Mode (3D Flip)
  // --------------------------------------------------------------------------
  function renderFlashcardMode() {
    const deck = getActiveDeck();
    if (!deck) return;

    // Sync fcOrder with existing flashcards
    const validIds = new Set(deck.flashcards.map((c) => c.id));
    state.fcOrder = state.fcOrder.filter((id) => validIds.has(id));
    deck.flashcards.forEach((c) => {
      if (!state.fcOrder.includes(c.id)) state.fcOrder.push(c.id);
    });

    if (state.fcOrder.length === 0) {
      el.flashcardStage.classList.add("hidden");
      el.flashcardEmpty.classList.remove("hidden");
      return;
    }

    el.flashcardEmpty.classList.add("hidden");
    el.flashcardStage.classList.remove("hidden");

    if (state.fcIndex >= state.fcOrder.length) state.fcIndex = 0;
    if (state.fcIndex < 0) state.fcIndex = state.fcOrder.length - 1;

    const currentId = state.fcOrder[state.fcIndex];
    const card = deck.flashcards.find((c) => c.id === currentId);
    if (!card) return;

    el.flashcardEl.classList.remove("is-flipped");
    el.fcCounter.textContent = `Card ${state.fcIndex + 1} of ${state.fcOrder.length}${card.mastered ? " • Mastered ✓" : ""}`;
    el.fcFrontText.textContent = card.front;
    el.fcBackText.textContent = card.back;
  }

  function flipFlashcard() {
    if (!el.flashcardPanel.classList.contains("active")) return;
    el.flashcardEl.classList.toggle("is-flipped");
  }

  function stepFlashcard(delta) {
    if (state.fcOrder.length === 0) return;
    state.fcIndex = (state.fcIndex + delta + state.fcOrder.length) % state.fcOrder.length;
    renderFlashcardMode();
  }

  function markCurrentCardMastery(isMastered) {
    const deck = getActiveDeck();
    if (!deck || state.fcOrder.length === 0) return;
    const currentId = state.fcOrder[state.fcIndex];
    const card = deck.flashcards.find((c) => c.id === currentId);
    if (!card) return;

    card.mastered = isMastered;
    saveDecks();
    recordRevisionActivity(1);
    stepFlashcard(1);
  }

  // --------------------------------------------------------------------------
  // MCQ Quiz Mode (Countdown Timer)
  // --------------------------------------------------------------------------
  function renderQuizStart() {
    const deck = getActiveDeck();
    if (!deck) return;

    stopQuizTimer();
    setCompactQuizHeader(false);
    el.quizActiveScreen.classList.add("hidden");
    el.quizResultScreen.classList.add("hidden");
    if (el.quizReviewScreen) el.quizReviewScreen.classList.add("hidden");
    syncMarkingSelects(state.markingPref.marksPerQ, state.markingPref.negRatio);

    if (deck.mcqs.length === 0) {
      el.quizStartScreen.classList.add("hidden");
      el.quizEmptyState.classList.remove("hidden");
      return;
    }

    el.quizEmptyState.classList.add("hidden");
    el.quizStartScreen.classList.remove("hidden");
    el.quizStartDesc.textContent = `${deck.mcqs.length} multiple-choice question${deck.mcqs.length > 1 ? "s" : ""} ready. Move freely with Previous/Next, mark questions for review, and track your accuracy.`;
  }

  function startQuizWithQuestions(rawQuestions, title, deckId) {
    if (!Array.isArray(rawQuestions) || rawQuestions.length === 0) return;

    const seconds = parseInt(el.quizTimerSelect.value, 10) || 20;
    const negRatio = el.quizNegativeSelect ? normalizeNegRatio(el.quizNegativeSelect.value) : state.markingPref.negRatio;
    const marksPerQ = el.quizMarksPerQSelect ? (Number(el.quizMarksPerQSelect.value) === 2 ? 2 : 1) : state.markingPref.marksPerQ;
    saveMarkingPref(marksPerQ, negRatio);

    const questions = shuffleArray(rawQuestions);
    state.quiz = {
      deckId: deckId || "",
      deckTitle: title || "Quiz",
      questions,
      answers: new Array(questions.length).fill(null),
      timedOut: new Array(questions.length).fill(false),
      marked: new Set(),
      visited: new Set([0]),
      wrongQuestions: [],
      index: 0,
      score: 0,
      secondsPerQuestion: seconds,
      remaining: seconds,
      remainingByIndex: new Array(questions.length).fill(seconds),
      startTimeMs: Date.now(),
      totalTimeSpent: 0,
      timerId: null,
      answered: false,
      paletteOpen: false,
      reviewFilter: "all",
      markingScheme: { marksPerQ, negRatio, label: formatMarkingLabel(marksPerQ, negRatio) }
    };

    if (el.quizPaletteDrawer) el.quizPaletteDrawer.classList.add("hidden");
    if (el.quizPaletteToggleBtn) el.quizPaletteToggleBtn.setAttribute("aria-expanded", "false");
    el.quizStartScreen.classList.add("hidden");
    el.quizResultScreen.classList.add("hidden");
    if (el.quizReviewScreen) el.quizReviewScreen.classList.add("hidden");
    el.quizEmptyState.classList.add("hidden");
    el.quizActiveScreen.classList.remove("hidden");

    setCompactQuizHeader(true, title || "Quiz");
    renderQuizQuestion();
  }

  function startQuiz() {
    if (state.activeDeckId === "deck-starred-virtual") {
      startQuizWithQuestions(state.starredQuestions, "Starred Questions", "deck-starred-virtual");
      return;
    }
    const deck = getActiveDeck();
    if (!deck || deck.mcqs.length === 0) return;
    startQuizWithQuestions(deck.mcqs, deck.title, deck.id);
  }

  function renderQuizPalette() {
    if (!el.quizPaletteGrid) return;
    el.quizPaletteGrid.innerHTML = "";
    state.quiz.questions.forEach((_, idx) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "palette-chip";
      const isAnswered = state.quiz.answers[idx] !== null || state.quiz.timedOut[idx];
      const isMarked = state.quiz.marked.has(idx);
      if (isAnswered) chip.classList.add("is-answered");
      if (isMarked) chip.classList.add("is-marked");
      if (idx === state.quiz.index) chip.classList.add("is-current");
      chip.textContent = String(idx + 1);
      chip.setAttribute("aria-label", `Jump to question ${idx + 1}`);
      chip.addEventListener("click", () => jumpToQuizQuestion(idx));
      el.quizPaletteGrid.appendChild(chip);
    });
  }

  function toggleQuizPalette() {
    state.quiz.paletteOpen = !state.quiz.paletteOpen;
    if (el.quizPaletteDrawer) {
      el.quizPaletteDrawer.classList.toggle("hidden", !state.quiz.paletteOpen);
    }
    if (el.quizPaletteToggleBtn) {
      el.quizPaletteToggleBtn.setAttribute("aria-expanded", String(state.quiz.paletteOpen));
    }
    if (state.quiz.paletteOpen) renderQuizPalette();
  }

  function toggleMarkForReview() {
    const idx = state.quiz.index;
    if (state.quiz.marked.has(idx)) {
      state.quiz.marked.delete(idx);
    } else {
      state.quiz.marked.add(idx);
    }
    syncMarkReviewButton();
    if (state.quiz.paletteOpen) renderQuizPalette();
  }

  function syncMarkReviewButton() {
    if (!el.quizMarkReviewBtn || !el.quizMarkReviewLabel) return;
    const isMarked = state.quiz.marked.has(state.quiz.index);
    el.quizMarkReviewBtn.classList.toggle("is-marked", isMarked);
    el.quizMarkReviewBtn.setAttribute("aria-pressed", String(isMarked));
    el.quizMarkReviewLabel.textContent = isMarked ? "Marked" : "Mark";
  }

  function jumpToQuizQuestion(targetIdx) {
    if (targetIdx < 0 || targetIdx >= state.quiz.questions.length) return;
    // Save remaining time for current unanswered question before leaving
    const curIdx = state.quiz.index;
    if (state.quiz.answers[curIdx] === null && !state.quiz.timedOut[curIdx]) {
      state.quiz.remainingByIndex[curIdx] = state.quiz.remaining;
    }
    state.quiz.index = targetIdx;
    state.quiz.visited.add(targetIdx);
    renderQuizQuestion();
  }

  function renderQuizQuestion() {
    stopQuizTimer();
    const idx = state.quiz.index;
    const q = state.quiz.questions[idx];
    if (!q) {
      finishQuiz();
      return;
    }

    const savedAnswer = state.quiz.answers[idx];
    const wasTimedOut = state.quiz.timedOut[idx];
    const isResolved = savedAnswer !== null || wasTimedOut;
    state.quiz.answered = isResolved;
    state.quiz.visited.add(idx);

    const savedRemaining = typeof state.quiz.remainingByIndex[idx] === "number"
      ? state.quiz.remainingByIndex[idx]
      : state.quiz.secondsPerQuestion;
    state.quiz.remaining = isResolved ? 0 : Math.max(1, savedRemaining);

    el.quizProgressText.textContent = `Question ${idx + 1} of ${state.quiz.questions.length}`;
    el.quizQuestionText.textContent = formatQuestionText(q.question);
    el.quizFeedbackBox.classList.add("hidden");
    el.quizExplanationText.textContent = "";
    el.quizExplanationText.classList.add("hidden");
    el.quizOptionsList.innerHTML = "";

    const letters = ["A", "B", "C", "D"];
    q.options.forEach((optText, optIdx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quiz-option";
      btn.innerHTML = `
        <span class="quiz-option-letter">${letters[optIdx]}</span>
        <span>${escapeHtml(optText)}</span>
      `;
      if (isResolved) {
        btn.disabled = true;
        if (optIdx === q.correctIndex) {
          btn.classList.add("correct");
        } else if (optIdx === savedAnswer) {
          btn.classList.add("wrong");
        }
      } else {
        btn.addEventListener("click", () => handleQuizAnswer(optIdx));
      }
      el.quizOptionsList.appendChild(btn);
    });

    if (isResolved) {
      if (wasTimedOut) {
        el.quizFeedbackText.textContent = `Time's up! Correct answer: ${q.options[q.correctIndex]}`;
        el.quizFeedbackText.style.color = "var(--warning)";
      } else if (savedAnswer === q.correctIndex) {
        el.quizFeedbackText.textContent = "Correct! Great job.";
        el.quizFeedbackText.style.color = "var(--success)";
      } else {
        el.quizFeedbackText.textContent = `Incorrect. Correct answer: ${q.options[q.correctIndex]}`;
        el.quizFeedbackText.style.color = "var(--danger)";
      }
      showQuizExplanation(q.explanation);
      el.quizFeedbackBox.classList.remove("hidden");
    }

    // Update Previous / Next / Mark / Palette controls
    if (el.quizPrevBtn) {
      el.quizPrevBtn.disabled = idx === 0;
    }
    if (el.quizNextBtnLabel) {
      el.quizNextBtnLabel.textContent = idx + 1 < state.quiz.questions.length ? "Next" : "Finish";
    }
    syncMarkReviewButton();
    if (state.quiz.paletteOpen) renderQuizPalette();

    updateTimerUI();
    if (!isResolved) {
      state.quiz.timerId = setInterval(() => {
        state.quiz.remaining -= 1;
        state.quiz.remainingByIndex[idx] = state.quiz.remaining;
        updateTimerUI();

        if (state.quiz.remaining <= 0) {
          stopQuizTimer();
          handleQuizTimeout();
        }
      }, 1000);
    }
  }

  function updateTimerUI() {
    const { remaining, secondsPerQuestion } = state.quiz;
    const pct = Math.max(0, Math.round((remaining / secondsPerQuestion) * 100));

    el.quizTimerText.textContent = `${Math.max(0, remaining)}s`;
    el.quizTimerBar.style.width = `${pct}%`;

    el.quizTimerPill.classList.remove("warning", "danger");
    if (remaining <= 5) {
      el.quizTimerPill.classList.add("danger");
      el.quizTimerBar.style.backgroundColor = "var(--danger)";
    } else if (remaining <= Math.ceil(secondsPerQuestion * 0.4)) {
      el.quizTimerPill.classList.add("warning");
      el.quizTimerBar.style.backgroundColor = "var(--warning)";
    } else {
      el.quizTimerBar.style.backgroundColor = "var(--primary)";
    }
  }

  function stopQuizTimer() {
    if (state.quiz.timerId !== null) {
      clearInterval(state.quiz.timerId);
      state.quiz.timerId = null;
    }
  }

  function handleQuizAnswer(selectedIndex) {
    const idx = state.quiz.index;
    if (state.quiz.answers[idx] !== null || state.quiz.timedOut[idx]) return;
    state.quiz.answered = true;
    state.quiz.answers[idx] = selectedIndex;
    stopQuizTimer();

    const q = state.quiz.questions[idx];
    const buttons = el.quizOptionsList.querySelectorAll(".quiz-option");
    buttons.forEach((btn, optIdx) => {
      btn.disabled = true;
      if (optIdx === q.correctIndex) {
        btn.classList.add("correct");
      } else if (optIdx === selectedIndex) {
        btn.classList.add("wrong");
      }
    });

    if (selectedIndex === q.correctIndex) {
      el.quizFeedbackText.textContent = "Correct! Great job.";
      el.quizFeedbackText.style.color = "var(--success)";

      // Strictly silent visual celebration: emerald bounce + floating pill + light confetti burst
      const chosenBtn = buttons[selectedIndex];
      if (chosenBtn) {
        chosenBtn.classList.add("correct-celebrate");
        const rect = chosenBtn.getBoundingClientRect();
        const originX = rect.left + rect.width * 0.5;
        const originY = rect.top + rect.height * 0.35;
        showFloatingCorrectPill(originX, rect.top);
        launchConfettiBurst({ particleCount: 30, originX, originY, durationMs: 1150 });
      }
    } else {
      el.quizFeedbackText.textContent = `Incorrect. Correct answer: ${q.options[q.correctIndex]}`;
      el.quizFeedbackText.style.color = "var(--danger)";
    }

    showQuizExplanation(q.explanation);
    recordRevisionActivity(1);
    el.quizFeedbackBox.classList.remove("hidden");
    if (state.quiz.paletteOpen) renderQuizPalette();
  }

  function showQuizExplanation(explanation) {
    const text = typeof explanation === "string" ? explanation.trim() : "";
    if (text) {
      el.quizExplanationText.textContent = text;
      el.quizExplanationText.classList.remove("hidden");
    } else {
      el.quizExplanationText.textContent = "";
      el.quizExplanationText.classList.add("hidden");
    }
  }

  function handleQuizTimeout() {
    const idx = state.quiz.index;
    if (state.quiz.answers[idx] !== null || state.quiz.timedOut[idx]) return;
    state.quiz.answered = true;
    state.quiz.timedOut[idx] = true;
    state.quiz.remainingByIndex[idx] = 0;

    const q = state.quiz.questions[idx];
    const buttons = el.quizOptionsList.querySelectorAll(".quiz-option");
    buttons.forEach((btn, optIdx) => {
      btn.disabled = true;
      if (optIdx === q.correctIndex) {
        btn.classList.add("correct");
      }
    });

    el.quizFeedbackText.textContent = `Time's up! Correct answer: ${q.options[q.correctIndex]}`;
    el.quizFeedbackText.style.color = "var(--warning)";
    showQuizExplanation(q.explanation);
    recordRevisionActivity(1);
    el.quizFeedbackBox.classList.remove("hidden");
    if (state.quiz.paletteOpen) renderQuizPalette();
  }

  function finishQuiz() {
    stopQuizTimer();
    setCompactQuizHeader(false);
    const deck = getActiveDeck();
    const deckTitle = deck ? deck.title : (state.quiz.deckTitle || "Quiz");
    const deckId = deck ? deck.id : (state.quiz.deckId || "");
    const total = state.quiz.questions.length;
    let correct = 0;
    let wrong = 0;
    let skipped = 0;
    const wrongList = [];

    const snapshotQuestions = state.quiz.questions.map((q, idx) => {
      const ans = state.quiz.answers[idx];
      let status = "skipped";
      if (ans === null) {
        skipped += 1;
        wrongList.push(q);
      } else if (ans === q.correctIndex) {
        correct += 1;
        status = "correct";
      } else {
        wrong += 1;
        wrongList.push(q);
        status = "wrong";
      }
      return {
        id: q.id || uid("mcq"),
        question: q.question,
        options: Array.isArray(q.options) ? [...q.options] : ["", "", "", ""],
        correctIndex: q.correctIndex,
        explanation: q.explanation || "",
        userAnswer: ans,
        status,
        isMarked: state.quiz.marked.has(idx)
      };
    });

    const elapsedSec = state.quiz.startTimeMs > 0
      ? Math.max(1, Math.round((Date.now() - state.quiz.startTimeMs) / 1000))
      : state.quiz.totalTimeSpent;
    state.quiz.totalTimeSpent = elapsedSec;
    state.quiz.score = correct;
    state.quiz.wrongQuestions = wrongList;

    const scheme = state.quiz.markingScheme || {
      marksPerQ: state.markingPref.marksPerQ,
      negRatio: state.markingPref.negRatio,
      label: formatMarkingLabel(state.markingPref.marksPerQ, state.markingPref.negRatio)
    };
    const calc = calculateMarks({
      correct,
      wrong,
      skipped,
      total,
      marksPerQ: scheme.marksPerQ,
      negRatio: scheme.negRatio
    });
    const nowIso = new Date().toISOString();

    if (deck && (deck.bestScore === null || calc.accuracy > deck.bestScore)) {
      deck.bestScore = calc.accuracy;
      saveDecks();
      renderDeckHeader();
    }

    // Save FULL snapshot to localStorage (recentTestResults) & Weak Topics tracker
    const savedEntry = recordQuizResult({
      deckId,
      deckTitle,
      correct,
      wrong,
      skipped,
      total,
      score: calc.score,
      maxMarks: calc.maxMarks,
      markingScheme: { marksPerQ: calc.marksPerQ, negRatio: calc.negRatio, label: calc.label },
      accuracy: calc.accuracy,
      timeSpentSec: elapsedSec,
      date: nowIso,
      questions: snapshotQuestions
    });
    recordWeakTopicAttempts(deck, state.quiz.questions, state.quiz.answers);

    state.currentResultContext = {
      id: savedEntry.id,
      isHistorical: false,
      deckId,
      deckTitle,
      correct,
      wrong,
      skipped,
      total,
      score: calc.score,
      maxMarks: calc.maxMarks,
      markingScheme: { marksPerQ: calc.marksPerQ, negRatio: calc.negRatio, label: calc.label },
      accuracy: calc.accuracy,
      timeSpentSec: elapsedSec,
      date: nowIso
    };

    if (wrongList.length > 0 && deckId !== "deck-starred-virtual") {
      const addedCount = saveWrongQuestionsToReviseDeck(wrongList);
      el.resultReviseText.textContent = addedCount > 0
        ? `${addedCount} missed/skipped question${addedCount > 1 ? "s" : ""} saved to "Revise Again" deck.`
        : `Missed questions are already in your "Revise Again" deck.`;
      el.resultReviseNotice.classList.remove("hidden");
    } else {
      el.resultReviseNotice.classList.add("hidden");
    }

    if (el.reviewAnswersBtn) el.reviewAnswersBtn.disabled = false;
    el.quizActiveScreen.classList.add("hidden");
    if (el.quizReviewScreen) el.quizReviewScreen.classList.add("hidden");
    el.quizResultScreen.classList.remove("hidden");

    renderResultSummaryFromContext();

    // Celebratory silent confetti burst for scores >= 70%
    if (calc.accuracy >= 70) {
      launchConfettiBurst({
        particleCount: 35,
        originX: window.innerWidth * 0.5,
        originY: window.innerHeight * 0.32,
        durationMs: 1200
      });
    }
  }

  function openQuizReviewScreen(filter = "all") {
    state.quiz.reviewFilter = filter;
    el.quizResultScreen.classList.add("hidden");
    if (el.quizReviewScreen) el.quizReviewScreen.classList.remove("hidden");
    el.reviewFilterPills.forEach((pill) => {
      pill.classList.toggle("active", pill.dataset.reviewFilter === filter);
    });
    renderQuizReviewList();
  }

  function renderQuizReviewList() {
    if (!el.quizReviewList) return;
    const filter = state.quiz.reviewFilter || "all";
    const letters = ["A", "B", "C", "D"];
    el.quizReviewList.innerHTML = "";

    const items = state.quiz.questions
      .map((q, idx) => ({
        q,
        idx,
        chosen: state.quiz.answers[idx],
        isCorrect: state.quiz.answers[idx] === q.correctIndex,
        isSkipped: state.quiz.answers[idx] === null,
        isMarked: state.quiz.marked.has(idx)
      }))
      .filter((item) => {
        if (filter === "correct") return item.isCorrect;
        if (filter === "wrong") return !item.isCorrect && !item.isSkipped;
        if (filter === "skipped") return item.isSkipped;
        if (filter === "incorrect") return !item.isCorrect;
        if (filter === "marked") return item.isMarked;
        if (filter === "starred") return isQuestionStarred(item.q.question);
        return true;
      });

    if (items.length === 0) {
      el.quizReviewList.innerHTML = `<p class="manage-empty-note">No questions match the "${escapeHtml(filter)}" filter.</p>`;
      return;
    }

    items.forEach(({ q, idx, chosen, isCorrect, isSkipped, isMarked }) => {
      const card = document.createElement("div");
      card.className = "review-item-card";
      const starred = isQuestionStarred(q.question);
      const statusBadge = isCorrect
        ? `<span class="review-status-badge is-correct">Correct</span>`
        : (isSkipped
          ? `<span class="review-status-badge is-skipped">Skipped</span>`
          : `<span class="review-status-badge is-wrong">Incorrect</span>`);
      const markedBadge = isMarked
        ? `<span class="review-status-badge is-marked">Marked</span>`
        : "";
      const chosenLine = isSkipped
        ? `<div class="review-ans-line ans-skipped">Your Answer: Skipped (Not answered)</div>`
        : `<div class="review-ans-line ${isCorrect ? "ans-correct" : "ans-wrong"}">Your Answer: ${letters[chosen]}. ${escapeHtml(q.options[chosen] || "")}</div>`;
      const correctLine = `<div class="review-ans-line ans-correct">Correct Answer: ${letters[q.correctIndex]}. ${escapeHtml(q.options[q.correctIndex] || "")}</div>`;
      const expLine = q.explanation && q.explanation.trim()
        ? `<div class="review-ans-exp">${escapeHtml(q.explanation.trim())}</div>`
        : "";

      card.innerHTML = `
        <div class="review-item-top">
          <span class="review-item-num">Q${idx + 1}</span>
          <div class="review-item-right">
            <div class="review-badges">${statusBadge}${markedBadge}</div>
            <button type="button" class="review-star-btn${starred ? " is-starred" : ""}" data-star-idx="${idx}" aria-label="${starred ? "Remove star" : "Star this question"}" aria-pressed="${starred}">
              <svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
            </button>
          </div>
        </div>
        <div class="review-item-question">${escapeHtml(formatQuestionText(q.question))}</div>
        ${chosenLine}
        ${isCorrect ? "" : correctLine}
        ${expLine}
      `;
      el.quizReviewList.appendChild(card);
    });
  }

  function saveWrongQuestionsToReviseDeck(wrongQuestions) {
    let reviseDeck = state.decks.find(
      (d) => d.id === "deck-revise-again" || d.title.trim().toLowerCase() === "revise again"
    );

    if (!reviseDeck) {
      reviseDeck = {
        id: "deck-revise-again",
        title: "Revise Again",
        category: "Revision",
        icon: "🔁",
        color: "#ec4899",
        description: "Auto-collected questions you missed or timed out on in quizzes.",
        bestScore: null,
        flashcards: [],
        mcqs: []
      };
      state.decks.unshift(reviseDeck);
    }

    const existingQuestions = new Set(
      reviseDeck.mcqs.map((m) => m.question.trim().toLowerCase())
    );

    let addedCount = 0;
    wrongQuestions.forEach((q) => {
      const normalized = q.question.trim().toLowerCase();
      if (!existingQuestions.has(normalized)) {
        existingQuestions.add(normalized);
        reviseDeck.mcqs.push({
          id: uid("mcq"),
          question: q.question,
          options: [...q.options],
          correctIndex: q.correctIndex,
          ...(q.explanation ? { explanation: q.explanation } : {})
        });
        addedCount += 1;
      }
    });

    saveDecks();
    return addedCount;
  }

  // --------------------------------------------------------------------------
  // Bulk Paste MCQ Importer
  // --------------------------------------------------------------------------
  function openBulkImportModal(preferredDeckId = null) {
    el.bulkTargetDeckSelect.innerHTML = "";
    el.bulkImportStatus.classList.add("hidden");
    el.bulkImportStatus.classList.remove("success", "error");

    if (state.decks.length === 0) {
      const opt = document.createElement("option");
      opt.value = "";
      opt.textContent = "No decks available — create a deck first";
      el.bulkTargetDeckSelect.appendChild(opt);
      el.bulkTargetDeckSelect.disabled = true;
    } else {
      el.bulkTargetDeckSelect.disabled = false;
      state.decks.forEach((deck) => {
        const opt = document.createElement("option");
        opt.value = deck.id;
        opt.textContent = `${deck.icon ? deck.icon + " " : ""}${deck.title}`;
        el.bulkTargetDeckSelect.appendChild(opt);
      });
      if (preferredDeckId && state.decks.some((d) => d.id === preferredDeckId)) {
        el.bulkTargetDeckSelect.value = preferredDeckId;
      }
    }

    el.bulkPasteTextarea.value = "";
    openModal("bulkImportModal");
    el.bulkPasteTextarea.focus();
  }

  function resolveCorrectIndex(rawAnswer, options) {
    const token = rawAnswer.trim();
    const upper = token.toUpperCase();

    const letterMap = { A: 0, B: 1, C: 2, D: 3, "1": 0, "2": 1, "3": 2, "4": 3 };
    if (upper in letterMap) return letterMap[upper];

    const optPrefixMatch = upper.match(/^OPTION\s+([ABCD1-4])$/);
    if (optPrefixMatch && optPrefixMatch[1] in letterMap) {
      return letterMap[optPrefixMatch[1]];
    }

    const lower = token.toLowerCase();
    const textIndex = options.findIndex((opt) => opt.trim().toLowerCase() === lower);
    return textIndex;
  }

  function parseBulkMcqLines(rawText) {
    const lines = rawText.split(/\r?\n/);
    const imported = [];
    let skipped = 0;

    lines.forEach((line) => {
      const trimmed = line.trim();
      if (!trimmed) return;

      const parts = trimmed.split("|").map((p) => p.trim());
      if (parts.length < 6) {
        skipped += 1;
        return;
      }

      const question = parts[0];
      const options = parts.slice(1, 5);
      const rawAnswer = parts.slice(5).join(" | ").trim();
      const correctIndex = resolveCorrectIndex(rawAnswer, options);

      if (!question || options.some((o) => !o) || correctIndex < 0 || correctIndex > 3) {
        skipped += 1;
        return;
      }

      imported.push({
        id: uid("mcq"),
        question,
        options,
        correctIndex
      });
    });

    return { imported, skipped };
  }

  // --------------------------------------------------------------------------
  // Manage Mode (Add/Delete Flashcards & MCQs)
  // --------------------------------------------------------------------------
  function renderManageMode() {
    const deck = getActiveDeck();
    if (!deck) return;

    el.manageFcCount.textContent = deck.flashcards.length;
    el.manageMcqCount.textContent = deck.mcqs.length;

    el.manageFcList.innerHTML = "";
    if (deck.flashcards.length === 0) {
      el.manageFcList.innerHTML = `<p class="manage-empty-note">No flashcards yet. Add one above.</p>`;
    } else {
      deck.flashcards.forEach((fc) => {
        const item = document.createElement("div");
        item.className = "manage-item";
        item.innerHTML = `
          <div class="manage-item-text">
            <div class="manage-item-title">${escapeHtml(fc.front)}</div>
            <div class="manage-item-sub">${escapeHtml(fc.back)}</div>
          </div>
          <button type="button" class="deck-delete-btn" data-delete-fc="${fc.id}" aria-label="Delete flashcard" title="Delete flashcard">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M3 6h18" />
              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
            </svg>
          </button>
        `;
        el.manageFcList.appendChild(item);
      });
    }

    el.manageMcqList.innerHTML = "";
    if (deck.mcqs.length === 0) {
      el.manageMcqList.innerHTML = `<p class="manage-empty-note">No MCQ questions yet. Add one above.</p>`;
    } else {
      const letters = ["A", "B", "C", "D"];
      deck.mcqs.forEach((mcq) => {
        const item = document.createElement("div");
        item.className = "manage-item";
        item.innerHTML = `
          <div class="manage-item-text">
            <div class="manage-item-title">${escapeHtml(mcq.question)}</div>
            <div class="manage-item-sub">Answer (${letters[mcq.correctIndex]}): ${escapeHtml(mcq.options[mcq.correctIndex])}</div>
            ${mcq.explanation ? `<div class="manage-item-explanation">${escapeHtml(mcq.explanation)}</div>` : ""}
          </div>
          <div class="manage-item-actions">
            <button type="button" class="item-edit-btn" data-edit-mcq="${mcq.id}" aria-label="Edit question" title="Edit question">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
              </svg>
            </button>
            <button type="button" class="deck-delete-btn" data-delete-mcq="${mcq.id}" aria-label="Delete question" title="Delete question">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M3 6h18" />
                <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
              </svg>
            </button>
          </div>
        `;
        el.manageMcqList.appendChild(item);
      });
    }
  }

  let toastTimerId = null;

  function showToast(message, type = "success", durationMs = 4200) {
    if (!el.toastNotification) return;
    clearTimeout(toastTimerId);
    el.toastNotification.textContent = message;
    el.toastNotification.className = `toast-notification ${type}`;
    toastTimerId = setTimeout(() => {
      el.toastNotification.classList.add("hidden");
    }, durationMs);
  }

  // --------------------------------------------------------------------------
  // Backup Export & Deduplicated Import
  // --------------------------------------------------------------------------
  function getDecksForBackup() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw !== null) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (err) {
      console.warn("Could not read decks from localStorage for backup:", err);
    }
    return state.decks;
  }

  function exportBackup() {
    const decks = getDecksForBackup();
    const payload = {
      app: "QIVORA",
      version: 1,
      exportedAt: new Date().toISOString(),
      decks
    };

    const dateStamp = new Date().toISOString().slice(0, 10);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `qivora-backup-${dateStamp}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    const totalCards = decks.reduce((sum, d) => sum + (Array.isArray(d.flashcards) ? d.flashcards.length : 0), 0);
    const totalMcqs = decks.reduce((sum, d) => sum + (Array.isArray(d.mcqs) ? d.mcqs.length : 0), 0);
    showToast(`Backup exported (${decks.length} decks, ${totalCards} flashcards, ${totalMcqs} MCQs).`, "success");
  }

  function normalizeImportedFlashcard(card) {
    if (!card || typeof card !== "object") return null;
    const front = typeof card.front === "string" ? card.front.trim() : "";
    const back = typeof card.back === "string" ? card.back.trim() : "";
    if (!front || !back) return null;
    return {
      id: typeof card.id === "string" && card.id.trim() ? card.id.trim() : uid("fc"),
      front,
      back,
      mastered: Boolean(card.mastered)
    };
  }

  function normalizeImportedMcq(mcq) {
    if (!mcq || typeof mcq !== "object") return null;
    const question = typeof mcq.question === "string" ? mcq.question.trim() : "";
    if (!question || !Array.isArray(mcq.options) || mcq.options.length < 2) return null;
    const options = mcq.options.slice(0, 4).map((opt) => (typeof opt === "string" ? opt.trim() : ""));
    if (options.length < 4 || options.some((opt) => !opt)) return null;
    const idx = Number.isInteger(mcq.correctIndex) ? mcq.correctIndex : 0;
    const correctIndex = idx >= 0 && idx < options.length ? idx : 0;
    const explanation = typeof mcq.explanation === "string" ? mcq.explanation.trim() : "";
    return {
      id: typeof mcq.id === "string" && mcq.id.trim() ? mcq.id.trim() : uid("mcq"),
      question,
      options,
      correctIndex,
      ...(explanation ? { explanation } : {})
    };
  }

  function mergeDeckItems(targetDeck, incomingCards, incomingMcqs) {
    const existingCardIds = new Set(targetDeck.flashcards.map((c) => c.id));
    const existingCardFronts = new Set(targetDeck.flashcards.map((c) => c.front.trim().toLowerCase()));
    const existingMcqIds = new Set(targetDeck.mcqs.map((m) => m.id));
    const existingMcqQuestions = new Set(targetDeck.mcqs.map((m) => m.question.trim().toLowerCase()));

    let cardsAdded = 0;
    let mcqsAdded = 0;
    let duplicatesSkipped = 0;

    incomingCards.forEach((rawCard) => {
      const card = normalizeImportedFlashcard(rawCard);
      if (!card) return;
      const frontKey = card.front.toLowerCase();
      if (existingCardIds.has(card.id) || existingCardFronts.has(frontKey)) {
        duplicatesSkipped += 1;
        return;
      }
      existingCardIds.add(card.id);
      existingCardFronts.add(frontKey);
      targetDeck.flashcards.push(card);
      cardsAdded += 1;
    });

    incomingMcqs.forEach((rawMcq) => {
      const mcq = normalizeImportedMcq(rawMcq);
      if (!mcq) return;
      const questionKey = mcq.question.toLowerCase();
      if (existingMcqIds.has(mcq.id) || existingMcqQuestions.has(questionKey)) {
        duplicatesSkipped += 1;
        return;
      }
      existingMcqIds.add(mcq.id);
      existingMcqQuestions.add(questionKey);
      targetDeck.mcqs.push(mcq);
      mcqsAdded += 1;
    });

    return { cardsAdded, mcqsAdded, duplicatesSkipped };
  }

  function mergeBackupDecks(importedDecks) {
    const usedDeckIds = new Set(state.decks.map((d) => d.id));
    let decksAdded = 0;
    let cardsAdded = 0;
    let mcqsAdded = 0;
    let duplicatesSkipped = 0;

    importedDecks.forEach((rawDeck) => {
      if (!rawDeck || typeof rawDeck !== "object") return;
      const title = typeof rawDeck.title === "string" ? rawDeck.title.trim() : "";
      if (!title) return;

      const rawId = typeof rawDeck.id === "string" ? rawDeck.id.trim() : "";
      const titleKey = title.toLowerCase();
      const incomingCards = Array.isArray(rawDeck.flashcards) ? rawDeck.flashcards : [];
      const incomingMcqs = Array.isArray(rawDeck.mcqs) ? rawDeck.mcqs : [];

      const existingDeck = state.decks.find(
        (d) => (rawId && d.id === rawId) || d.title.trim().toLowerCase() === titleKey
      );

      if (existingDeck) {
        if (typeof rawDeck.bestScore === "number") {
          existingDeck.bestScore =
            existingDeck.bestScore === null
              ? rawDeck.bestScore
              : Math.max(existingDeck.bestScore, rawDeck.bestScore);
        }
        const stats = mergeDeckItems(existingDeck, incomingCards, incomingMcqs);
        cardsAdded += stats.cardsAdded;
        mcqsAdded += stats.mcqsAdded;
        duplicatesSkipped += stats.duplicatesSkipped;
        return;
      }

      const newDeckId = rawId && !usedDeckIds.has(rawId) ? rawId : uid("deck");
      usedDeckIds.add(newDeckId);

      const newDeck = {
        id: newDeckId,
        title,
        category: typeof rawDeck.category === "string" && rawDeck.category.trim() ? rawDeck.category.trim() : "General",
        icon: typeof rawDeck.icon === "string" && rawDeck.icon.trim() ? rawDeck.icon.trim() : "📘",
        color: typeof rawDeck.color === "string" && rawDeck.color.trim() ? rawDeck.color.trim() : "#6366f1",
        description: typeof rawDeck.description === "string" ? rawDeck.description.trim() : "",
        bestScore: typeof rawDeck.bestScore === "number" ? rawDeck.bestScore : null,
        flashcards: [],
        mcqs: []
      };

      const stats = mergeDeckItems(newDeck, incomingCards, incomingMcqs);
      state.decks.push(newDeck);
      decksAdded += 1;
      cardsAdded += stats.cardsAdded;
      mcqsAdded += stats.mcqsAdded;
      duplicatesSkipped += stats.duplicatesSkipped;
    });

    saveDecks();
    renderHome();
    return { decksAdded, cardsAdded, mcqsAdded, duplicatesSkipped };
  }

  function handleImportBackupFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""));
        const decks = Array.isArray(parsed)
          ? parsed
          : parsed && Array.isArray(parsed.decks)
            ? parsed.decks
            : null;

        if (!decks) {
          showToast("Invalid backup file. Expected a QIVORA JSON backup.", "error");
          return;
        }

        const { decksAdded, cardsAdded, mcqsAdded, duplicatesSkipped } = mergeBackupDecks(decks);
        const dupNote = duplicatesSkipped > 0 ? ` (${duplicatesSkipped} duplicate${duplicatesSkipped > 1 ? "s" : ""} skipped)` : "";
        showToast(
          `Backup restored: ${decksAdded} deck(s), ${cardsAdded} flashcard(s), ${mcqsAdded} MCQ(s) added${dupNote}.`,
          "success"
        );
      } catch (err) {
        console.warn("Failed to import backup JSON:", err);
        showToast("Could not parse JSON file. Please select a valid backup.", "error");
      }
    };
    reader.onerror = () => {
      showToast("Could not read the selected file.", "error");
    };
    reader.readAsText(file);
  }

  // --------------------------------------------------------------------------
  // Settings (Gemini API Key & Model)
  // --------------------------------------------------------------------------
  function getGeminiApiKey() {
    try {
      return (localStorage.getItem(GEMINI_API_KEY_STORAGE) || "").trim();
    } catch (err) {
      console.warn("Could not read Gemini API key from localStorage:", err);
      return "";
    }
  }

  function setGeminiApiKey(key) {
    try {
      const cleaned = key.trim();
      if (cleaned) {
        localStorage.setItem(GEMINI_API_KEY_STORAGE, cleaned);
      } else {
        localStorage.removeItem(GEMINI_API_KEY_STORAGE);
      }
      return true;
    } catch (err) {
      console.warn("Could not save Gemini API key to localStorage:", err);
      return false;
    }
  }

  function getGeminiModel() {
    try {
      const saved = localStorage.getItem(GEMINI_MODEL_STORAGE);
      if (saved === "gemini-2.5-pro") {
        localStorage.setItem(GEMINI_MODEL_STORAGE, DEFAULT_GEMINI_MODEL);
        return DEFAULT_GEMINI_MODEL;
      }
      return saved || DEFAULT_GEMINI_MODEL;
    } catch (err) {
      return DEFAULT_GEMINI_MODEL;
    }
  }

  function setGeminiModel(model) {
    try {
      localStorage.setItem(GEMINI_MODEL_STORAGE, (model || DEFAULT_GEMINI_MODEL).trim());
    } catch (err) {
      console.warn("Could not save Gemini model to localStorage:", err);
    }
  }

  function getGeminiFallbackModel() {
    try {
      const saved = localStorage.getItem(GEMINI_FALLBACK_MODEL_STORAGE);
      if (saved === "none") return "";
      if (saved === null || saved === "auto") return "auto";
      if (saved === "gemini-2.5-flash") return "auto"; // Avoid retired 404 model automatically
      return saved.trim() || "auto";
    } catch (err) {
      return "auto";
    }
  }

  function setGeminiFallbackModel(model) {
    try {
      localStorage.setItem(GEMINI_FALLBACK_MODEL_STORAGE, model === "" ? "none" : model.trim());
    } catch (err) {
      console.warn("Could not save Gemini fallback model to localStorage:", err);
    }
  }

  function getCachedGeminiLiveModels() {
    try {
      const raw = localStorage.getItem(GEMINI_LIVE_MODELS_CACHE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (
        parsed &&
        typeof parsed.timestamp === "number" &&
        Date.now() - parsed.timestamp < OPENROUTER_VISION_CACHE_TTL_MS &&
        Array.isArray(parsed.models)
      ) {
        return parsed.models;
      }
    } catch (err) {
      // ignore
    }
    return [];
  }

  function isValidGeminiGenerateModelId(modelId) {
    const id = String(modelId || "").toLowerCase();
    if (!id || !id.includes("gemini")) return false;
    if (/(?:embed|aqa|lyria|audio|tts|imagen|veo|music|whisper|vision-001|bisect|robotics)/i.test(id)) return false;
    return /(?:flash|pro)/i.test(id);
  }

  function scoreGeminiModelSort(id) {
    const s = String(id || "").toLowerCase();
    let score = 0;
    const verMatch = s.match(/gemini-(\d+(?:\.\d+)?)/);
    if (verMatch) score += parseFloat(verMatch[1]) * 100;
    if (s.includes("flash") && !s.includes("lite")) score += 30;
    else if (s.includes("flash-lite")) score += 20;
    else if (s.includes("pro")) score += 10;
    if (s.includes("latest")) score -= 5;
    if (s.includes("exp") || s.includes("preview")) score -= 8;
    return score;
  }

  async function fetchLiveGeminiModels(apiKey, { force = false, signal } = {}) {
    if (!force) {
      const cached = getCachedGeminiLiveModels();
      if (cached.length > 0) {
        state.geminiLiveModels = cached;
        return cached;
      }
    }
    const key = (apiKey || getGeminiApiKey() || "").trim();
    if (!key) return [];

    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`;
    const res = await fetchWithTimeout(url, {}, 15000, signal);
    if (!res.ok) {
      let msg = `HTTP ${res.status}`;
      try {
        const errPayload = await res.json();
        if (errPayload?.error?.message) msg = errPayload.error.message;
      } catch (e) { /* ignore */ }
      throw new Error(`Could not fetch Gemini models: ${msg}`);
    }
    const payload = await res.json();
    const list = payload && Array.isArray(payload.models) ? payload.models : [];

    const filtered = list
      .filter((m) => {
        if (!m || typeof m.name !== "string") return false;
        const methods = Array.isArray(m.supportedGenerationMethods) ? m.supportedGenerationMethods : [];
        if (!methods.includes("generateContent")) return false;
        const cleanId = m.name.replace(/^models\//i, "").trim();
        return isValidGeminiGenerateModelId(cleanId);
      })
      .map((m) => m.name.replace(/^models\//i, "").trim());

    const unique = Array.from(new Set(filtered)).sort((a, b) => scoreGeminiModelSort(b) - scoreGeminiModelSort(a));
    if (unique.length > 0) {
      state.geminiLiveModels = unique;
      try {
        localStorage.setItem(GEMINI_LIVE_MODELS_CACHE_KEY, JSON.stringify({
          timestamp: Date.now(),
          models: unique
        }));
      } catch (err) {
        // ignore quota
      }
    }
    return unique;
  }

  function populateGeminiModelSelects(liveModels, preferredPrimary, preferredFallback) {
    const models = Array.isArray(liveModels) && liveModels.length > 0
      ? liveModels
      : ["gemini-3.8-flash", "gemini-2.0-flash"];

    // Primary dropdown
    el.geminiModelSelect.innerHTML = "";
    models.forEach((id, idx) => {
      const opt = document.createElement("option");
      opt.value = id;
      opt.textContent = idx === 0 ? `${id} (Recommended)` : id;
      el.geminiModelSelect.appendChild(opt);
    });
    const customOpt = document.createElement("option");
    customOpt.value = "custom";
    customOpt.textContent = "Custom model ID…";
    el.geminiModelSelect.appendChild(customOpt);

    const savedPrimary = preferredPrimary || getGeminiModel();
    if (models.includes(savedPrimary)) {
      el.geminiModelSelect.value = savedPrimary;
      el.geminiCustomModelInput.value = "";
    } else if (savedPrimary && savedPrimary !== "gemini-2.5-flash") {
      el.geminiModelSelect.value = "custom";
      el.geminiCustomModelInput.value = savedPrimary;
    } else {
      el.geminiModelSelect.value = models[0];
      el.geminiCustomModelInput.value = "";
    }
    syncCustomModelInput(el.geminiModelSelect, el.geminiCustomModelInput);

    // Fallback dropdown
    el.geminiFallbackModelSelect.innerHTML = "";
    const autoOpt = document.createElement("option");
    autoOpt.value = "auto";
    autoOpt.textContent = "Auto (Different Live Model)";
    el.geminiFallbackModelSelect.appendChild(autoOpt);

    models.forEach((id) => {
      const opt = document.createElement("option");
      opt.value = id;
      opt.textContent = id;
      el.geminiFallbackModelSelect.appendChild(opt);
    });
    const fbCustomOpt = document.createElement("option");
    fbCustomOpt.value = "custom";
    fbCustomOpt.textContent = "Custom model ID…";
    el.geminiFallbackModelSelect.appendChild(fbCustomOpt);
    const noneOpt = document.createElement("option");
    noneOpt.value = "none";
    noneOpt.textContent = "None (do not switch model)";
    el.geminiFallbackModelSelect.appendChild(noneOpt);

    const savedFb = preferredFallback !== undefined ? preferredFallback : getGeminiFallbackModel();
    if (savedFb === "") {
      el.geminiFallbackModelSelect.value = "none";
      el.geminiCustomFallbackModelInput.value = "";
    } else if (savedFb === "auto" || savedFb === "gemini-2.5-flash") {
      el.geminiFallbackModelSelect.value = "auto";
      el.geminiCustomFallbackModelInput.value = "";
    } else if (models.includes(savedFb)) {
      el.geminiFallbackModelSelect.value = savedFb;
      el.geminiCustomFallbackModelInput.value = "";
    } else {
      el.geminiFallbackModelSelect.value = "custom";
      el.geminiCustomFallbackModelInput.value = savedFb;
    }
    syncCustomModelInput(el.geminiFallbackModelSelect, el.geminiCustomFallbackModelInput);
  }

  function pickDistinctGeminiFallback(failedModel, configuredFallback) {
    const failed = String(failedModel || "").trim();
    const cfg = String(configuredFallback || "").trim();
    if (cfg && cfg !== "auto" && cfg !== "none" && cfg !== failed && cfg !== "gemini-2.5-flash") {
      return cfg;
    }
    if (cfg === "none") return "";

    const pool = state.geminiLiveModels.length > 0
      ? state.geminiLiveModels
      : getCachedGeminiLiveModels();
    const candidates = pool.filter((id) => id && id !== failed && isValidGeminiGenerateModelId(id));
    if (candidates.length === 0) return "";

    // Prefer flash-lite -> another flash -> pro (never same model)
    const lite = candidates.find((id) => /flash-lite/i.test(id));
    if (lite) return lite;
    const otherFlash = candidates.find((id) => /flash/i.test(id));
    if (otherFlash) return otherFlash;
    const pro = candidates.find((id) => /pro/i.test(id));
    return pro || candidates[0];
  }

  function populateOpenRouterModelSelect(models, currentModel) {
    if (!el.openRouterModelSelect) return;
    const list = Array.isArray(models)
      ? models.filter((id) => id && id !== "openrouter/free" && !NON_TEXT_MODEL_RE.test(id))
      : [];

    el.openRouterModelSelect.innerHTML = "";
    const autoOpt = document.createElement("option");
    autoOpt.value = "openrouter/free";
    autoOpt.textContent = "Auto (Best Free Vision/Text)";
    el.openRouterModelSelect.appendChild(autoOpt);

    list.forEach((id) => {
      const opt = document.createElement("option");
      opt.value = id;
      opt.textContent = id;
      el.openRouterModelSelect.appendChild(opt);
    });

    const customOpt = document.createElement("option");
    customOpt.value = "custom";
    customOpt.textContent = "Custom model ID…";
    el.openRouterModelSelect.appendChild(customOpt);

    const saved = (currentModel || getOpenRouterModel() || DEFAULT_OPENROUTER_MODEL).trim();
    if (saved === "openrouter/free" || NON_TEXT_MODEL_RE.test(saved)) {
      el.openRouterModelSelect.value = "openrouter/free";
      el.openRouterModelInput.value = "openrouter/free";
      el.openRouterModelInput.classList.add("hidden");
    } else if (list.includes(saved)) {
      el.openRouterModelSelect.value = saved;
      el.openRouterModelInput.value = saved;
      el.openRouterModelInput.classList.add("hidden");
    } else {
      el.openRouterModelSelect.value = "custom";
      el.openRouterModelInput.value = saved;
      el.openRouterModelInput.classList.remove("hidden");
    }
  }

  function setGeminiCooldown(durationMs = GEMINI_COOLDOWN_MS) {
    try {
      localStorage.setItem(GEMINI_COOLDOWN_UNTIL_STORAGE, String(Date.now() + durationMs));
    } catch (err) {
      console.warn("Could not save Gemini cooldown timestamp:", err);
    }
  }

  function clearGeminiCooldown() {
    try {
      localStorage.removeItem(GEMINI_COOLDOWN_UNTIL_STORAGE);
    } catch (err) {
      // ignore
    }
  }

  function getGeminiCooldownRemainingMs() {
    try {
      const raw = parseInt(localStorage.getItem(GEMINI_COOLDOWN_UNTIL_STORAGE) || "0", 10);
      if (!Number.isFinite(raw) || raw <= Date.now()) {
        if (raw > 0) localStorage.removeItem(GEMINI_COOLDOWN_UNTIL_STORAGE);
        return 0;
      }
      return raw - Date.now();
    } catch (err) {
      return 0;
    }
  }

  function waitMsWithAbort(ms, signal) {
    return new Promise((resolve, reject) => {
      if (signal && signal.aborted) {
        reject(createAbortError());
        return;
      }
      const timer = setTimeout(() => {
        if (signal) signal.removeEventListener("abort", onAbort);
        resolve();
      }, ms);
      const onAbort = () => {
        clearTimeout(timer);
        reject(createAbortError());
      };
      if (signal) signal.addEventListener("abort", onAbort, { once: true });
    });
  }

  function getOpenRouterApiKey() {
    try {
      return (localStorage.getItem(OPENROUTER_API_KEY_STORAGE) || "").trim();
    } catch (err) {
      return "";
    }
  }

  function setOpenRouterApiKey(key) {
    try {
      const cleaned = key.trim();
      if (cleaned) {
        localStorage.setItem(OPENROUTER_API_KEY_STORAGE, cleaned);
      } else {
        localStorage.removeItem(OPENROUTER_API_KEY_STORAGE);
      }
      return true;
    } catch (err) {
      console.warn("Could not save OpenRouter API key to localStorage:", err);
      return false;
    }
  }

  function getOpenRouterModel() {
    try {
      return (localStorage.getItem(OPENROUTER_MODEL_STORAGE) || "").trim() || DEFAULT_OPENROUTER_MODEL;
    } catch (err) {
      return DEFAULT_OPENROUTER_MODEL;
    }
  }

  function setOpenRouterModel(model) {
    try {
      localStorage.setItem(OPENROUTER_MODEL_STORAGE, (model || DEFAULT_OPENROUTER_MODEL).trim());
    } catch (err) {
      console.warn("Could not save OpenRouter model to localStorage:", err);
    }
  }

  function getAiProviderMode() {
    try {
      const saved = localStorage.getItem(AI_PROVIDER_MODE_STORAGE);
      if (saved === "auto" || saved === "gemini" || saved === "openrouter") return saved;
      return DEFAULT_AI_PROVIDER_MODE;
    } catch (err) {
      return DEFAULT_AI_PROVIDER_MODE;
    }
  }

  function setAiProviderMode(mode) {
    try {
      const valid = mode === "gemini" || mode === "openrouter" ? mode : "auto";
      localStorage.setItem(AI_PROVIDER_MODE_STORAGE, valid);
    } catch (err) {
      console.warn("Could not save AI provider mode to localStorage:", err);
    }
  }

  function hasAnyAiKey() {
    return Boolean(getGeminiApiKey() || getOpenRouterApiKey());
  }

  function syncCustomModelInput(selectEl, inputEl) {
    const isCustom = selectEl.value === "custom";
    inputEl.classList.toggle("hidden", !isCustom);
    inputEl.required = isCustom;
  }

  function openSettingsModal() {
    el.aiProviderModeSelect.value = getAiProviderMode();
    el.geminiApiKeyInput.value = getGeminiApiKey();
    el.geminiApiKeyInput.type = "password";
    el.toggleApiKeyVisBtn.textContent = "Show";

    el.openRouterApiKeyInput.value = getOpenRouterApiKey();
    el.openRouterApiKeyInput.type = "password";
    el.toggleOpenRouterKeyBtn.textContent = "Show";
    const savedOrModel = getOpenRouterModel();
    el.openRouterModelInput.value = savedOrModel;

    const cachedGemini = getCachedGeminiLiveModels();
    if (cachedGemini.length > 0) state.geminiLiveModels = cachedGemini;
    populateGeminiModelSelects(state.geminiLiveModels, getGeminiModel(), getGeminiFallbackModel());

    const cachedOrVision = getCachedOpenRouterVisionModels() || [];
    populateOpenRouterModelSelect(
      state.openRouterPresetModels.length > 0 ? state.openRouterPresetModels : cachedOrVision,
      savedOrModel
    );

    el.settingsStatus.classList.add("hidden");
    el.settingsStatus.classList.remove("success", "error", "info");
    openModal("settingsModal");

    // Auto-fetch live Gemini models once per session if an API key is saved
    const savedGeminiKey = getGeminiApiKey();
    if (savedGeminiKey && !state.geminiModelsAutoFetched) {
      state.geminiModelsAutoFetched = true;
      if (el.geminiModelsHint) el.geminiModelsHint.textContent = "Refreshing live Gemini models…";
      fetchLiveGeminiModels(savedGeminiKey, { force: false })
        .then((models) => {
          if (models.length > 0) {
            populateGeminiModelSelects(models, getGeminiModel(), getGeminiFallbackModel());
            if (el.geminiModelsHint) el.geminiModelsHint.textContent = `Loaded ${models.length} active Gemini models.`;
          }
        })
        .catch(() => {
          if (el.geminiModelsHint) el.geminiModelsHint.textContent = "Could not auto-fetch models. Tap Refresh Models to retry.";
        });
    }
  }

  // --------------------------------------------------------------------------
  // Unified Import PDF Modal (Single & Dual PDF Sequential Batching)
  // --------------------------------------------------------------------------
  function formatFileSize(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function deriveTitleFromPdfName(filename) {
    return filename
      .replace(/\.pdf$/i, "")
      .replace(/[_-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 60) || "PDF Study Deck";
  }

  function setPdfStatus(message, type = "info") {
    el.pdfGenStatus.textContent = message;
    el.pdfGenStatus.className = `bulk-status ${type}`;
  }

  function refreshPdfApiKeyBanner() {
    const isAi = state.importEngine === "ai";
    if (!isAi) {
      el.pdfApiKeyBanner.classList.add("hidden");
      return;
    }
    const mode = getAiProviderMode();
    const hasGemini = Boolean(getGeminiApiKey());
    const hasOr = Boolean(getOpenRouterApiKey());
    const ok = mode === "gemini" ? hasGemini : (mode === "openrouter" ? hasOr : (hasGemini || hasOr));
    el.pdfApiKeyBanner.classList.toggle("hidden", ok);
  }

  function setEngineBadge(text, variant = "") {
    if (!text) {
      el.pdfEngineBadge.textContent = "";
      el.pdfEngineBadge.className = "engine-badge hidden";
      return;
    }
    el.pdfEngineBadge.textContent = text;
    el.pdfEngineBadge.className = variant ? `engine-badge ${variant}` : "engine-badge";
  }

  function setImportEngine(engine) {
    if (state.isGeneratingPdf) return;
    state.importEngine = engine === "ocr" ? "ocr" : "ai";
    const isOcr = state.importEngine === "ocr";

    el.pdfEngineOcrBtn.classList.toggle("active", isOcr);
    el.pdfEngineOcrBtn.setAttribute("aria-selected", String(isOcr));
    el.pdfEngineAiBtn.classList.toggle("active", !isOcr);
    el.pdfEngineAiBtn.setAttribute("aria-selected", String(!isOcr));

    el.pdfOcrCacheNote.classList.toggle("hidden", !isOcr);
    el.pdfOcrOptionsPanel.classList.toggle("hidden", !isOcr);
    el.pdfAiOptionsPanel.classList.toggle("hidden", isOcr);
    el.pdfStartQuestionInput.required = !isOcr;
    el.pdfTotalQuestionsInput.required = !isOcr;
    el.pdfGenerateBtnText.textContent = isOcr ? "Scan Offline & Save MCQs" : "Extract & Save MCQs";
    if (isOcr) {
      el.pdfResumeBtn.classList.add("hidden");
    } else {
      updateResumeButtonUI();
    }
    refreshPdfApiKeyBanner();
    el.pdfGenStatus.classList.add("hidden");
  }

  function toggleNewDeckGroup() {
    const isNew = el.pdfTargetDeckSelect.value === "__new__";
    el.pdfNewDeckNameGroup.classList.toggle("hidden", !isNew);
    el.pdfNewDeckTitleInput.required = isNew;
  }

  function setPdfMode(mode) {
    if (state.isGeneratingPdf) return;
    state.pdfMode = mode === "dual" ? "dual" : "single";
    const isSingle = state.pdfMode === "single";

    el.pdfModeSingleBtn.classList.toggle("active", isSingle);
    el.pdfModeSingleBtn.setAttribute("aria-selected", String(isSingle));
    el.pdfModeDualBtn.classList.toggle("active", !isSingle);
    el.pdfModeDualBtn.setAttribute("aria-selected", String(!isSingle));

    el.pdfSingleModePanel.classList.toggle("hidden", !isSingle);
    el.pdfDualModePanel.classList.toggle("hidden", isSingle);
    el.pdfGenStatus.classList.add("hidden");
    invalidatePdfSessionIfChanged();
  }

  function getPdfSlotElements(slot) {
    if (slot === "questions") {
      return {
        input: el.questionsPdf,
        dropzone: el.questionsDropzone,
        label: el.questionsFileLabel,
        meta: el.questionsFileMeta,
        defaultLabel: "Upload Questions PDF / Photo",
        defaultMeta: "Question paper booklet"
      };
    }
    if (slot === "answers") {
      return {
        input: el.answersPdf,
        dropzone: el.answersDropzone,
        label: el.answersFileLabel,
        meta: el.answersFileMeta,
        defaultLabel: "Upload Answers PDF / Photo",
        defaultMeta: "Key & explanations file"
      };
    }
    return {
      input: el.combinedPdf,
      dropzone: el.combinedDropzone,
      label: el.combinedFileLabel,
      meta: el.combinedFileMeta,
      defaultLabel: "Tap or drop PDF / photo (Questions + Answers)",
      defaultMeta: "PDF up to 50 MB • Images auto-compressed"
    };
  }

  function compressImageIfNeeded(file, maxDimension = IMAGE_MAX_DIMENSION, quality = IMAGE_JPEG_QUALITY) {
    return new Promise((resolve) => {
      if (!file || !file.type || !file.type.startsWith("image/") || file.type === "image/svg+xml" || file.type === "image/gif") {
        resolve({ file, compressed: false, originalSize: file ? file.size : 0 });
        return;
      }

      const objectUrl = URL.createObjectURL(file);
      const img = new Image();

      img.onload = () => {
        try {
          let { width, height } = img;
          const needsResize = width > maxDimension || height > maxDimension;

          if (needsResize) {
            const scale = maxDimension / Math.max(width, height);
            width = Math.max(1, Math.round(width * scale));
            height = Math.max(1, Math.round(height * scale));
          }

          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve({ file, compressed: false, originalSize: file.size });
            return;
          }

          // White background so transparent PNG screenshots convert cleanly to JPEG
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);

          canvas.toBlob((blob) => {
            if (!blob || (!needsResize && blob.size >= file.size)) {
              resolve({ file, compressed: false, originalSize: file.size });
              return;
            }
            const baseName = file.name.replace(/\.[^.]+$/, "") || "page";
            const compressedFile = new File([blob], `${baseName}.jpg`, {
              type: "image/jpeg",
              lastModified: file.lastModified
            });
            resolve({ file: compressedFile, compressed: true, originalSize: file.size });
          }, "image/jpeg", quality);
        } catch (err) {
          resolve({ file, compressed: false, originalSize: file.size });
        } finally {
          URL.revokeObjectURL(objectUrl);
        }
      };

      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        resolve({ file, compressed: false, originalSize: file.size });
      };

      img.src = objectUrl;
    });
  }

  function resetPdfSlot(slot) {
    const ui = getPdfSlotElements(slot);
    state.pdfFiles[slot] = null;
    ui.input.value = "";
    ui.dropzone.classList.remove("has-file", "is-dragover");
    ui.label.textContent = ui.defaultLabel;
    ui.meta.textContent = ui.defaultMeta;
  }

  async function setPdfSlotFile(slot, file) {
    if (!file) {
      resetPdfSlot(slot);
      return;
    }

    const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
    const isImage = (file.type && file.type.startsWith("image/")) || /\.(jpe?g|png|webp|bmp|heic|heif)$/i.test(file.name);

    if (!isPdf && !isImage) {
      resetPdfSlot(slot);
      setPdfStatus("Please select a valid PDF (.pdf) or image file.", "error");
      return;
    }

    if (isPdf && file.size > MAX_PDF_BYTES) {
      resetPdfSlot(slot);
      setPdfStatus(
        `"${file.name}" is ${formatFileSize(file.size)}. Please choose a PDF under 50 MB for Gemini Files API upload.`,
        "error"
      );
      return;
    }

    const ui = getPdfSlotElements(slot);
    let finalFile = file;
    let metaText = `${formatFileSize(file.size)} • Ready`;

    if (isImage) {
      ui.label.textContent = file.name;
      ui.meta.textContent = `Compressing image (${formatFileSize(file.size)})...`;
      const result = await compressImageIfNeeded(file);
      finalFile = result.file;
      if (result.compressed) {
        metaText = `${formatFileSize(result.originalSize)} → ${formatFileSize(finalFile.size)} • Compressed`;
      } else {
        metaText = `${formatFileSize(finalFile.size)} • Ready`;
      }
    }

    state.pdfFiles[slot] = finalFile;
    ui.dropzone.classList.add("has-file");
    ui.label.textContent = file.name;
    ui.meta.textContent = metaText;
    el.pdfGenStatus.classList.add("hidden");

    if ((slot === "combined" || slot === "questions") && !el.pdfNewDeckTitleInput.value.trim()) {
      el.pdfNewDeckTitleInput.value = deriveTitleFromPdfName(file.name.replace(/\.[^.]+$/, ""));
    }
    invalidatePdfSessionIfChanged();
  }

  function buildPdfSessionSignature() {
    const fileSig = (f) => (f ? `${f.name}|${f.size}|${f.lastModified}` : "");
    const filesPart = state.pdfMode === "dual"
      ? `${fileSig(state.pdfFiles.questions)}::${fileSig(state.pdfFiles.answers)}`
      : fileSig(state.pdfFiles.combined);
    const startQ = Math.max(1, parseInt(el.pdfStartQuestionInput.value, 10) || 1);
    const total = Math.max(1, Math.min(200, parseInt(el.pdfTotalQuestionsInput.value, 10) || 100));
    const deckVal = el.pdfTargetDeckSelect.value || "";
    return `${state.pdfMode}::${filesPart}::${startQ}::${total}::${deckVal}`;
  }

  function clearPdfSession({ deleteRemote = false } = {}) {
    if (deleteRemote && state.pdfSession && state.pdfSession.remoteFiles) {
      const apiKey = getGeminiApiKey();
      if (apiKey) {
        cleanupRemoteFiles(state.pdfSession.remoteFiles, apiKey);
      }
    }
    state.pdfSession = null;
    updateResumeButtonUI();
  }

  function invalidatePdfSessionIfChanged() {
    if (!state.pdfSession || state.isGeneratingPdf) return;
    if (state.pdfSession.signature !== buildPdfSessionSignature()) {
      clearPdfSession({ deleteRemote: true });
    }
  }

  function updateResumeButtonUI() {
    const session = state.pdfSession;
    if (session && !state.isGeneratingPdf && session.nextBatchIndex < session.batches.length) {
      const nextBatch = session.batches[session.nextBatchIndex];
      el.pdfResumeBtn.textContent = `Resume from Q${nextBatch.start}–${nextBatch.end}`;
      el.pdfResumeBtn.classList.remove("hidden");
    } else {
      el.pdfResumeBtn.classList.add("hidden");
    }
  }

  function buildQuestionBatches(startQ, totalCount, batchSize = PDF_BATCH_SIZE) {
    const batches = [];
    const endQ = startQ + totalCount - 1;
    for (let current = startQ; current <= endQ; current += batchSize) {
      const batchEnd = Math.min(current + batchSize - 1, endQ);
      batches.push({ start: current, end: batchEnd });
    }
    return batches;
  }

  function updateBatchPlanHint() {
    const startQ = Math.max(1, parseInt(el.pdfStartQuestionInput.value, 10) || 1);
    const total = Math.max(1, Math.min(200, parseInt(el.pdfTotalQuestionsInput.value, 10) || 100));
    const batches = buildQuestionBatches(startQ, total, PDF_BATCH_SIZE);
    const labels = batches.map((b) => `Q${b.start}–${b.end}`).join(", ");
    el.pdfBatchPlanHint.textContent = `Will process sequentially in ${batches.length} batch${batches.length > 1 ? "es" : ""} of up to ${PDF_BATCH_SIZE}: ${labels} (${PDF_BATCH_COOLDOWN_SECONDS}s cooldown, saved after every batch).`;
    invalidatePdfSessionIfChanged();
  }

  function renderBatchChips(batches, states) {
    el.pdfBatchChips.innerHTML = "";
    batches.forEach((batch, idx) => {
      const info = states[idx] || { status: "pending", count: null };
      const chip = document.createElement("span");
      chip.className = `batch-chip ${info.status}`;
      let suffix = "";
      if (info.status === "running") suffix = " …";
      if (info.status === "done") suffix = ` ✓ ${info.count}`;
      if (info.status === "empty") suffix = " (empty)";
      if (info.status === "error") suffix = " ✕";
      chip.textContent = `Q${batch.start}–${batch.end}${suffix}`;
      el.pdfBatchChips.appendChild(chip);
    });
  }

  function setPdfWizardStep(stepNum) {
    if (!el.pdfWizardSteps) return;
    el.pdfWizardSteps.querySelectorAll(".wizard-step").forEach((node) => {
      const s = parseInt(node.dataset.step, 10);
      node.classList.toggle("done", s < stepNum);
      node.classList.toggle("active", s === stepNum);
    });
    if (el.pdfGeneratorForm && el.pdfReviewStep) {
      const inReview = stepNum === 3;
      el.pdfGeneratorForm.classList.toggle("hidden", inReview);
      el.pdfReviewStep.classList.toggle("hidden", !inReview);
    }
  }

  function setNoteMode(mode) {
    const next = mode === "handwritten" ? "handwritten" : "printed";
    const wasHandwritten = state.noteMode === "handwritten";
    state.noteMode = next;

    if (el.noteModePrintedBtn) {
      const active = next === "printed";
      el.noteModePrintedBtn.classList.toggle("active", active);
      el.noteModePrintedBtn.setAttribute("aria-selected", String(active));
    }
    if (el.noteModeHandwrittenBtn) {
      const active = next === "handwritten";
      el.noteModeHandwrittenBtn.classList.toggle("active", active);
      el.noteModeHandwrittenBtn.setAttribute("aria-selected", String(active));
    }
    if (el.handwrittenModeHint) {
      el.handwrittenModeHint.classList.toggle("hidden", next !== "handwritten");
    }

    if (next === "handwritten") {
      // Force Direct AI Vision mode and disable ML Kit Fast Text Relay
      if (state.importEngine !== "ai") setImportEngine("ai");
      if (!wasHandwritten && el.fastTextRelayCheckbox) {
        state.prevFastTextRelayChecked = Boolean(el.fastTextRelayCheckbox.checked);
      }
      if (el.fastTextRelayCheckbox) {
        el.fastTextRelayCheckbox.checked = false;
        el.fastTextRelayCheckbox.disabled = true;
      }
      if (el.fastTextRelayRow) el.fastTextRelayRow.classList.add("is-disabled");
      if (el.pdfTotalQuestionsInput && el.pdfTotalQuestionsInput.value === "100") {
        el.pdfTotalQuestionsInput.value = "10";
      }
    } else {
      if (el.fastTextRelayCheckbox) {
        el.fastTextRelayCheckbox.disabled = state.isGeneratingPdf;
        if (wasHandwritten) {
          el.fastTextRelayCheckbox.checked = Boolean(state.prevFastTextRelayChecked);
        }
      }
      if (el.fastTextRelayRow) el.fastTextRelayRow.classList.remove("is-disabled");
      if (wasHandwritten && el.pdfTotalQuestionsInput && el.pdfTotalQuestionsInput.value === "10") {
        el.pdfTotalQuestionsInput.value = "100";
      }
    }

    updateBatchPlanHint();
  }

  function fileToInlineGeminiPart(file) {
    return new Promise((resolve, reject) => {
      if (!file) {
        reject(new Error("Missing image file for Gemini Vision."));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || "");
        const commaIdx = result.indexOf(",");
        const base64 = commaIdx >= 0 ? result.slice(commaIdx + 1) : result;
        const mimeType = file.type && file.type !== "application/octet-stream"
          ? file.type
          : (/\.pdf$/i.test(file.name) ? "application/pdf" : "image/jpeg");
        resolve({
          inline_data: {
            mime_type: mimeType,
            data: base64
          }
        });
      };
      reader.onerror = () => reject(new Error(`Could not read "${file.name}".`));
      reader.readAsDataURL(file);
    });
  }

  const POSITIONAL_OPTION_RE = /(?:all\s+of\s+the\s+above|none\s+of\s+the\s+above|both\s+(?:a|b|c|d|\(a\)|\(b\))\s+and\s+(?:a|b|c|d|\(a\)|\(b\))|उपर्युक्त\s+सभी|उपरोक्त\s+सभी|इनमें\s+से\s+कोई\s+नहीं|उपर्युक्त\s+में\s+से\s+कोई\s+नहीं|उपरोक्त\s+में\s+से\s+कोई\s+नहीं|दोनों\s+[a-d]|a\s+और\s+b\s+दोनों)/i;

  function shuffleMcqOptions(mcq) {
    if (!mcq || !Array.isArray(mcq.options) || mcq.options.length !== 4) return mcq;
    if (!Number.isInteger(mcq.correctIndex) || mcq.correctIndex < 0 || mcq.correctIndex > 3) return mcq;
    // Keep order if any option references other option positions (e.g., "उपरोक्त सभी", "None of the above")
    if (mcq.options.some((opt) => POSITIONAL_OPTION_RE.test(String(opt || "")))) return mcq;

    const indexed = mcq.options.map((text, idx) => ({ text, isCorrect: idx === mcq.correctIndex }));
    for (let i = indexed.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = indexed[i];
      indexed[i] = indexed[j];
      indexed[j] = tmp;
    }

    return {
      ...mcq,
      options: indexed.map((entry) => entry.text),
      correctIndex: indexed.findIndex((entry) => entry.isCorrect)
    };
  }

  function buildHandwrittenNotesPrompt(count, start, end) {
    const n = Math.max(1, Number(count) || 10);
    return [
      `You are an expert bilingual (Hindi/English) competitive exam question setter (UPSC / SSC / State PCS / Physics). Carefully read the handwritten content—including formulas, fractions, powers/exponents (e.g., 10⁻¹⁰, ML²T⁻²), SI prefixes, units, constants, tables, and arrows—and generate exactly ${n} high-quality, exam-ready MCQs in the primary language of the content (Devanagari Hindi if written in Hindi, keeping standard scientific symbols/units like E = F/q, MLT⁻², 1 Å = 10⁻¹⁰ m accurately formatted with Unicode superscripts/subscripts).`,
      "",
      "CRITICAL REAL-EXAM STYLE RULES:",
      "- NEVER mention or refer to notes, images, photos, or pages in ANY question or explanation.",
      `- Strictly FORBIDDEN phrases: "नोट्स के अनुसार", "नोट्स में", "नोट्स में दिया गया", "पृष्ठ पर", "पृष्ठ के अनुसार", "दी गई छवि के अनुसार", "According to the notes", "On the page", "As written in the image".`,
      `- Frame every question directly like an authentic competitive exam question (e.g., "विद्युत क्षेत्र E और चुम्बकीय क्षेत्र B के अनुपात E/B का सही संबंध क्या है?" or "C/V किस भौतिक राशि/मात्रक के बराबर होता है?").`,
      `- Write direct, factual, formula-based explanations with zero meta-commentary (e.g., "धारिता (C) = आवेश (Q) / विभव (V), जिसका SI मात्रक कूलॉम/वोल्ट (C/V) या फैराड (F) होता है।").`,
      "- Vary the correct answer evenly across indices 0, 1, 2, and 3 (do NOT place every correct answer at index 0).",
      "",
      `Number item IDs from q${start} to q${end}.`,
      "Return strictly a valid JSON array ONLY (no markdown fences, no commentary, no thinking tags). Each item:",
      `{ "id": "q${start}", "question": "...", "options": ["...","...","...","..."], "correctIndex": 0, "explanation": "..." }`
    ].join("\n");
  }

  function applyImportSourceType(sourceType = "any") {
    state.importSourceType = sourceType;
    const isPdfOnly = sourceType === "pdf";
    const isImgOnly = sourceType === "image";
    const acceptAttr = isPdfOnly
      ? ".pdf,application/pdf"
      : (isImgOnly ? "image/*" : ".pdf,application/pdf,image/*");

    if (el.pdfGenModalTitle) {
      el.pdfGenModalTitle.textContent = isPdfOnly
        ? "PDF to MCQ"
        : (isImgOnly ? "Image to MCQ" : "Import PDF / Photo");
    }

    [el.combinedPdf, el.questionsPdf, el.answersPdf].forEach((input) => {
      if (input) input.setAttribute("accept", acceptAttr);
    });

    if (el.combinedFileLabel) {
      el.combinedFileLabel.textContent = isPdfOnly
        ? "Tap or drop PDF booklet (Questions + Answers)"
        : (isImgOnly ? "Tap or select a photo of questions" : "Tap or drop PDF / photo (Questions + Answers)");
    }
    if (el.combinedFileMeta) {
      el.combinedFileMeta.textContent = isPdfOnly
        ? "PDF up to 50 MB"
        : (isImgOnly ? "JPG / PNG / WebP • Auto-compressed" : "PDF up to 50 MB • Images auto-compressed");
    }
    if (isImgOnly) {
      setPdfMode("single");
    }
  }

  function openPdfReviewStep(deck, mcqIds = []) {
    if (!deck) return;
    state.lastGeneratedDeckId = deck.id;
    state.newlyGeneratedMcqIds = Array.isArray(mcqIds) ? [...mcqIds] : [];
    state.editingReviewMcqId = null;
    if (el.pdfReviewTitle) el.pdfReviewTitle.textContent = `Review & Edit — ${deck.title}`;
    renderPdfReviewList();
    setPdfWizardStep(3);
  }

  function renderPdfReviewList() {
    if (!el.pdfReviewList || !el.pdfReviewCountPill) return;
    const deck = state.decks.find((d) => d.id === state.lastGeneratedDeckId);
    if (!deck) {
      el.pdfReviewList.innerHTML = `<p class="manage-empty-note">Deck not found.</p>`;
      el.pdfReviewCountPill.textContent = "0 MCQs";
      return;
    }

    const idSet = new Set(state.newlyGeneratedMcqIds);
    const items = idSet.size > 0
      ? deck.mcqs.filter((m) => idSet.has(m.id))
      : deck.mcqs.slice(-30);

    el.pdfReviewCountPill.textContent = `${items.length} MCQ${items.length !== 1 ? "s" : ""}`;
    el.pdfReviewList.innerHTML = "";

    if (items.length === 0) {
      el.pdfReviewList.innerHTML = `<p class="manage-empty-note">No generated MCQs left. Go back or close to start fresh.</p>`;
      return;
    }

    const letters = ["A", "B", "C", "D"];
    items.forEach((mcq, idx) => {
      const isEditing = state.editingReviewMcqId === mcq.id;
      const card = document.createElement("div");
      card.className = `pdf-review-card${isEditing ? " is-editing" : ""}`;

      if (!isEditing) {
        card.innerHTML = `
          <button type="button" class="pdf-review-card-head" data-review-toggle="${mcq.id}">
            <span class="pdf-review-card-q"><span class="pdf-review-q-text"><strong>Q${idx + 1}.</strong> ${escapeHtml(formatQuestionText(mcq.question))}</span><span class="pdf-review-ans-hint">Ans: ${letters[mcq.correctIndex] || "A"}. ${escapeHtml((mcq.options && mcq.options[mcq.correctIndex]) || "")}</span></span>
            <span class="pdf-review-edit-tag">Edit</span>
          </button>
        `;
      } else {
        const opts = mcq.options || ["", "", "", ""];
        card.innerHTML = `
          <button type="button" class="pdf-review-card-head" data-review-toggle="${mcq.id}">
            <span class="pdf-review-card-q"><strong>Editing Q${idx + 1}</strong></span>
            <span class="pdf-review-edit-tag">Close</span>
          </button>
          <div class="pdf-review-card-body">
            <div>
              <label>Question</label>
              <textarea rows="3" data-rev-field="question">${escapeHtml(mcq.question || "")}</textarea>
            </div>
            <div class="pdf-review-opt-grid">
              <div><label>Option A</label><input type="text" data-rev-field="opt0" value="${escapeHtml(opts[0] || "")}" /></div>
              <div><label>Option B</label><input type="text" data-rev-field="opt1" value="${escapeHtml(opts[1] || "")}" /></div>
              <div><label>Option C</label><input type="text" data-rev-field="opt2" value="${escapeHtml(opts[2] || "")}" /></div>
              <div><label>Option D</label><input type="text" data-rev-field="opt3" value="${escapeHtml(opts[3] || "")}" /></div>
            </div>
            <div>
              <label>Correct Option</label>
              <select data-rev-field="correctIndex">
                <option value="0"${mcq.correctIndex === 0 ? " selected" : ""}>Option A</option>
                <option value="1"${mcq.correctIndex === 1 ? " selected" : ""}>Option B</option>
                <option value="2"${mcq.correctIndex === 2 ? " selected" : ""}>Option C</option>
                <option value="3"${mcq.correctIndex === 3 ? " selected" : ""}>Option D</option>
              </select>
            </div>
            <div>
              <label>Explanation</label>
              <textarea rows="2" data-rev-field="explanation">${escapeHtml(mcq.explanation || "")}</textarea>
            </div>
            <div class="pdf-review-card-actions">
              <button type="button" class="btn btn-sm btn-ghost text-danger" data-rev-delete="${mcq.id}">Delete</button>
              <button type="button" class="btn btn-sm btn-primary" data-rev-save="${mcq.id}">Save Edit</button>
            </div>
          </div>
        `;
      }
      el.pdfReviewList.appendChild(card);
    });
  }

  function openPdfGeneratorModal(preferredDeckId = null, sourceType = "any") {
    // Auto-select default engine: Offline OCR if no AI key is saved, AI Mode if a key is saved
    const resumable = state.pdfSession && state.pdfSession.nextBatchIndex < state.pdfSession.batches.length;
    setImportEngine(resumable ? "ai" : (hasAnyAiKey() ? "ai" : "ocr"));
    refreshPdfApiKeyBanner();
    setPdfWizardStep(1);
    applyImportSourceType(sourceType);

    el.pdfTargetDeckSelect.innerHTML = "";
    state.decks.forEach((deck) => {
      const opt = document.createElement("option");
      opt.value = deck.id;
      opt.textContent = `${deck.icon ? deck.icon + " " : ""}${deck.title}`;
      el.pdfTargetDeckSelect.appendChild(opt);
    });

    const newDeckOpt = document.createElement("option");
    newDeckOpt.value = "__new__";
    newDeckOpt.textContent = "+ Create New Deck from PDF";
    el.pdfTargetDeckSelect.appendChild(newDeckOpt);

    // If there is an active resumable AI session, preserve it
    if (resumable) {
      if (state.pdfSession.targetDeckId && state.decks.some((d) => d.id === state.pdfSession.targetDeckId)) {
        el.pdfTargetDeckSelect.value = state.pdfSession.targetDeckId;
      }
      toggleNewDeckGroup();
      renderBatchChips(state.pdfSession.batches, state.pdfSession.batchStates);
      el.pdfBatchProgress.classList.remove("hidden");
      const donePct = Math.round((state.pdfSession.nextBatchIndex / state.pdfSession.batches.length) * 100);
      el.pdfBatchBarFill.style.width = `${donePct}%`;
      el.pdfBatchCountLabel.textContent = `${state.pdfSession.totalAdded} MCQ${state.pdfSession.totalAdded !== 1 ? "s" : ""}`;
      if (state.pdfSession.activeProvider === "openrouter") {
        setEngineBadge("Switched to OpenRouter", "openrouter");
      } else {
        setEngineBadge(`Gemini (${state.pdfSession.model})`, "");
      }
      if (state.pdfSession.targetDeckId) {
        el.pdfOpenGeneratedQuizBtn.classList.remove("hidden");
        state.lastGeneratedDeckId = state.pdfSession.targetDeckId;
      }
      updateResumeButtonUI();
      openModal("pdfGeneratorModal");
      return;
    }

    state.lastGeneratedDeckId = null;
    state.newlyGeneratedMcqIds = [];
    state.editingReviewMcqId = null;
    setNoteMode("printed");
    setEngineBadge("");
    el.pdfOpenGeneratedQuizBtn.classList.add("hidden");
    el.pdfBatchProgress.classList.add("hidden");
    el.pdfGenStatus.classList.add("hidden");
    el.pdfGenStatus.classList.remove("success", "error", "info");
    el.pdfNewDeckTitleInput.value = "";
    resetPdfSlot("combined");
    resetPdfSlot("questions");
    resetPdfSlot("answers");
    setPdfMode(state.pdfMode);
    applyImportSourceType(sourceType);

    if (preferredDeckId && state.decks.some((d) => d.id === preferredDeckId)) {
      el.pdfTargetDeckSelect.value = preferredDeckId;
    } else if (state.decks.length === 0) {
      el.pdfTargetDeckSelect.value = "__new__";
    }

    toggleNewDeckGroup();
    updateBatchPlanHint();
    updateResumeButtonUI();
    openModal("pdfGeneratorModal");
  }

  function setPdfGenerating(isLoading) {
    state.isGeneratingPdf = isLoading;
    el.pdfGenerateSubmitBtn.disabled = isLoading;
    el.pdfEngineOcrBtn.disabled = isLoading;
    el.pdfEngineAiBtn.disabled = isLoading;
    el.pdfModeSingleBtn.disabled = isLoading;
    el.pdfModeDualBtn.disabled = isLoading;
    el.combinedPdf.disabled = isLoading;
    el.questionsPdf.disabled = isLoading;
    el.answersPdf.disabled = isLoading;
    el.pdfTargetDeckSelect.disabled = isLoading;
    el.pdfNewDeckTitleInput.disabled = isLoading;
    el.pdfStartQuestionInput.disabled = isLoading;
    el.pdfTotalQuestionsInput.disabled = isLoading;
    if (el.fastTextRelayCheckbox) {
      el.fastTextRelayCheckbox.disabled = isLoading || state.noteMode === "handwritten";
    }
    el.pdfOcrStartPageInput.disabled = isLoading;
    el.pdfOcrEndPageInput.disabled = isLoading;
    el.pdfTwoColumnCheckbox.disabled = isLoading;
    el.pdfCancelBtn.classList.toggle("hidden", !isLoading);
    el.pdfCancelBtn.disabled = false;
    el.pdfCloseModalBtn.disabled = isLoading;
    el.pdfGenSpinner.classList.toggle("hidden", !isLoading);
    if (isLoading) {
      el.pdfGenerateBtnText.textContent = state.importEngine === "ocr" ? "Scanning OCR..." : "Extracting...";
      el.pdfResumeBtn.classList.add("hidden");
    } else {
      el.pdfGenerateBtnText.textContent = state.importEngine === "ocr" ? "Scan Offline & Save MCQs" : "Extract & Save MCQs";
      updateResumeButtonUI();
    }
  }

  function createAbortError(message = "Import cancelled by user.") {
    const err = new Error(message);
    err.name = "AbortError";
    return err;
  }

  function waitWithCountdown(totalSeconds, onTick, signal) {
    return new Promise((resolve, reject) => {
      if (signal && signal.aborted) {
        reject(createAbortError());
        return;
      }

      let remaining = totalSeconds;
      if (typeof onTick === "function") onTick(remaining);

      const timer = setInterval(() => {
        remaining -= 1;
        if (remaining <= 0) {
          clearInterval(timer);
          if (signal) signal.removeEventListener("abort", onAbort);
          resolve();
          return;
        }
        if (typeof onTick === "function") onTick(remaining);
      }, 1000);

      const onAbort = () => {
        clearInterval(timer);
        reject(createAbortError());
      };

      if (signal) signal.addEventListener("abort", onAbort, { once: true });
    });
  }

  async function uploadPdfToGeminiFilesApi(file, apiKey, signal, onStatus) {
    const mimeType = file.type || "application/pdf";
    const startEndpoint = `https://generativelanguage.googleapis.com/upload/v1beta/files?key=${encodeURIComponent(apiKey)}`;

    if (typeof onStatus === "function") {
      onStatus(`Uploading "${file.name}" (${formatFileSize(file.size)}) to Gemini Files API...`);
    }

    // Step 1: Start resumable upload session
    let startRes;
    try {
      startRes = await fetch(startEndpoint, {
        method: "POST",
        headers: {
          "X-Goog-Upload-Protocol": "resumable",
          "X-Goog-Upload-Command": "start",
          "X-Goog-Upload-Header-Content-Length": String(file.size),
          "X-Goog-Upload-Header-Content-Type": mimeType,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ file: { display_name: file.name } }),
        signal
      });
    } catch (err) {
      if (err && err.name === "AbortError") throw createAbortError();
      throw new Error(`Network or CORS error starting Files API upload for "${file.name}".`);
    }

    if (!startRes.ok) {
      let errPayload = null;
      try { errPayload = await startRes.json(); } catch (e) { errPayload = null; }
      const msg = errPayload && errPayload.error && errPayload.error.message ? errPayload.error.message : `HTTP ${startRes.status}`;
      throw new Error(`Files API start failed (${startRes.status}): ${msg}`);
    }

    const uploadUrl = startRes.headers.get("x-goog-upload-url");
    if (!uploadUrl) {
      throw new Error("Gemini Files API did not expose x-goog-upload-url (CORS header missing).");
    }

    // Step 2: Upload raw binary file bytes (browser sets Content-Length automatically)
    let uploadRes;
    try {
      uploadRes = await fetch(uploadUrl, {
        method: "POST",
        headers: {
          "X-Goog-Upload-Offset": "0",
          "X-Goog-Upload-Command": "upload, finalize"
        },
        body: file,
        signal
      });
    } catch (err) {
      if (err && err.name === "AbortError") throw createAbortError();
      throw new Error(`Network error uploading "${file.name}" bytes to Gemini Files API.`);
    }

    let uploadPayload = null;
    try { uploadPayload = await uploadRes.json(); } catch (e) { uploadPayload = null; }

    if (!uploadRes.ok) {
      const msg = uploadPayload && uploadPayload.error && uploadPayload.error.message ? uploadPayload.error.message : `HTTP ${uploadRes.status}`;
      throw new Error(`Files API upload failed (${uploadRes.status}): ${msg}`);
    }

    let fileMeta = uploadPayload && uploadPayload.file ? uploadPayload.file : null;
    if (!fileMeta || !fileMeta.uri) {
      throw new Error(`Gemini Files API returned no file URI for "${file.name}".`);
    }

    // Step 3: Poll until file is ACTIVE if still processing
    let pollAttempts = 0;
    while (fileMeta.state === "PROCESSING" && pollAttempts < 30) {
      pollAttempts += 1;
      if (typeof onStatus === "function") {
        onStatus(`Waiting for Gemini to process "${file.name}" (${pollAttempts * 2}s)...`);
      }
      await waitWithCountdown(2, null, signal);
      const pollRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/${fileMeta.name}?key=${encodeURIComponent(apiKey)}`,
        { signal }
      );
      if (pollRes.ok) {
        const polled = await pollRes.json();
        if (polled && (polled.uri || (polled.file && polled.file.uri))) {
          fileMeta = polled.file || polled;
        }
      }
    }

    if (fileMeta.state === "FAILED") {
      throw new Error(`Gemini failed to process "${file.name}". Try a cleaner or non-encrypted PDF.`);
    }

    return {
      name: fileMeta.name,
      uri: fileMeta.uri,
      mimeType: fileMeta.mimeType || mimeType
    };
  }

  async function deleteGeminiUploadedFile(fileName, apiKey) {
    if (!fileName || !apiKey) return;
    try {
      await fetch(
        `https://generativelanguage.googleapis.com/v1beta/${fileName}?key=${encodeURIComponent(apiKey)}`,
        { method: "DELETE" }
      );
    } catch (err) {
      // Best-effort cleanup only
      console.warn("Could not delete temporary Gemini file:", fileName, err);
    }
  }

  function cleanupRemoteFiles(remoteFiles, apiKey) {
    if (!remoteFiles || !apiKey) return;
    const names = [
      remoteFiles.combined && remoteFiles.combined.name,
      remoteFiles.questions && remoteFiles.questions.name,
      remoteFiles.answers && remoteFiles.answers.name
    ].filter(Boolean);
    names.forEach((name) => {
      deleteGeminiUploadedFile(name, apiKey);
    });
  }

  function fetchWithTimeout(url, options = {}, timeoutMs = REQUEST_TIMEOUT_MS, outerSignal = null) {
    const controller = new AbortController();
    let timedOut = false;

    const onOuterAbort = () => controller.abort();
    if (outerSignal) {
      if (outerSignal.aborted) {
        return Promise.reject(createAbortError());
      }
      outerSignal.addEventListener("abort", onOuterAbort, { once: true });
    }

    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);

    return fetch(url, { ...options, signal: controller.signal })
      .catch((err) => {
        if (timedOut) {
          const timeoutErr = new Error(`Request timed out after ${Math.round(timeoutMs / 1000)}s.`);
          timeoutErr.name = "TimeoutError";
          timeoutErr.isTimeout = true;
          throw timeoutErr;
        }
        throw err;
      })
      .finally(() => {
        clearTimeout(timer);
        if (outerSignal) outerSignal.removeEventListener("abort", onOuterAbort);
      });
  }

  function buildBatchExtractionPrompt(mode, start, end) {
    const modeContext = mode === "dual"
      ? [
          "You are given TWO uploaded documents (PDF, page images, or OCR text):",
          "- DOCUMENT 1: QUESTION PAPER.",
          "- DOCUMENT 2: ANSWER KEY & EXPLANATIONS.",
          "Match every question in DOCUMENT 1 to its exact answer and explanation in DOCUMENT 2 by question number."
        ]
      : [
          "You are given ONE combined test booklet (PDF, page image, or OCR text) containing Questions and/or Answers & Explanations.",
          "Match every question to its exact answer and explanation by question number."
        ];

    return [
      ...modeContext,
      "",
      "LAYOUT RULE: Pages may be TWO-COLUMN Hindi or bilingual Indian exam books (UPSC / Vision IAS / State PCS). Read the LEFT column top-to-bottom completely, then the RIGHT column top-to-bottom. Do NOT skip any visible numbered MCQ or merge two questions together.",
      "",
      `Extract ONLY questions Q${start} through Q${end} (inclusive) that actually exist, in order.`,
      `- If the page shows unnumbered or differently numbered MCQs (for example a single photo showing Q15–Q20), STILL extract ALL visible MCQs cleanly in order.`,
      `- Keep multi-statement numbering (1., 2., 3.) inside the question string separated with \\n line breaks.`,
      `- Keep 4 clean option strings (no "(a)" / "A)" prefixes).`,
      `- Convert the answer key option to 0-based correctIndex (A=0, B=1, C=2, D=3). If no answer key is visible on the photo, infer the best factual answer index (0–3).`,
      `- Keep "explanation" strictly concise: ONLY 1–2 crisp sentences in Hindi (exam-focused, no long paragraphs).`,
      `- Only return [] if literally zero MCQs are visible.`,
      "",
      "Return strictly valid JSON array ONLY (no markdown fences, no commentary, no thinking tags). Each item:",
      `{ "id": "q${start}", "question": "...", "options": ["...","...","...","..."], "correctIndex": 0, "explanation": "..." }`
    ].join("\n");
  }

  function extractJsonText(rawText) {
    let cleaned = String(rawText || "")
      .replace(/<think>[\s\S]*?<\/think>/gi, "")
      .replace(/<reasoning>[\s\S]*?<\/reasoning>/gi, "")
      .trim();
    const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenceMatch) cleaned = fenceMatch[1].trim();
    // Fix common trailing comma glitches before ] or }
    cleaned = cleaned.replace(/,\s*([}\]])/g, "$1");
    return cleaned;
  }

  function recoverJsonObjectsFromText(text) {
    const objects = [];
    let depth = 0;
    let startIdx = -1;
    let inString = false;
    let escaped = false;

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (escaped) { escaped = false; continue; }
      if (ch === "\\" && inString) { escaped = true; continue; }
      if (ch === '"') { inString = !inString; continue; }
      if (inString) continue;
      if (ch === "{") {
        if (depth === 0) startIdx = i;
        depth += 1;
      } else if (ch === "}" && depth > 0) {
        depth -= 1;
        if (depth === 0 && startIdx >= 0) {
          const candidate = text.slice(startIdx, i + 1).replace(/,\s*([}\]])/g, "$1");
          try {
            const obj = JSON.parse(candidate);
            if (obj && typeof obj === "object") objects.push(obj);
          } catch (err) {
            // skip incomplete/malformed fragment
          }
          startIdx = -1;
        }
      }
    }
    return objects;
  }

  function normalizeExtractedCorrectIndex(item) {
    const raw = item.correctIndex !== undefined
      ? item.correctIndex
      : (item.correct_index !== undefined ? item.correct_index : (item.answer ?? item.ans ?? item.correct));
    if (Number.isInteger(raw) && raw >= 0 && raw <= 3) return raw;
    if (typeof raw === "string") {
      const t = raw.trim().replace(/[().]/g, "").toUpperCase();
      if (t === "A" || t === "0") return 0;
      if (t === "B" || t === "1") return 1;
      if (t === "C" || t === "2") return 2;
      if (t === "D" || t === "3") return 3;
      const n = parseInt(t, 10);
      if (Number.isInteger(n) && n >= 0 && n <= 3) return n;
      if (Number.isInteger(n) && n >= 1 && n <= 4) return n - 1;
    }
    const parsedInt = parseInt(raw, 10);
    return Number.isInteger(parsedInt) ? parsedInt : -1;
  }

  function parseBatchMcqs(rawText) {
    const jsonText = extractJsonText(rawText);
    let parsed = null;
    try {
      parsed = JSON.parse(jsonText);
    } catch (err) {
      // Recovery 1: slice from first '[' to last ']'
      const arrStart = jsonText.indexOf("[");
      const arrEnd = jsonText.lastIndexOf("]");
      if (arrStart >= 0 && arrEnd > arrStart) {
        try {
          parsed = JSON.parse(jsonText.slice(arrStart, arrEnd + 1));
        } catch (err2) {
          parsed = null;
        }
      }
      // Recovery 2: balanced-brace scan for complete MCQ objects in truncated JSON
      if (!parsed) {
        const recovered = recoverJsonObjectsFromText(jsonText).filter(
          (obj) => obj && (typeof obj.question === "string" || typeof obj.q === "string")
        );
        if (recovered.length > 0) {
          parsed = recovered;
        } else {
          throw new Error("Model returned malformed or truncated JSON for this batch.");
        }
      }
    }

    const items = Array.isArray(parsed)
      ? parsed
      : (parsed && Array.isArray(parsed.mcqs) ? parsed.mcqs
        : (parsed && Array.isArray(parsed.questions) ? parsed.questions
          : (parsed && typeof parsed.question === "string" ? [parsed] : null)));

    if (!items) {
      throw new Error("Unexpected response format from AI model (expected a JSON array of MCQs).");
    }

    if (items.length === 0) {
      return { valid: [], skipped: 0, wasEmpty: true };
    }

    const valid = [];
    let skipped = 0;

    items.forEach((item) => {
      if (!item || typeof item !== "object") {
        skipped += 1;
        return;
      }

      const rawId = typeof item.id === "string" || typeof item.id === "number"
        ? String(item.id).trim()
        : "";
      const question = typeof item.question === "string"
        ? item.question.trim()
        : (typeof item.q === "string" ? item.q.trim() : "");

      let rawOpts = Array.isArray(item.options)
        ? item.options
        : (Array.isArray(item.choices) ? item.choices : null);
      if (!rawOpts && (item.option_a || item.optionA || item.a)) {
        rawOpts = [
          item.option_a ?? item.optionA ?? item.a ?? "",
          item.option_b ?? item.optionB ?? item.b ?? "",
          item.option_c ?? item.optionC ?? item.c ?? "",
          item.option_d ?? item.optionD ?? item.d ?? ""
        ];
      }

      const options = Array.isArray(rawOpts)
        ? rawOpts.slice(0, 4).map((opt) => (typeof opt === "string" ? opt.trim() : String(opt ?? "").trim()))
        : [];
      const correctIndex = normalizeExtractedCorrectIndex(item);
      const explanation = typeof item.explanation === "string"
        ? item.explanation.trim()
        : (typeof item.exp === "string" ? item.exp.trim() : "");

      if (
        !question ||
        options.length !== 4 ||
        options.some((opt) => !opt) ||
        !Number.isInteger(correctIndex) ||
        correctIndex < 0 ||
        correctIndex > 3
      ) {
        skipped += 1;
        return;
      }

      valid.push({
        id: rawId || uid("mcq"),
        question,
        options,
        correctIndex,
        explanation
      });
    });

    return { valid, skipped, wasEmpty: valid.length === 0 && items.length === 0 };
  }

  async function callGeminiBatch({ apiKey, model, fallbackModel, preferOpenRouterOnFail, mode, remoteFiles, inlineParts, isHandwritten, start, end, signal, onStatus }) {
    const batchCount = Math.max(1, end - start + 1);
    const promptText = isHandwritten
      ? buildHandwrittenNotesPrompt(batchCount, start, end)
      : buildBatchExtractionPrompt(mode, start, end);
    const parts = isHandwritten && Array.isArray(inlineParts) && inlineParts.length > 0
      ? [{ text: promptText }, ...inlineParts]
      : (mode === "dual"
        ? [
            { text: "=== DOCUMENT 1: QUESTION PAPER PDF ===" },
            { file_data: { mime_type: remoteFiles.questions.mimeType, file_uri: remoteFiles.questions.uri } },
            { text: "=== DOCUMENT 2: ANSWER KEY & EXPLANATIONS PDF ===" },
            { file_data: { mime_type: remoteFiles.answers.mimeType, file_uri: remoteFiles.answers.uri } },
            { text: promptText }
          ]
        : [
            { text: promptText },
            { file_data: { mime_type: remoteFiles.combined.mimeType, file_uri: remoteFiles.combined.uri } }
          ]);

    const body = {
      contents: [{ parts }],
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              id: { type: "STRING" },
              question: { type: "STRING" },
              options: {
                type: "ARRAY",
                items: { type: "STRING" },
                minItems: 4,
                maxItems: 4
              },
              correctIndex: { type: "INTEGER" },
              explanation: { type: "STRING" }
            },
            required: ["id", "question", "options", "correctIndex", "explanation"]
          }
        },
        temperature: 0.1,
        maxOutputTokens: 16384
      }
    };

    const timeoutMs = GEMINI_TIMEOUT_MS; // 90s timeout for Gemini

    const runSingleRequest = async (targetModel) => {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      let response;
      try {
        response = await fetchWithTimeout(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body)
        }, timeoutMs, signal);
      } catch (err) {
        if (err && err.isTimeout) {
          throw err;
        }
        if (err && err.name === "AbortError") throw createAbortError();
        const netErr = new Error("Network or CORS error contacting Gemini API. Check your internet connection.");
        netErr.retryableNetwork = true;
        throw netErr;
      }

      let payload = null;
      try {
        payload = await response.json();
      } catch (err) {
        payload = null;
      }

      if (!response.ok) {
        const apiMsg = payload && payload.error && payload.error.message ? payload.error.message : `HTTP ${response.status}`;
        let httpErr;
        if (response.status === 429) {
          httpErr = new Error(
            `Quota exceeded (HTTP 429) on ${targetModel}. Stopped immediately (no auto-retry). Wait a minute, switch models in Settings, or check your Google AI Studio quota, then tap Resume.`
          );
        } else if (response.status === 503) {
          httpErr = new Error(`High demand (HTTP 503) on ${targetModel}: ${apiMsg}`);
        } else if (response.status === 400 && /api key/i.test(apiMsg)) {
          httpErr = new Error(`Invalid Gemini API key: ${apiMsg}`);
        } else if (response.status === 401 || response.status === 403) {
          httpErr = new Error(`Authentication failed (${response.status}): ${apiMsg}`);
        } else if (response.status === 404) {
          httpErr = new Error(`Model "${targetModel}" not found (HTTP 404). Choose another model in Settings.`);
        } else {
          httpErr = new Error(`Gemini API error (${response.status}) on ${targetModel}: ${apiMsg}`);
        }
        httpErr.status = response.status;
        throw httpErr;
      }

      const candidate = payload && Array.isArray(payload.candidates) ? payload.candidates[0] : null;
      const textPart = candidate && candidate.content && Array.isArray(candidate.content.parts)
        ? candidate.content.parts.find((p) => typeof p.text === "string" && p.text.trim())
        : null;

      if (!textPart) {
        const blockReason = payload && payload.promptFeedback && payload.promptFeedback.blockReason;
        if (blockReason) {
          throw new Error(`Request blocked by Gemini safety filter (${blockReason}).`);
        }
        throw new Error(`Gemini (${targetModel}) returned an empty response for Q${start}–${end}.`);
      }

      return textPart.text;
    };

    // Ensure live Gemini models are loaded if needed to pick a distinct fallback
    if (state.geminiLiveModels.length === 0) {
      state.geminiLiveModels = getCachedGeminiLiveModels();
    }
    const distinctFallback = pickDistinctGeminiFallback(model, fallbackModel);
    const hasDistinctFallback = Boolean(distinctFallback && distinctFallback !== model);

    const tryAlternateOrFailover = async (primaryErr) => {
      if (hasDistinctFallback) {
        if (typeof onStatus === "function") {
          onStatus(`HTTP ${primaryErr.status || "error"} on ${model} — switching Q${start}–${end} to ${distinctFallback}...`);
        }
        try {
          const fbText = await runSingleRequest(distinctFallback);
          return { text: fbText, usedModel: distinctFallback, usedFallback: true };
        } catch (fbErr) {
          if (fbErr && fbErr.name === "AbortError") throw fbErr;
          if (preferOpenRouterOnFail) {
            fbErr.switchToOpenRouter = true;
          }
          throw fbErr;
        }
      }
      if (preferOpenRouterOnFail) {
        primaryErr.switchToOpenRouter = true;
      }
      throw primaryErr;
    };

    // Attempt 1 on primary model
    try {
      const text = await runSingleRequest(model);
      return { text, usedModel: model, usedFallback: false };
    } catch (err) {
      if (err && err.name === "AbortError") throw err;

      // HTTP 503: Wait 4s, retry Primary once, then switch to distinct alternate Gemini model -> OpenRouter Vision
      if (err.status === 503) {
        await waitWithCountdown(4, (rem) => {
          if (typeof onStatus === "function") {
            onStatus(`Gemini busy (503) — retrying ${model} in ${rem}s...`);
          }
        }, signal);
        try {
          const retryText = await runSingleRequest(model);
          return { text: retryText, usedModel: model, usedFallback: false };
        } catch (retryErr) {
          if (retryErr && retryErr.name === "AbortError") throw retryErr;
          return tryAlternateOrFailover(retryErr);
        }
      }

      // HTTP 429 or 404 (retired/unavailable model): jump straight to distinct alternate Gemini model -> OpenRouter Vision
      if (err.status === 429 || err.status === 404 || err.status === 422 || err.status === 500 || err.status === 502) {
        if (err.status === 429) setGeminiCooldown();
        return tryAlternateOrFailover(err);
      }

      // Timeout: set cooldown and try alternate / OpenRouter Vision
      if (err.isTimeout) {
        setGeminiCooldown();
        return tryAlternateOrFailover(err);
      }

      // Transient network error: switch to OpenRouter immediately if available
      if (err.retryableNetwork && preferOpenRouterOnFail) {
        err.switchToOpenRouter = true;
        throw err;
      }

      throw err;
    }
  }

  function saveMergedMcqsToDeck(targetDeck, incomingMcqs) {
    const existingIds = new Set(targetDeck.mcqs.map((m) => m.id));
    const existingQuestions = new Set(
      targetDeck.mcqs.map((m) => m.question.trim().toLowerCase())
    );
    let added = 0;
    let duplicates = 0;
    const addedIds = [];

    incomingMcqs.forEach((rawMcq) => {
      const normalized = normalizeImportedMcq(rawMcq);
      if (!normalized) return;
      const questionKey = normalized.question.trim().toLowerCase();
      if (existingQuestions.has(questionKey)) {
        duplicates += 1;
        return;
      }

      // Preserve Gemini question-number id when unique within this deck; otherwise ensure uniqueness
      let finalId = normalized.id;
      if (!finalId || existingIds.has(finalId)) {
        finalId = uid("mcq");
      }

      existingIds.add(finalId);
      existingQuestions.add(questionKey);
      targetDeck.mcqs.push({
        id: finalId,
        question: normalized.question,
        options: normalized.options,
        correctIndex: normalized.correctIndex,
        explanation: normalized.explanation || ""
      });
      addedIds.push(finalId);
      added += 1;
    });

    saveDecks();
    return { added, duplicates, addedIds };
  }

  function ensureTargetDeckForSession(session) {
    if (session.targetDeckId) {
      const existing = state.decks.find((d) => d.id === session.targetDeckId);
      if (existing) return existing;
    }

    let targetDeck;
    if (session.selectedDeckValue === "__new__") {
      targetDeck = {
        id: uid("deck"),
        title: session.newDeckTitle,
        category: "PDF Import",
        icon: session.mode === "dual" ? "📚" : "📄",
        color: "#0ea5e9",
        description: session.deckDescription,
        bestScore: null,
        createdAt: Date.now(),
        flashcards: [],
        mcqs: []
      };
      state.decks.unshift(targetDeck);
      session.targetDeckId = targetDeck.id;
      session.createdNewDeck = true;

      const opt = document.createElement("option");
      opt.value = targetDeck.id;
      opt.textContent = `${targetDeck.icon} ${targetDeck.title}`;
      el.pdfTargetDeckSelect.insertBefore(opt, el.pdfTargetDeckSelect.firstChild);
      el.pdfTargetDeckSelect.value = targetDeck.id;
      session.signature = buildPdfSessionSignature();
      toggleNewDeckGroup();
    } else {
      targetDeck = state.decks.find((d) => d.id === session.selectedDeckValue);
      if (targetDeck) session.targetDeckId = targetDeck.id;
    }

    return targetDeck || null;
  }

  function refreshAppAfterDeckUpdate(targetDeck) {
    if (!targetDeck) return;
    if (state.activeDeckId === targetDeck.id) {
      renderDeckHeader();
      if (state.activeMode === "quiz") renderQuizStart();
      if (state.activeMode === "manage") renderManageMode();
    } else if (!state.activeDeckId) {
      renderHome();
    }
  }

  // --------------------------------------------------------------------------
  // Lazy pdf.js Loader + Live Timer + Image/PDF Page Rendering
  // --------------------------------------------------------------------------
  function startPdfElapsedTimer() {
    stopPdfElapsedTimer();
    state.pdfStartTimeMs = Date.now();
    el.pdfBatchElapsedLabel.textContent = "0.0s";
    el.pdfBatchElapsedLabel.classList.remove("hidden");
    state.pdfElapsedTimerId = setInterval(() => {
      const elapsed = (Date.now() - state.pdfStartTimeMs) / 1000;
      el.pdfBatchElapsedLabel.textContent = `${elapsed.toFixed(1)}s`;
    }, 200);
  }

  function stopPdfElapsedTimer() {
    if (state.pdfElapsedTimerId !== null) {
      clearInterval(state.pdfElapsedTimerId);
      state.pdfElapsedTimerId = null;
    }
  }

  const loadedScripts = new Map();

  function loadScriptOnce(src) {
    if (loadedScripts.has(src)) return loadedScripts.get(src);
    const promise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        loadedScripts.delete(src);
        reject(new Error(`Failed to load ${src}. Connect to the internet once to cache it.`));
      };
      document.head.appendChild(script);
    });
    loadedScripts.set(src, promise);
    return promise;
  }

  async function ensurePdfJs(onStatus) {
    if (window.pdfjsLib) return window.pdfjsLib;
    if (typeof onStatus === "function") onStatus("Loading pdf.js renderer...");
    await loadScriptOnce(PDFJS_CDN_URL);
    if (!window.pdfjsLib) throw new Error("pdf.js failed to initialize.");
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_CDN_URL;
    return window.pdfjsLib;
  }

  function applyHighContrastGrayscale(canvas) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imgData.data;
    // Slight contrast boost improves ML Kit Devanagari OCR clarity on scanned exam booklets
    const contrast = 1.28;
    for (let i = 0; i < data.length; i += 4) {
      const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      let adjusted = (gray - 128) * contrast + 128;
      if (adjusted < 0) adjusted = 0;
      if (adjusted > 255) adjusted = 255;
      data[i] = adjusted;
      data[i + 1] = adjusted;
      data[i + 2] = adjusted;
    }
    ctx.putImageData(imgData, 0, 0);
  }

  function sliceCanvasRegion(sourceCanvas, x, y, w, h) {
    const out = document.createElement("canvas");
    out.width = Math.max(1, Math.round(w));
    out.height = Math.max(1, Math.round(h));
    const ctx = out.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(sourceCanvas, x, y, w, h, 0, 0, out.width, out.height);
    return out;
  }

  async function renderPdfPageToCanvas(pdfDoc, pageNum, maxWidth = 2000, highContrast = false, minScale = 0) {
    const page = await pdfDoc.getPage(pageNum);
    const baseViewport = page.getViewport({ scale: 1 });
    const widthScale = maxWidth / Math.max(1, baseViewport.width);
    const targetScale = minScale > 0
      ? Math.max(minScale, Math.min(widthScale, 3.2))
      : Math.min(2.4, widthScale);
    const viewport = page.getViewport({ scale: targetScale });

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvasContext: ctx, viewport }).promise;
    if (highContrast) applyHighContrastGrayscale(canvas);
    return canvas;
  }

  function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error(`Failed to read "${file.name}".`));
      reader.readAsDataURL(file);
    });
  }

  async function renderFileToJpegDataUrls(file, { maxWidth = 1280, quality = 0.72, maxPages = 16, onStatus, signal } = {}) {
    if (!file) return [];
    const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
    if (!isPdf) {
      const { file: compressed } = await compressImageIfNeeded(file, maxWidth, quality);
      const dataUrl = await fileToDataUrl(compressed);
      return [dataUrl];
    }

    const pdfjsLib = await ensurePdfJs(onStatus);
    const arrayBuffer = await file.arrayBuffer();
    const pdfDoc = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const totalToRender = Math.min(pdfDoc.numPages, maxPages);
    const urls = [];

    for (let p = 1; p <= totalToRender; p++) {
      if (signal && signal.aborted) throw createAbortError();
      if (typeof onStatus === "function") {
        onStatus(`Rendering "${file.name}" page ${p} of ${totalToRender} to JPEG for OpenRouter...`);
      }
      const canvas = await renderPdfPageToCanvas(pdfDoc, p, maxWidth, false);
      urls.push(canvas.toDataURL("image/jpeg", quality));
    }
    return urls;
  }

  // --------------------------------------------------------------------------
  // Smart Hybrid PDF Reader (pdf.js Unicode Fast-Path + Native ML Kit OCR)
  // --------------------------------------------------------------------------
  function normalizeOcrDigitsAndText(raw) {
    const devanagariDigits = "०१२३४५६७८९";
    let text = String(raw || "").replace(/[०-९]/g, (d) => String(devanagariDigits.indexOf(d)));
    text = text
      .replace(/\r\n?/g, "\n")
      .replace(/[“”]/g, '"')
      .replace(/[‘’]/g, "'")
      .replace(/[–—]/g, "-")
      .replace(/\u00a0/g, " ");
    return text;
  }

  function extractAnswerKeyAndExplanations(text) {
    const answersMap = new Map();
    const explanationsMap = new Map();
    const letterToIdx = { a: 0, b: 1, c: 2, d: 3, "क": 0, "ख": 1, "ग": 2, "घ": 3 };

    const normalized = normalizeOcrDigitsAndText(text);

    // 1. Compact answer table entries: "1. (a)", "1 (b)", "Q.1 - C", "12: d"
    const tableRe = /(?:^|[\s,;])(?:Q\.?\s*)?(\d{1,3})\s*[.):-]?\s*\(?([a-dA-Dकखगघ])\)?(?=\s|$|[,;.]|\n)/gm;
    let m;
    while ((m = tableRe.exec(normalized)) !== null) {
      const qNum = parseInt(m[1], 10);
      const ansChar = m[2].toLowerCase();
      if (qNum >= 1 && qNum <= 500 && ansChar in letterToIdx && !answersMap.has(qNum)) {
        answersMap.set(qNum, letterToIdx[ansChar]);
      }
    }

    // 2. Explanation blocks: "1. (b) ... Exp: ..." or "Q1. Ans: (c) Explanation: ..."
    const lines = normalized.split("\n");
    let currentQ = null;
    let collectingExp = false;
    let expBuffer = [];

    const flushExp = () => {
      if (currentQ !== null && expBuffer.length > 0) {
        const cleaned = expBuffer.join(" ").replace(/\s+/g, " ").trim();
        if (cleaned.length > 5 && !explanationsMap.has(currentQ)) {
          explanationsMap.set(currentQ, cleaned.slice(0, 600));
        }
      }
      expBuffer = [];
      collectingExp = false;
    };

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;

      const blockStart = line.match(/^(?:Q\.?\s*|प्रश्न\s*)?(\d{1,3})\s*[.):।-]\s*(?:\(?([a-dA-Dकखगघ])\)?)?(.*)/);
      if (blockStart) {
        const maybeNum = parseInt(blockStart[1], 10);
        if (maybeNum >= 1 && maybeNum <= 500 && (blockStart[2] || /ans|answer|exp|explanation|sol|व्याख्या|उत्तर/i.test(line))) {
          flushExp();
          currentQ = maybeNum;
          if (blockStart[2]) {
            const idx = letterToIdx[blockStart[2].toLowerCase()];
            if (idx !== undefined) answersMap.set(currentQ, idx);
          }
          const ansInline = line.match(/(?:ans|answer|उत्तर)\s*[:.-]?\s*\(?([a-dA-Dकखगघ])\)?/i);
          if (ansInline) {
            const idx = letterToIdx[ansInline[1].toLowerCase()];
            if (idx !== undefined) answersMap.set(currentQ, idx);
          }
          const expInline = line.match(/(?:exp(?:lanation)?|sol(?:ution)?|व्याख्या)\s*[:.-]?\s*(.+)/i);
          if (expInline) {
            collectingExp = true;
            expBuffer.push(expInline[1]);
          } else {
            collectingExp = true;
          }
          continue;
        }
      }

      const ansOnly = line.match(/^(?:ans|answer|correct|उत्तर)\s*[:.-]?\s*\(?([a-dA-Dकखगघ])\)?/i);
      if (ansOnly && currentQ !== null) {
        const idx = letterToIdx[ansOnly[1].toLowerCase()];
        if (idx !== undefined) answersMap.set(currentQ, idx);
        continue;
      }

      if (collectingExp && currentQ !== null) {
        expBuffer.push(line);
      }
    }
    flushExp();

    return { answersMap, explanationsMap };
  }

  function stripExamWatermarks(text) {
    const rawLines = String(text || "").split("\n");
    const cleanedLines = [];

    const watermarkLineRe = /^(?:https?:\/\/)?(?:www\.)?(?:visionias\.in|drishtiias\.com|insightsonindia\.com|forumias\.com|vajiramandravi\.com)\b.*$/i;
    const copyrightLineRe = /^©\s*(?:vision\s*ias|drishti\s*ias|insights\s*ias|forum\s*ias|\d{4}).*$/i;
    const headerFooterCodeRe = /^(?:test\s*booklet(?:\s*series)?|test\s*(?:no\.?|code)|booklet\s*(?:series|code)|series\s*[-:]?\s*[a-d]|pt\s*[-–]?\s*20\d{2}|csat\s*[-–]?\s*20\d{2}|do\s*not\s*open\s*this\s*test\s*booklet|all\s*rights\s*reserved|p\.?\s*t\.?\s*o\.?|page\s*\d+(?:\s*(?:of|\/)\s*\d+)?)\b.*$/i;
    const standalonePageNumRe = /^[-|[\](\s]*\d{1,3}(?:\s*(?:\/|of)\s*\d{1,3})?[-|[\])\s]*$/i;

    for (const rawLine of rawLines) {
      let line = rawLine;

      // Strip inline coaching watermarks / copyright notices while keeping surrounding content
      line = line
        .replace(/(?:https?:\/\/)?(?:www\.)?visionias\.in\b/gi, "")
        .replace(/©\s*\d{0,4}\s*vision\s*ias(?:\s*all\s*rights\s*reserved)?\.?/gi, "")
        .replace(/\bvision\s*ias\b(?:\s*\|\s*[^|\n]*)?/gi, "")
        .replace(/\b\d{1,3}\s*(?:www\.)?visionias\.in\b/gi, "")
        .replace(/[ \t]{2,}/g, " ")
        .trim();

      if (!line) continue;
      if (watermarkLineRe.test(line)) continue;
      if (copyrightLineRe.test(line)) continue;
      if (headerFooterCodeRe.test(line)) continue;
      if (standalonePageNumRe.test(line)) continue;

      cleanedLines.push(line);
    }

    return cleanedLines.join("\n");
  }

  function formatQuestionStatements(rawQuestion) {
    let q = String(rawQuestion || "")
      .replace(/\r\n?/g, "\n")
      .replace(/[ \t]+/g, " ")
      .replace(/ *\n */g, "\n")
      .trim();

    // Put UPSC-style numbered statements (1., 2., 3., 4.) on clean separate lines
    q = q.replace(/([^\n])(\s+)([1-6]\s*[.)]\s+(?=[\u0900-\u097FA-Za-z"'"‘“]))/g, (match, prev, _sp, stmt) => {
      // Avoid breaking numbers like "अनुच्छेद 2." or "भाग 1." mid-phrase only when preceded by colon/sentence end/statement
      if (/[:।?;]/.test(prev) || /^\s*[1-6]/.test(prev)) {
        return `${prev}\n${stmt}`;
      }
      return `${prev}\n${stmt}`;
    });

    // Keep trailing "निम्नलिखित कथनों..." / "Which of the statements..." on its own line
    q = q.replace(/([^\n])\s+((?:Which of the (?:above|statements)|उपर्युक्त|उपरोक्त|नीचे दिए गए)(?=[\s.,:।]|$))/gi, "$1\n$2");

    return q.replace(/\n{3,}/g, "\n\n").trim();
  }

  function findOptionMatchesInText(text, pattern) {
    const matches = [];
    let m;
    pattern.regex.lastIndex = 0;
    while ((m = pattern.regex.exec(text)) !== null) {
      const ch = (m[1] || m[2] || "").toLowerCase();
      const idx = pattern.map[ch];
      if (idx === undefined) continue;
      // Offset past leading delimiter character if matched
      const fullMatch = m[0];
      const leadDelim = /^[\s।,;]/.test(fullMatch) ? 1 : 0;
      matches.push({
        idx,
        start: m.index + leadDelim,
        end: m.index + fullMatch.length
      });
    }
    return matches;
  }

  function findOrderedOptionSequence(text, preferFirst = false) {
    // Tolerant option patterns: (a), a), (a , (b), b), (b , (c), c), (c , (d), d), (d
    // Plus Hindi (क)/(ख)/(ग)/(घ)
    const optionPatterns = [
      {
        key: "latinTolerant",
        regex: /(?:^|[\s।,;])(?:\(\s*([a-dA-D])\s*\)?|([a-dA-D])\s*\))\s+/g,
        map: { a: 0, b: 1, c: 2, d: 3 }
      },
      {
        key: "latinStrict",
        regex: /(?:^|[\s।,;])\(\s*([a-dA-D])\s*\)\s*/g,
        map: { a: 0, b: 1, c: 2, d: 3 }
      },
      {
        key: "latinDot",
        regex: /(?:^|\n)\s*([a-dA-D])\s*\.\s+/g,
        map: { a: 0, b: 1, c: 2, d: 3 }
      },
      {
        key: "hindi",
        regex: /(?:^|[\s।,;])(?:\(\s*([कखगघ])\s*\)?|([कखगघ])\s*\))\s*/g,
        map: { "क": 0, "ख": 1, "ग": 2, "घ": 3 }
      }
    ];

    for (const pattern of optionPatterns) {
      const matches = findOptionMatchesInText(text, pattern);
      if (matches.length < 4) continue;

      if (preferFirst) {
        // Strict forward scan a -> b -> c -> d (best for sequential splitting!)
        for (let i = 0; i < matches.length; i++) {
          if (matches[i].idx !== 0) continue;
          const m0 = matches[i];
          const m1 = matches.find((x, j) => j > i && x.idx === 1);
          if (!m1) continue;
          const j1 = matches.indexOf(m1);
          const m2 = matches.find((x, j) => j > j1 && x.idx === 2);
          if (!m2) continue;
          const j2 = matches.indexOf(m2);
          const m3 = matches.find((x, j) => j > j2 && x.idx === 3);
          if (!m3) continue;
          return [m0, m1, m2, m3];
        }
      } else {
        // Strict backward scan picking the final valid a -> b -> c -> d set in the block
        for (let i = matches.length - 1; i >= 0; i--) {
          if (matches[i].idx !== 3) continue;
          const m3 = matches[i];
          let m2 = null;
          let j2 = -1;
          for (let j = i - 1; j >= 0; j--) {
            if (matches[j].idx === 2) { m2 = matches[j]; j2 = j; break; }
          }
          if (!m2) continue;
          let m1 = null;
          let j1 = -1;
          for (let j = j2 - 1; j >= 0; j--) {
            if (matches[j].idx === 1) { m1 = matches[j]; j1 = j; break; }
          }
          if (!m1) continue;
          let m0 = null;
          for (let j = j1 - 1; j >= 0; j--) {
            if (matches[j].idx === 0) { m0 = matches[j]; break; }
          }
          if (!m0) continue;
          return [m0, m1, m2, m3];
        }
      }
    }

    return null;
  }

  function trimOptionDTrailingArtifacts(optDText, nextExpectedQ) {
    let text = String(optDText || "");

    // 1. Cut off at next expected question number (even mid-line!) if present
    if (Number.isInteger(nextExpectedQ) && nextExpectedQ > 0) {
      const candidates = [nextExpectedQ, nextExpectedQ + 1];
      const nextQRe = new RegExp(
        `(?:^|[\\s।,;])(?:Q\\.?\\s*|प्रश्न\\s*)?(?:${candidates.join("|")})\\s*[.)]\\s*(?=[\\u0900-\\u097FA-Za-z"'“‘])`,
        "i"
      );
      const hit = nextQRe.exec(text);
      if (hit && hit.index > 0) {
        text = text.slice(0, hit.index);
      }
    }

    // 2. Cut off at embedded coaching watermarks, booklet headers, or inline answers
    text = text.replace(
      /(?:https?:\/\/)?(?:www\.)?visionias\.in[\s\S]*$/i,
      ""
    );
    text = text.replace(/©\s*\d{0,4}\s*vision\s*ias[\s\S]*$/i, "");
    text = text.replace(/\b(?:TEST\s*BOOKLET|DO\s*NOT\s*OPEN|P\.?\s*T\.?\s*O\.?|ALL\s*RIGHTS\s*RESERVED)[\s\S]*$/i, "");
    text = text.replace(/(?:^|\s)(?:Ans(?:wer)?|उत्तर)\s*[:.-]\s*\(?[a-dA-Dकखगघ]\)?[\s\S]*$/i, "");

    // 3. Remove trailing standalone page numbers after purna viram / punctuation
    text = text.replace(/\s+\d{1,3}\s*$/, (m) => {
      // Preserve legitimate option numbers like "1, 2 और 3", "न तो 1, न ही 2", "neither 1 nor 2", "केवल 1"
      const prefix = text.slice(0, text.length - m.length);
      if (/(?:और|एवं|तथा|ही|न|ना|तो|या|and|or|nor|neither|only|both|,)\s*$/i.test(prefix)) return m;
      if (/(?:केवल|दोनों|सभी|अनुच्छेद|article|भाग|part|वर्ष|year|धारा|section|कथन)\s*$/i.test(prefix)) return m;
      return "";
    });

    return text.replace(/\s+/g, " ").trim();
  }

  function splitOptionsFromBlock(blockText, nextExpectedQ = null) {
    const chosen = findOrderedOptionSequence(blockText, true) || findOrderedOptionSequence(blockText, false);
    if (!chosen) return null;

    const rawQuestion = blockText.slice(0, chosen[0].start);
    const question = formatQuestionStatements(rawQuestion);
    const rawOptA = blockText.slice(chosen[0].end, chosen[1].start);
    const rawOptB = blockText.slice(chosen[1].end, chosen[2].start);
    const rawOptC = blockText.slice(chosen[2].end, chosen[3].start);
    const rawOptD = blockText.slice(chosen[3].end);

    const options = [
      rawOptA.replace(/\s+/g, " ").trim(),
      rawOptB.replace(/\s+/g, " ").trim(),
      rawOptC.replace(/\s+/g, " ").trim(),
      trimOptionDTrailingArtifacts(rawOptD, nextExpectedQ)
    ];

    if (question && options.every((o) => o.length > 0)) {
      return { question, options };
    }
    return null;
  }

  function splitTextIntoSequentialQuestionBlocks(questionSection) {
    const text = stripExamWatermarks(normalizeOcrDigitsAndText(questionSection));
    const blocks = [];

    // Locate the very first numbered question start (line start or after whitespace)
    const firstQRe = /(?:^|\n)\s*(?:Q\.?\s*|प्रश्न\s*)?(\d{1,3})\s*[.)]\s+(?=[\u0900-\u097FA-Za-z"'“‘])/g;
    const firstMatch = firstQRe.exec(text);
    if (!firstMatch) return blocks;

    let currentQ = parseInt(firstMatch[1], 10);
    let cursor = firstMatch.index + firstMatch[0].length;

    while (cursor < text.length) {
      const remaining = text.slice(cursor);
      const expectedQ = currentQ + 1;

      // Step 1: Locate tolerant options (a) -> (b) -> (c) -> (d) inside the current question
      const optSeq = findOrderedOptionSequence(remaining, true);
      const searchFrom = optSeq ? optSeq[3].end : 0;

      let nextStartInRemaining = -1;
      let nextBodyOffsetInRemaining = -1;
      let nextQNum = null;

      // Step 2: Once Option D is seen, look for expectedQ (or expectedQ + 1) ANYWHERE — even MID-LINE!
      if (optSeq) {
        const afterD = remaining.slice(searchFrom);
        const candidates = [expectedQ, expectedQ + 1];
        const midLineNextRe = new RegExp(
          `(?:^|[\\s।,;])(?:Q\\.?\\s*|प्रश्न\\s*)?(${candidates.join("|")})\\s*[.)]\\s*(?=[\\u0900-\\u097FA-Za-z"'“‘])`,
          "g"
        );
        const nextMatch = midLineNextRe.exec(afterD);
        if (nextMatch) {
          const full = nextMatch[0];
          const leadDelim = /^[\s।,;]/.test(full) ? 1 : 0;
          nextStartInRemaining = searchFrom + nextMatch.index + leadDelim;
          nextBodyOffsetInRemaining = searchFrom + nextMatch.index + full.length;
          nextQNum = parseInt(nextMatch[1], 10);
        }
      }

      // Fallback if Option D itself was missing/garbled: only split on expectedQ at a clean line start
      if (nextStartInRemaining === -1) {
        const fallbackCandidates = [expectedQ, expectedQ + 1];
        const lineNextRe = new RegExp(
          `(?:\\n)\\s*(?:Q\\.?\\s*|प्रश्न\\s*)?(${fallbackCandidates.join("|")})\\s*[.)]\\s+(?=[\\u0900-\\u097FA-Za-z"'“‘])`,
          "g"
        );
        const fallbackMatch = lineNextRe.exec(remaining);
        if (fallbackMatch) {
          nextStartInRemaining = fallbackMatch.index;
          nextBodyOffsetInRemaining = fallbackMatch.index + fallbackMatch[0].length;
          nextQNum = parseInt(fallbackMatch[1], 10);
        }
      }

      if (nextStartInRemaining !== -1 && nextQNum !== null) {
        const blockBody = remaining.slice(0, nextStartInRemaining).trim();
        if (blockBody) {
          blocks.push({ qNum: currentQ, text: blockBody, nextExpectedQ: nextQNum });
        }
        currentQ = nextQNum;
        cursor += nextBodyOffsetInRemaining;
      } else {
        const blockBody = remaining.trim();
        if (blockBody) {
          blocks.push({ qNum: currentQ, text: blockBody, nextExpectedQ: expectedQ });
        }
        break;
      }
    }

    return blocks;
  }

  function parseExamOcrText(combinedText, separateAnswerText = "") {
    const cleanMain = stripExamWatermarks(normalizeOcrDigitsAndText(combinedText));
    let questionSection = cleanMain;
    let answerSection = separateAnswerText
      ? stripExamWatermarks(normalizeOcrDigitsAndText(separateAnswerText))
      : "";

    // In Single PDF Mode, split at common Answer Key / Solutions header if found
    if (!answerSection) {
      const splitMatch = cleanMain.search(/(?:^|\n)\s*(?:ANSWER\s*KEY|ANSWERS?\s*(?:&|AND)\s*EXPLANATIONS?|HINTS?\s*(?:&|AND)\s*SOLUTIONS?|उत्तर\s*कुंजी|व्याख्यात्मक\s*उत्तर)\b/i);
      if (splitMatch > 80) {
        questionSection = cleanMain.slice(0, splitMatch);
        answerSection = cleanMain.slice(splitMatch);
      }
    }

    const { answersMap, explanationsMap } = extractAnswerKeyAndExplanations(answerSection);
    const blocks = splitTextIntoSequentialQuestionBlocks(questionSection);

    const parsed = [];
    let matchedAnswers = 0;

    blocks.forEach((blk) => {
      const split = splitOptionsFromBlock(blk.text, blk.nextExpectedQ);
      if (!split) return;

      const hasAnswer = answersMap.has(blk.qNum);
      if (hasAnswer) matchedAnswers += 1;

      const correctIndex = hasAnswer ? answersMap.get(blk.qNum) : 0;
      const explanation = explanationsMap.get(blk.qNum) || "";

      parsed.push({
        id: `ocr-q${blk.qNum}`,
        question: split.question,
        options: split.options,
        correctIndex,
        explanation
      });
    });

    return { mcqs: parsed, matchedAnswers };
  }

  function isCleanPdfUnicodeText(rawText) {
    const trimmed = String(rawText || "").replace(/\s+/g, " ").trim();
    if (trimmed.length < 40) return false;

    // Broken replacement characters, Private Use Area glyphs, or (cid:XX) codes
    if (/\uFFFD/.test(trimmed)) return false;
    if (/[\uE000-\uF8FF]/.test(trimmed)) return false;
    if (/\(cid:\d+\)/i.test(trimmed)) return false;

    // Check high density of legacy KrutiDev/DevLys ASCII-hacked Hindi patterns when no Devanagari Unicode is present
    const hasDevanagari = /[\u0900-\u097F]/.test(trimmed);
    if (!hasDevanagari) {
      const legacyHits = (trimmed.match(/(?:^|\s)(?:fdlh|dks|vkfn|dk;Z|gSA|esa|gS|osQ|;k|iz[a-z]{2,})(?=\s|[.,;]|$)/g) || []).length;
      if (legacyHits >= 3) return false;
    }

    // Reject control/unprintable garbage characters (> 2% ratio)
    const weirdCount = (trimmed.match(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g) || []).length;
    if (weirdCount / trimmed.length > 0.02) return false;

    return true;
  }

  function groupTextItemsIntoLines(items) {
    if (!items.length) return [];
    // Sort top-to-bottom (PDF y increases upward, so sort y desc), then x asc
    const sorted = [...items].sort((a, b) => {
      if (Math.abs(a.y - b.y) > 4.5) return b.y - a.y;
      return a.x - b.x;
    });

    const lines = [];
    sorted.forEach((item) => {
      const last = lines[lines.length - 1];
      if (!last || Math.abs(last.y - item.y) > 4.5) {
        lines.push({ y: item.y, parts: [item] });
      } else {
        last.parts.push(item);
      }
    });

    return lines.map((ln) => {
      ln.parts.sort((a, b) => a.x - b.x);
      return ln.parts.map((p) => p.str).join(" ").replace(/\s+/g, " ").trim();
    }).filter(Boolean);
  }

  function extractPdfTextItemsOrdered(textContent, pageWidth, twoColumn) {
    const items = (textContent && Array.isArray(textContent.items) ? textContent.items : [])
      .filter((it) => typeof it.str === "string" && it.str.trim().length > 0)
      .map((it) => ({
        str: it.str,
        x: it.transform ? it.transform[4] : 0,
        y: it.transform ? it.transform[5] : 0,
        w: it.width || 0
      }));

    if (items.length === 0) return "";
    if (!twoColumn) {
      return groupTextItemsIntoLines(items).join("\n");
    }

    const midX = pageWidth * 0.5;
    const wideHeaders = [];
    const leftItems = [];
    const rightItems = [];

    items.forEach((it) => {
      // Treat wide centered spans crossing the midline as header/footer items
      if (it.x < pageWidth * 0.4 && it.x + it.w > pageWidth * 0.6) {
        wideHeaders.push(it);
      } else if (it.x < midX) {
        leftItems.push(it);
      } else {
        rightItems.push(it);
      }
    });

    // If nearly all text is in one column, keep simple top-to-bottom reading order
    if (rightItems.length < 4 || leftItems.length < 4) {
      return groupTextItemsIntoLines(items).join("\n");
    }

    const topLines = groupTextItemsIntoLines(wideHeaders.filter((i) => i.y > 0));
    const leftLines = groupTextItemsIntoLines(leftItems);
    const rightLines = groupTextItemsIntoLines(rightItems);
    return [...topLines, ...leftLines, ...rightLines].join("\n");
  }

  function sortOcrBlocksReadingOrder(blocks, imageWidth, twoColumn) {
    if (!Array.isArray(blocks) || blocks.length === 0) return "";

    const extractBlockText = (b) => {
      if (Array.isArray(b.lines) && b.lines.length > 0) {
        const sortedLines = [...b.lines]
          .filter((ln) => ln && typeof ln.text === "string" && ln.text.trim().length > 0)
          .sort((a, c) => ((Number(a.y) || 0) - (Number(c.y) || 0)) || ((Number(a.x) || 0) - (Number(c.x) || 0)));
        if (sortedLines.length > 0) {
          return sortedLines.map((ln) => ln.text.trim()).join("\n");
        }
      }
      return typeof b.text === "string" ? b.text.trim() : "";
    };

    const normalized = blocks
      .map((b) => {
        if (!b) return null;
        const text = extractBlockText(b);
        if (!text) return null;
        return {
          text,
          x: Number(b.x) || 0,
          y: Number(b.y) || 0,
          width: Number(b.width) || 0,
          height: Number(b.height) || 0
        };
      })
      .filter(Boolean);

    if (normalized.length === 0) return "";

    const sortTopToBottom = (list) => list.sort((a, b) => {
      if (Math.abs(a.y - b.y) > 14) return a.y - b.y;
      return a.x - b.x;
    });

    if (!twoColumn || !imageWidth) {
      return sortTopToBottom(normalized).map((b) => b.text).join("\n");
    }

    const midX = imageWidth * 0.5;
    const spanning = [];
    const leftCol = [];
    const rightCol = [];

    normalized.forEach((b) => {
      const spansMidline = b.x < imageWidth * 0.36 && b.x + b.width > imageWidth * 0.64;
      if (spansMidline) {
        spanning.push(b);
      } else {
        const centerX = b.x + b.width * 0.5;
        if (centerX < midX) {
          leftCol.push(b);
        } else {
          rightCol.push(b);
        }
      }
    });

    // Auto-detect whether this page is actually 2-column (blocks on both sides of pageWidth / 2)
    const isActuallyTwoColumn = leftCol.length >= 2 && rightCol.length >= 2;
    if (!isActuallyTwoColumn) {
      return sortTopToBottom(normalized).map((b) => b.text).join("\n");
    }

    const colTopY = Math.min(
      ...leftCol.map((b) => b.y),
      ...rightCol.map((b) => b.y)
    );
    const colBottomY = Math.max(
      ...leftCol.map((b) => b.y + b.height),
      ...rightCol.map((b) => b.y + b.height)
    );

    const topHeaders = [];
    const midSpanning = [];
    const bottomFooters = [];

    spanning.forEach((b) => {
      const centerY = b.y + b.height * 0.5;
      if (centerY <= colTopY + 12) {
        topHeaders.push(b);
      } else if (centerY >= colBottomY - 12) {
        bottomFooters.push(b);
      } else {
        midSpanning.push(b);
      }
    });

    sortTopToBottom(topHeaders);
    sortTopToBottom(midSpanning);
    sortTopToBottom(leftCol);
    sortTopToBottom(rightCol);
    sortTopToBottom(bottomFooters);

    return [...topHeaders, ...leftCol, ...midSpanning, ...rightCol, ...bottomFooters]
      .map((b) => b.text)
      .join("\n");
  }

  function getNativeOcrPlugin() {
    return window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.NativeOcr
      ? window.Capacitor.Plugins.NativeOcr
      : null;
  }

  async function callNativeMlKitOcr(canvas, twoColumn, signal, jpegQuality = 0.92) {
    if (signal && signal.aborted) throw createAbortError();
    const nativeOcr = getNativeOcrPlugin();
    if (!nativeOcr || typeof nativeOcr.recognizeBase64 !== "function") {
      throw new Error(
        "Native Google ML Kit OCR requires the Android app (APK). In a desktop browser, please switch to AI Mode."
      );
    }

    const dataUrl = canvas.toDataURL("image/jpeg", jpegQuality);
    const res = await nativeOcr.recognizeBase64({ base64Image: dataUrl });
    if (signal && signal.aborted) throw createAbortError();

    if (res && Array.isArray(res.blocks) && res.blocks.length > 0) {
      return sortOcrBlocksReadingOrder(res.blocks, res.imageWidth || canvas.width, twoColumn);
    }
    return (res && typeof res.text === "string") ? res.text : "";
  }

  async function extractFileHybrid(file, {
    startPage,
    endPage,
    twoColumn,
    labelPrefix,
    signal,
    onProgress,
    ocrMaxWidth = 2000,
    ocrQuality = 0.92,
    useCache = true
  }) {
    const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
    const cacheKey = `${file.name}::${file.size}::${file.lastModified || 0}::${twoColumn ? 2 : 1}::${startPage || 1}-${endPage || 0}`;

    // Reuse cached page-wise OCR text so Resume never re-runs OCR!
    if (useCache && state.ocrTextCache.has(cacheKey)) {
      const cached = state.ocrTextCache.get(cacheKey);
      if (typeof onProgress === "function") {
        onProgress(`Using cached OCR for "${file.name}" (${cached.ocrPages} pages)...`, 100);
      }
      return cached;
    }

    const chunks = [];
    let directPages = 0;
    let ocrPages = 0;

    if (!isPdf) {
      if (typeof onProgress === "function") onProgress(`ML Kit OCR: Image (${labelPrefix})...`, 50);
      const { file: compressed } = await compressImageIfNeeded(file, ocrMaxWidth, ocrQuality);
      const imgUrl = URL.createObjectURL(compressed);
      try {
        const img = new Image();
        await new Promise((resolve, reject) => {
          img.onload = resolve;
          img.onerror = () => reject(new Error(`Could not load image "${file.name}".`));
          img.src = imgUrl;
        });
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);

        chunks.push(await callNativeMlKitOcr(canvas, twoColumn, signal, ocrQuality));
        ocrPages += 1;
      } finally {
        URL.revokeObjectURL(imgUrl);
      }
      const out = { text: chunks.join("\n"), pages: chunks, directPages, ocrPages };
      if (useCache) state.ocrTextCache.set(cacheKey, out);
      return out;
    }

    const pdfjsLib = await ensurePdfJs((msg) => {
      if (typeof onProgress === "function") onProgress(msg, 2);
    });
    const arrayBuffer = await file.arrayBuffer();
    const pdfDoc = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const totalPages = pdfDoc.numPages;
    const fromP = Math.max(1, Math.min(totalPages, startPage || 1));
    const toP = endPage && endPage > 0 ? Math.min(totalPages, Math.max(fromP, endPage)) : totalPages;
    const pageCount = toP - fromP + 1;

    for (let p = fromP; p <= toP; p++) {
      if (signal && signal.aborted) throw createAbortError();
      const idx = p - fromP;
      const pct = Math.round((idx / pageCount) * 100);
      if (typeof onProgress === "function") {
        onProgress(`ML Kit OCR: Page ${p}/${toP}`, pct);
      }
      const minScale = ocrMaxWidth >= 1900 ? 2.5 : 2.0;
      const pageCanvas = await renderPdfPageToCanvas(pdfDoc, p, ocrMaxWidth, false, minScale);
      chunks.push(await callNativeMlKitOcr(pageCanvas, twoColumn, signal, ocrQuality));
      ocrPages += 1;
    }

    const out = { text: chunks.join("\n\n"), pages: chunks, directPages, ocrPages };
    if (useCache) state.ocrTextCache.set(cacheKey, out);
    return out;
  }

  async function runOfflineOcrImport() {
    if (state.isGeneratingPdf) return;

    const mode = state.pdfMode;
    if (mode === "single" && !state.pdfFiles.combined) {
      setPdfStatus("Please upload a combined test booklet PDF or image first.", "error");
      return;
    }
    if (mode === "dual" && (!state.pdfFiles.questions || !state.pdfFiles.answers)) {
      setPdfStatus("Please upload both the Question Paper and Answer Key files.", "error");
      return;
    }

    const selectedDeckValue = el.pdfTargetDeckSelect.value;
    const primaryFile = mode === "single" ? state.pdfFiles.combined : state.pdfFiles.questions;
    let newDeckTitle = "";
    if (selectedDeckValue === "__new__") {
      newDeckTitle = el.pdfNewDeckTitleInput.value.trim() || deriveTitleFromPdfName(primaryFile.name.replace(/\.[^.]+$/, ""));
    } else if (!state.decks.some((d) => d.id === selectedDeckValue)) {
      setPdfStatus("Please select a valid target deck.", "error");
      return;
    }

    const startPage = Math.max(1, parseInt(el.pdfOcrStartPageInput.value, 10) || 1);
    const rawEndPage = parseInt(el.pdfOcrEndPageInput.value, 10);
    const endPage = Number.isFinite(rawEndPage) && rawEndPage > 0 ? rawEndPage : 0;
    const twoColumn = Boolean(el.pdfTwoColumnCheckbox.checked);

    state.pdfCancelRequested = false;
    state.pdfAbortController = new AbortController();
    const signal = state.pdfAbortController.signal;

    el.pdfOpenGeneratedQuizBtn.classList.add("hidden");
    el.pdfGenStatus.classList.add("hidden");
    el.pdfBatchChips.innerHTML = "";
    el.pdfBatchProgress.classList.remove("hidden");
    el.pdfBatchBarFill.style.width = "0%";
    el.pdfBatchCountLabel.textContent = "0 MCQs";
    setEngineBadge("ML Kit Devanagari", "ocr");
    setPdfWizardStep(2);
    setPdfGenerating(true);
    startPdfElapsedTimer();

    try {
      let mainRes;
      let ansRes = { text: "", directPages: 0, ocrPages: 0 };

      if (mode === "single") {
        mainRes = await extractFileHybrid(state.pdfFiles.combined, {
          startPage,
          endPage,
          twoColumn,
          labelPrefix: "Combined Booklet",
          signal,
          onProgress: (msg, pct) => {
            el.pdfBatchStatusLabel.textContent = msg;
            el.pdfBatchBarFill.style.width = `${pct}%`;
          }
        });
      } else {
        mainRes = await extractFileHybrid(state.pdfFiles.questions, {
          startPage,
          endPage,
          twoColumn,
          labelPrefix: "Questions",
          signal,
          onProgress: (msg, pct) => {
            el.pdfBatchStatusLabel.textContent = msg;
            el.pdfBatchBarFill.style.width = `${Math.round(pct * 0.65)}%`;
          }
        });
        ansRes = await extractFileHybrid(state.pdfFiles.answers, {
          startPage: 1,
          endPage: 0,
          twoColumn,
          labelPrefix: "Answers",
          signal,
          onProgress: (msg, pct) => {
            el.pdfBatchStatusLabel.textContent = msg;
            el.pdfBatchBarFill.style.width = `${65 + Math.round(pct * 0.35)}%`;
          }
        });
      }

      el.pdfBatchStatusLabel.textContent = "Parsing MCQs & matching answer keys...";
      el.pdfBatchBarFill.style.width = "100%";

      const { mcqs, matchedAnswers } = parseExamOcrText(mainRes.text, ansRes.text);
      if (mcqs.length === 0) {
        el.pdfBatchStatusLabel.textContent = "No MCQs detected.";
        setPdfStatus(
          "Could not parse structured MCQs from the extracted text. Try toggling 2-Column Layout, adjusting page range, or switching to AI Mode.",
          "error"
        );
        return;
      }

      let targetDeck;
      if (selectedDeckValue === "__new__") {
        targetDeck = {
          id: uid("deck"),
          title: newDeckTitle,
          category: "Offline OCR",
          icon: "⚡",
          color: "#10b981",
          description: `Extracted offline from ${primaryFile.name}`,
          bestScore: null,
          createdAt: Date.now(),
          flashcards: [],
          mcqs: []
        };
        state.decks.unshift(targetDeck);
        const opt = document.createElement("option");
        opt.value = targetDeck.id;
        opt.textContent = `${targetDeck.icon} ${targetDeck.title}`;
        el.pdfTargetDeckSelect.insertBefore(opt, el.pdfTargetDeckSelect.firstChild);
        el.pdfTargetDeckSelect.value = targetDeck.id;
        toggleNewDeckGroup();
      } else {
        targetDeck = state.decks.find((d) => d.id === selectedDeckValue);
      }

      const { added, duplicates, addedIds } = saveMergedMcqsToDeck(targetDeck, mcqs);
      const totalDirect = mainRes.directPages + ansRes.directPages;
      const totalOcr = mainRes.ocrPages + ansRes.ocrPages;
      state.lastGeneratedDeckId = targetDeck.id;
      el.pdfBatchCountLabel.textContent = `${added} MCQ${added !== 1 ? "s" : ""}`;
      el.pdfBatchStatusLabel.textContent = `Done! ${added} MCQ${added !== 1 ? "s" : ""} saved.`;
      el.pdfOpenGeneratedQuizBtn.classList.remove("hidden");
      refreshAppAfterDeckUpdate(targetDeck);

      const dupNote = duplicates > 0 ? ` (${duplicates} duplicate${duplicates > 1 ? "s" : ""} skipped)` : "";
      const modeStats = `${totalOcr} ML Kit OCR page${totalOcr !== 1 ? "s" : ""}`;
      setPdfStatus(
        `Saved ${added} MCQ${added !== 1 ? "s" : ""} into "${targetDeck.title}"! (${modeStats}; matched ${matchedAnswers}/${mcqs.length} answers)${dupNote}`,
        "success"
      );
      showToast(`Saved ${added} MCQs! Review & edit below.`, "success");
      if (added > 0) {
        openPdfReviewStep(targetDeck, addedIds);
      }
    } catch (err) {
      if (err && err.name === "AbortError") {
        el.pdfBatchStatusLabel.textContent = "Scan cancelled.";
        setPdfStatus("Offline extraction cancelled.", "info");
      } else {
        el.pdfBatchStatusLabel.textContent = "Scan failed.";
        setPdfStatus(err.message || "Offline extraction failed.", "error");
      }
    } finally {
      stopPdfElapsedTimer();
      state.pdfAbortController = null;
      state.pdfCancelRequested = false;
      setPdfGenerating(false);
    }
  }

  // --------------------------------------------------------------------------
  // OpenRouter Live Free Vision Discovery, Model Rotation & 4-Image Cap
  // --------------------------------------------------------------------------
  function getLastWorkingOpenRouterModel() {
    try {
      return (localStorage.getItem(OPENROUTER_LAST_WORKING_MODEL_KEY) || "").trim();
    } catch (err) {
      return "";
    }
  }

  function setLastWorkingOpenRouterModel(modelId) {
    try {
      if (modelId && typeof modelId === "string") {
        localStorage.setItem(OPENROUTER_LAST_WORKING_MODEL_KEY, modelId.trim());
      }
    } catch (err) {
      // ignore
    }
  }

  function getCachedOpenRouterVisionModels() {
    try {
      const raw = localStorage.getItem(OPENROUTER_VISION_CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (
        parsed &&
        typeof parsed.timestamp === "number" &&
        Date.now() - parsed.timestamp < OPENROUTER_VISION_CACHE_TTL_MS &&
        Array.isArray(parsed.models) &&
        parsed.models.length > 0
      ) {
        return parsed.models;
      }
    } catch (err) {
      // ignore invalid cache
    }
    return null;
  }

  async function fetchFreeOpenRouterModels({ requireVision = true, signal } = {}) {
    const cacheKey = requireVision ? OPENROUTER_VISION_CACHE_KEY : OPENROUTER_TEXT_CACHE_KEY;
    try {
      const raw = localStorage.getItem(cacheKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (
          parsed &&
          typeof parsed.timestamp === "number" &&
          Date.now() - parsed.timestamp < OPENROUTER_VISION_CACHE_TTL_MS &&
          Array.isArray(parsed.models) &&
          parsed.models.length > 0
        ) {
          return parsed.models;
        }
      }
    } catch (err) {
      // ignore invalid cache
    }

    try {
      const res = await fetchWithTimeout("https://openrouter.ai/api/v1/models", {}, 15000, signal);
      if (!res.ok) return [];
      const payload = await res.json();
      const list = payload && Array.isArray(payload.data) ? payload.data : [];

      const freeCandidates = list.filter((m) => {
        if (!m || typeof m.id !== "string" || m.id === "openrouter/free") return false;
        if (!m.pricing || String(m.pricing.prompt) !== "0") return false;
        // Strictly block audio/music/image/video/tts/embedding models (e.g., google/lyria-4)
        if (NON_TEXT_MODEL_RE.test(m.id)) return false;
        if (m.architecture && Array.isArray(m.architecture.output_modalities) && m.architecture.output_modalities.length > 0) {
          if (!m.architecture.output_modalities.includes("text")) return false;
        }
        if (requireVision) {
          return Boolean(
            m.architecture &&
            Array.isArray(m.architecture.input_modalities) &&
            m.architecture.input_modalities.includes("image")
          );
        }
        return true;
      });

      // Prefer fast non-reasoning models (skip r1, thinking, reasoner, qwq unless none else exist)
      const fastModels = freeCandidates
        .filter((m) => !SLOW_REASONING_MODEL_RE.test(m.id))
        .map((m) => m.id);
      const fallbackModels = fastModels.length > 0
        ? fastModels
        : freeCandidates.map((m) => m.id);

      const unique = Array.from(new Set(fallbackModels));
      if (unique.length > 0) {
        try {
          localStorage.setItem(cacheKey, JSON.stringify({
            timestamp: Date.now(),
            models: unique
          }));
        } catch (err) {
          // ignore quota error
        }
      }
      return unique;
    } catch (err) {
      if (err && err.name === "AbortError") throw err;
      return [];
    }
  }

  function sortQueueByFastestLatency(queue) {
    if (!Array.isArray(queue) || queue.length <= 1) return queue;
    const lat = state.openRouterLatencyMs;
    return [...queue].sort((a, b) => {
      const la = lat.has(a) ? lat.get(a) : Infinity;
      const lb = lat.has(b) ? lat.get(b) : Infinity;
      return la - lb;
    });
  }

  function sliceOcrTextForBatch(rawText, start, end, batchIndex = 0, totalBatches = 1) {
    const text = stripExamWatermarks(normalizeOcrDigitsAndText(rawText));
    if (text.length <= 6500) return text;

    const minQ = Math.max(1, start - 2);
    const maxQ = end + 2;
    const qMarkerRe = /(?:^|\n)\s*(?:Q\.?\s*|प्रश्न\s*)?(\d{1,3})\s*[.)]\s+(?=[\u0900-\u097FA-Za-z"'“‘])/g;

    const markers = [];
    let m;
    while ((m = qMarkerRe.exec(text)) !== null) {
      const qNum = parseInt(m[1], 10);
      if (qNum >= 1 && qNum <= 500) {
        markers.push({ qNum, index: m.index });
      }
    }

    const startMarker = markers.find((mk) => mk.qNum >= minQ && mk.qNum <= start + 1);
    if (startMarker) {
      const afterStart = markers.filter((mk) => mk.index > startMarker.index && mk.qNum >= maxQ + 1);
      const endPos = afterStart.length > 0 ? afterStart[0].index : Math.min(text.length, startMarker.index + 16000);
      const sliced = text.slice(Math.max(0, startMarker.index - 80), endPos).trim();
      if (sliced.length >= 120) return sliced;
    }

    // Proportional safe fallback with overlap buffer if numbered markers weren't matched
    const chunkLen = Math.ceil(text.length / Math.max(1, totalBatches));
    const sliceStart = Math.max(0, batchIndex * chunkLen - 600);
    const sliceEnd = Math.min(text.length, (batchIndex + 1) * chunkLen + 900);
    return text.slice(sliceStart, sliceEnd).trim();
  }

  function buildTextRelaySliceForBatch(textRelayData, mode, start, end, batchIndex, totalBatches) {
    if (mode === "dual") {
      const qSlice = sliceOcrTextForBatch(textRelayData.questionsText, start, end, batchIndex, totalBatches);
      const aSlice = sliceOcrTextForBatch(textRelayData.answersText, start, end, batchIndex, totalBatches);
      return `--- QUESTION PAPER SLICE (Q${start}–${end}) ---\n${qSlice}\n\n--- ANSWER KEY & EXPLANATIONS SLICE (Q${start}–${end}) ---\n${aSlice}`;
    }

    const cleanFull = stripExamWatermarks(normalizeOcrDigitsAndText(textRelayData.combinedText));
    const splitMatch = cleanFull.search(/(?:^|\n)\s*(?:ANSWER\s*KEY|ANSWERS?\s*(?:&|AND)\s*EXPLANATIONS?|HINTS?\s*(?:&|AND)\s*SOLUTIONS?|उत्तर\s*कुंजी|व्याख्यात्मक\s*उत्तर)\b/i);
    if (splitMatch > 80) {
      const qPart = cleanFull.slice(0, splitMatch);
      const aPart = cleanFull.slice(splitMatch);
      const qSlice = sliceOcrTextForBatch(qPart, start, end, batchIndex, totalBatches);
      const aSlice = sliceOcrTextForBatch(aPart, start, end, batchIndex, totalBatches);
      return `--- QUESTIONS SLICE (Q${start}–${end}) ---\n${qSlice}\n\n--- ANSWERS & EXPLANATIONS SLICE (Q${start}–${end}) ---\n${aSlice}`;
    }

    return sliceOcrTextForBatch(cleanFull, start, end, batchIndex, totalBatches);
  }

  async function buildOpenRouterModelQueue(configuredModel, isTextRelay, signal) {
    const queue = [];
    const seen = new Set();
    const pushUnique = (id) => {
      const cleaned = typeof id === "string" ? id.trim() : "";
      if (!cleaned || seen.has(cleaned) || NON_TEXT_MODEL_RE.test(cleaned)) return;
      seen.add(cleaned);
      queue.push(cleaned);
    };

    const lastWorking = getLastWorkingOpenRouterModel();
    const primary = (configuredModel || DEFAULT_OPENROUTER_MODEL).trim();
    const discovered = await fetchFreeOpenRouterModels({ requireVision: !isTextRelay, signal });

    if (primary === "openrouter/free") {
      if (lastWorking && !SLOW_REASONING_MODEL_RE.test(lastWorking) && (isTextRelay || discovered.includes(lastWorking))) {
        pushUnique(lastWorking);
      }
      discovered.forEach(pushUnique);
      pushUnique("openrouter/free");
    } else {
      pushUnique(primary);
      if (lastWorking) pushUnique(lastWorking);
      discovered.forEach(pushUnique);
      pushUnique("openrouter/free");
    }

    const finalQueue = queue.length > 0 ? queue : [DEFAULT_OPENROUTER_MODEL];
    return sortQueueByFastestLatency(finalQueue);
  }

  function sliceImagesForBatch(pages, batchIndex, totalBatches, maxCount) {
    if (!Array.isArray(pages) || pages.length === 0 || maxCount <= 0) return [];
    if (pages.length <= maxCount) return pages;

    const ratioStart = batchIndex / Math.max(1, totalBatches);
    const ratioEnd = (batchIndex + 1) / Math.max(1, totalBatches);
    let startIdx = Math.floor(ratioStart * pages.length);
    let endIdx = Math.ceil(ratioEnd * pages.length);

    if (endIdx - startIdx < maxCount) {
      endIdx = Math.min(pages.length, startIdx + maxCount);
      if (endIdx - startIdx < maxCount) {
        startIdx = Math.max(0, endIdx - maxCount);
      }
    }
    return pages.slice(startIdx, startIdx + maxCount);
  }

  function buildOpenRouterBatchImages(jpegPages, mode, batchIndex, totalBatches) {
    if (mode === "dual") {
      const qSlice = sliceImagesForBatch(jpegPages.questions, batchIndex, totalBatches, 2);
      const aSlice = sliceImagesForBatch(jpegPages.answers, batchIndex, totalBatches, 2);
      return { questions: qSlice, answers: aSlice, combined: [] };
    }
    return {
      combined: sliceImagesForBatch(jpegPages.combined, batchIndex, totalBatches, OPENROUTER_MAX_IMAGES_PER_CALL),
      questions: [],
      answers: []
    };
  }

  function rechunkRemainingBatches(session, newBatchSize) {
    if (!session || session.nextBatchIndex >= session.batches.length) return;
    const remainingStart = session.batches[session.nextBatchIndex].start;
    const remainingEnd = session.batches[session.batches.length - 1].end;
    const newCount = remainingEnd - remainingStart + 1;
    const doneBatches = session.batches.slice(0, session.nextBatchIndex);
    const doneStates = session.batchStates.slice(0, session.nextBatchIndex);
    const freshBatches = buildQuestionBatches(remainingStart, newCount, newBatchSize);
    const freshStates = freshBatches.map(() => ({ status: "pending", count: null }));
    session.batches = [...doneBatches, ...freshBatches];
    session.batchStates = [...doneStates, ...freshStates];
    renderBatchChips(session.batches, session.batchStates);
  }

  // --------------------------------------------------------------------------
  // OpenRouter API Caller (Vision with 4-image cap OR Fast Text Relay)
  // --------------------------------------------------------------------------
  async function callOpenRouterBatch({
    apiKey,
    modelQueue,
    mode,
    jpegPages,
    batchIndex,
    totalBatches,
    textRelayData,
    start,
    end,
    signal,
    onStatus
  }) {
    const isTextRelay = Boolean(textRelayData);
    let content;

    if (isTextRelay) {
      const slicedText = buildTextRelaySliceForBatch(textRelayData, mode, start, end, batchIndex, totalBatches);
      content = [
        buildBatchExtractionPrompt(mode, start, end),
        "",
        "=== RELEVANT OCR TEXT SLICE ===",
        slicedText
      ].join("\n");
    } else {
      const promptText = buildBatchExtractionPrompt(mode, start, end);
      const sliced = buildOpenRouterBatchImages(jpegPages, mode, batchIndex, totalBatches);
      content = [{ type: "text", text: promptText }];
      if (mode === "dual") {
        content.push({ type: "text", text: "=== DOCUMENT 1: QUESTION PAPER PAGES ===" });
        sliced.questions.forEach((url) => {
          content.push({ type: "image_url", image_url: { url } });
        });
        content.push({ type: "text", text: "=== DOCUMENT 2: ANSWER KEY & EXPLANATIONS PAGES ===" });
        sliced.answers.forEach((url) => {
          content.push({ type: "image_url", image_url: { url } });
        });
      } else {
        sliced.combined.forEach((url) => {
          content.push({ type: "image_url", image_url: { url } });
        });
      }
    }

    const sanitizedQueue = Array.isArray(modelQueue)
      ? modelQueue.filter((id) => typeof id === "string" && id.trim() && !NON_TEXT_MODEL_RE.test(id))
      : [];
    const queue = sanitizedQueue.length > 0 ? sanitizedQueue : [DEFAULT_OPENROUTER_MODEL];

    const timeoutMs = OPENROUTER_TIMEOUT_MS; // 125s timeout for OpenRouter Hindi MCQ batches
    const maxAttempts = OPENROUTER_MAX_RETRIES; // 3 fast attempts across distinct models
    let lastError = null;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      if (signal && signal.aborted) throw createAbortError();
      const targetModel = queue[(attempt - 1) % queue.length];

      if (attempt > 1 && typeof onStatus === "function") {
        onStatus(
          isTextRelay
            ? `Switching to faster model (${attempt}/${maxAttempts})...`
            : `Switching to backup vision model (${attempt}/${maxAttempts})...`
        );
      }

      const reqStartMs = performance.now();
      let response;
      try {
        // Strict 40s/45s timeout + deliberately omit response_format to avoid HTTP 422
        response = await fetchWithTimeout("https://openrouter.ai/api/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${apiKey}`,
            "HTTP-Referer": window.location.origin || "https://qivora.local",
            "X-Title": "QIVORA"
          },
          body: JSON.stringify({
            model: targetModel,
            temperature: 0.1,
            messages: [{ role: "user", content }]
          })
        }, timeoutMs, signal);
      } catch (err) {
        if (err && err.name === "AbortError") throw createAbortError();
        lastError = err && err.isTimeout
          ? new Error(`${targetModel} timed out after ${Math.round(timeoutMs / 1000)}s.`)
          : new Error("Network error contacting OpenRouter API.");
        if (attempt < maxAttempts) {
          if (typeof onStatus === "function") {
            onStatus(`${err && err.isTimeout ? "Timeout" : "Network error"} — switching model (${attempt + 1}/${maxAttempts})...`);
          }
          await waitMsWithAbort(OPENROUTER_RETRY_DELAY_MS, signal);
          continue;
        }
        throw lastError;
      }

      let payload = null;
      try { payload = await response.json(); } catch (err) { payload = null; }

      if (!response.ok) {
        const apiMsg = payload && payload.error && payload.error.message ? payload.error.message : `HTTP ${response.status}`;
        if (response.status === 401 || response.status === 403) {
          throw new Error(`OpenRouter authentication failed (${response.status}): ${apiMsg}`);
        }

        const isRotatableError = response.status === 429 || response.status === 422 || response.status === 500 || response.status === 502 || response.status === 503;
        lastError = new Error(`OpenRouter error (${response.status}) on ${targetModel}: ${apiMsg}`);

        if (isRotatableError && attempt < maxAttempts) {
          if (typeof onStatus === "function") {
            onStatus(`HTTP ${response.status} — switching ${isTextRelay ? "model" : "vision model"} (${attempt + 1}/${maxAttempts})...`);
          }
          await waitMsWithAbort(OPENROUTER_RETRY_DELAY_MS, signal);
          continue;
        }
        throw lastError;
      }

      const choice = payload && Array.isArray(payload.choices) ? payload.choices[0] : null;
      const text = choice && choice.message && typeof choice.message.content === "string"
        ? choice.message.content
        : "";

      if (!text.trim()) {
        lastError = new Error(`OpenRouter (${targetModel}) returned an empty response for Q${start}–${end}.`);
        if (attempt < maxAttempts) {
          await waitMsWithAbort(OPENROUTER_RETRY_DELAY_MS, signal);
          continue;
        }
        throw lastError;
      }

      // Track model latency & lock the fastest working model at index 0!
      const elapsedMs = Math.round(performance.now() - reqStartMs);
      state.openRouterLatencyMs.set(targetModel, elapsedMs);
      setLastWorkingOpenRouterModel(targetModel);
      if (Array.isArray(modelQueue)) {
        modelQueue.sort((a, b) => {
          const la = state.openRouterLatencyMs.has(a) ? state.openRouterLatencyMs.get(a) : Infinity;
          const lb = state.openRouterLatencyMs.has(b) ? state.openRouterLatencyMs.get(b) : Infinity;
          return la - lb;
        });
      }

      return { text, usedModel: targetModel, usedFallback: attempt > 1, elapsedMs };
    }

    throw lastError || new Error(`OpenRouter failed after ${maxAttempts} attempts on Q${start}–${end}.`);
  }

  async function runPdfImportSession({ isResume = false } = {}) {
    if (state.isGeneratingPdf) return;

    const providerMode = getAiProviderMode();
    const geminiKey = getGeminiApiKey();
    const openRouterKey = getOpenRouterApiKey();
    const openRouterModel = getOpenRouterModel();

    const isHandwritten = isResume && state.pdfSession
      ? Boolean(state.pdfSession.isHandwritten)
      : state.noteMode === "handwritten";

    if (isHandwritten && !geminiKey) {
      refreshPdfApiKeyBanner();
      setPdfStatus("Handwritten Notes (Direct Vision) requires a Gemini API key in Settings. Add your key to preserve formulas and handwriting accurately.", "error");
      return;
    }

    if (!isHandwritten) {
      if (providerMode === "gemini" && !geminiKey) {
        refreshPdfApiKeyBanner();
        setPdfStatus("Gemini Only mode requires a Gemini API key in Settings.", "error");
        return;
      }
      if (providerMode === "openrouter" && !openRouterKey) {
        refreshPdfApiKeyBanner();
        setPdfStatus("OpenRouter Only mode requires an OpenRouter API key in Settings.", "error");
        return;
      }
      if (providerMode === "auto" && !geminiKey && !openRouterKey) {
        refreshPdfApiKeyBanner();
        setPdfStatus("Please add a Gemini or OpenRouter API key in Settings — or switch to Offline OCR.", "error");
        return;
      }
    }

    let session = null;

    if (isResume && state.pdfSession && state.pdfSession.nextBatchIndex < state.pdfSession.batches.length) {
      session = state.pdfSession;
      session.model = getGeminiModel();
      session.fallbackModel = getGeminiFallbackModel();
      session.openRouterModel = openRouterModel;
      session.providerMode = providerMode;
    } else {
      clearPdfSession({ deleteRemote: true });

      const mode = state.pdfMode;
      if (mode === "single") {
        if (!state.pdfFiles.combined) {
          setPdfStatus("Please upload a combined test booklet PDF or image first.", "error");
          return;
        }
      } else if (!state.pdfFiles.questions || !state.pdfFiles.answers) {
        setPdfStatus("Please upload both the Question Paper and Answer Key files.", "error");
        return;
      }

      const startQ = Math.max(1, parseInt(el.pdfStartQuestionInput.value, 10) || 1);
      const totalCount = Math.max(1, Math.min(200, parseInt(el.pdfTotalQuestionsInput.value, 10) || 100));
      el.pdfStartQuestionInput.value = String(startQ);
      el.pdfTotalQuestionsInput.value = String(totalCount);

      const selectedDeckValue = el.pdfTargetDeckSelect.value;
      const primaryFile = mode === "single" ? state.pdfFiles.combined : state.pdfFiles.questions;

      let newDeckTitle = "";
      if (selectedDeckValue === "__new__") {
        newDeckTitle = el.pdfNewDeckTitleInput.value.trim() || deriveTitleFromPdfName(primaryFile.name.replace(/\.[^.]+$/, ""));
      } else if (!state.decks.some((d) => d.id === selectedDeckValue)) {
        setPdfStatus("Please select a valid target deck.", "error");
        return;
      }

      const geminiCooldownMs = getGeminiCooldownRemainingMs();
      const skipGeminiForCooldown = !isHandwritten && providerMode === "auto" && Boolean(openRouterKey) && geminiCooldownMs > 0;
      const initialProvider = isHandwritten
        ? "gemini"
        : (providerMode === "openrouter" || skipGeminiForCooldown
          ? "openrouter"
          : (geminiKey ? "gemini" : "openrouter"));
      const wantTextRelay = !isHandwritten && Boolean(el.fastTextRelayCheckbox && el.fastTextRelayCheckbox.checked);
      const useTextRelay = wantTextRelay && Boolean(getNativeOcrPlugin());

      const effectiveBatchSize = isHandwritten
        ? Math.max(1, Math.min(12, totalCount))
        : (useTextRelay
          ? TEXT_RELAY_BATCH_SIZE
          : (initialProvider === "openrouter" ? OPENROUTER_BATCH_SIZE : PDF_BATCH_SIZE));
      const batches = buildQuestionBatches(startQ, totalCount, effectiveBatchSize);
      session = {
        signature: buildPdfSessionSignature(),
        mode,
        isHandwritten,
        providerMode,
        activeProvider: initialProvider,
        skippedGeminiCooldown: skipGeminiForCooldown,
        useTextRelay,
        model: getGeminiModel(),
        fallbackModel: getGeminiFallbackModel(),
        openRouterModel,
        openRouterQueue: null,
        selectedDeckValue,
        targetDeckId: selectedDeckValue === "__new__" ? null : selectedDeckValue,
        createdNewDeck: false,
        newDeckTitle,
        deckDescription: mode === "dual"
          ? `Imported from ${state.pdfFiles.questions.name} + ${state.pdfFiles.answers.name}`
          : (isHandwritten
            ? `Generated from handwritten notes: ${state.pdfFiles.combined.name}`
            : `Imported from ${state.pdfFiles.combined.name}`),
        batches,
        batchStates: batches.map(() => ({ status: "pending", count: null })),
        remoteFiles: { combined: null, questions: null, answers: null },
        inlineParts: null,
        jpegPages: null,
        textRelayData: null,
        nextBatchIndex: 0,
        totalAdded: 0,
        totalDuplicates: 0,
        totalSkipped: 0,
        addedIds: []
      };
      state.pdfSession = session;
    }

    // Allow Vision-capable OpenRouter fallback when configured (never text-only or audio models for Handwritten Notes)
    const canFailoverToOpenRouter = (session.isHandwritten || session.providerMode === "auto") && Boolean(openRouterKey);

    state.pdfCancelRequested = false;
    state.pdfAbortController = new AbortController();
    const signal = state.pdfAbortController.signal;

    setPdfWizardStep(2);
    el.pdfGenStatus.classList.add("hidden");
    el.pdfBatchProgress.classList.remove("hidden");
    el.pdfBatchCountLabel.textContent = `${session.totalAdded} MCQ${session.totalAdded !== 1 ? "s" : ""}`;
    if (session.activeProvider === "openrouter") {
      if (session.useTextRelay) {
        setEngineBadge("ML Kit → OpenRouter", "openrouter");
      } else if (session.skippedGeminiCooldown) {
        setEngineBadge("OpenRouter (429 Cooldown)", "openrouter");
      } else {
        setEngineBadge(session.providerMode === "auto" ? "Switched to OpenRouter" : "OpenRouter Vision", "openrouter");
      }
    } else if (session.isHandwritten) {
      setEngineBadge("Gemini Vision (Handwritten)", "");
    } else {
      setEngineBadge(`Gemini (${session.model})`, "");
    }
    renderBatchChips(session.batches, session.batchStates);
    setPdfGenerating(true);
    startPdfElapsedTimer();

    const ensureOpenRouterQueue = async () => {
      if (Array.isArray(session.openRouterQueue) && session.openRouterQueue.length > 0) {
        return session.openRouterQueue;
      }
      el.pdfBatchStatusLabel.textContent = session.useTextRelay
        ? "Preparing OpenRouter model queue..."
        : "Discovering active free Vision models...";
      session.openRouterQueue = await buildOpenRouterModelQueue(
        session.openRouterModel,
        session.useTextRelay,
        signal
      );
      return session.openRouterQueue;
    };

    const ensureOpenRouterTextRelay = async () => {
      if (session.textRelayData) return session.textRelayData;
      // Fast ML Kit OCR at max 1500px / JPEG 0.85, cached in memory by filename + size
      if (session.mode === "single") {
        const res = await extractFileHybrid(state.pdfFiles.combined, {
          startPage: 1,
          endPage: 0,
          twoColumn: true,
          labelPrefix: "Text Relay",
          ocrMaxWidth: 1500,
          ocrQuality: 0.85,
          useCache: true,
          signal,
          onProgress: (msg) => { el.pdfBatchStatusLabel.textContent = msg; }
        });
        session.textRelayData = { combinedText: res.text, questionsText: "", answersText: "" };
      } else {
        const qRes = await extractFileHybrid(state.pdfFiles.questions, {
          startPage: 1,
          endPage: 0,
          twoColumn: true,
          labelPrefix: "Questions OCR",
          ocrMaxWidth: 1500,
          ocrQuality: 0.85,
          useCache: true,
          signal,
          onProgress: (msg) => { el.pdfBatchStatusLabel.textContent = msg; }
        });
        const aRes = await extractFileHybrid(state.pdfFiles.answers, {
          startPage: 1,
          endPage: 0,
          twoColumn: true,
          labelPrefix: "Answers OCR",
          ocrMaxWidth: 1500,
          ocrQuality: 0.85,
          useCache: true,
          signal,
          onProgress: (msg) => { el.pdfBatchStatusLabel.textContent = msg; }
        });
        session.textRelayData = { combinedText: "", questionsText: qRes.text, answersText: aRes.text };
      }
      return session.textRelayData;
    };

    const ensureOpenRouterJpegs = async () => {
      if (session.jpegPages) return session.jpegPages;
      if (session.mode === "single") {
        const combined = await renderFileToJpegDataUrls(state.pdfFiles.combined, {
          maxWidth: 1100,
          quality: 0.68,
          maxPages: 16,
          signal,
          onStatus: (msg) => { el.pdfBatchStatusLabel.textContent = msg; }
        });
        session.jpegPages = { combined, questions: [], answers: [] };
      } else {
        const questions = await renderFileToJpegDataUrls(state.pdfFiles.questions, {
          maxWidth: 1100,
          quality: 0.68,
          maxPages: 12,
          signal,
          onStatus: (msg) => { el.pdfBatchStatusLabel.textContent = msg; }
        });
        const answers = await renderFileToJpegDataUrls(state.pdfFiles.answers, {
          maxWidth: 1100,
          quality: 0.68,
          maxPages: 10,
          signal,
          onStatus: (msg) => { el.pdfBatchStatusLabel.textContent = msg; }
        });
        session.jpegPages = { combined: [], questions, answers };
      }
      return session.jpegPages;
    };

    const prepareOpenRouterAssets = async () => {
      const modelQueue = await ensureOpenRouterQueue();
      if (session.useTextRelay) {
        const textRelayData = await ensureOpenRouterTextRelay();
        return { modelQueue, textRelayData, jpegPages: null };
      }
      const jpegPages = await ensureOpenRouterJpegs();
      return { modelQueue, textRelayData: null, jpegPages };
    };

    const ensureGeminiUploaded = async () => {
      const needsUpload = session.mode === "single"
        ? !session.remoteFiles.combined
        : (!session.remoteFiles.questions || !session.remoteFiles.answers);
      if (!needsUpload) return;

      if (session.mode === "single") {
        session.remoteFiles.combined = await uploadPdfToGeminiFilesApi(
          state.pdfFiles.combined,
          geminiKey,
          signal,
          (msg) => { el.pdfBatchStatusLabel.textContent = msg; }
        );
      } else {
        if (!session.remoteFiles.questions) {
          session.remoteFiles.questions = await uploadPdfToGeminiFilesApi(
            state.pdfFiles.questions,
            geminiKey,
            signal,
            (msg) => { el.pdfBatchStatusLabel.textContent = msg; }
          );
        }
        if (!session.remoteFiles.answers) {
          session.remoteFiles.answers = await uploadPdfToGeminiFilesApi(
            state.pdfFiles.answers,
            geminiKey,
            signal,
            (msg) => { el.pdfBatchStatusLabel.textContent = msg; }
          );
        }
      }
    };

    let stopReason = null;

    try {
      // Prepare active provider assets once before the batch loop
      if (session.isHandwritten) {
        if (!Array.isArray(session.inlineParts) || session.inlineParts.length === 0) {
          el.pdfBatchStatusLabel.textContent = "Preparing handwritten note image for Gemini Vision...";
          if (session.mode === "dual") {
            const p1 = await fileToInlineGeminiPart(state.pdfFiles.questions);
            const p2 = await fileToInlineGeminiPart(state.pdfFiles.answers);
            session.inlineParts = [p1, p2];
          } else {
            const p = await fileToInlineGeminiPart(state.pdfFiles.combined);
            session.inlineParts = [p];
          }
        }
      } else if (session.activeProvider === "gemini") {
        try {
          await ensureGeminiUploaded();
        } catch (uploadErr) {
          if (uploadErr && uploadErr.name === "AbortError") throw uploadErr;
          if (/429/.test(uploadErr.message || "")) setGeminiCooldown();
          if (canFailoverToOpenRouter && /429|503/.test(uploadErr.message || "")) {
            session.activeProvider = "openrouter";
            rechunkRemainingBatches(session, OPENROUTER_BATCH_SIZE);
            setEngineBadge(session.useTextRelay ? "ML Kit → OpenRouter" : "Switched to OpenRouter", "openrouter");
            el.pdfBatchStatusLabel.textContent = "Gemini unavailable — switched to OpenRouter...";
            await prepareOpenRouterAssets();
          } else {
            throw uploadErr;
          }
        }
      } else {
        await prepareOpenRouterAssets();
      }

      // Process remaining batches sequentially, saving to localStorage after EVERY batch
      for (let i = session.nextBatchIndex; i < session.batches.length; i++) {
        if (state.pdfCancelRequested) {
          stopReason = "cancelled";
          break;
        }

        const batch = session.batches[i];
        session.batchStates[i] = { status: "running", count: null };
        renderBatchChips(session.batches, session.batchStates);

        try {
          let result;
          if (session.activeProvider === "openrouter") {
            const { modelQueue, textRelayData, jpegPages } = await prepareOpenRouterAssets();
            const currentModelLabel = modelQueue[0] || session.openRouterModel;
            el.pdfBatchStatusLabel.textContent = `Batch ${i + 1} of ${session.batches.length}: Extracting Q${batch.start}–${batch.end} via ${currentModelLabel}...`;
            result = await callOpenRouterBatch({
              apiKey: openRouterKey,
              modelQueue,
              mode: session.mode,
              jpegPages,
              batchIndex: i,
              totalBatches: session.batches.length,
              textRelayData,
              start: batch.start,
              end: batch.end,
              signal,
              onStatus: (statusMsg) => {
                el.pdfBatchStatusLabel.textContent = statusMsg;
              }
            });
          } else {
            el.pdfBatchStatusLabel.textContent = session.isHandwritten
              ? `Reading handwritten notes & generating Q${batch.start}–${batch.end} via ${session.model}...`
              : `Batch ${i + 1} of ${session.batches.length}: Extracting Q${batch.start}–${batch.end} via ${session.model}...`;
            try {
              result = await callGeminiBatch({
                apiKey: geminiKey,
                model: session.model,
                fallbackModel: session.fallbackModel,
                preferOpenRouterOnFail: canFailoverToOpenRouter,
                mode: session.mode,
                remoteFiles: session.remoteFiles,
                inlineParts: session.inlineParts,
                isHandwritten: Boolean(session.isHandwritten),
                start: batch.start,
                end: batch.end,
                signal,
                onStatus: (statusMsg) => {
                  el.pdfBatchStatusLabel.textContent = statusMsg;
                }
              });
            } catch (gemErr) {
              if (gemErr && gemErr.switchToOpenRouter && canFailoverToOpenRouter) {
                session.activeProvider = "openrouter";
                if (session.isHandwritten && Array.isArray(session.inlineParts) && session.inlineParts.length > 0) {
                  // Strictly Vision-capable OpenRouter fallback for Handwritten Notes (NEVER audio/text-only!)
                  el.pdfBatchStatusLabel.textContent = "Gemini unavailable — finding Vision-capable OpenRouter model...";
                  setEngineBadge("OpenRouter Vision (Fallback)", "openrouter");
                  const visionModels = await fetchFreeOpenRouterModels({ requireVision: true, signal });
                  const cleanVisionQueue = visionModels.filter((id) => !NON_TEXT_MODEL_RE.test(id));
                  if (cleanVisionQueue.length === 0) {
                    throw new Error("Gemini failed and no free Vision-capable OpenRouter models are currently available.");
                  }
                  const dataUrls = session.inlineParts.map(
                    (p) => `data:${p.inline_data.mime_type};base64,${p.inline_data.data}`
                  );
                  const hwPrompt = buildHandwrittenNotesPrompt(Math.max(1, batch.end - batch.start + 1), batch.start, batch.end);
                  let lastHwErr = null;
                  for (let vi = 0; vi < Math.min(3, cleanVisionQueue.length); vi++) {
                    const vm = cleanVisionQueue[vi];
                    el.pdfBatchStatusLabel.textContent = `Handwritten Vision fallback via ${vm} (${vi + 1}/3)...`;
                    const msgContent = [{ type: "text", text: hwPrompt }];
                    dataUrls.forEach((url) => msgContent.push({ type: "image_url", image_url: { url } }));
                    try {
                      const vr = await fetchWithTimeout("https://openrouter.ai/api/v1/chat/completions", {
                        method: "POST",
                        headers: {
                          "Authorization": `Bearer ${openRouterKey}`,
                          "Content-Type": "application/json",
                          "HTTP-Referer": window.location.origin || "https://qivora.local",
                          "X-Title": "QIVORA"
                        },
                        body: JSON.stringify({
                          model: vm,
                          messages: [{ role: "user", content: msgContent }],
                          temperature: 0.1,
                          max_tokens: 4096
                        })
                      }, OPENROUTER_TIMEOUT_MS, signal);
                      const vPayload = await vr.json().catch(() => null);
                      if (!vr.ok) {
                        lastHwErr = new Error(vPayload?.error?.message || `OpenRouter HTTP ${vr.status}`);
                        continue;
                      }
                      const vText = vPayload?.choices?.[0]?.message?.content;
                      if (typeof vText === "string" && vText.trim()) {
                        result = { text: vText, usedModel: vm, usedFallback: true };
                        break;
                      }
                    } catch (ve) {
                      if (ve && ve.name === "AbortError") throw ve;
                      lastHwErr = ve;
                    }
                  }
                  if (!result) throw (lastHwErr || new Error("OpenRouter Vision fallback failed for handwritten notes."));
                } else {
                  rechunkRemainingBatches(session, session.useTextRelay ? TEXT_RELAY_BATCH_SIZE : OPENROUTER_BATCH_SIZE);
                  const rechunkedBatch = session.batches[i];
                  setEngineBadge(session.useTextRelay ? "ML Kit → OpenRouter" : "Switched to OpenRouter", "openrouter");
                  const switchWhy = gemErr.isTimeout
                    ? "Timeout"
                    : (gemErr.status === 429 ? "HTTP 429" : `HTTP ${gemErr.status || "error"}`);
                  el.pdfBatchStatusLabel.textContent = `Gemini ${switchWhy} — Switched to OpenRouter for Q${rechunkedBatch.start}–${rechunkedBatch.end}...`;
                  const { modelQueue, textRelayData, jpegPages } = await prepareOpenRouterAssets();
                  result = await callOpenRouterBatch({
                    apiKey: openRouterKey,
                    modelQueue,
                    mode: session.mode,
                    jpegPages,
                    batchIndex: i,
                    totalBatches: session.batches.length,
                    textRelayData,
                    start: rechunkedBatch.start,
                    end: rechunkedBatch.end,
                    signal,
                    onStatus: (statusMsg) => {
                      el.pdfBatchStatusLabel.textContent = statusMsg;
                    }
                  });
                }
              } else {
                throw gemErr;
              }
            }
          }

          const { text: rawText, usedModel, usedFallback } = result;
          let parsedRes;
          try {
            parsedRes = parseBatchMcqs(rawText);
          } catch (parseErr) {
            parsedRes = { valid: [], skipped: 0, wasEmpty: true, parseError: parseErr };
          }

          // Automatic fallback: if direct-image parsing returns 0 MCQs, retry via Native ML Kit OCR -> text-only LLM
          if (
            parsedRes.valid.length === 0 &&
            session.activeProvider === "openrouter" &&
            !session.useTextRelay &&
            Boolean(getNativeOcrPlugin()) &&
            !state.pdfCancelRequested
          ) {
            el.pdfBatchStatusLabel.textContent = "Direct image returned 0 MCQs — retrying with ML Kit OCR → AI...";
            session.useTextRelay = true;
            session.openRouterQueue = null;
            setEngineBadge("ML Kit → OpenRouter (Fallback)", "openrouter");
            const fallbackRelayData = await ensureOpenRouterTextRelay();
            const fallbackModelQueue = await ensureOpenRouterQueue();
            const retryResult = await callOpenRouterBatch({
              apiKey: openRouterKey,
              modelQueue: fallbackModelQueue,
              mode: session.mode,
              jpegPages: null,
              batchIndex: i,
              totalBatches: session.batches.length,
              textRelayData: fallbackRelayData,
              start: batch.start,
              end: batch.end,
              signal,
              onStatus: (statusMsg) => {
                el.pdfBatchStatusLabel.textContent = statusMsg;
              }
            });
            parsedRes = parseBatchMcqs(retryResult.text);
          } else if (parsedRes.parseError) {
            throw parsedRes.parseError;
          }

          const { valid: rawValid, skipped, wasEmpty } = parsedRes;
          // Auto-shuffle options via Fisher-Yates so correct answers distribute evenly across A/B/C/D
          const valid = rawValid.map((mcq) => shuffleMcqOptions(mcq));
          session.totalSkipped += skipped;

          if (wasEmpty || valid.length === 0) {
            session.batchStates[i] = { status: "empty", count: 0 };
            session.nextBatchIndex = session.batches.length;
            renderBatchChips(session.batches, session.batchStates);
            el.pdfBatchBarFill.style.width = "100%";
            stopReason = `stopped_empty_at_${batch.start}`;
            break;
          }

          // Save this batch IMMEDIATELY to localStorage
          const targetDeck = ensureTargetDeckForSession(session);
          if (!targetDeck) {
            throw new Error("Target deck no longer exists.");
          }

          const { added, duplicates, addedIds } = saveMergedMcqsToDeck(targetDeck, valid);
          if (!Array.isArray(session.addedIds)) session.addedIds = [];
          if (Array.isArray(addedIds)) session.addedIds.push(...addedIds);
          session.totalAdded += added;
          session.totalDuplicates += duplicates;
          session.nextBatchIndex = i + 1;
          session.batchStates[i] = { status: "done", count: added };
          state.lastGeneratedDeckId = targetDeck.id;

          renderBatchChips(session.batches, session.batchStates);
          refreshAppAfterDeckUpdate(targetDeck);

          const pct = Math.round(((i + 1) / session.batches.length) * 100);
          el.pdfBatchBarFill.style.width = `${pct}%`;
          el.pdfBatchCountLabel.textContent = `${session.totalAdded} MCQ${session.totalAdded !== 1 ? "s" : ""}`;
          el.pdfOpenGeneratedQuizBtn.classList.remove("hidden");

          // Between-batch cooldown: 1.5s on OpenRouter, 3s on Gemini
          if (i + 1 < session.batches.length && !state.pdfCancelRequested) {
            const nextBatch = session.batches[i + 1];
            const fbNote = usedFallback ? ` (via ${usedModel})` : "";
            if (session.activeProvider === "openrouter") {
              el.pdfBatchStatusLabel.textContent = `Batch Q${batch.start}–${batch.end} saved${fbNote}! Next batch Q${nextBatch.start}–${nextBatch.end} in 1.5s...`;
              await waitMsWithAbort(OPENROUTER_BATCH_COOLDOWN_MS, signal);
            } else {
              await waitWithCountdown(PDF_BATCH_COOLDOWN_SECONDS, (rem) => {
                el.pdfBatchStatusLabel.textContent = `Batch Q${batch.start}–${batch.end} saved${fbNote}! Cooling down ${rem}s before Q${nextBatch.start}–${nextBatch.end}...`;
              }, signal);
            }
          }
        } catch (batchErr) {
          if (batchErr && batchErr.name === "AbortError") {
            session.batchStates[i] = { status: "pending", count: null };
            stopReason = "cancelled";
          } else {
            session.batchStates[i] = { status: "error", count: null };
            stopReason = `error:${batch.start}-${batch.end}:${batchErr.message || "Batch failed"}`;
          }
          renderBatchChips(session.batches, session.batchStates);
          break;
        }
      }

      const targetDeck = session.targetDeckId
        ? state.decks.find((d) => d.id === session.targetDeckId)
        : null;

      const notes = [];
      if (session.totalDuplicates > 0) notes.push(`${session.totalDuplicates} duplicate${session.totalDuplicates > 1 ? "s" : ""} skipped`);
      if (session.totalSkipped > 0) notes.push(`${session.totalSkipped} malformed item${session.totalSkipped > 1 ? "s" : ""} skipped`);
      const extra = notes.length > 0 ? ` (${notes.join(", ")})` : "";

      if (stopReason === "cancelled") {
        const nextBatch = session.batches[session.nextBatchIndex];
        el.pdfBatchStatusLabel.textContent = nextBatch
          ? `Paused before Q${nextBatch.start}–${nextBatch.end} — ${session.totalAdded} MCQ${session.totalAdded !== 1 ? "s" : ""} saved.`
          : "Import cancelled.";
        setPdfStatus(
          session.totalAdded > 0 && targetDeck
            ? `Paused. ${session.totalAdded} MCQ${session.totalAdded !== 1 ? "s" : ""} already saved to "${targetDeck.title}"${extra}. Click Resume to continue without re-uploading.`
            : "Import paused before any questions were saved. Click Resume to continue.",
          "info"
        );
      } else if (stopReason && stopReason.startsWith("error:")) {
        const range = stopReason.split(":")[1];
        const msg = stopReason.slice(`error:${range}:`.length);
        el.pdfBatchStatusLabel.textContent = `Paused on Q${range} — ${session.totalAdded} MCQ${session.totalAdded !== 1 ? "s" : ""} saved.`;
        setPdfStatus(
          session.totalAdded > 0 && targetDeck
            ? `Batch Q${range} failed (${msg}). ${session.totalAdded} earlier MCQ${session.totalAdded !== 1 ? "s" : ""} are safely saved in "${targetDeck.title}"${extra}. Click Resume to retry Q${range}.`
            : `Batch Q${range} failed: ${msg}. Click Resume to retry without re-uploading.`,
          "error"
        );
      } else if (session.totalAdded === 0) {
        el.pdfBatchStatusLabel.textContent = "No new questions found.";
        setPdfStatus(
          session.totalDuplicates > 0
            ? `All matching questions were already in the deck (${session.totalDuplicates} duplicates skipped).`
            : "No matching MCQs were found in the specified range. Verify the PDF contains readable questions.",
          "info"
        );
        clearPdfSession({ deleteRemote: true });
      } else {
        el.pdfBatchStatusLabel.textContent = stopReason && stopReason.startsWith("stopped_empty_at_")
          ? "Complete! Reached end of booklet."
          : `All ${session.batches.length} batch${session.batches.length > 1 ? "es" : ""} complete!`;
        setPdfStatus(
          `Saved ${session.totalAdded} MCQ${session.totalAdded !== 1 ? "s" : ""} into "${targetDeck ? targetDeck.title : "deck"}" for offline practice!${extra}`,
          "success"
        );
        showToast(`Saved ${session.totalAdded} MCQ${session.totalAdded !== 1 ? "s" : ""} into "${targetDeck ? targetDeck.title : "deck"}".`, "success");
        const completedIds = Array.isArray(session.addedIds) ? [...session.addedIds] : [];
        // Clean up remote Files API uploads once the entire import succeeded
        clearPdfSession({ deleteRemote: true });
        if (targetDeck && completedIds.length > 0) {
          openPdfReviewStep(targetDeck, completedIds);
        }
      }
    } catch (err) {
      if (err && err.name === "AbortError") {
        el.pdfBatchStatusLabel.textContent = "Upload cancelled.";
        setPdfStatus("Import cancelled.", "info");
      } else {
        el.pdfBatchStatusLabel.textContent = "Upload failed.";
        setPdfStatus(err.message || "Failed to upload PDF(s) to Gemini Files API.", "error");
        clearPdfSession({ deleteRemote: false });
      }
    } finally {
      stopPdfElapsedTimer();
      state.pdfAbortController = null;
      state.pdfCancelRequested = false;
      setPdfGenerating(false);
    }
  }

  async function handlePdfGenerateSubmit(e) {
    e.preventDefault();
    if (state.importEngine === "ocr") {
      await runOfflineOcrImport();
    } else {
      await runPdfImportSession({ isResume: false });
    }
  }

  // --------------------------------------------------------------------------
  // Event Listeners
  // --------------------------------------------------------------------------
  function bindEvents() {
    el.themeToggleBtn.addEventListener("click", () => {
      toggleTheme();
      if (state.activeNavTab === "settings") renderSettingsTabView();
    });
    el.settingsBtn.addEventListener("click", openSettingsModal);
    el.brandHomeBtn.addEventListener("click", showHomeView);
    el.backToHomeBtn.addEventListener("click", showHomeView);

    // Fixed Mobile Bottom Navigation Bar
    el.bottomNavItems.forEach((btn) => {
      btn.addEventListener("click", () => {
        switchNavTab(btn.dataset.navTab);
      });
    });

    // Import Hub & Settings Tab Shortcuts
    el.hubOpenPdfBtn.addEventListener("click", () => openPdfGeneratorModal(null));
    el.hubCreateDeckBtn.addEventListener("click", () => el.openCreateDeckBtn.click());
    el.settingsTabOpenAiModalBtn.addEventListener("click", openSettingsModal);
    el.settingsTabThemeBtn.addEventListener("click", () => {
      toggleTheme();
      renderSettingsTabView();
    });
    if (el.settingsTabReplayIntroBtn) {
      el.settingsTabReplayIntroBtn.addEventListener("click", () => {
        playLaunchSplash();
      });
    }

    // Settings Modal
    el.toggleApiKeyVisBtn.addEventListener("click", () => {
      const showing = el.geminiApiKeyInput.type === "text";
      el.geminiApiKeyInput.type = showing ? "password" : "text";
      el.toggleApiKeyVisBtn.textContent = showing ? "Show" : "Hide";
    });

    el.toggleOpenRouterKeyBtn.addEventListener("click", () => {
      const showing = el.openRouterApiKeyInput.type === "text";
      el.openRouterApiKeyInput.type = showing ? "password" : "text";
      el.toggleOpenRouterKeyBtn.textContent = showing ? "Show" : "Hide";
    });

    el.geminiModelSelect.addEventListener("change", () => {
      syncCustomModelInput(el.geminiModelSelect, el.geminiCustomModelInput);
    });

    el.geminiFallbackModelSelect.addEventListener("change", () => {
      syncCustomModelInput(el.geminiFallbackModelSelect, el.geminiCustomFallbackModelInput);
    });

    if (el.openRouterModelSelect) {
      el.openRouterModelSelect.addEventListener("change", () => {
        const isCustom = el.openRouterModelSelect.value === "custom";
        el.openRouterModelInput.classList.toggle("hidden", !isCustom);
        if (!isCustom) {
          el.openRouterModelInput.value = el.openRouterModelSelect.value;
        }
      });
    }

    if (el.refreshGeminiModelsBtn) {
      el.refreshGeminiModelsBtn.addEventListener("click", async () => {
        const key = el.geminiApiKeyInput.value.trim() || getGeminiApiKey();
        if (!key) {
          el.settingsStatus.textContent = "Paste your Gemini API key first, then tap Refresh Models.";
          el.settingsStatus.className = "bulk-status error";
          return;
        }
        el.refreshGeminiModelsBtn.disabled = true;
        el.refreshGeminiModelsBtn.textContent = "Loading…";
        if (el.geminiModelsHint) el.geminiModelsHint.textContent = "Fetching live models from Google AI…";
        try {
          const models = await fetchLiveGeminiModels(key, { force: true });
          if (models.length === 0) {
            if (el.geminiModelsHint) el.geminiModelsHint.textContent = "No active generateContent models returned.";
            showToast("No compatible Gemini models found.", "info");
          } else {
            const curPrimary = el.geminiModelSelect.value === "custom"
              ? el.geminiCustomModelInput.value.trim()
              : el.geminiModelSelect.value;
            const curFallback = el.geminiFallbackModelSelect.value === "none"
              ? ""
              : (el.geminiFallbackModelSelect.value === "custom"
                ? el.geminiCustomFallbackModelInput.value.trim()
                : el.geminiFallbackModelSelect.value);
            populateGeminiModelSelects(models, curPrimary, curFallback);
            if (el.geminiModelsHint) el.geminiModelsHint.textContent = `Loaded ${models.length} live Gemini models.`;
            showToast(`Loaded ${models.length} live Gemini models!`, "success");
          }
        } catch (err) {
          if (el.geminiModelsHint) el.geminiModelsHint.textContent = err.message || "Failed to refresh Gemini models.";
          showToast(err.message || "Could not refresh Gemini models.", "error");
        } finally {
          el.refreshGeminiModelsBtn.disabled = false;
          el.refreshGeminiModelsBtn.textContent = "Refresh Models";
        }
      });
    }

    if (el.refreshOpenRouterModelsBtn) {
      el.refreshOpenRouterModelsBtn.addEventListener("click", async () => {
        el.refreshOpenRouterModelsBtn.disabled = true;
        el.refreshOpenRouterModelsBtn.textContent = "Loading…";
        if (el.openRouterModelsHint) el.openRouterModelsHint.textContent = "Fetching live chat/vision models from OpenRouter…";
        try {
          localStorage.removeItem(OPENROUTER_VISION_CACHE_KEY);
          const visionList = await fetchFreeOpenRouterModels({ requireVision: true });
          const clean = visionList.filter((id) => !NON_TEXT_MODEL_RE.test(id));
          state.openRouterPresetModels = clean;
          populateOpenRouterModelSelect(clean, el.openRouterModelInput.value.trim() || DEFAULT_OPENROUTER_MODEL);
          if (el.openRouterModelsHint) {
            el.openRouterModelsHint.textContent = clean.length > 0
              ? `Loaded ${clean.length} free chat/vision models (lyria/audio excluded).`
              : "No extra free vision models found; Auto mode remains active.";
          }
          showToast(clean.length > 0 ? `Loaded ${clean.length} OpenRouter vision models!` : "Using Auto free router.", "success");
        } catch (err) {
          if (el.openRouterModelsHint) el.openRouterModelsHint.textContent = "Failed to fetch OpenRouter models.";
          showToast("Could not refresh OpenRouter models.", "error");
        } finally {
          el.refreshOpenRouterModelsBtn.disabled = false;
          el.refreshOpenRouterModelsBtn.textContent = "Refresh Models";
        }
      });
    }

    el.settingsForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const providerMode = el.aiProviderModeSelect.value || "auto";
      const key = el.geminiApiKeyInput.value.trim();
      const orKey = el.openRouterApiKeyInput.value.trim();
      const orModel = el.openRouterModelSelect
        ? (el.openRouterModelSelect.value === "custom"
          ? (el.openRouterModelInput.value.trim() || DEFAULT_OPENROUTER_MODEL)
          : el.openRouterModelSelect.value)
        : (el.openRouterModelInput.value.trim() || DEFAULT_OPENROUTER_MODEL);

      const primaryModel = el.geminiModelSelect.value === "custom"
        ? el.geminiCustomModelInput.value.trim()
        : el.geminiModelSelect.value;

      if (!primaryModel) {
        el.settingsStatus.textContent = "Please enter a valid primary Gemini model ID.";
        el.settingsStatus.className = "bulk-status error";
        return;
      }

      const fallbackModel = el.geminiFallbackModelSelect.value === "none"
        ? ""
        : (el.geminiFallbackModelSelect.value === "custom"
          ? el.geminiCustomFallbackModelInput.value.trim()
          : el.geminiFallbackModelSelect.value);

      if (el.geminiFallbackModelSelect.value === "custom" && !fallbackModel) {
        el.settingsStatus.textContent = "Please enter a valid fallback model ID or select 'None'.";
        el.settingsStatus.className = "bulk-status error";
        return;
      }

      const prevGeminiKey = getGeminiApiKey();
      setAiProviderMode(providerMode);
      setGeminiApiKey(key);
      if (key !== prevGeminiKey) clearGeminiCooldown();
      setGeminiModel(primaryModel);
      setGeminiFallbackModel(fallbackModel);
      setOpenRouterApiKey(orKey);
      setOpenRouterModel(orModel);
      refreshPdfApiKeyBanner();
      if (state.activeNavTab === "settings") renderSettingsTabView();

      const modeLabel = providerMode === "auto"
        ? "Auto: Gemini → OpenRouter"
        : (providerMode === "openrouter" ? "OpenRouter Only" : "Gemini Only");
      el.settingsStatus.textContent = `Saved! Provider mode: ${modeLabel}.`;
      el.settingsStatus.className = "bulk-status success";
      showToast("Settings saved locally.", "success");
    });

    el.clearApiKeyBtn.addEventListener("click", () => {
      setGeminiApiKey("");
      clearGeminiCooldown();
      setOpenRouterApiKey("");
      el.geminiApiKeyInput.value = "";
      el.openRouterApiKeyInput.value = "";
      refreshPdfApiKeyBanner();
      if (state.activeNavTab === "settings") renderSettingsTabView();
      el.settingsStatus.textContent = "Gemini & OpenRouter API keys removed from this device.";
      el.settingsStatus.className = "bulk-status info";
      showToast("API keys cleared.", "success");
    });

    // Unified Import PDF / Image Modal (Offline OCR + AI Mode + 4-Step Wizard)
    el.openPdfGenHomeBtn.addEventListener("click", () => openPdfGeneratorModal(null, "pdf"));
    if (el.openImageGenHomeBtn) {
      el.openImageGenHomeBtn.addEventListener("click", () => openPdfGeneratorModal(null, "image"));
    }
    el.quizEmptyPdfBtn.addEventListener("click", () => openPdfGeneratorModal(state.activeDeckId, "any"));
    el.managePdfGenBtn.addEventListener("click", () => openPdfGeneratorModal(state.activeDeckId, "any"));

    // Step 3: Inline Review & Edit list interactions
    if (el.pdfReviewList) {
      el.pdfReviewList.addEventListener("click", (e) => {
        const deck = state.decks.find((d) => d.id === state.lastGeneratedDeckId);
        if (!deck) return;

        const toggleBtn = e.target.closest("[data-review-toggle]");
        if (toggleBtn) {
          const id = toggleBtn.dataset.reviewToggle;
          state.editingReviewMcqId = state.editingReviewMcqId === id ? null : id;
          renderPdfReviewList();
          return;
        }

        const deleteBtn = e.target.closest("[data-rev-delete]");
        if (deleteBtn) {
          const id = deleteBtn.dataset.revDelete;
          deck.mcqs = deck.mcqs.filter((m) => m.id !== id);
          state.newlyGeneratedMcqIds = state.newlyGeneratedMcqIds.filter((x) => x !== id);
          state.editingReviewMcqId = null;
          saveDecks();
          refreshAppAfterDeckUpdate(deck);
          renderPdfReviewList();
          showToast("Question removed.", "info");
          return;
        }

        const saveBtn = e.target.closest("[data-rev-save]");
        if (saveBtn) {
          const id = saveBtn.dataset.revSave;
          const card = saveBtn.closest(".pdf-review-card");
          const mcq = deck.mcqs.find((m) => m.id === id);
          if (!card || !mcq) return;

          const qVal = card.querySelector("[data-rev-field='question']").value.trim();
          const opts = [
            card.querySelector("[data-rev-field='opt0']").value.trim(),
            card.querySelector("[data-rev-field='opt1']").value.trim(),
            card.querySelector("[data-rev-field='opt2']").value.trim(),
            card.querySelector("[data-rev-field='opt3']").value.trim()
          ];
          const corrIdx = parseInt(card.querySelector("[data-rev-field='correctIndex']").value, 10) || 0;
          const expVal = card.querySelector("[data-rev-field='explanation']").value.trim();
          if (!qVal || opts.some((o) => !o)) {
            showToast("Question and all 4 options are required.", "error");
            return;
          }
          mcq.question = qVal;
          mcq.options = opts;
          mcq.correctIndex = corrIdx;
          mcq.explanation = expVal;
          state.editingReviewMcqId = null;
          saveDecks();
          refreshAppAfterDeckUpdate(deck);
          renderPdfReviewList();
          showToast("Changes saved!", "success");
        }
      });
    }

    if (el.pdfReviewSaveLibraryBtn) {
      el.pdfReviewSaveLibraryBtn.addEventListener("click", () => {
        setPdfWizardStep(4);
        const deck = state.decks.find((d) => d.id === state.lastGeneratedDeckId);
        closeModal("pdfGeneratorModal");
        if (deck) {
          refreshAppAfterDeckUpdate(deck);
          showToast(`"${deck.title}" is ready in your library!`, "success");
        }
      });
    }

    if (el.pdfReviewStartTestBtn) {
      el.pdfReviewStartTestBtn.addEventListener("click", () => {
        if (!state.lastGeneratedDeckId) return;
        setPdfWizardStep(4);
        closeModal("pdfGeneratorModal");
        openDeck(state.lastGeneratedDeckId, "quiz");
        startQuiz();
      });
    }
    el.pdfOpenSettingsBtn.addEventListener("click", openSettingsModal);

    el.pdfEngineOcrBtn.addEventListener("click", () => setImportEngine("ocr"));
    el.pdfEngineAiBtn.addEventListener("click", () => setImportEngine("ai"));
    if (el.noteModePrintedBtn) el.noteModePrintedBtn.addEventListener("click", () => setNoteMode("printed"));
    if (el.noteModeHandwrittenBtn) el.noteModeHandwrittenBtn.addEventListener("click", () => setNoteMode("handwritten"));

    el.pdfModeSingleBtn.addEventListener("click", () => setPdfMode("single"));
    el.pdfModeDualBtn.addEventListener("click", () => setPdfMode("dual"));

    el.pdfTargetDeckSelect.addEventListener("change", () => {
      toggleNewDeckGroup();
      invalidatePdfSessionIfChanged();
    });
    el.pdfStartQuestionInput.addEventListener("input", updateBatchPlanHint);
    el.pdfTotalQuestionsInput.addEventListener("input", updateBatchPlanHint);

    [
      { slot: "combined", input: el.combinedPdf, dropzone: el.combinedDropzone },
      { slot: "questions", input: el.questionsPdf, dropzone: el.questionsDropzone },
      { slot: "answers", input: el.answersPdf, dropzone: el.answersDropzone }
    ].forEach(({ slot, input, dropzone }) => {
      input.addEventListener("change", (e) => {
        const file = e.target.files && e.target.files[0];
        setPdfSlotFile(slot, file);
      });

      ["dragenter", "dragover"].forEach((evtName) => {
        dropzone.addEventListener(evtName, (e) => {
          e.preventDefault();
          dropzone.classList.add("is-dragover");
        });
      });

      ["dragleave", "drop"].forEach((evtName) => {
        dropzone.addEventListener(evtName, (e) => {
          e.preventDefault();
          dropzone.classList.remove("is-dragover");
        });
      });

      dropzone.addEventListener("drop", (e) => {
        const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        setPdfSlotFile(slot, file);
      });
    });

    el.pdfCancelBtn.addEventListener("click", () => {
      if (!state.isGeneratingPdf) return;
      state.pdfCancelRequested = true;
      el.pdfCancelBtn.disabled = true;
      el.pdfBatchStatusLabel.textContent = state.importEngine === "ocr" ? "Cancelling OCR scan..." : "Cancelling import...";
      if (state.pdfAbortController) {
        state.pdfAbortController.abort();
      }
    });

    el.pdfResumeBtn.addEventListener("click", () => {
      runPdfImportSession({ isResume: true });
    });

    el.pdfGeneratorForm.addEventListener("submit", handlePdfGenerateSubmit);

    el.pdfOpenGeneratedQuizBtn.addEventListener("click", () => {
      if (!state.lastGeneratedDeckId) return;
      closeModal("pdfGeneratorModal");
      openDeck(state.lastGeneratedDeckId, "quiz");
    });

    // Export & Import JSON Backup
    el.exportBackupBtn.addEventListener("click", exportBackup);
    el.importBackupBtn.addEventListener("click", () => {
      el.importBackupInput.click();
    });
    el.importBackupInput.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      handleImportBackupFile(file);
      el.importBackupInput.value = "";
    });

    // Open Bulk Import Modal
    el.openBulkImportHomeBtn.addEventListener("click", () => openBulkImportModal(null));
    el.quizEmptyBulkBtn.addEventListener("click", () => openBulkImportModal(state.activeDeckId));
    el.manageBulkImportBtn.addEventListener("click", () => openBulkImportModal(state.activeDeckId));

    // Bulk Import Submit
    el.bulkImportForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const targetDeckId = el.bulkTargetDeckSelect.value;
      const targetDeck = state.decks.find((d) => d.id === targetDeckId);
      if (!targetDeck) {
        el.bulkImportStatus.textContent = "Please create or select a valid target deck.";
        el.bulkImportStatus.className = "bulk-status error";
        return;
      }

      const { imported, skipped } = parseBulkMcqLines(el.bulkPasteTextarea.value);
      if (imported.length === 0) {
        el.bulkImportStatus.textContent = "No valid questions found. Check the 'Question | A | B | C | D | Correct Answer' format.";
        el.bulkImportStatus.className = "bulk-status error";
        return;
      }

      targetDeck.mcqs.push(...imported);
      saveDecks();

      if (state.activeDeckId === targetDeck.id) {
        renderDeckHeader();
        if (state.activeMode === "quiz") renderQuizStart();
        if (state.activeMode === "manage") renderManageMode();
      } else if (!state.activeDeckId) {
        renderHome();
      }

      const skippedNote = skipped > 0 ? ` (${skipped} invalid line${skipped > 1 ? "s" : ""} skipped)` : "";
      el.bulkImportStatus.textContent = `Imported ${imported.length} question${imported.length > 1 ? "s" : ""} into "${targetDeck.title}"${skippedNote}.`;
      el.bulkImportStatus.className = "bulk-status success";
      el.bulkPasteTextarea.value = "";
    });

    // Open Create Deck Modal
    const openCreateDeck = () => {
      el.createDeckForm.reset();
      el.deckIconInput.value = "📘";
      openModal("createDeckModal");
      el.deckTitleInput.focus();
    };
    el.openCreateDeckBtn.addEventListener("click", openCreateDeck);
    el.emptyCreateDeckBtn.addEventListener("click", openCreateDeck);

    // Color swatch picker
    el.deckColorPicker.addEventListener("click", (e) => {
      const swatch = e.target.closest(".color-swatch");
      if (!swatch) return;
      el.deckColorPicker.querySelectorAll(".color-swatch").forEach((s) => s.classList.remove("active"));
      swatch.classList.add("active");
      state.selectedDeckColor = swatch.dataset.color || "#6366f1";
    });

    // Create Deck Submit
    el.createDeckForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const title = el.deckTitleInput.value.trim();
      if (!title) return;

      const newDeck = {
        id: uid("deck"),
        title,
        category: el.deckCategoryInput.value.trim() || "General",
        icon: el.deckIconInput.value.trim() || "Q",
        color: state.selectedDeckColor,
        description: el.deckDescInput.value.trim(),
        bestScore: null,
        createdAt: Date.now(),
        flashcards: [],
        mcqs: []
      };

      state.decks.unshift(newDeck);
      saveDecks();
      closeModal("createDeckModal");
      renderHome();
    });

    // Decks Grid Clicks (Open / Delete)
    el.decksGrid.addEventListener("click", (e) => {
      const deleteBtn = e.target.closest("[data-delete-deck]");
      if (deleteBtn) {
        const deckId = deleteBtn.dataset.deleteDeck;
        const deck = state.decks.find((d) => d.id === deckId);
        if (!deck) return;
        state.pendingDeleteDeckId = deckId;
        el.confirmModalMessage.textContent = `Are you sure you want to delete "${deck.title}"? All its flashcards and quiz questions will be permanently removed.`;
        openModal("confirmModal");
        return;
      }

      const openBtn = e.target.closest("[data-open-deck]");
      if (openBtn) {
        openDeck(openBtn.dataset.openDeck, openBtn.dataset.openMode || "flashcards");
      }
    });

    // Confirm Deck Delete
    el.confirmDeleteBtn.addEventListener("click", () => {
      if (state.pendingDeleteDeckId) {
        state.decks = state.decks.filter((d) => d.id !== state.pendingDeleteDeckId);
        state.pendingDeleteDeckId = null;
        saveDecks();
        renderHome();
      }
      closeModal("confirmModal");
    });

    // Mode Tabs
    el.modeTabs.forEach((tab) => {
      tab.addEventListener("click", () => switchMode(tab.dataset.mode));
    });

    // Flashcard Interactions
    el.flashcardEl.addEventListener("click", flipFlashcard);
    el.flashcardEl.addEventListener("keydown", (e) => {
      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        flipFlashcard();
      }
    });

    el.fcPrevBtn.addEventListener("click", () => stepFlashcard(-1));
    el.fcNextBtn.addEventListener("click", () => stepFlashcard(1));
    el.fcShuffleBtn.addEventListener("click", () => {
      state.fcOrder = shuffleArray(state.fcOrder);
      state.fcIndex = 0;
      renderFlashcardMode();
    });
    el.fcReviewBtn.addEventListener("click", () => markCurrentCardMastery(false));
    el.fcMasteredBtn.addEventListener("click", () => markCurrentCardMastery(true));

    // Global keyboard navigation in Flashcard mode
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeAllModals();
        return;
      }
      const modalOpen = Array.from(document.querySelectorAll(".modal-backdrop")).some((m) => !m.classList.contains("hidden"));
      if (modalOpen) return;

      if (state.activeDeckId && state.activeMode === "flashcards") {
        if (e.key === "ArrowLeft") stepFlashcard(-1);
        if (e.key === "ArrowRight") stepFlashcard(1);
      }
    });

    // Add Flashcard Modal
    const openAddFc = () => {
      el.addFlashcardForm.reset();
      openModal("addFlashcardModal");
      el.fcFrontInput.focus();
    };
    el.fcQuickAddBtn.addEventListener("click", openAddFc);
    el.fcEmptyAddBtn.addEventListener("click", openAddFc);
    el.manageAddFcBtn.addEventListener("click", openAddFc);

    el.addFlashcardForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const deck = getActiveDeck();
      if (!deck) return;

      const front = el.fcFrontInput.value.trim();
      const back = el.fcBackInput.value.trim();
      if (!front || !back) return;

      const newCard = { id: uid("fc"), front, back, mastered: false };
      deck.flashcards.push(newCard);
      state.fcOrder.push(newCard.id);
      saveDecks();

      closeModal("addFlashcardModal");
      renderDeckHeader();
      if (state.activeMode === "flashcards") {
        state.fcIndex = state.fcOrder.length - 1;
        renderFlashcardMode();
      } else if (state.activeMode === "manage") {
        renderManageMode();
      }
    });

    // Add / Edit MCQ Modal
    const openAddMcq = () => {
      state.editingMcqId = null;
      el.addMcqModalTitle.textContent = "Add MCQ Question";
      el.addMcqForm.reset();
      el.mcqExplanationInput.value = "";
      openModal("addMcqModal");
      el.mcqQuestionInput.focus();
    };
    el.quizEmptyAddBtn.addEventListener("click", openAddMcq);
    el.manageAddMcqBtn.addEventListener("click", openAddMcq);

    el.addMcqForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const deck = getActiveDeck();
      if (!deck) return;

      const question = el.mcqQuestionInput.value.trim();
      const options = [
        el.mcqOpt0.value.trim(),
        el.mcqOpt1.value.trim(),
        el.mcqOpt2.value.trim(),
        el.mcqOpt3.value.trim()
      ];
      const correctIndex = parseInt(el.mcqCorrectSelect.value, 10) || 0;
      const explanation = el.mcqExplanationInput.value.trim();

      if (!question || options.some((o) => !o)) return;

      if (state.editingMcqId) {
        const existing = deck.mcqs.find((m) => m.id === state.editingMcqId);
        if (existing) {
          existing.question = question;
          existing.options = options;
          existing.correctIndex = correctIndex;
          existing.explanation = explanation;
        }
        state.editingMcqId = null;
        showToast("MCQ updated.", "success");
      } else {
        deck.mcqs.push({ id: uid("mcq"), question, options, correctIndex, explanation });
      }
      saveDecks();

      closeModal("addMcqModal");
      renderDeckHeader();
      if (state.activeMode === "quiz") renderQuizStart();
      if (state.activeMode === "manage") renderManageMode();
    });

    // Quiz Actions
    el.startQuizBtn.addEventListener("click", startQuiz);
    el.retryQuizBtn.addEventListener("click", startQuiz);
    el.backToCardsFromQuizBtn.addEventListener("click", () => switchMode("flashcards"));
    el.openReviseDeckBtn.addEventListener("click", () => openDeck("deck-revise-again", "quiz"));
    if (el.quizMarkReviewBtn) {
      el.quizMarkReviewBtn.addEventListener("click", toggleMarkForReview);
    }
    if (el.quizPaletteToggleBtn) {
      el.quizPaletteToggleBtn.addEventListener("click", toggleQuizPalette);
    }
    if (el.quizPrevBtn) {
      el.quizPrevBtn.addEventListener("click", () => {
        if (state.quiz.index > 0) jumpToQuizQuestion(state.quiz.index - 1);
      });
    }
    if (el.quizFinishEarlyBtn) {
      el.quizFinishEarlyBtn.addEventListener("click", finishQuiz);
    }
    el.quizNextBtn.addEventListener("click", () => {
      if (state.quiz.index + 1 < state.quiz.questions.length) {
        jumpToQuizQuestion(state.quiz.index + 1);
      } else {
        finishQuiz();
      }
    });
    if (el.reviewAnswersBtn) {
      el.reviewAnswersBtn.addEventListener("click", () => openQuizReviewScreen("all"));
    }
    if (el.openStarredReviewBtn) {
      el.openStarredReviewBtn.addEventListener("click", () => openStarredSession("review"));
    }
    if (el.startStarredQuizBtn) {
      el.startStarredQuizBtn.addEventListener("click", () => openStarredSession("quiz"));
    }
    if (el.recentResultsList) {
      el.recentResultsList.addEventListener("click", (e) => {
        const card = e.target.closest("[data-open-history]");
        if (!card) return;
        openHistoricalTestResult(card.dataset.openHistory);
      });
    }
    const handleResultMarkingChange = () => {
      if (!state.currentResultContext) return;
      const negRatio = el.resultNegativeSelect ? normalizeNegRatio(el.resultNegativeSelect.value) : 0;
      const marksPerQ = el.resultMarksPerQSelect && Number(el.resultMarksPerQSelect.value) === 2 ? 2 : 1;
      saveMarkingPref(marksPerQ, negRatio);
      state.currentResultContext.markingScheme = {
        marksPerQ,
        negRatio,
        label: formatMarkingLabel(marksPerQ, negRatio)
      };
      renderResultSummaryFromContext();

      // Persist recalculated scheme & score back to the saved test history entry
      if (state.currentResultContext.id) {
        const hist = state.recentResults.find((r) => r.id === state.currentResultContext.id);
        if (hist) {
          hist.score = state.currentResultContext.score;
          hist.maxMarks = state.currentResultContext.maxMarks;
          hist.accuracy = state.currentResultContext.accuracy;
          hist.markingScheme = { ...state.currentResultContext.markingScheme };
          saveRecentResults();
        }
      }
    };
    if (el.resultNegativeSelect) el.resultNegativeSelect.addEventListener("change", handleResultMarkingChange);
    if (el.resultMarksPerQSelect) el.resultMarksPerQSelect.addEventListener("change", handleResultMarkingChange);

    const handleQuizSetupMarkingChange = () => {
      const negRatio = el.quizNegativeSelect ? normalizeNegRatio(el.quizNegativeSelect.value) : 0;
      const marksPerQ = el.quizMarksPerQSelect && Number(el.quizMarksPerQSelect.value) === 2 ? 2 : 1;
      saveMarkingPref(marksPerQ, negRatio);
    };
    if (el.quizNegativeSelect) el.quizNegativeSelect.addEventListener("change", handleQuizSetupMarkingChange);
    if (el.quizMarksPerQSelect) el.quizMarksPerQSelect.addEventListener("change", handleQuizSetupMarkingChange);

    if (el.quizReviewList) {
      el.quizReviewList.addEventListener("click", (e) => {
        const starBtn = e.target.closest("[data-star-idx]");
        if (!starBtn) return;
        const idx = parseInt(starBtn.dataset.starIdx, 10);
        const q = state.quiz.questions[idx];
        if (!q) return;
        const nowStarred = toggleStarQuestion(q, state.quiz.deckTitle || "");
        starBtn.classList.toggle("is-starred", nowStarred);
        starBtn.setAttribute("aria-pressed", String(nowStarred));
        starBtn.setAttribute("aria-label", nowStarred ? "Remove star" : "Star this question");
        showToast(nowStarred ? "Saved to Starred Questions!" : "Removed from Starred.", "info", 1800);
        if (state.quiz.reviewFilter === "starred") {
          renderQuizReviewList();
        }
      });
    }
    [el.resultCorrectCard, el.resultWrongCard, el.resultSkippedCard].forEach((card) => {
      if (!card) return;
      card.addEventListener("click", () => {
        openQuizReviewScreen(card.dataset.resultFilter || "all");
      });
    });
    if (el.weakTopicsStatCard) {
      el.weakTopicsStatCard.addEventListener("click", openWeakTopicsModal);
    }
    if (el.weakTopicsBody) {
      el.weakTopicsBody.addEventListener("click", (e) => {
        const deckBtn = e.target.closest("[data-practice-weak-deck]");
        if (deckBtn) {
          const deckId = deckBtn.dataset.practiceWeakDeck;
          closeModal("weakTopicsModal");
          openDeck(deckId, "quiz");
          startQuiz();
          return;
        }
        const topicBtn = e.target.closest("[data-practice-weak-key]");
        if (topicBtn) {
          const key = topicBtn.dataset.practiceWeakKey;
          const groups = buildWeakTopicsSummary();
          const match = groups.find((g) => g.key === key);
          if (match) launchWeakQuestionsPractice(match.questions, match.title);
        }
      });
    }
    if (el.practiceAllWeakBtn) {
      el.practiceAllWeakBtn.addEventListener("click", () => {
        const groups = buildWeakTopicsSummary();
        const allQs = groups.flatMap((g) => g.questions || []);
        launchWeakQuestionsPractice(allQs, "Weak Topics");
      });
    }
    if (el.backToResultBtn) {
      el.backToResultBtn.addEventListener("click", () => {
        if (el.quizReviewScreen) el.quizReviewScreen.classList.add("hidden");
        el.quizResultScreen.classList.remove("hidden");
      });
    }
    if (el.reviewFilterPills) {
      el.reviewFilterPills.forEach((pill) => {
        pill.addEventListener("click", () => {
          openQuizReviewScreen(pill.dataset.reviewFilter || "all");
        });
      });
    }

    // Manage Mode Deletions
    el.manageFcList.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-delete-fc]");
      if (!btn) return;
      const deck = getActiveDeck();
      if (!deck) return;
      const fcId = btn.dataset.deleteFc;
      deck.flashcards = deck.flashcards.filter((c) => c.id !== fcId);
      state.fcOrder = state.fcOrder.filter((id) => id !== fcId);
      saveDecks();
      renderDeckHeader();
      renderManageMode();
    });

    el.manageMcqList.addEventListener("click", (e) => {
      const editBtn = e.target.closest("[data-edit-mcq]");
      if (editBtn) {
        const deck = getActiveDeck();
        if (!deck) return;
        const mcq = deck.mcqs.find((m) => m.id === editBtn.dataset.editMcq);
        if (!mcq) return;
        state.editingMcqId = mcq.id;
        el.addMcqModalTitle.textContent = "Edit MCQ Question";
        el.mcqQuestionInput.value = mcq.question || "";
        el.mcqOpt0.value = (mcq.options && mcq.options[0]) || "";
        el.mcqOpt1.value = (mcq.options && mcq.options[1]) || "";
        el.mcqOpt2.value = (mcq.options && mcq.options[2]) || "";
        el.mcqOpt3.value = (mcq.options && mcq.options[3]) || "";
        el.mcqCorrectSelect.value = String(mcq.correctIndex ?? 0);
        el.mcqExplanationInput.value = mcq.explanation || "";
        openModal("addMcqModal");
        el.mcqQuestionInput.focus();
        return;
      }

      const btn = e.target.closest("[data-delete-mcq]");
      if (!btn) return;
      const deck = getActiveDeck();
      if (!deck) return;
      const mcqId = btn.dataset.deleteMcq;
      deck.mcqs = deck.mcqs.filter((m) => m.id !== mcqId);
      saveDecks();
      renderDeckHeader();
      renderManageMode();
    });

    // Close Modal Buttons & Backdrop Click
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
    });

    document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) backdrop.classList.add("hidden");
      });
    });
  }

  // --------------------------------------------------------------------------
  // Smart Android Back Button & Browser Popstate Handling
  // --------------------------------------------------------------------------
  function getTopmostOpenModal() {
    const openModals = Array.from(document.querySelectorAll(".modal-backdrop:not(.hidden)"));
    if (openModals.length === 0) return null;

    let topModal = openModals[0];
    let topZ = parseInt(window.getComputedStyle(topModal).zIndex, 10) || 0;
    for (let i = 1; i < openModals.length; i++) {
      const candidate = openModals[i];
      const z = parseInt(window.getComputedStyle(candidate).zIndex, 10) || 0;
      if (z >= topZ) {
        topZ = z;
        topModal = candidate;
      }
    }
    return topModal;
  }

  function handleBackButton() {
    // Priority 1: Close the top-most open modal first
    const topModal = getTopmostOpenModal();
    if (topModal) {
      if (topModal.id === "pdfGeneratorModal" && state.isGeneratingPdf) {
        state.pdfCancelRequested = true;
        if (state.pdfAbortController) state.pdfAbortController.abort();
      }
      topModal.classList.add("hidden");
      return true;
    }

    // Priority 2: Exit active Quiz / Flashcard / Deck detail view -> Home
    if (state.activeDeckId !== null) {
      showHomeView();
      return true;
    }

    // Priority 3: Return to Home tab if on Import / Stats / Settings tab
    if (state.activeNavTab !== "home") {
      switchNavTab("home");
      return true;
    }

    // Priority 4: Double-back to exit on Home tab within 2 seconds
    const now = Date.now();
    if (now - state.lastBackPressMs <= 2000) {
      state.lastBackPressMs = 0;
      const capApp = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
      if (capApp && typeof capApp.exitApp === "function") {
        capApp.exitApp();
      }
      return false;
    }

    state.lastBackPressMs = now;
    showToast("Press back again to exit", "info", 2000);
    return true;
  }

  function setupBackNavigation() {
    // Capacitor Android hardware back button
    const capApp = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
    if (capApp && typeof capApp.addListener === "function") {
      capApp.addListener("backButton", () => {
        handleBackButton();
      });
    }

    // Browser popstate fallback
    try {
      window.history.pushState({ smartRevisionGuard: true }, "");
      window.addEventListener("popstate", () => {
        const handled = handleBackButton();
        if (handled) {
          window.history.pushState({ smartRevisionGuard: true }, "");
        }
      });
    } catch (err) {
      console.warn("History API fallback unavailable:", err);
    }
  }

  // --------------------------------------------------------------------------
  // Launch Splash Screen (5.8s Gated .splash-active Flow) & Silent Celebrations
  // --------------------------------------------------------------------------
  const SPLASH_START_DELAY_MS = 300; // Wait 300ms inside rAF after window load
  const SPLASH_HOLD_MS = 5300;       // Stages 1-3 play clearly across 5.3s
  const SPLASH_FADE_MS = 500;        // Stage 4 smooth fade-out (5.8s total)
  let splashStartTimerId = null;
  let splashHoldTimerId = null;
  let splashFadeTimerId = null;

  function clearSplashTimers() {
    if (splashStartTimerId !== null) {
      clearTimeout(splashStartTimerId);
      splashStartTimerId = null;
    }
    if (splashHoldTimerId !== null) {
      clearTimeout(splashHoldTimerId);
      splashHoldTimerId = null;
    }
    if (splashFadeTimerId !== null) {
      clearTimeout(splashFadeTimerId);
      splashFadeTimerId = null;
    }
  }

  function startSplashSequence() {
    const splash = document.getElementById("appSplashOverlay");
    if (!splash) return;
    clearSplashTimers();

    // Reset DOM nodes cleanly so every CSS/SVG keyframe restarts from Frame 1
    const inner = splash.querySelector(".splash-inner");
    if (inner) inner.replaceWith(inner.cloneNode(true));
    const glow = splash.querySelector(".splash-central-glow");
    if (glow) glow.replaceWith(glow.cloneNode(true));

    splash.classList.remove("hidden", "is-hiding", "splash-active");
    void splash.offsetWidth;

    requestAnimationFrame(() => {
      splashStartTimerId = setTimeout(() => {
        splashStartTimerId = null;
        splash.classList.add("splash-active");

        splashHoldTimerId = setTimeout(() => {
          splashHoldTimerId = null;
          splash.classList.add("is-hiding");

          splashFadeTimerId = setTimeout(() => {
            splashFadeTimerId = null;
            splash.classList.add("hidden");
            splash.classList.remove("is-hiding", "splash-active");
          }, SPLASH_FADE_MS);
        }, SPLASH_HOLD_MS);
      }, SPLASH_START_DELAY_MS);
    });
  }

  function playLaunchSplash() {
    startSplashSequence();
  }

  function dismissLaunchSplash() {
    // Wait until window load event completes so animation always starts visibly from Frame 1
    if (document.readyState === "complete") {
      startSplashSequence();
    } else {
      window.addEventListener("load", () => {
        startSplashSequence();
      }, { once: true });
    }
  }

  function showFloatingCorrectPill(x, topY) {
    const pill = document.createElement("div");
    pill.className = "floating-correct-pill";
    pill.textContent = "Correct!";
    const clampedX = Math.max(60, Math.min(window.innerWidth - 60, x));
    const clampedY = Math.max(48, Math.min(window.innerHeight - 100, topY));
    pill.style.left = `${clampedX}px`;
    pill.style.top = `${clampedY}px`;
    document.body.appendChild(pill);
    setTimeout(() => {
      pill.remove();
    }, 980);
  }

  function launchConfettiBurst({ particleCount = 30, originX, originY, durationMs = 1150 } = {}) {
    const canvas = document.createElement("canvas");
    canvas.className = "confetti-canvas";
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    document.body.appendChild(canvas);

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      canvas.remove();
      return;
    }
    ctx.scale(dpr, dpr);

    const colors = ["#4F46E5", "#10B981", "#F59E0B", "#EC4899", "#06B6D4", "#8B5CF6"];
    const startX = typeof originX === "number" ? originX : width * 0.5;
    const startY = typeof originY === "number" ? originY : height * 0.4;

    const particles = Array.from({ length: particleCount }, (_, i) => {
      const angle = (Math.PI * 2 * i) / particleCount + (Math.random() - 0.5) * 0.35;
      const speed = 2.8 + Math.random() * 5.2;
      return {
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.6,
        size: 5 + Math.random() * 4.5,
        color: colors[i % colors.length],
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.28,
        gravity: 0.16 + Math.random() * 0.06,
        drag: 0.985,
        shape: i % 3 === 0 ? "circle" : "rect"
      };
    });

    const startTime = performance.now();

    function frame(now) {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      ctx.clearRect(0, 0, width, height);

      if (progress >= 1) {
        canvas.remove();
        return;
      }

      const alpha = progress > 0.65 ? Math.max(0, 1 - (progress - 0.65) / 0.35) : 1;
      ctx.globalAlpha = alpha;

      for (const p of particles) {
        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.rotSpeed;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        if (p.shape === "circle") {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.size * 0.5, -p.size * 0.3, p.size, p.size * 0.6);
        }
        ctx.restore();
      }

      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }

  // --------------------------------------------------------------------------
  // Init
  // --------------------------------------------------------------------------
  function init() {
    initTheme();
    loadDecks();
    loadActivity();
    loadRecentResults();
    loadWeakTopics();
    loadStarredQuestions();
    loadMarkingPref();
    bindEvents();
    switchNavTab("home");
    setupBackNavigation();
    dismissLaunchSplash();
  }

  init();
})();
