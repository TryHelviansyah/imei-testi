import { APP_CONFIG } from "../config/appConfig.js";
import { analyzeImei, sanitizeImeiInput } from "../utils/imeiValidator.js";
import { buildWhatsAppUrl, formatDate } from "../utils/formatters.js";
import { sendAiChatMessage } from "../services/aiChatService.js";
import { fetchRecentVerifiedProofs } from "../services/testimonialService.js";
import {
  DIAGNOSTIC_OPTIONS,
  LANDING_FAQS,
  LANDING_FEATURES,
  LANDING_PROBLEMS,
  LANDING_STATS,
  PROCESS_STEPS,
  STATIC_REVIEWS,
} from "../data/landingContent.js";
import { registerServiceWorker } from "../pwa/registerSw.js";

const { createApp, ref, computed, onMounted, onUnmounted, nextTick } = Vue;

createApp({
  setup() {
    // Navigation & Scroll Telemetry
    const scrolled = ref(false);
    const scrollProgress = ref(0);
    const isMobileMenuOpen = ref(false);
    const currentYear = ref(new Date().getFullYear());

    const handleScroll = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      scrolled.value = scrollTop > 40;
      scrollProgress.value = docHeight > 0 ? Math.min(100, Math.round((scrollTop / docHeight) * 100)) : 0;
    };

    const scrollToTop = () => {
      isMobileMenuOpen.value = false;
      window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const closeMobileMenu = () => {
      isMobileMenuOpen.value = false;
    };

    // Spotlight hover coordinates
    const handleCardPointerMove = (event) => {
      const card = event.currentTarget;
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mouse-x", `${event.clientX - rect.left}px`);
      card.style.setProperty("--mouse-y", `${event.clientY - rect.top}px`);
    };

    // Content datasets
    const stats = ref(LANDING_STATS);
    const problems = ref(LANDING_PROBLEMS);
    const processSteps = ref(PROCESS_STEPS);
    const features = ref(LANDING_FEATURES);
    const faqs = ref(LANDING_FAQS);
    const reviews = ref(STATIC_REVIEWS);
    const activeFaqIndex = ref(0);

    const toggleFaq = (index) => {
      activeFaqIndex.value = activeFaqIndex.value === index ? null : index;
    };

    const scrollTestimonials = (direction) => {
      const container = document.getElementById("testimonial-container");
      if (!container) return;
      const delta = direction === "left" ? -380 : 380;
      container.scrollBy({ left: delta, behavior: "smooth" });
    };

    // Interactive Studio: IMEI Luhn Validator & Diagnostic Wizard
    const activeToolTab = ref("imei"); // "imei" | "diagnostic"
    const imeiInput = ref("");
    const imeiAnalysis = computed(() => analyzeImei(imeiInput.value));

    const onImeiInput = (event) => {
      const cleaned = sanitizeImeiInput(event.target.value);
      imeiInput.value = cleaned;
    };

    const fillSampleImei = () => {
      // Valid GSMA Luhn sample TAC 35391510
      imeiInput.value = "353915108472913";
    };

    const clearImei = () => {
      imeiInput.value = "";
    };

    // Diagnostic Wizard state
    const diagnosticDevices = DIAGNOSTIC_OPTIONS.devices;
    const diagnosticOrigins = DIAGNOSTIC_OPTIONS.origins;
    const diagnosticSymptoms = DIAGNOSTIC_OPTIONS.symptoms;

    const selectedDevice = ref(diagnosticDevices[0].id);
    const selectedOrigin = ref(diagnosticOrigins[0].id);
    const selectedSymptom = ref(diagnosticSymptoms[0].id);

    const diagnosticResult = computed(() => {
      const device = diagnosticDevices.find((d) => d.id === selectedDevice.value) || diagnosticDevices[0];
      const origin = diagnosticOrigins.find((o) => o.id === selectedOrigin.value) || diagnosticOrigins[0];
      const symptom = diagnosticSymptoms.find((s) => s.id === selectedSymptom.value) || diagnosticSymptoms[0];

      return {
        deviceLabel: device.label,
        originLabel: origin.label,
        symptomLabel: symptom.label,
        cause: symptom.cause,
        chance: symptom.chance,
        action: symptom.action,
        eta: symptom.eta,
      };
    });

    const diagnosticWhatsAppUrl = computed(() => {
      const r = diagnosticResult.value;
      const imeiNote = imeiAnalysis.value.isComplete
        ? `\n• IMEI (${imeiAnalysis.value.isValid ? "Luhn Valid" : "Perlu Dicek"}): ${imeiAnalysis.value.cleaned}`
        : "";

      const message =
        `Halo Admin ${APP_CONFIG.brand.name}, saya sudah melakukan diagnosa awal di website:\n` +
        `• Perangkat: ${r.deviceLabel}\n` +
        `• Asal Unit: ${r.originLabel}\n` +
        `• Gejala: ${r.symptomLabel}${imeiNote}\n\n` +
        `Mohon bantuannya untuk cek status & solusinya.`;

      return buildWhatsAppUrl(message);
    });

    const mainConsultWhatsAppUrl = computed(() =>
      buildWhatsAppUrl("Halo Admin KoneksiVibe, saya mau konsultasi masalah jaringan perangkat saya.")
    );

    const goToDiagnosticWithImei = () => {
      activeToolTab.value = "diagnostic";
    };

    // Live Verified Proofs from Supabase
    const liveProofs = ref([]);
    const liveProofTotal = ref(0);
    const isProofsLoading = ref(true);
    const activePreviewImage = ref(null);

    const loadLiveProofs = async () => {
      isProofsLoading.value = true;
      try {
        const { items, totalVerifiedCount } = await fetchRecentVerifiedProofs(6);
        liveProofs.value = items;
        liveProofTotal.value = totalVerifiedCount;
      } catch (err) {
        console.warn("Live proofs unavailable, keeping static showcase:", err?.message || err);
        liveProofs.value = [];
      } finally {
        isProofsLoading.value = false;
      }
    };

    const openProofPreview = (proof) => {
      activePreviewImage.value = proof;
    };

    const closeProofPreview = () => {
      activePreviewImage.value = null;
    };

    // Legal / Info Modal (Terms & Privacy)
    const activePolicyModal = ref(null); // "terms" | "privacy" | null
    const openPolicyModal = (type) => {
      activePolicyModal.value = type;
    };
    const closePolicyModal = () => {
      activePolicyModal.value = null;
    };

    // KoneksiBot AI Chat
    const isChatOpen = ref(false);
    const isChatLoading = ref(false);
    const userInput = ref("");
    const chatContainer = ref(null);
    const quickPrompts = [
      "HP Ex-Inter tiba-tiba No Service",
      "Sinyal hilang setelah update iOS",
      "Cara cek IMEI *#06# itu gimana?",
    ];

    const chatMessages = ref([
      {
        role: "model",
        text: 'Halo! Saya KoneksiBot 🤖.\nAda masalah jaringan pada perangkat yang bisa saya bantu analisa? (Misal: "Sinyal tiba-tiba hilang", atau "Beli HP dari luar negeri No Service").',
      },
    ]);

    const scrollToBottom = () => {
      nextTick(() => {
        if (chatContainer.value) {
          chatContainer.value.scrollTop = chatContainer.value.scrollHeight;
        }
      });
    };

    const toggleChat = () => {
      isChatOpen.value = !isChatOpen.value;
      if (isChatOpen.value) {
        setTimeout(scrollToBottom, 100);
      }
    };

    const sendMessage = async (overrideText = null) => {
      const message = (typeof overrideText === "string" ? overrideText : userInput.value).trim();
      if (!message || isChatLoading.value) return;

      chatMessages.value.push({ role: "user", text: message });
      if (typeof overrideText !== "string") {
        userInput.value = "";
      }
      isChatLoading.value = true;
      scrollToBottom();

      try {
        const reply = await sendAiChatMessage(chatMessages.value);
        chatMessages.value.push({ role: "model", text: reply });
      } catch (error) {
        console.error("KoneksiBot Error:", error);
        chatMessages.value.push({
          role: "model",
          text:
            error?.message ||
            "Maaf, chatbot sedang mengalami gangguan. Silakan coba lagi beberapa saat atau hubungi Admin melalui tombol Konsultasi Gratis.",
          isSystemError: true,
        });
      } finally {
        isChatLoading.value = false;
        scrollToBottom();
      }
    };

    const askBotFromDiagnostic = () => {
      const r = diagnosticResult.value;
      const imeiText = imeiAnalysis.value.isComplete
        ? ` dengan IMEI ${imeiAnalysis.value.cleaned} (${imeiAnalysis.value.isValid ? "Luhn valid" : "format perlu dicek"})`
        : "";
      const prompt = `Saya pakai ${r.deviceLabel} (${r.originLabel})${imeiText}, mengalami gejala "${r.symptomLabel}". Kira-kira penyebab dan langkah penanganannya bagaimana?`;

      if (!isChatOpen.value) {
        isChatOpen.value = true;
      }
      sendMessage(prompt);
    };

    // Scroll Reveal Observer
    let revealObserver = null;
    const setupScrollReveal = () => {
      if (!("IntersectionObserver" in window)) {
        document.querySelectorAll(".reveal-on-scroll").forEach((el) => el.classList.add("is-revealed"));
        return;
      }

      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-revealed");
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.08, rootMargin: "0px 0px -40px 0px" }
      );

      nextTick(() => {
        document.querySelectorAll(".reveal-on-scroll").forEach((el) => revealObserver.observe(el));
      });
    };

    const handleGlobalKeydown = (e) => {
      if (e.key === "Escape") {
        closeProofPreview();
        closePolicyModal();
        closeMobileMenu();
      }
    };

    onMounted(() => {
      window.addEventListener("scroll", handleScroll, { passive: true });
      window.addEventListener("keydown", handleGlobalKeydown);
      handleScroll();
      setupScrollReveal();
      loadLiveProofs();
      registerServiceWorker();
    });

    onUnmounted(() => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("keydown", handleGlobalKeydown);
      if (revealObserver) revealObserver.disconnect();
    });

    return {
      scrolled,
      scrollProgress,
      isMobileMenuOpen,
      currentYear,
      scrollToTop,
      closeMobileMenu,
      handleCardPointerMove,
      stats,
      problems,
      processSteps,
      features,
      faqs,
      reviews,
      activeFaqIndex,
      toggleFaq,
      scrollTestimonials,

      // Interactive Studio
      activeToolTab,
      imeiInput,
      imeiAnalysis,
      onImeiInput,
      fillSampleImei,
      clearImei,
      goToDiagnosticWithImei,
      diagnosticDevices,
      diagnosticOrigins,
      diagnosticSymptoms,
      selectedDevice,
      selectedOrigin,
      selectedSymptom,
      diagnosticResult,
      diagnosticWhatsAppUrl,
      mainConsultWhatsAppUrl,

      // Live Proofs
      liveProofs,
      liveProofTotal,
      isProofsLoading,
      activePreviewImage,
      openProofPreview,
      closeProofPreview,
      formatDate,

      // Policy Modal
      activePolicyModal,
      openPolicyModal,
      closePolicyModal,

      // AI Chat
      isChatOpen,
      isChatLoading,
      userInput,
      chatMessages,
      quickPrompts,
      toggleChat,
      sendMessage,
      askBotFromDiagnostic,
      chatContainer,
    };
  },
}).mount("#app");
