(() => {
  "use strict";

  const body = document.body;
  const burger = document.querySelector(".burger");
  const menu = document.querySelector("#menu");
  const progress = document.querySelector("#progress");
  const langButtons = [...document.querySelectorAll("[data-set-lang]")];

  // Language switcher
  function setLanguage(selectedLang, activeButton) {
    if (selectedLang) {
      body.dataset.lang = selectedLang;
    }
    langButtons.forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn === activeButton));
    });
  }

  langButtons.forEach((button) => {
    button.addEventListener("click", () => {
      setLanguage(button.dataset.setLang, button);
    });
  });

  // Mobile navigation
  if (burger && menu) {
    burger.addEventListener("click", () => {
      const opened = burger.getAttribute("aria-expanded") === "true";
      burger.setAttribute("aria-expanded", String(!opened));
      burger.setAttribute("aria-label", opened ? "Menyuni ochish" : "Menyuni yopish");
      menu.classList.toggle("is-open", !opened);
    });

    menu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        burger.setAttribute("aria-expanded", "false");
        burger.setAttribute("aria-label", "Menyuni ochish");
        menu.classList.remove("is-open");
      });
    });
  }

  // Reading progress
  const updateProgress = () => {
    if (!progress) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const value = max > 0 ? (window.scrollY / max) * 100 : 0;
    progress.style.width = `${Math.min(100, Math.max(0, value))}%`;
  };
  window.addEventListener("scroll", updateProgress, { passive: true });
  updateProgress();

  // Tabs
  const tabs = [...document.querySelectorAll(".tab[data-tool]")];
  const panels = [...document.querySelectorAll(".tool[role='tabpanel']")];

  function activateTool(name) {
    tabs.forEach((tab) => {
      const active = tab.dataset.tool === name;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
    });

    panels.forEach((panel) => {
      const active = panel.dataset.tool === name;
      panel.classList.toggle("is-active", active);
      panel.hidden = !active;
    });
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => activateTool(tab.dataset.tool));
    tab.addEventListener("keydown", (event) => {
      if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      let next = index;
      if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
      if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
      if (event.key === "Home") next = 0;
      if (event.key === "End") next = tabs.length - 1;
      tabs[next].focus();
      activateTool(tabs[next].dataset.tool);
    });
  });

  document.querySelectorAll("[data-open-tool]").forEach((link) => {
    link.addEventListener("click", () => activateTool(link.dataset.openTool));
  });

  // Copy example snippets
  document.querySelectorAll("[data-copy]").forEach((button) => {
    let resetTimer = null;
    button.addEventListener("click", async () => {
      const text = button.parentElement?.querySelector(".prompt__text")?.textContent.trim() || "";
      if (!text) return;

      try {
        await navigator.clipboard.writeText(text);
        button.textContent = "Nusxa olindi";
      } catch {
        const field = document.createElement("textarea");
        field.value = text;
        field.setAttribute("readonly", "");
        field.style.position = "fixed";
        field.style.opacity = "0";
        body.appendChild(field);
        field.select();
        document.execCommand("copy");
        field.remove();
        button.textContent = "Nusxa olindi";
      }

      clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => {
        button.textContent = "Nusxa olish";
      }, 1500);
    });
  });

  // Checklist meter
  const checks = [...document.querySelectorAll(".check input[type='checkbox']")];
  const meterFill = document.querySelector("#meter-fill");
  const meterText = document.querySelector("#meter-text");

  function updateMeter() {
    const count = checks.filter((input) => input.checked).length;
    if (meterFill) {
      meterFill.style.width = `${checks.length ? (count / checks.length) * 100 : 0}%`;
    }
    if (meterText) {
      meterText.textContent = `${count} / ${checks.length} bajarildi`;
    }
  }

  checks.forEach((input) => input.addEventListener("change", updateMeter));
  updateMeter();

  // Vocabulary search
  const vocabSearch = document.querySelector("#vocab-search");
  const vocabRows = [...document.querySelectorAll("#vocab-body tr")];
  const vocabCount = document.querySelector("#vocab-count");
  const vocabEmpty = document.querySelector("#vocab-empty");

  function filterVocabulary() {
    const query = (vocabSearch?.value || "").trim().toLocaleLowerCase();
    let visible = 0;

    vocabRows.forEach((row) => {
      const match = row.textContent.toLocaleLowerCase().includes(query);
      row.hidden = !match;
      if (match) visible++;
    });

    if (vocabCount) vocabCount.textContent = `${visible} ta so‘z`;
    if (vocabEmpty) vocabEmpty.hidden = visible !== 0;
  }

  if (vocabSearch) {
    vocabSearch.addEventListener("input", filterVocabulary);
    filterVocabulary();
  }

  // Speech synthesis
  const speechRows = [...document.querySelectorAll("#speech li")];
  const playAll = document.querySelector("#play-all");
  const stopAll = document.querySelector("#stop-all");
  const speed = document.querySelector("#speed");
  const speechNote = document.querySelector("#speech-note");
  const supportsSpeech = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;

  if (speechNote && !supportsSpeech) {
    speechNote.hidden = false;
  }

  let isPlayingSequence = false;

  function stopSpeech() {
    isPlayingSequence = false;
    if (supportsSpeech) {
      window.speechSynthesis.cancel();
    }
    speechRows.forEach((row) => row.classList.remove("is-playing"));
  }

  function speak(text, row, rate = Number(speed?.value || 0.9), onend, cancelExisting = true) {
    if (!supportsSpeech) {
      if (speechNote) speechNote.hidden = false;
      return;
    }
    if (!text) {
      if (onend) onend();
      return;
    }

    if (cancelExisting) {
      window.speechSynthesis.cancel();
      speechRows.forEach((item) => item.classList.remove("is-playing"));
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = Number.isFinite(rate) && rate > 0 ? rate : 0.9;

    if (row) row.classList.add("is-playing");

    utterance.onend = () => {
      if (row) row.classList.remove("is-playing");
      if (onend) onend();
    };

    utterance.onerror = () => {
      if (row) row.classList.remove("is-playing");
      if (onend) onend();
    };

    window.speechSynthesis.speak(utterance);
  }

  speechRows.forEach((row) => {
    const button = row.querySelector(".say");
    button?.addEventListener("click", () => {
      isPlayingSequence = false;
      const text = row.querySelector(".speech__en")?.textContent?.trim() || "";
      speak(text, row);
    });
  });

  playAll?.addEventListener("click", () => {
    if (!supportsSpeech) {
      if (speechNote) speechNote.hidden = false;
      return;
    }

    stopSpeech();
    isPlayingSequence = true;
    let index = 0;

    const playNext = () => {
      if (!isPlayingSequence || index >= speechRows.length) {
        isPlayingSequence = false;
        return;
      }
      const row = speechRows[index++];
      const text = row.querySelector(".speech__en")?.textContent?.trim() || "";
      speak(text, row, Number(speed?.value || 0.9), playNext, false);
    };

    playNext();
  });

  stopAll?.addEventListener("click", stopSpeech);

  document.querySelectorAll("[data-say]").forEach((button) => {
    button.addEventListener("click", () => {
      isPlayingSequence = false;
      speak(button.dataset.say, button.closest("li"));
    });
  });

  // Flash cards
  document.querySelectorAll(".flash__card").forEach((card) => {
    card.addEventListener("click", () => {
      card.classList.toggle("is-flipped");
      card.setAttribute("aria-pressed", String(card.classList.contains("is-flipped")));
    });
  });

  // Mini quiz
  const quizRoot = document.querySelector("#quiz");
  if (quizRoot) {
    const questions = [
      {
        q: "HTML ning asosiy vazifasi nima?",
        hint: "Sahifaning tuzilishi haqida o‘ylang.",
        options: ["Dizayn berish", "Sahifa strukturasini yaratish", "Ma’lumotlar bazasini boshqarish"],
        answer: 1
      },
      {
        q: "CSS nima uchun ishlatiladi?",
        hint: "Rang, shrift va joylashuv.",
        options: ["Sahifani bezash", "Server yaratish", "Matnni tarjima qilish"],
        answer: 0
      },
      {
        q: "JavaScript saytga nima qo‘shadi?",
        hint: "Tugma bosilganda nima sodir bo‘lishi mumkin?",
        options: ["Faqat rang", "Interaktivlik", "Faqat rasm"],
        answer: 1
      },
      {
        q: "Responsive dizayn nimani anglatadi?",
        hint: "Telefon va kompyuter ekranlarini eslang.",
        options: ["Faqat katta ekranga moslashish", "Saytni turli ekranlarga moslash", "Saytni internetdan uzish"],
        answer: 1
      },
      {
        q: "Git nima uchun kerak?",
        hint: "Loyihadagi o‘zgarishlar tarixini saqlaydi.",
        options: ["Rasm chizish", "Versiya nazorati", "Brauzer ochish"],
        answer: 1
      }
    ];

    const count = document.querySelector("#quiz-count");
    const question = document.querySelector("#quiz-q");
    const hint = document.querySelector("#quiz-hint");
    const options = document.querySelector("#quiz-options");
    const feedback = document.querySelector("#quiz-feedback");
    const next = document.querySelector("#quiz-next");

    let current = 0;
    let score = 0;
    let finished = false;

    function renderQuestion() {
      finished = false;
      const item = questions[current];
      if (count) count.textContent = `Savol ${current + 1} / ${questions.length}`;
      if (question) question.textContent = item.q;
      if (hint) hint.textContent = item.hint;
      if (feedback) feedback.textContent = "";
      if (options) {
        options.replaceChildren();
        item.options.forEach((label, index) => {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "option";
          button.textContent = label;

          button.addEventListener("click", () => {
            [...options.children].forEach((option, optionIndex) => {
              option.disabled = true;
              if (optionIndex === item.answer) option.classList.add("is-right");
            });

            if (index === item.answer) {
              score++;
              if (feedback) feedback.textContent = "To‘g‘ri javob!";
            } else {
              button.classList.add("is-wrong");
              if (feedback) {
                feedback.textContent = `Noto‘g‘ri. To‘g‘ri javob: ${item.options[item.answer]}`;
              }
            }

            if (next) {
              next.hidden = false;
              next.textContent = current === questions.length - 1 ? "Natijani ko‘rish" : "Keyingi savol";
            }
          });

          options.appendChild(button);
        });
      }
      if (next) next.hidden = true;
    }

    function showResult() {
      finished = true;
      if (count) count.textContent = "Test yakunlandi";
      if (question) {
        question.textContent = `Siz ${questions.length} savoldan ${score} tasiga to‘g‘ri javob berdingiz.`;
      }
      if (hint) {
        hint.textContent =
          score === questions.length
            ? "Ajoyib natija! Barcha savollarga to‘g‘ri javob berdingiz."
            : "Mavzuni yana bir bor ko‘rib chiqing va qayta urinib ko‘ring.";
      }
      if (options) options.replaceChildren();
      if (feedback) feedback.textContent = "";
      if (next) {
        next.hidden = false;
        next.textContent = "Qayta boshlash";
      }
    }

    next?.addEventListener("click", () => {
      if (finished) {
        current = 0;
        score = 0;
        renderQuestion();
        return;
      }

      current++;
      if (current < questions.length) {
        renderQuestion();
      } else {
        showResult();
      }
    });

    renderQuestion();
  }
})();
